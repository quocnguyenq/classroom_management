"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Field, inputCls } from "@/components/ui";

type Row = {
  studentId: string;
  fullName: string;
  code: string;
  status: string;
  statusLabel: string;
  methodLabel: string;
  checkedInAt: string;
  lateMinutes: number | null;
  reason: string | null;
  audits: { at: string; actor: string; from: string; to: string; reason: string | null }[];
};

export function RosterEditor({
  sessionId,
  canEdit,
  durationMinutes,
  rows,
}: {
  sessionId: string;
  canEdit: boolean;
  durationMinutes: number;
  rows: Row[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState("PRESENT");
  const [reason, setReason] = useState("");
  const [lateMinutes, setLateMinutes] = useState("1");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(studentId: string) {
    setError(null);
    const response = await fetch(`/api/sessions/${sessionId}/attendance/${studentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        reason,
        lateMinutes: status === "LATE" ? Number(lateMinutes) : null,
      }),
    });
    const data = (await response.json()) as { message?: string };
    if (!response.ok) {
      setError(data.message ?? "Không lưu được.");
      return;
    }
    setEditing(null);
    setMessage("Đã cập nhật sổ điểm danh.");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {message ? <Alert kind="ok">{message}</Alert> : null}
      {error ? <Alert kind="error">{error}</Alert> : null}
      <div className="overflow-x-auto">
        <table className="data">
          <thead>
            <tr>
              <th>Học viên</th>
              <th>Mã</th>
              <th>Giờ điểm danh</th>
              <th>Trạng thái</th>
              <th>Phương thức</th>
              <th>Lý do</th>
              {canEdit ? <th></th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.studentId}>
                <td>
                  {row.fullName}
                  {row.audits.length > 0 ? (
                    <details className="mt-1 text-xs text-muted">
                      <summary>Nhật ký ({row.audits.length})</summary>
                      <ul className="mt-1 space-y-1">
                        {row.audits.map((audit) => (
                          <li key={`${audit.at}-${audit.to}`}>
                            {audit.at}: {audit.actor} đổi {audit.from} → {audit.to}
                            {audit.reason ? `. ${audit.reason}` : ""}
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </td>
                <td>{row.code}</td>
                <td>{row.checkedInAt}{row.lateMinutes ? ` · trễ ${row.lateMinutes} phút` : ""}</td>
                <td>{row.statusLabel}</td>
                <td>{row.methodLabel}</td>
                <td>{row.reason ?? "—"}</td>
                {canEdit ? (
                  <td>
                    <button
                      type="button"
                      className="text-sm text-teal"
                      onClick={() => {
                        setEditing(row.studentId);
                        setStatus(row.status === "PENDING" ? "PRESENT" : row.status);
                        setReason("");
                        setLateMinutes(String(row.lateMinutes ?? 1));
                        setError(null);
                      }}
                    >
                      Sửa
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing ? (
        <form
          className="space-y-3 rounded-lg border border-line bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void save(editing);
          }}
        >
          <Field label="Trạng thái">
            <select className={inputCls} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="PRESENT">Có mặt</option>
              <option value="LATE">Đi trễ</option>
              <option value="ABSENT">Vắng</option>
            </select>
          </Field>
          {status === "LATE" ? (
            <Field label={`Số phút đi trễ (1–${durationMinutes})`}>
              <input className={inputCls} type="number" min={1} max={durationMinutes} value={lateMinutes} onChange={(event) => setLateMinutes(event.target.value)} />
            </Field>
          ) : null}
          <Field label="Lý do (10–500 ký tự)">
            <textarea className={inputCls} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
          </Field>
          <div className="flex gap-2">
            <Button type="submit">Xác nhận</Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Hủy</Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
