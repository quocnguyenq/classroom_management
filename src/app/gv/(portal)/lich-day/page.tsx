import { PageHeader } from "@/components/ui";
import { SESSION_LEGEND, WeekCalendar, sessionEvent } from "@/components/week-calendar";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { listSessions } from "@/lib/schedule";
import { vnMinutes, weekHref, weekRange } from "@/lib/week";

export const metadata = { title: "Lịch dạy" };

export default async function TeachingPage({ searchParams }: { searchParams: Promise<{ tuan?: string }> }) {
  const user = await requireUser(["TEACHER", "ADMIN"]);
  const { tuan } = await searchParams;
  const now = new Date();
  const week = weekRange(tuan, now);
  const sessions = await listSessions(getDb(), {
    from: week.start,
    to: week.end,
    teacherId: user.role === "ADMIN" ? undefined : user.id,
  });
  return (
    <>
      <PageHeader title="Lịch dạy" lede="Xem theo tuần, giờ Việt Nam. Bấm một buổi để mở sổ điểm danh." />
      <WeekCalendar
        start={week.start}
        days={week.days}
        today={week.today}
        nowMin={vnMinutes(now)}
        events={sessions.map((session) => sessionEvent(session, `/gv/diem-danh/${session.id}`))}
        legend={SESSION_LEGEND}
        hrefForWeek={(monday) => weekHref("/gv/lich-day", monday)}
      />
    </>
  );
}
