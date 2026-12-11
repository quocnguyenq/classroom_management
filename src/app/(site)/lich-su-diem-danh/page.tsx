import { HistoryTable } from "@/components/history-table";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getMyAttendance } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";
import { weekHref } from "@/lib/week";

export const metadata = { title: "Lịch sử điểm danh" };

export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ tuan?: string }> }) {
  const user = await requireUser(["STUDENT"]);
  const { tuan } = await searchParams;
  const history = await getMyAttendance(getDb(), user.id);
  return (
    <>
      <PageHeader title="Lịch sử điểm danh" lede="Xem theo tuần. Có mặt và đi trễ đều tính là tham gia. Buổi hủy hoặc đã dời không vào tỷ lệ." />
      <HistoryTable
        rate={history.rate}
        total={history.total}
        rows={history.rows}
        tuan={tuan}
        hrefForWeek={(monday) => weekHref("/lich-su-diem-danh", monday)}
      />
    </>
  );
}
