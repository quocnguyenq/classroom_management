import { ClassManager } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { listUsers } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { listClasses, listClassRosters } from "@/lib/schedule";

export const metadata = { title: "Lớp học" };

export default async function ClassesPage() {
  await requireUser(["ADMIN"]);
  const db = getDb();
  const [classRows, students, rosters] = await Promise.all([listClasses(db), listUsers(db, "STUDENT"), listClassRosters(db)]);
  return (
    <>
      <PageHeader title="Lớp học" lede="Tạo lớp và ghi danh học viên. Rút ghi danh trước giờ tan thì buổi đó không bị ghi vắng." />
      <ClassManager
        classes={classRows}
        students={students.filter((student) => student.active).map((student) => ({ id: student.id, label: `${student.fullName} · ${student.code}` }))}
        rosters={rosters}
      />
    </>
  );
}
