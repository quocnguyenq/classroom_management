import { and, asc, eq, ne, notInArray, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { attendances, classes, enrollments, rooms, sessions, users } from "@/lib/db/schema";
import { enrollmentActiveAt, enrollmentCountsForSession } from "@/lib/enrollment";
import { ServiceError, isUniqueViolation } from "@/lib/errors";
import { MIN_SESSION_SEC } from "@/lib/attendance-rules";
import { notifySession } from "@/lib/notify";
import { sessionDisplayStatus, type StoredSessionStatus } from "@/lib/labels";
import { formatDateTime, toSec } from "@/lib/time";

function cleanCode(value: string) {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9-]{2,20}$/.test(code)) {
    throw new ServiceError("VALIDATION", "Mã chỉ gồm chữ, số và dấu gạch, từ 2 đến 20 ký tự.", 400, "code");
  }
  return code;
}

export async function listClasses(db: Db) {
  const rows = await db.select().from(classes).orderBy(asc(classes.code));
  const enrolled = await db.select().from(enrollments);
  return rows.map((row) => ({
    ...row,
    students: enrolled.filter((item) => item.classId === row.id && enrollmentActiveAt(item.activeFrom, item.activeTo, new Date())).length,
  }));
}

export async function createClass(db: Db, input: { code: string; name: string; subject: string }) {
  const name = input.name.trim();
  const subject = input.subject.trim();
  if (name.length < 2) throw new ServiceError("VALIDATION", "Thiếu tên lớp.", 400, "name");
  if (subject.length < 2) throw new ServiceError("VALIDATION", "Thiếu môn học.", 400, "subject");
  try {
    const [created] = await db
      .insert(classes)
      .values({ code: cleanCode(input.code), name, subject })
      .returning();
    return created;
  } catch (error) {
    if (isUniqueViolation(error)) throw new ServiceError("VALIDATION", "Mã lớp đã tồn tại.", 409, "code");
    throw error;
  }
}

async function assertTeacher(db: Db, teacherId: string) {
  const [teacher] = await db.select().from(users).where(eq(users.id, teacherId));
  if (!teacher || teacher.role !== "TEACHER" || !teacher.active) {
    throw new ServiceError("VALIDATION", "Giáo viên không còn hoạt động.", 400, "teacherId");
  }
  return teacher;
}

async function assertRoom(db: Db, roomId: string) {
  const [room] = await db.select().from(rooms).where(eq(rooms.id, roomId));
  if (!room || !room.active) throw new ServiceError("VALIDATION", "Phòng đã ngừng sử dụng.", 400, "roomId");
  return room;
}

async function assertNoOverlap(db: Db, input: { teacherId: string; roomId: string; start: Date; end: Date; ignoreId?: string }) {
  const conditions = [
    notInArray(sessions.status, ["CANCELLED", "RESCHEDULED"]),
    sql`${sessions.startAt} < ${input.end} AND ${sessions.endAt} > ${input.start}`,
  ];
  if (input.ignoreId) conditions.push(ne(sessions.id, input.ignoreId));
  const teacherClash = await db
    .select({ id: sessions.id })
    .from(sessions)
    .where(and(...conditions, eq(sessions.teacherId, input.teacherId)));
  if (teacherClash.length) throw new ServiceError("VALIDATION", "Giáo viên đã có buổi khác trong khoảng giờ này.", 409);
  const roomClash = await db
    .select({ id: sessions.id })
    .from(sessions)
    .where(and(...conditions, eq(sessions.roomId, input.roomId)));
  if (roomClash.length) throw new ServiceError("VALIDATION", "Phòng đã có buổi khác trong khoảng giờ này.", 409);
}

function assertDuration(start: Date, end: Date) {
  if (toSec(end) - toSec(start) < MIN_SESSION_SEC) {
    throw new ServiceError("VALIDATION", "Buổi học dùng điểm danh phải dài ít nhất 60 phút.", 400);
  }
}

async function createPending(db: Db, sessionId: string, classId: string, end: Date) {
  const rows = await db.select().from(enrollments).where(eq(enrollments.classId, classId));
  const values = rows
    .filter((row) => enrollmentCountsForSession(row.activeFrom, row.activeTo, end))
    .map((row) => ({ sessionId, studentId: row.studentId, status: "PENDING" as const }));
  if (values.length === 0) return;
  await db.insert(attendances).values(values).onConflictDoNothing();
}

export async function createSession(
  db: Db,
  input: { classId: string; roomId: string; teacherId: string; start: Date; end: Date },
) {
  const [klass] = await db.select().from(classes).where(eq(classes.id, input.classId));
  if (!klass) throw new ServiceError("VALIDATION", "Không tìm thấy lớp.", 400, "classId");
  assertDuration(input.start, input.end);
  await assertTeacher(db, input.teacherId);
  await assertRoom(db, input.roomId);
  await assertNoOverlap(db, input);
  const [created] = await db
    .insert(sessions)
    .values({
      classId: input.classId,
      roomId: input.roomId,
      teacherId: input.teacherId,
      startAt: input.start,
      endAt: input.end,
      status: "SCHEDULED",
    })
    .returning();
  await createPending(db, created.id, created.classId, created.endAt);
  await notifySession(db, created.id, "created");
  return created;
}

async function clearPending(db: Db, sessionId: string) {
  await db.delete(attendances).where(and(eq(attendances.sessionId, sessionId), eq(attendances.status, "PENDING")));
}

export async function updateSession(
  db: Db,
  sessionId: string,
  input: { roomId: string; teacherId: string; start: Date; end: Date; status: StoredSessionStatus },
) {
  const [current] = await db.select().from(sessions).where(eq(sessions.id, sessionId));
  if (!current) throw new ServiceError("NOT_FOUND", "Không tìm thấy buổi học.", 404);
  if (!["SCHEDULED", "IN_PROGRESS", "DONE", "CANCELLED", "RESCHEDULED"].includes(input.status)) {
    throw new ServiceError("VALIDATION", "Trạng thái buổi học không hợp lệ.", 400);
  }
  const started = new Date() >= current.startAt;
  const timingChanged =
    input.start.getTime() !== current.startAt.getTime() ||
    input.end.getTime() !== current.endAt.getTime() ||
    input.roomId !== current.roomId ||
    input.teacherId !== current.teacherId;
  if (started && timingChanged) {
    throw new ServiceError("VALIDATION", "Buổi đã bắt đầu. Chỉ đổi được trạng thái hủy, dời hoặc hoàn tất.", 409);
  }
  if (input.status !== "CANCELLED" && input.status !== "RESCHEDULED") {
    assertDuration(input.start, input.end);
    await assertTeacher(db, input.teacherId);
    await assertRoom(db, input.roomId);
    await assertNoOverlap(db, { ...input, ignoreId: sessionId });
  }
  const [updated] = await db
    .update(sessions)
    .set({
      roomId: input.roomId,
      teacherId: input.teacherId,
      startAt: input.start,
      endAt: input.end,
      status: input.status,
    })
    .where(eq(sessions.id, sessionId))
    .returning();
  if (input.status === "CANCELLED" || input.status === "RESCHEDULED") {
    await clearPending(db, sessionId);
    await notifySession(db, sessionId, input.status === "CANCELLED" ? "cancelled" : "rescheduled");
  } else if (timingChanged) {
    await notifySession(db, sessionId, "updated");
  }
  return updated;
}

export async function enrollStudent(db: Db, classId: string, studentId: string) {
  const [student] = await db.select().from(users).where(eq(users.id, studentId));
  if (!student || student.role !== "STUDENT" || !student.active) {
    throw new ServiceError("VALIDATION", "Học viên không hợp lệ.", 400);
  }
  const [klass] = await db.select().from(classes).where(eq(classes.id, classId));
  if (!klass) throw new ServiceError("NOT_FOUND", "Không tìm thấy lớp.", 404);
  const now = new Date();
  const [existing] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.classId, classId), eq(enrollments.studentId, studentId)));
  if (existing && enrollmentActiveAt(existing.activeFrom, existing.activeTo, now)) {
    throw new ServiceError("VALIDATION", "Học viên đã có trong lớp.", 409);
  }
  if (existing) {
    await db.update(enrollments).set({ activeFrom: now, activeTo: null }).where(eq(enrollments.id, existing.id));
  } else {
    await db.insert(enrollments).values({ classId, studentId, activeFrom: now });
  }
  const openSessions = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.classId, classId), notInArray(sessions.status, ["CANCELLED", "RESCHEDULED"])));
  for (const session of openSessions) {
    if (session.attendanceFinalizedAt) continue;
    if (!enrollmentCountsForSession(now, null, session.endAt)) continue;
    await db.insert(attendances).values({ sessionId: session.id, studentId, status: "PENDING" }).onConflictDoNothing();
  }
}

export async function withdrawStudent(db: Db, classId: string, studentId: string) {
  const now = new Date();
  const [existing] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.classId, classId), eq(enrollments.studentId, studentId)));
  if (!existing || !enrollmentActiveAt(existing.activeFrom, existing.activeTo, now)) {
    throw new ServiceError("VALIDATION", "Học viên không còn trong lớp.", 404);
  }
  await db.update(enrollments).set({ activeTo: now }).where(eq(enrollments.id, existing.id));
  const openSessions = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.classId, classId), notInArray(sessions.status, ["CANCELLED", "RESCHEDULED"])));
  for (const session of openSessions) {
    if (session.attendanceFinalizedAt || session.endAt <= now) continue;
    await db
      .delete(attendances)
      .where(and(eq(attendances.sessionId, session.id), eq(attendances.studentId, studentId), eq(attendances.status, "PENDING")));
  }
}

export type SessionFilters = {
  teacherId?: string;
  classId?: string;
  day?: string;
  from?: string;
  to?: string;
  q?: string;
};

export async function listSessions(db: Db, filters: SessionFilters = {}) {
  const conditions = [];
  if (filters.teacherId) conditions.push(eq(sessions.teacherId, filters.teacherId));
  if (filters.classId) conditions.push(eq(sessions.classId, filters.classId));
  if (filters.day && /^\d{4}-\d{2}-\d{2}$/.test(filters.day)) {
    conditions.push(sql`(${sessions.startAt} AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = ${filters.day}::date`);
  }
  if (filters.from && /^\d{4}-\d{2}-\d{2}$/.test(filters.from)) {
    conditions.push(sql`(${sessions.startAt} AT TIME ZONE 'Asia/Ho_Chi_Minh')::date >= ${filters.from}::date`);
  }
  if (filters.to && /^\d{4}-\d{2}-\d{2}$/.test(filters.to)) {
    conditions.push(sql`(${sessions.startAt} AT TIME ZONE 'Asia/Ho_Chi_Minh')::date <= ${filters.to}::date`);
  }
  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim().replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
    conditions.push(
      sql`(${classes.code} ILIKE ${pattern} ESCAPE '\\' OR ${classes.name} ILIKE ${pattern} ESCAPE '\\' OR ${classes.subject} ILIKE ${pattern} ESCAPE '\\' OR ${users.fullName} ILIKE ${pattern} ESCAPE '\\')`,
    );
  }
  const rows = await db
    .select({
      id: sessions.id,
      classId: sessions.classId,
      roomId: sessions.roomId,
      teacherId: sessions.teacherId,
      startAt: sessions.startAt,
      endAt: sessions.endAt,
      status: sessions.status,
      attendanceFinalizedAt: sessions.attendanceFinalizedAt,
      classCode: classes.code,
      className: classes.name,
      subject: classes.subject,
      roomName: rooms.name,
      ssidDisplay: rooms.ssidDisplay,
      teacherName: users.fullName,
    })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(rooms, eq(rooms.id, sessions.roomId))
    .innerJoin(users, eq(users.id, sessions.teacherId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(sessions.startAt))
    .limit(300);
  const now = new Date();
  return rows.map((row) => ({
    ...row,
    label: sessionDisplayStatus(row.status, row.startAt, row.endAt, now),
    when: `${formatDateTime(row.startAt)} – ${formatDateTime(row.endAt)}`,
  }));
}

export async function listClassRosters(db: Db) {
  const rows = await db
    .select({
      classId: classes.id,
      classCode: classes.code,
      studentId: users.id,
      studentName: users.fullName,
      studentCode: users.code,
      activeFrom: enrollments.activeFrom,
      activeTo: enrollments.activeTo,
    })
    .from(enrollments)
    .innerJoin(classes, eq(classes.id, enrollments.classId))
    .innerJoin(users, eq(users.id, enrollments.studentId))
    .orderBy(asc(classes.code), asc(users.fullName));
  const now = new Date();
  return rows.map((row) => ({ ...row, active: enrollmentActiveAt(row.activeFrom, row.activeTo, now) }));
}

export async function listTeachingStudents(db: Db, teacherId?: string) {
  const taught = await db
    .select({ classId: sessions.classId })
    .from(sessions)
    .where(teacherId ? eq(sessions.teacherId, teacherId) : undefined);
  const classIds = [...new Set(taught.map((row) => row.classId))];
  if (classIds.length === 0) return [];
  const rows = await listClassRosters(db);
  return rows.filter((row) => classIds.includes(row.classId) && row.active);
}
