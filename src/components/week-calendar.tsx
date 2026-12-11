import Link from "next/link";
import { toVnIso } from "@/lib/time";
import { addVnDays, dayHeading, mondayOf, spanFromIso, weekTitle } from "@/lib/week";

export type CalendarTone = "present" | "late" | "absent" | "pending" | "scheduled" | "live" | "done" | "cancelled" | "moved";

export type CalendarEvent = {
  id: string;
  day: string;
  startMin: number;
  endMin: number;
  timeLabel: string;
  title: string;
  detail: string;
  tone: CalendarTone;
  href?: string;
};

const TONE: Record<CalendarTone, { label: string; chip: string; swatch: string }> = {
  present: { label: "Có mặt", chip: "border-emerald-700 bg-emerald-100 text-emerald-950", swatch: "bg-emerald-600" },
  late: { label: "Đi trễ", chip: "border-amber-700 bg-amber-100 text-amber-950", swatch: "bg-amber-500" },
  absent: { label: "Vắng", chip: "border-rose-700 bg-rose-100 text-rose-950", swatch: "bg-rose-600" },
  pending: { label: "Chờ điểm danh", chip: "border-stone-500 bg-stone-100 text-stone-800", swatch: "bg-stone-400" },
  scheduled: { label: "Đã lên lịch", chip: "border-[#142c4c] bg-[#fff8e8] text-[#142c4c]", swatch: "bg-[#f8b115]" },
  live: { label: "Đang diễn ra", chip: "border-[#f8b115] bg-[#142c4c] text-white ring-1 ring-[#f8b115]", swatch: "bg-[#142c4c]" },
  done: { label: "Đã học", chip: "border-[#d7deea] bg-[#f4f6fa] text-[#142c4c]", swatch: "bg-[#8ea0b8]" },
  cancelled: { label: "Hủy", chip: "border-stone-300 bg-stone-100 text-[#5e564c] line-through", swatch: "bg-stone-300" },
  moved: { label: "Đã dời lịch", chip: "border-dashed border-stone-400 bg-stone-50 text-[#5e564c]", swatch: "bg-stone-400" },
};

export function toneForAttendance(status: string | null | undefined): CalendarTone {
  if (status === "PRESENT") return "present";
  if (status === "LATE") return "late";
  if (status === "ABSENT") return "absent";
  return "pending";
}

export function toneForSessionLabel(label: string): CalendarTone {
  if (label === "Hủy") return "cancelled";
  if (label === "Đã dời lịch") return "moved";
  if (label === "Đang diễn ra") return "live";
  if (label === "Hoàn tất" || label === "Đã qua giờ") return "done";
  return "scheduled";
}

export const SESSION_LEGEND: CalendarTone[] = ["scheduled", "live", "done", "cancelled", "moved"];
export const ATTENDANCE_LEGEND: CalendarTone[] = ["present", "late", "absent", "pending"];

export function sessionEvent(
  session: {
    id: string;
    startAt: Date | string;
    endAt: Date | string;
    classCode: string;
    subject: string;
    className?: string;
    roomName: string;
    teacherName: string;
    label: string;
  },
  href?: string,
): CalendarEvent {
  const startIso = typeof session.startAt === "string" ? session.startAt : toVnIso(session.startAt);
  const endIso = typeof session.endAt === "string" ? session.endAt : toVnIso(session.endAt);
  return {
    id: session.id,
    ...spanFromIso(startIso, endIso),
    title: `${session.classCode} · ${session.className || session.subject}`,
    detail: `${session.roomName} · ${session.teacherName} · ${session.label}`,
    tone: toneForSessionLabel(session.label),
    href,
  };
}

const HOUR_PX = 56;

function place(events: CalendarEvent[]) {
  const sorted = [...events].sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);
  const laneEnds: number[] = [];
  const placed = sorted.map((event) => {
    let lane = laneEnds.findIndex((end) => end <= event.startMin);
    if (lane < 0) {
      lane = laneEnds.length;
      laneEnds.push(event.endMin);
    } else {
      laneEnds[lane] = event.endMin;
    }
    return { event, lane };
  });
  const lanes = Math.max(1, laneEnds.length);
  return placed.map((item) => ({ ...item, lanes }));
}

export function WeekCalendar({
  start,
  days,
  today,
  nowMin,
  events,
  legend,
  hrefForWeek,
}: {
  start: string;
  days: string[];
  today: string;
  nowMin: number | null;
  events: CalendarEvent[];
  legend: CalendarTone[];
  hrefForWeek: (monday: string) => string;
}) {
  let startHour = 7;
  let endHour = 22;
  for (const event of events) {
    startHour = Math.min(startHour, Math.floor(event.startMin / 60));
    endHour = Math.max(endHour, Math.ceil(event.endMin / 60));
  }
  startHour = Math.max(0, startHour);
  endHour = Math.min(24, Math.max(endHour, startHour + 1));
  const height = (endHour - startHour) * HOUR_PX;
  const hours = Array.from({ length: endHour - startHour }, (_, index) => startHour + index);
  const showNow = nowMin != null && days.includes(today) && nowMin >= startHour * 60 && nowMin <= endHour * 60;
  const byDay = new Map(days.map((day) => [day, events.filter((event) => event.day === day)]));

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={hrefForWeek(addVnDays(start, -7))} className="rounded-md border border-line bg-card px-3 py-1.5 text-sm hover:border-teal">
            Tuần trước
          </Link>
          <Link href={hrefForWeek(mondayOf(today))} className="rounded-md border border-line bg-card px-3 py-1.5 text-sm hover:border-teal">
            Tuần này
          </Link>
          <Link href={hrefForWeek(addVnDays(start, 7))} className="rounded-md border border-line bg-card px-3 py-1.5 text-sm hover:border-teal">
            Tuần sau
          </Link>
        </div>
        <h2 className="font-serif text-xl">{weekTitle(start, days[6])}</h2>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chú giải màu">
        {legend.map((tone) => (
          <li key={tone} className="flex items-center gap-1.5">
            <span className={`inline-block h-2.5 w-2.5 rounded-sm ${TONE[tone].swatch}`} />
            {TONE[tone].label}
          </li>
        ))}
      </ul>
      <div className="overflow-x-auto rounded-xl border border-line bg-card">
        <div className="min-w-[920px]">
          <div className="grid border-b border-line" style={{ gridTemplateColumns: "3.25rem repeat(7, minmax(0, 1fr))" }}>
            <div />
            {days.map((day, index) => (
              <div
                key={day}
                className={`border-l border-line px-2 py-2 text-center text-xs font-bold ${day === today ? "bg-[#fff8e8] text-[#142c4c]" : "text-muted"}`}
              >
                {dayHeading(day, index)}
              </div>
            ))}
          </div>
          <div className="relative" style={{ height }}>
          <div className="grid h-full" style={{ gridTemplateColumns: "3.25rem repeat(7, minmax(0, 1fr))" }}>
            <div className="relative">
              {hours.map((hour) => (
                <span
                  key={hour}
                  className="absolute right-1 text-[10px] text-muted"
                  style={{ top: hour === startHour ? 2 : (hour - startHour) * HOUR_PX - 6 }}
                >
                  {String(hour).padStart(2, "0")}:00
                </span>
              ))}
            </div>
            {days.map((day) => (
              <div key={day} className={`relative border-l border-line ${day === today ? "bg-[#fffdf6]" : ""}`}>
                {hours.map((hour) => (
                  <div
                    key={hour}
                    className="absolute inset-x-0 border-t border-line/80"
                    style={{ top: (hour - startHour) * HOUR_PX }}
                  />
                ))}
                {place(byDay.get(day) ?? []).map(({ event, lane, lanes }) => {
                  const top = ((event.startMin - startHour * 60) / 60) * HOUR_PX;
                  const blockHeight = Math.max(32, ((event.endMin - event.startMin) / 60) * HOUR_PX - 2);
                  const body = (
                    <>
                      <p className="font-semibold">{event.timeLabel}</p>
                      <p className="truncate">{event.title}</p>
                      {blockHeight > 48 ? <p className="truncate opacity-80">{event.detail}</p> : null}
                    </>
                  );
                  const className = `absolute overflow-hidden rounded-md border-l-4 px-1.5 py-1 text-[11px] leading-tight transition duration-200 hover:z-20 hover:scale-[1.03] ${TONE[event.tone].chip}`;
                  const style = {
                    top,
                    height: blockHeight,
                    left: `calc(${lane} * (100% / ${lanes}) + 2px)`,
                    width: `calc(100% / ${lanes} - 4px)`,
                  };
                  const label = `${event.timeLabel}. ${event.title}. ${event.detail}`;
                  return event.href ? (
                    <Link key={event.id} href={event.href} title={label} className={`${className} hover:brightness-95`} style={style}>
                      {body}
                    </Link>
                  ) : (
                    <article key={event.id} title={label} className={className} style={style}>
                      {body}
                    </article>
                  );
                })}
              </div>
            ))}
          </div>
            {showNow ? (
              <div
                className="pointer-events-none absolute z-10 h-0.5 bg-rose-600"
                style={{ left: "3.25rem", right: 0, top: ((nowMin - startHour * 60) / 60) * HOUR_PX }}
              />
            ) : null}
          </div>
          {events.length === 0 ? <p className="border-t border-line px-4 py-3 text-sm text-muted">Không có buổi trong tuần này.</p> : null}
        </div>
      </div>
    </section>
  );
}
