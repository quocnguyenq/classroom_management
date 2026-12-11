"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Field, inputCls } from "@/components/ui";

async function send(url: string, method: string, body: unknown) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as { message?: string; secret?: string; redirect?: string };
  return { response, data };
}

export function LoginForm({ portal, nextPath }: { portal: "student" | "staff"; nextPath?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="mx-auto max-w-md space-y-4 rounded-xl border border-line bg-card p-6"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError(null);
        const form = new FormData(event.currentTarget);
        const { response, data } = await send("/api/auth/login", "POST", {
          email: form.get("email"),
          password: form.get("password"),
          portal,
          next: nextPath,
        });
        setPending(false);
        if (!response.ok || !data.redirect) {
          setError(data.message ?? "Không đăng nhập được.");
          return;
        }
        window.location.assign(data.redirect);
      }}
    >
      <Field label="Email">
        <input className={inputCls} name="email" type="email" autoComplete="username" required />
      </Field>
      <Field label="Mật khẩu">
        <input className={inputCls} name="password" type="password" autoComplete="current-password" required />
      </Field>
      {error ? <Alert kind="error">{error}</Alert> : null}
      <Button type="submit" disabled={pending}>{pending ? "Đang đăng nhập..." : "Đăng nhập"}</Button>
    </form>
  );
}

export function ContactForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const { response, data } = await send("/api/contact", "POST", {
          fullName: form.get("fullName"),
          email: form.get("email"),
          phone: form.get("phone"),
          message: form.get("message"),
        });
        if (!response.ok) {
          setError(data.message ?? "Không gửi được.");
          setMessage(null);
          return;
        }
        setError(null);
        setMessage("Đã gửi. Trung tâm sẽ liên hệ lại qua email bạn vừa nhập.");
        event.currentTarget.reset();
      }}
    >
      <Field label="Họ tên"><input className={inputCls} name="fullName" required /></Field>
      <Field label="Email"><input className={inputCls} name="email" type="email" required /></Field>
      <Field label="Điện thoại"><input className={inputCls} name="phone" /></Field>
      <Field label="Nội dung"><textarea className={inputCls} name="message" rows={4} required /></Field>
      {error ? <Alert kind="error">{error}</Alert> : null}
      {message ? <Alert kind="ok">{message}</Alert> : null}
      <Button type="submit">Gửi liên hệ</Button>
    </form>
  );
}

export function PasswordForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="max-w-md space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const { response, data } = await send("/api/auth/password", "POST", {
          current: form.get("current"),
          next: form.get("next"),
        });
        if (!response.ok) {
          setError(data.message ?? "Không đổi được mật khẩu.");
          setMessage(null);
          return;
        }
        setError(null);
        setMessage("Đã đổi mật khẩu.");
        event.currentTarget.reset();
      }}
    >
      <Field label="Mật khẩu hiện tại"><input className={inputCls} name="current" type="password" required /></Field>
      <Field label="Mật khẩu mới"><input className={inputCls} name="next" type="password" required /></Field>
      {error ? <Alert kind="error">{error}</Alert> : null}
      {message ? <Alert kind="ok">{message}</Alert> : null}
      <Button type="submit">Lưu mật khẩu</Button>
    </form>
  );
}

type Option = { id: string; label: string };

export function RoomManager({ rooms }: { rooms: { id: string; name: string; ssidDisplay: string; agentUrl: string; active: boolean; simulated: boolean }[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {error ? <Alert kind="error">{error}</Alert> : null}
      {secret ? <Alert kind="ok">Bí mật chỉ hiện lần này. Hãy lưu vào máy Room Agent: {secret}</Alert> : null}
      <form
        className="grid gap-3 rounded-xl border border-line bg-card p-4 md:grid-cols-2"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const { response, data } = await send("/api/rooms", "POST", Object.fromEntries(form.entries()));
          if (!response.ok) {
            setError(data.message ?? "Không lưu phòng.");
            return;
          }
          setError(null);
          setSecret(data.secret ?? null);
          event.currentTarget.reset();
          router.refresh();
        }}
      >
        <Field label="Tên phòng"><input className={inputCls} name="name" required /></Field>
        <Field label="Tên Wi-Fi hiển thị"><input className={inputCls} name="ssidDisplay" required /></Field>
        <Field label="URL Room Agent"><input className={inputCls} name="agentUrl" placeholder="/api/dev/room-proof hoặc https://..." required /></Field>
        <Field label="Bí mật HMAC"><input className={inputCls} name="secret" required /></Field>
        <div className="md:col-span-2"><Button type="submit">Lưu phòng</Button></div>
      </form>
      <div className="overflow-x-auto">
        <table className="data">
          <thead>
            <tr><th>Phòng</th><th>Wi-Fi</th><th>Agent</th><th>Trạng thái</th><th></th></tr>
          </thead>
          <tbody>
            {rooms.map((room) => (
              <tr key={room.id}>
                <td>{room.name}</td>
                <td>{room.ssidDisplay}</td>
                <td className="max-w-xs break-all text-xs">{room.agentUrl}</td>
                <td>{room.active ? "Đang dùng" : "Ngừng"}</td>
                <td className="space-y-2">
                  <form
                    className="space-y-2"
                    onSubmit={async (event) => {
                      event.preventDefault();
                      const form = new FormData(event.currentTarget);
                      const { response, data } = await send(`/api/rooms/${room.id}`, "PATCH", {
                        name: form.get("name"),
                        ssidDisplay: form.get("ssidDisplay"),
                        agentUrl: form.get("agentUrl"),
                        active: form.get("active") === "true",
                      });
                      if (!response.ok) {
                        setError(data.message ?? "Không cập nhật phòng.");
                        return;
                      }
                      setError(null);
                      router.refresh();
                    }}
                  >
                    <input className={inputCls} name="name" defaultValue={room.name} />
                    <input className={inputCls} name="ssidDisplay" defaultValue={room.ssidDisplay} />
                    <input className={inputCls} name="agentUrl" defaultValue={room.agentUrl} />
                    <select className={inputCls} name="active" defaultValue={room.active ? "true" : "false"}>
                      <option value="true">Đang dùng</option>
                      <option value="false">Ngừng</option>
                    </select>
                    <Button type="submit" variant="ghost">Cập nhật</Button>
                  </form>
                  <button
                    type="button"
                    className="text-sm text-teal"
                    onClick={async () => {
                      const { response, data } = await send(`/api/rooms/${room.id}/secret`, "POST", {});
                      if (!response.ok) {
                        setError(data.message ?? "Không đổi được bí mật.");
                        return;
                      }
                      setSecret(data.secret ?? null);
                      setError(null);
                    }}
                  >
                    Đổi bí mật
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClassManager({
  classes,
  students,
  rosters,
}: {
  classes: { id: string; code: string; name: string; subject: string; students: number }[];
  students: Option[];
  rosters: { classId: string; studentId: string; studentName: string; studentCode: string; active: boolean }[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      {error ? <Alert kind="error">{error}</Alert> : null}
      <form
        className="grid gap-3 rounded-xl border border-line bg-card p-4 md:grid-cols-3"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const { response, data } = await send("/api/classes", "POST", Object.fromEntries(form.entries()));
          if (!response.ok) {
            setError(data.message ?? "Không tạo được lớp.");
            return;
          }
          setError(null);
          event.currentTarget.reset();
          router.refresh();
        }}
      >
        <Field label="Mã lớp"><input className={inputCls} name="code" required /></Field>
        <Field label="Tên lớp"><input className={inputCls} name="name" required /></Field>
        <Field label="Môn"><input className={inputCls} name="subject" required /></Field>
        <div className="md:col-span-3"><Button type="submit">Tạo lớp</Button></div>
      </form>
      {classes.map((klass) => (
        <section key={klass.id} className="rounded-xl border border-line bg-card p-4">
          <h2 className="font-serif text-xl">{klass.code} · {klass.name}</h2>
          <p className="text-sm text-muted">{klass.subject} · {klass.students} học viên đang học</p>
          <ul className="mt-3 space-y-1 text-sm">
            {rosters.filter((row) => row.classId === klass.id && row.active).map((row) => (
              <li key={row.studentId} className="flex items-center justify-between gap-3">
                <span>{row.studentName} · {row.studentCode}</span>
                <button
                  type="button"
                  className="text-teal"
                  onClick={async () => {
                    const { response, data } = await send(`/api/classes/${klass.id}/enrollments`, "DELETE", { studentId: row.studentId });
                    if (!response.ok) setError(data.message ?? "Không rút được ghi danh.");
                    else router.refresh();
                  }}
                >
                  Rút ghi danh
                </button>
              </li>
            ))}
          </ul>
          <form
            className="mt-3 flex flex-wrap items-end gap-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const { response, data } = await send(`/api/classes/${klass.id}/enrollments`, "POST", { studentId: form.get("studentId") });
              if (!response.ok) setError(data.message ?? "Không ghi danh được.");
              else {
                setError(null);
                router.refresh();
              }
            }}
          >
            <select className={inputCls} name="studentId" required>
              <option value="">Chọn học viên</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>{student.label}</option>
              ))}
            </select>
            <Button type="submit" variant="ghost">Ghi danh</Button>
          </form>
        </section>
      ))}
    </div>
  );
}

export function SessionManager({
  classes,
  rooms,
  teachers,
  sessions,
}: {
  classes: Option[];
  rooms: Option[];
  teachers: Option[];
  sessions: {
    id: string;
    classCode: string;
    subject: string;
    teacherName: string;
    roomName: string;
    when: string;
    label: string;
    classId: string;
    roomId: string;
    teacherId: string;
    startLocal: string;
    endLocal: string;
    status: string;
  }[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <Alert>Buổi dùng điểm danh phải dài ít nhất 60 phút. Giờ nhập theo giờ Việt Nam. Để thử điểm danh, tạo buổi bắt đầu trong 15 phút tới.</Alert>
      {error ? <Alert kind="error">{error}</Alert> : null}
      <form
        className="grid gap-3 rounded-xl border border-line bg-card p-4 md:grid-cols-2"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const { response, data } = await send("/api/sessions", "POST", Object.fromEntries(form.entries()));
          if (!response.ok) {
            setError(data.message ?? "Không tạo được buổi.");
            return;
          }
          setError(null);
          event.currentTarget.reset();
          router.refresh();
        }}
      >
        <Field label="Lớp">
          <select className={inputCls} name="classId" required><option value="">Chọn lớp</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
        </Field>
        <Field label="Giáo viên">
          <select className={inputCls} name="teacherId" required><option value="">Chọn giáo viên</option>{teachers.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
        </Field>
        <Field label="Phòng">
          <select className={inputCls} name="roomId" required><option value="">Chọn phòng</option>{rooms.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
        </Field>
        <Field label="Bắt đầu"><input className={inputCls} name="startLocal" type="datetime-local" required /></Field>
        <Field label="Kết thúc"><input className={inputCls} name="endLocal" type="datetime-local" required /></Field>
        <div className="md:col-span-2"><Button type="submit">Tạo buổi học</Button></div>
      </form>
      <div className="overflow-x-auto">
        <table className="data">
          <thead><tr><th>Lớp</th><th>Thời gian</th><th>Giáo viên</th><th>Phòng</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session.id}>
                <td>{session.classCode} · {session.subject}</td>
                <td>{session.when}</td>
                <td>{session.teacherName}</td>
                <td>{session.roomName}</td>
                <td>{session.label}</td>
                <td>
                  <details>
                    <summary className="cursor-pointer text-teal">Sửa</summary>
                    <form
                      className="mt-2 space-y-2"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const form = new FormData(event.currentTarget);
                        const { response, data } = await send(`/api/sessions/${session.id}`, "PATCH", Object.fromEntries(form.entries()));
                        if (!response.ok) setError(data.message ?? "Không sửa được buổi.");
                        else {
                          setError(null);
                          router.refresh();
                        }
                      }}
                    >
                      <select className={inputCls} name="teacherId" defaultValue={session.teacherId}>{teachers.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
                      <select className={inputCls} name="roomId" defaultValue={session.roomId}>{rooms.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
                      <input className={inputCls} name="startLocal" type="datetime-local" defaultValue={session.startLocal} />
                      <input className={inputCls} name="endLocal" type="datetime-local" defaultValue={session.endLocal} />
                      <select className={inputCls} name="status" defaultValue={session.status}>
                        <option value="SCHEDULED">Đã lên lịch</option>
                        <option value="DONE">Hoàn tất</option>
                        <option value="CANCELLED">Hủy</option>
                        <option value="RESCHEDULED">Đã dời lịch</option>
                      </select>
                      <Button type="submit" variant="ghost">Lưu buổi</Button>
                    </form>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function UserManager({
  users,
  links,
  parents,
  students,
  fixedRole,
}: {
  users: { id: string; fullName: string; email: string; code: string; role: string; active: boolean }[];
  links: { parentId: string; studentId: string; parentName: string; studentName: string; studentCode: string }[];
  parents: Option[];
  students: Option[];
  fixedRole?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      {error ? <Alert kind="error">{error}</Alert> : null}
      <form
        className="grid gap-3 rounded-xl border border-line bg-card p-4 md:grid-cols-2"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const { response, data } = await send("/api/users", "POST", Object.fromEntries(form.entries()));
          if (!response.ok) {
            setError(data.message ?? "Không tạo được tài khoản.");
            return;
          }
          setError(null);
          event.currentTarget.reset();
          router.refresh();
        }}
      >
        <Field label="Họ tên"><input className={inputCls} name="fullName" required /></Field>
        <Field label="Email"><input className={inputCls} name="email" type="email" required /></Field>
        <Field label="Mã"><input className={inputCls} name="code" required /></Field>
        <Field label="Mật khẩu tạm"><input className={inputCls} name="password" type="text" required /></Field>
        {fixedRole ? <input type="hidden" name="role" value={fixedRole} /> : (
          <Field label="Vai trò">
            <select className={inputCls} name="role">
              <option value="STUDENT">Học viên</option>
              <option value="PARENT">Phụ huynh</option>
              <option value="TEACHER">Giáo viên</option>
              <option value="ADMIN">Admin</option>
            </select>
          </Field>
        )}
        <div className="md:col-span-2"><Button type="submit">Tạo tài khoản</Button></div>
      </form>
      <div className="overflow-x-auto">
        <table className="data">
          <thead><tr><th>Tên</th><th>Email</th><th>Mã</th><th>Vai</th><th></th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.fullName}</td>
                <td>{user.email}</td>
                <td>{user.code}</td>
                <td>{user.role}{user.active ? "" : " · khóa"}</td>
                <td>
                  <form
                    className="space-y-2"
                    onSubmit={async (event) => {
                      event.preventDefault();
                      const form = new FormData(event.currentTarget);
                      const { response, data } = await send(`/api/users/${user.id}`, "PATCH", {
                        fullName: form.get("fullName"),
                        code: form.get("code"),
                        role: form.get("role"),
                        active: form.get("active") === "true",
                        password: form.get("password") || undefined,
                      });
                      if (!response.ok) setError(data.message ?? "Không cập nhật được.");
                      else {
                        setError(null);
                        router.refresh();
                      }
                    }}
                  >
                    <input className={inputCls} name="fullName" defaultValue={user.fullName} />
                    <input className={inputCls} name="code" defaultValue={user.code} />
                    {fixedRole ? <input type="hidden" name="role" value={user.role} /> : (
                      <select className={inputCls} name="role" defaultValue={user.role}>
                        <option value="STUDENT">Học viên</option>
                        <option value="PARENT">Phụ huynh</option>
                        <option value="TEACHER">Giáo viên</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    )}
                    <select className={inputCls} name="active" defaultValue={user.active ? "true" : "false"}>
                      <option value="true">Đang hoạt động</option>
                      <option value="false">Khóa</option>
                    </select>
                    <input className={inputCls} name="password" placeholder="Mật khẩu mới, bỏ trống nếu giữ" />
                    <Button type="submit" variant="ghost">Lưu</Button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {fixedRole ? null : (
        <section className="rounded-xl border border-line bg-card p-4">
          <h2 className="font-serif text-xl">Liên kết phụ huynh</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {links.map((link) => (
              <li key={`${link.parentId}-${link.studentId}`} className="flex justify-between gap-3">
                <span>{link.parentName} → {link.studentName} ({link.studentCode})</span>
                <button
                  type="button"
                  className="text-teal"
                  onClick={async () => {
                    const { response, data } = await send("/api/users/links", "DELETE", { parentId: link.parentId, studentId: link.studentId });
                    if (!response.ok) setError(data.message ?? "Không gỡ được liên kết.");
                    else router.refresh();
                  }}
                >
                  Gỡ
                </button>
              </li>
            ))}
          </ul>
          <form
            className="mt-3 flex flex-wrap gap-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const { response, data } = await send("/api/users/links", "POST", Object.fromEntries(form.entries()));
              if (!response.ok) setError(data.message ?? "Không liên kết được.");
              else {
                setError(null);
                router.refresh();
              }
            }}
          >
            <select className={inputCls} name="parentId" required>
              <option value="">Phụ huynh</option>
              {parents.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            <select className={inputCls} name="studentId" required>
              <option value="">Học viên</option>
              {students.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            <Button type="submit" variant="ghost">Liên kết</Button>
          </form>
        </section>
      )}
    </div>
  );
}
