import { PageHeader } from "@/components/ui";
import { SESSION_LEGEND, WeekCalendar, sessionEvent } from "@/components/week-calendar";
import { requireUser } from "@/lib/auth";
import { scheduleForStudent } from "@/lib/attendance";
import { listChildren } from "@/lib/accounts";
import { getDb } from "@/lib/db/client";
import { inWeek, vnMinutes, weekHref, weekRange } from "@/lib/week";
import Link from "next/link";

export const metadata = { title: "Lịch học" };

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ con?: string; tuan?: string }> }) {
  const user = await requireUser(["STUDENT", "PARENT"]);
  const db = getDb();
  const { con, tuan } = await searchParams;
  let studentId = user.id;
  let children: { id: string; fullName: string }[] = [];
  if (user.role === "PARENT") {
    children = await listChildren(db, user.id);
    studentId = children.find((child) => child.id === con)?.id ?? children[0]?.id ?? "";
  }
  const now = new Date();
  const week = weekRange(tuan, now);
  const rows = studentId ? await scheduleForStudent(db, studentId) : [];
  const events = rows.flatMap((row) => {
    const event = sessionEvent(row);
    return inWeek(event.day, week.start, week.end) ? [event] : [];
  });
  const extra = user.role === "PARENT" && studentId ? { con: studentId } : undefined;
  return (
    <>
      <PageHeader title={user.role === "PARENT" ? "Lịch học của con" : "Lịch học"} lede="Xem theo tuần, giờ Việt Nam. Màu phân biệt buổi sắp học, đang học, đã học, hủy hoặc đã dời." />
      {children.length > 1 ? (
        <nav className="mb-4 flex gap-3 text-sm" aria-label="Chọn con">
          {children.map((child) => (
            <Link key={child.id} href={weekHref("/lich-hoc", week.start, { con: child.id })} className={child.id === studentId ? "font-semibold text-teal" : ""}>{child.fullName}</Link>
          ))}
        </nav>
      ) : null}
      <WeekCalendar
        start={week.start}
        days={week.days}
        today={week.today}
        nowMin={vnMinutes(now)}
        events={events}
        legend={SESSION_LEGEND}
        hrefForWeek={(monday) => weekHref("/lich-hoc", monday, extra)}
      />
    </>
  );
}
