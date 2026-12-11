import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { listTeachingStudents } from "@/lib/schedule";

export const metadata = { title: "Học viên của tôi" };

export default async function MyStudentsPage() {
  const user = await requireUser(["TEACHER", "ADMIN"]);
  const rows = await listTeachingStudents(getDb(), user.role === "ADMIN" ? undefined : user.id);
  const classes = new Set(rows.map((row) => row.classCode));
  return (
    <>
      <PageHeader
        title={user.role === "ADMIN" ? "Học viên" : "Học viên của tôi"}
        lede={user.role === "ADMIN" ? "Học viên đang ghi danh trong các lớp đã có buổi học." : "Học viên đang học các lớp bạn được phân dạy. Tạo tài khoản và ghi danh do admin thực hiện."}
      />
      <p className="mb-4 text-sm text-muted">{rows.length} học viên · {classes.size} lớp</p>
      {rows.length === 0 ? <p className="text-sm text-muted">Chưa có học viên.</p> : (
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Học viên</th><th>Mã</th><th>Lớp</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.classId}-${row.studentId}`}>
                  <td>{row.studentName}</td>
                  <td>{row.studentCode}</td>
                  <td>{row.classCode}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
