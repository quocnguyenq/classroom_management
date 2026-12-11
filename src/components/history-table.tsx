import { Alert } from "@/components/ui";
import { ATTENDANCE_LEGEND, WeekCalendar, toneForAttendance, type CalendarEvent } from "@/components/week-calendar";
import { inWeek, spanFromIso, vnMinutes, weekRange } from "@/lib/week";

export function HistoryTable({
  rate,
  total,
  rows,
  tuan,
  hrefForWeek,
}: {
  rate: number | null;
  total: number;
  tuan?: string;
  hrefForWeek: (monday: string) => string;
  rows: {
    sessionId: string;
    subject: string;
    classCode: string;
    className?: string;
    roomName: string;
    teacherName: string;
    startAt: string;
    endAt: string;
    status: string | null;
    statusLabel: string;
    checkedInAt: string | null;
    reason: string | null;
  }[];
}) {
  const now = new Date();
  const week = weekRange(tuan, now);
  const events: CalendarEvent[] = [];
  for (const row of rows) {
    const span = spanFromIso(row.startAt, row.endAt);
    if (!inWeek(span.day, week.start, week.end)) continue;
    const extra = [row.roomName, row.teacherName, row.checkedInAt ? `điểm danh ${row.checkedInAt}` : null, row.reason].filter(Boolean);
    events.push({
      id: row.sessionId,
      ...span,
      title: `${row.classCode} · ${row.className || row.subject}`,
      detail: `${row.statusLabel} · ${extra.join(" · ")}`,
      tone: toneForAttendance(row.status),
    });
  }
  return (
    <div className="space-y-4">
      <Alert>
        {rate == null ? "Chưa có buổi đã kết thúc để tính tỷ lệ." : `Tỷ lệ tham gia ${rate.toFixed(1)}% trên ${total} buổi đã kết thúc.`}
      </Alert>
      <WeekCalendar
        start={week.start}
        days={week.days}
        today={week.today}
        nowMin={vnMinutes(now)}
        events={events}
        legend={ATTENDANCE_LEGEND}
        hrefForWeek={hrefForWeek}
      />
    </div>
  );
}
