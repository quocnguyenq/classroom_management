import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { classes, enrollments, notifications, sessions, users } from "@/lib/db/schema";
import { enrollmentCountsForSession } from "@/lib/enrollment";
import { formatDateTime } from "@/lib/time";

type EventType = "created" | "updated" | "cancelled" | "rescheduled";

const titles: Record<EventType, string> = {
  created: "Lịch học mới",
  updated: "Lịch học thay đổi",
  cancelled: "Buổi học đã hủy",
  rescheduled: "Buổi học đã dời lịch",
};

export async function notifySession(db: Db, sessionId: string, eventType: EventType) {
  const [row] = await db
    .select({
      session: sessions,
      subject: classes.subject,
      classCode: classes.code,
      teacherName: users.fullName,
    })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(users, eq(users.id, sessions.teacherId))
    .where(eq(sessions.id, sessionId));
  if (!row) return;

  const enrolled = await db.select().from(enrollments).where(eq(enrollments.classId, row.session.classId));
  const recipients = new Set<string>([row.session.teacherId]);
  for (const enrollment of enrolled) {
    if (enrollmentCountsForSession(enrollment.activeFrom, enrollment.activeTo, row.session.endAt)) {
      recipients.add(enrollment.studentId);
    }
  }

  const when = `${formatDateTime(row.session.startAt)} – ${formatDateTime(row.session.endAt)}`;
  const body = `${row.classCode} · ${row.subject}. ${when}. Giáo viên ${row.teacherName}.`;
  if (recipients.size === 0) return;
  await db.insert(notifications).values(
    [...recipients].map((recipientId) => ({
      recipientId,
      title: titles[eventType],
      body,
      eventType,
      sessionId,
    })),
  );
}

export async function countUnread(db: Db, userId: string) {
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.recipientId, userId), isNull(notifications.readAt)));
  return row?.total ?? 0;
}

export async function listMyNotifications(db: Db, userId: string) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.recipientId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(100);
}

export async function markRead(db: Db, userId: string) {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.recipientId, userId), isNull(notifications.readAt)));
}

export async function listAllNotifications(db: Db) {
  return db
    .select({
      id: notifications.id,
      title: notifications.title,
      body: notifications.body,
      eventType: notifications.eventType,
      createdAt: notifications.createdAt,
      recipientName: users.fullName,
      recipientCode: users.code,
    })
    .from(notifications)
    .innerJoin(users, eq(users.id, notifications.recipientId))
    .orderBy(desc(notifications.createdAt))
    .limit(200);
}
