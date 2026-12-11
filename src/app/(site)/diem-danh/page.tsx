import { CheckInPanel } from "@/components/check-in-panel";
import { PageHeader } from "@/components/ui";
import { ATTENDANCE_LEGEND, SESSION_LEGEND, WeekCalendar, sessionEvent, toneForAttendance } from "@/components/week-calendar";
import { requireUser } from "@/lib/auth";
import { getMyAttendance, listOpenSessions, scheduleForStudent } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";
import { inWeek, vnMinutes, weekHref, weekRange } from "@/lib/week";

export const metadata = { title: "Điểm danh" };

export default async function CheckInPage({ searchParams }: { searchParams: Promise<{ tuan?: string }> }) {
  const user = await requireUser(["STUDENT"]);
  const { tuan } = await searchParams;
  const db = getDb();
  const now = new Date();
  const week = weekRange(tuan, now);
  const [initial, schedule, history] = await Promise.all([
    listOpenSessions(db, user.id),
    scheduleForStudent(db, user.id),
    getMyAttendance(db, user.id),
  ]);
  const marks = new Map(history.rows.map((row) => [row.sessionId, row]));
  const events = schedule.flatMap((row) => {
    const event = sessionEvent(row);
    if (!inWeek(event.day, week.start, week.end)) return [];
    const mark = marks.get(row.id);
    if (mark && row.status !== "CANCELLED" && row.status !== "RESCHEDULED") {
      event.tone = toneForAttendance(mark.status);
      event.detail = `${mark.statusLabel} · ${row.roomName} · ${row.teacherName}`;
    }
    return [event];
  });
  return (
    <>
      <PageHeader title="Điểm danh" lede="Nối Wi-Fi của phòng rồi bấm một lần. Lịch tuần bên dưới tô theo trạng thái điểm danh." />
      <CheckInPanel initial={initial} />
      <div className="mt-8">
        <WeekCalendar
          start={week.start}
          days={week.days}
          today={week.today}
          nowMin={vnMinutes(now)}
          events={events}
          legend={[...ATTENDANCE_LEGEND, ...SESSION_LEGEND.filter((tone) => tone === "cancelled" || tone === "moved")]}
          hrefForWeek={(monday) => weekHref("/diem-danh", monday)}
        />
      </div>
    </>
  );
}
