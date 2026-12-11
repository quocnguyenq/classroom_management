import { SessionManager } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { SESSION_LEGEND, WeekCalendar, sessionEvent } from "@/components/week-calendar";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { listClasses, listSessions } from "@/lib/schedule";
import { listRooms } from "@/lib/rooms";
import { listUsers } from "@/lib/accounts";
import { toVnLocalInput } from "@/lib/time";
import { vnMinutes, weekHref, weekRange } from "@/lib/week";

export const metadata = { title: "Lịch học" };

export default async function AdminSchedulePage({ searchParams }: { searchParams: Promise<{ q?: string; tuan?: string }> }) {
  await requireUser(["ADMIN"]);
  const { q, tuan } = await searchParams;
  const now = new Date();
  const week = weekRange(tuan, now);
  const db = getDb();
  const [classRows, roomRows, teachers, sessions] = await Promise.all([
    listClasses(db),
    listRooms(db),
    listUsers(db, "TEACHER"),
    listSessions(db, { q, from: week.start, to: week.end }),
  ]);
  return (
    <>
      <PageHeader title="Lịch học" lede="Xem theo tuần. Tìm theo môn, mã lớp, tên lớp hoặc giáo viên trong tuần đang mở. Form bên dưới dùng để tạo và sửa buổi." />
      <form className="mb-4 flex gap-2" method="get">
        <input type="hidden" name="tuan" value={week.start} />
        <input className="w-full max-w-sm rounded-md border border-line bg-white px-3 py-2 text-sm" name="q" defaultValue={q ?? ""} placeholder="Tìm lớp, môn, giáo viên" />
        <button className="rounded-lg bg-[#f8b115] px-4 py-2 text-sm font-bold text-[#142c4c]" type="submit">Tìm</button>
      </form>
      <WeekCalendar
        start={week.start}
        days={week.days}
        today={week.today}
        nowMin={vnMinutes(now)}
        events={sessions.map((session) => sessionEvent(session, `/gv/diem-danh/${session.id}`))}
        legend={SESSION_LEGEND}
        hrefForWeek={(monday) => weekHref("/gv/lich-hoc", monday, { q })}
      />
      <div className="mt-8">
      <SessionManager
        classes={classRows.map((item) => ({ id: item.id, label: `${item.code} · ${item.subject}` }))}
        rooms={roomRows.filter((room) => room.active).map((room) => ({ id: room.id, label: room.name }))}
        teachers={teachers.filter((teacher) => teacher.active).map((teacher) => ({ id: teacher.id, label: teacher.fullName }))}
        sessions={sessions.map((session) => ({
          id: session.id,
          classCode: session.classCode,
          subject: session.subject,
          teacherName: session.teacherName,
          roomName: session.roomName,
          when: session.when,
          label: session.label,
          classId: session.classId,
          roomId: session.roomId,
          teacherId: session.teacherId,
          startLocal: toVnLocalInput(session.startAt),
          endLocal: toVnLocalInput(session.endAt),
          status: session.status === "IN_PROGRESS" ? "SCHEDULED" : session.status,
        }))}
      />
      </div>
    </>
  );
}
