import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { listAllNotifications } from "@/lib/notify";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Lịch sử thông báo" };

export default async function NoticeLogPage() {
  await requireUser(["ADMIN"]);
  const rows = await listAllNotifications(getDb());
  return (
    <>
      <PageHeader title="Lịch sử thông báo" lede="Các thông báo trong app đã gửi cho học viên và giáo viên." />
      {rows.length === 0 ? <p className="text-sm text-muted">Chưa gửi thông báo.</p> : (
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Lúc</th><th>Người nhận</th><th>Tiêu đề</th><th>Nội dung</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{formatDateTime(row.createdAt)}</td>
                  <td>{row.recipientName} · {row.recipientCode}</td>
                  <td>{row.title}</td>
                  <td>{row.body}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
