"use client";

import { useEffect, useState } from "react";
import { MSG, phase, phaseLabel } from "@/lib/attendance-rules";
import { formatHm, toSec } from "@/lib/time";
import { Alert, Button } from "@/components/ui";

export type OpenSessionCard = {
  id: string;
  roomId: string;
  classCode: string;
  className: string;
  subject: string;
  roomName: string;
  teacherName: string;
  ssidDisplay: string;
  agentUrl: string;
  simulated: boolean;
  startAt: string;
  endAt: string;
};

export function CheckInPanel({ initial }: { initial: { serverNow: string; sessions: OpenSessionCard[] } }) {
  const [selected, setSelected] = useState(initial.sessions.length === 1 ? initial.sessions[0].id : "");
  const [message, setMessage] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => new Date(initial.serverNow));

  useEffect(() => {
    const offset = new Date(initial.serverNow).getTime() - Date.now();
    const timer = setInterval(() => setNow(new Date(Date.now() + offset)), 1000);
    return () => clearInterval(timer);
  }, [initial.serverNow]);

  if (initial.sessions.length === 0) {
    return <Alert>{MSG.none}</Alert>;
  }

  const session = initial.sessions.find((item) => item.id === selected) ?? null;
  const currentPhase = session ? phase(toSec(now), toSec(new Date(session.startAt)), toSec(new Date(session.endAt))) : null;

  async function checkIn() {
    if (!session || !currentPhase) return;
    setBusy(true);
    setMessage(null);
    setOk(false);
    let token: string | undefined;
    try {
      const proof = await fetch(session.agentUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId: session.roomId }),
        signal: AbortSignal.timeout(4000),
      });
      if (!proof.ok) throw new Error("agent");
      const payload = (await proof.json()) as { token?: string };
      if (!payload.token) throw new Error("agent");
      token = payload.token;
    } catch {
      if (currentPhase !== "closed") {
        setMessage(MSG.agentDown(session.ssidDisplay));
        setBusy(false);
        return;
      }
    }
    const response = await fetch("/api/attendance/check-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: session.id, proofToken: token }),
    });
    const data = (await response.json()) as { message?: string };
    setOk(response.ok);
    setMessage(data.message ?? "Không điểm danh được.");
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      {initial.sessions.length > 1 ? (
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Chọn buổi học</span>
          <select className="rounded-md border border-line bg-white px-3 py-2" value={selected} onChange={(event) => setSelected(event.target.value)}>
            <option value="">Chọn một buổi</option>
            {initial.sessions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.classCode} · {item.subject}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {session && currentPhase ? (
        <article className="rounded-xl border border-line bg-card p-5">
          <p className="text-sm text-muted">{session.classCode} · {session.className}</p>
          <h2 className="mt-1 font-serif text-2xl">{session.subject}</h2>
          <p className="mt-2 text-sm">Phòng {session.roomName} · GV {session.teacherName}</p>
          <p className="mt-1 text-sm">Wi-Fi cần chọn: <strong>{session.ssidDisplay}</strong></p>
          <p className="mt-4 text-sm text-teal">
            {phaseLabel(currentPhase)} · giờ hệ thống {formatHm(now)}
          </p>
          <Button className="mt-5" type="button" onClick={checkIn} disabled={busy || !selected}>
            {busy ? "Đang xác minh mạng lớp..." : "Điểm danh"}
          </Button>
        </article>
      ) : (
        <Alert>Hãy chọn một buổi trước khi điểm danh.</Alert>
      )}
      {message ? <Alert kind={ok ? "ok" : "error"}>{message}</Alert> : null}
    </div>
  );
}
