import { PageHeader, Stat } from "@/components/ui";
import { SESSION_LEGEND, WeekCalendar, sessionEvent } from "@/components/week-calendar";
import { requireUser } from "@/lib/auth";
import { finalizeDueSessions } from "@/lib/attendance";
import { listContacts } from "@/lib/accounts";
import { getDb } from "@/lib/db/client";
import { listSessions } from "@/lib/schedule";
import { toVnIso } from "@/lib/time";
import { vnMinutes, weekHref, weekRange } from "@/lib/week";

export const metadata = { title: "Tổng quan" };

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ tuan?: string }> }) {
  const user = await requireUser(["TEACHER", "ADMIN"]);
  const { tuan } = await searchParams;
  const db = getDb();
  await finalizeDueSessions(db);
  const now = new Date();
  const week = weekRange(tuan, now);
  const sessions = await listSessions(db, {
    from: week.start,
    to: week.end,
    teacherId: user.role === "ADMIN" ? undefined : user.id,
  });
  const todaySessions = sessions.filter((session) => toVnIso(session.startAt).slice(0, 10) === week.today);
  const contacts = user.role === "ADMIN" ? await listContacts(db) : [];
  return (
    <>
      <PageHeader title="Tổng quan" lede="Lịch tuần. Bấm một buổi để mở sổ điểm danh khi mạng phòng không dùng được." />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Buổi hôm nay" value={todaySessions.length} />
        <Stat label="Đang diễn ra" value={todaySessions.filter((session) => session.label === "Đang diễn ra").length} />
        <Stat label="Đã lên lịch" value={todaySessions.filter((session) => session.label === "Đã lên lịch").length} />
      </div>
      <WeekCalendar
        start={week.start}
        days={week.days}
        today={week.today}
        nowMin={vnMinutes(now)}
        events={sessions.map((session) => sessionEvent(session, `/gv/diem-danh/${session.id}`))}
        legend={SESSION_LEGEND}
        hrefForWeek={(monday) => weekHref("/gv", monday)}
      />
      {user.role === "ADMIN" ? (
        <section className="mt-10">
          <h2 className="font-serif text-2xl">Tin nhắn liên hệ</h2>
          {contacts.length === 0 ? <p className="mt-2 text-sm text-muted">Chưa có tin nhắn.</p> : (
            <ul className="mt-3 space-y-3">
              {contacts.map((item) => (
                <li key={item.id} className="rounded-lg border border-line bg-card p-4 text-sm">
                  <p className="font-medium">{item.fullName} · {item.email}{item.phone ? ` · ${item.phone}` : ""}</p>
                  <p className="mt-1 text-muted">{item.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </>
  );
}
