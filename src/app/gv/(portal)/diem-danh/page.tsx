import { ClassFilter } from "@/components/class-filter";
import { PageHeader } from "@/components/ui";
import { SESSION_LEGEND, WeekCalendar, sessionEvent } from "@/components/week-calendar";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { classes } from "@/lib/db/schema";
import { listSessions } from "@/lib/schedule";
import { vnMinutes, weekHref, weekRange } from "@/lib/week";
import { asc } from "drizzle-orm";

export const metadata = { title: "Điểm danh" };

export default async function StaffAttendancePage({ searchParams }: { searchParams: Promise<{ tuan?: string; lop?: string }> }) {
  const user = await requireUser(["TEACHER", "ADMIN"]);
  const query = await searchParams;
  const now = new Date();
  const week = weekRange(query.tuan, now);
  const db = getDb();
  const classRows = await db.select().from(classes).orderBy(asc(classes.code));
  const sessions = await listSessions(db, {
    from: week.start,
    to: week.end,
    classId: query.lop || undefined,
    teacherId: user.role === "ADMIN" ? undefined : user.id,
  });
  return (
    <>
      <PageHeader title="Điểm danh theo buổi" lede="Chọn tuần và lớp, rồi bấm buổi trên lịch để mở sổ." />
      <form className="mb-4 flex flex-wrap gap-2" method="get">
        <input type="hidden" name="tuan" value={week.start} />
        <ClassFilter
          value={query.lop ?? ""}
          classes={classRows.map((klass) => ({ id: klass.id, code: klass.code, name: klass.name }))}
        />
        <button className="rounded-lg bg-[#f8b115] px-4 py-2 text-sm font-bold text-[#142c4c]" type="submit">Lọc</button>
      </form>
      <WeekCalendar
        start={week.start}
        days={week.days}
        today={week.today}
        nowMin={vnMinutes(now)}
        events={sessions.map((session) => sessionEvent(session, `/gv/diem-danh/${session.id}`))}
        legend={SESSION_LEGEND}
        hrefForWeek={(monday) => weekHref("/gv/diem-danh", monday, { lop: query.lop })}
      />
    </>
  );
}
