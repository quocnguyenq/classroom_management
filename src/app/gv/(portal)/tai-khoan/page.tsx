import { UserManager } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { listLinks, listUsers } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";

export const metadata = { title: "Tài khoản" };

export default async function AccountsPage() {
  await requireUser(["ADMIN"]);
  const db = getDb();
  const [users, links, parents, students] = await Promise.all([
    listUsers(db),
    listLinks(db),
    listUsers(db, "PARENT"),
    listUsers(db, "STUDENT"),
  ]);
  return (
    <>
      <PageHeader title="Tài khoản" lede="Bốn vai: học viên, phụ huynh, giáo viên, admin. Liên kết phụ huynh với đúng học viên." />
      <UserManager
        users={users}
        links={links}
        parents={parents.map((item) => ({ id: item.id, label: item.fullName }))}
        students={students.map((item) => ({ id: item.id, label: `${item.fullName} · ${item.code}` }))}
      />
    </>
  );
}
