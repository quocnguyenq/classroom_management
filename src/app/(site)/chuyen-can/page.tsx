import { HistoryTable } from "@/components/history-table";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getParentAttendance } from "@/lib/attendance";
import { listChildren } from "@/lib/accounts";
import { getDb } from "@/lib/db/client";
import { weekHref, weekRange } from "@/lib/week";
import Link from "next/link";

export const metadata = { title: "Chuyên cần" };

export default async function ParentAttendancePage({ searchParams }: { searchParams: Promise<{ con?: string; tuan?: string }> }) {
  const user = await requireUser(["PARENT"]);
  const { con, tuan } = await searchParams;
  const db = getDb();
  const children = await listChildren(db, user.id);
  const selected = children.find((child) => child.id === con) ?? children[0];
  const history = selected ? await getParentAttendance(db, user.id, selected.id) : null;
  const week = weekRange(tuan);
  return (
    <>
      <PageHeader title="Chuyên cần" lede="Xem theo tuần. Tài khoản phụ huynh không có nút điểm danh." />
      {children.length === 0 ? <p className="text-sm text-muted">Chưa có học viên được liên kết với tài khoản này.</p> : null}
      {children.length > 1 ? (
        <nav className="mb-4 flex flex-wrap gap-3 text-sm" aria-label="Chọn con">
          {children.map((child) => (
            <Link key={child.id} href={weekHref("/chuyen-can", week.start, { con: child.id })} className={child.id === selected?.id ? "font-semibold text-teal" : ""}>
              {child.fullName}
            </Link>
          ))}
        </nav>
      ) : null}
      {history ? (
        <>
          <p className="mb-4 text-sm">{history.student?.fullName} · {history.student?.code}</p>
          <HistoryTable
            rate={history.rate}
            total={history.total}
            rows={history.rows}
            tuan={tuan}
            hrefForWeek={(monday) => weekHref("/chuyen-can", monday, selected ? { con: selected.id } : undefined)}
          />
        </>
      ) : null}
    </>
  );
}
