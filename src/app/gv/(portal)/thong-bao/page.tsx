import { MarkRead } from "@/components/mark-read";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { listMyNotifications } from "@/lib/notify";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Thông báo" };

export default async function StaffNoticesPage() {
  const user = await requireUser(["TEACHER", "ADMIN"]);
  const rows = await listMyNotifications(getDb(), user.id);
  return (
    <>
      <MarkRead />
      <PageHeader title="Thông báo" lede="Lịch dạy mới, đổi giờ, hủy hoặc dời buổi." />
      {rows.length === 0 ? <p className="text-sm text-muted">Chưa có thông báo.</p> : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded-xl border border-line bg-card p-4">
              <p className="text-xs text-muted">{formatDateTime(row.createdAt)}</p>
              <h2 className="mt-1 font-medium">{row.title}</h2>
              <p className="mt-1 text-sm">{row.body}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
