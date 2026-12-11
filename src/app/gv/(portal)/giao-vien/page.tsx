import { UserManager } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { listUsers } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";

export const metadata = { title: "Giáo viên" };

export default async function TeachersPage() {
  await requireUser(["ADMIN"]);
  const teachers = await listUsers(getDb(), "TEACHER");
  return (
    <>
      <PageHeader title="Giáo viên" lede="Tài khoản được phân vào buổi học. Trùng giờ dạy sẽ bị từ chối khi xếp lịch." />
      <UserManager users={teachers} links={[]} parents={[]} students={[]} fixedRole="TEACHER" />
    </>
  );
}
