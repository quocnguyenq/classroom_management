import { and, asc, eq, gte, inArray, isNull, lte, notInArray, sql } from "drizzle-orm";
import { isUniqueViolation, ServiceError } from "@/lib/errors";
import {
  attendanceRate,
  decideCheckIn,
  isLocked,
  MSG,
  REASON_NO_CHECKIN,
  validateManualEdit,
  phase,
  type AttStatus,
} from "@/lib/attendance-rules";
import type { Db } from "@/lib/db/client";
import {
  attendanceAudits,
  attendances,
  classes,
  enrollments,
  rooms,
  sessions,
  users,
  wifiNonces,
} from "@/lib/db/schema";
import { enrollmentActiveAt, enrollmentCountsForSession } from "@/lib/enrollment";
import { ATTENDANCE_LABEL, METHOD_LABEL, sessionDisplayStatus } from "@/lib/labels";
import { normalizeIp, verifySignature } from "@/lib/proof";
import type { SessionUser } from "@/lib/session-token";
import { decryptSecret } from "@/lib/secrets";
import { formatDateTime, formatHm, toSec, toVnIso } from "@/lib/time";

async function consumeProof(db: Db, token: string | undefined, roomId: string, secretEncrypted: string, ip: string) {
  if (!token) return false;
  let secret: string;
  try {
    secret = decryptSecret(secretEncrypted);
  } catch (error) {
    console.error(error);
    return false;
  }
  const body = verifySignature(secret, token);
  if (!body) return false;
  const nowSec = toSec(new Date());
  if (body.exp < nowSec || body.exp > nowSec + 90) return false;
  const inserted = await db
    .insert(wifiNonces)
    .values({ nonce: body.nonce, expiresAt: new Date(body.exp * 1000) })
    .onConflictDoNothing()
    .returning();
  if (inserted.length === 0) return false;
  if (body.room_id !== roomId) return false;
  if (normalizeIp(body.egress_ip) !== normalizeIp(ip)) return false;
  return true;
}

export async function finalizeDueSessions(db: Db) {
  const now = new Date();
  const due = await db
    .select()
    .from(sessions)
    .where(
      and(
        lte(sessions.endAt, now),
        isNull(sessions.attendanceFinalizedAt),
        notInArray(sessions.status, ["CANCELLED", "RESCHEDULED"]),
      ),
    );
  for (const session of due) {
    await db.transaction(async (tx) => {
      const [locked] = await tx.select().from(sessions).where(eq(sessions.id, session.id)).for("update");
      if (!locked || locked.attendanceFinalizedAt) return;
      if (locked.status === "CANCELLED" || locked.status === "RESCHEDULED") return;
      if (locked.endAt > new Date()) return;
      const enrolled = await tx.select().from(enrollments).where(eq(enrollments.classId, locked.classId));
      const activeIds = new Set(
        enrolled
          .filter((row) => enrollmentCountsForSession(row.activeFrom, row.activeTo, locked.endAt))
          .map((row) => row.studentId),
      );
      const rows = await tx.select().from(attendances).where(eq(attendances.sessionId, locked.id)).for("update");
      const seen = new Set(rows.map((row) => row.studentId));
      for (const row of rows) {
        if (!activeIds.has(row.studentId) && row.status === "PENDING") {
          await tx.delete(attendances).where(eq(attendances.id, row.id));
          continue;
        }
        if (row.status === "PENDING" && activeIds.has(row.studentId)) {
          await tx
            .update(attendances)
            .set({
              status: "ABSENT",
              method: "SYSTEM",
              reason: REASON_NO_CHECKIN,
              lateMinutes: null,
              checkedInAt: null,
              updatedAt: new Date(),
            })
            .where(eq(attendances.id, row.id));
          await tx.insert(attendanceAudits).values({
            attendanceId: row.id,
            fromStatus: "PENDING",
            toStatus: "ABSENT",
            reason: REASON_NO_CHECKIN,
          });
        }
      }
      for (const studentId of activeIds) {
        if (seen.has(studentId)) continue;
        const [created] = await tx
          .insert(attendances)
          .values({
            sessionId: locked.id,
            studentId,
            status: "ABSENT",
            method: "SYSTEM",
            reason: REASON_NO_CHECKIN,
          })
          .returning();
        await tx.insert(attendanceAudits).values({
          attendanceId: created.id,
          toStatus: "ABSENT",
          reason: REASON_NO_CHECKIN,
        });
      }
      await tx.update(sessions).set({ attendanceFinalizedAt: new Date() }).where(eq(sessions.id, locked.id));
    });
  }
  await db.delete(wifiNonces).where(lte(wifiNonces.expiresAt, now));
}

async function ensurePending(db: Db, sessionId: string) {
  const [session] = await db.select().from(sessions).where(eq(sessions.id, sessionId));
  if (!session || session.attendanceFinalizedAt) return;
  if (session.status === "CANCELLED" || session.status === "RESCHEDULED") return;
  const enrolled = await db.select().from(enrollments).where(eq(enrollments.classId, session.classId));
  const now = new Date();
  for (const row of enrolled) {
    const covers = session.endAt > now ? enrollmentActiveAt(row.activeFrom, row.activeTo, now) : enrollmentCountsForSession(row.activeFrom, row.activeTo, session.endAt);
    if (!covers) continue;
    await db.insert(attendances).values({ sessionId, studentId: row.studentId, status: "PENDING" }).onConflictDoNothing();
  }
}

const sessionShape = {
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
  agentUrl: rooms.agentUrl,
  secretEncrypted: rooms.secretEncrypted,
  teacherName: users.fullName,
};

export async function listOpenSessions(db: Db, studentId: string) {
  await finalizeDueSessions(db);
  const now = new Date();
  const rows = await db
    .select(sessionShape)
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(rooms, eq(rooms.id, sessions.roomId))
    .innerJoin(users, eq(users.id, sessions.teacherId))
    .innerJoin(enrollments, and(eq(enrollments.classId, sessions.classId), eq(enrollments.studentId, studentId)))
    .where(
      and(
        lte(sessions.startAt, new Date(now.getTime() + 15 * 60 * 1000)),
        gte(sessions.endAt, now),
        notInArray(sessions.status, ["CANCELLED", "RESCHEDULED"]),
        lte(enrollments.activeFrom, now),
        sql`(${enrollments.activeTo} IS NULL OR ${enrollments.activeTo} > ${now})`,
      ),
    )
    .orderBy(asc(sessions.startAt));
  for (const row of rows) await ensurePending(db, row.id);
  return {
    serverNow: toVnIso(now),
    sessions: rows.map((row) => ({
      id: row.id,
      roomId: row.roomId,
      classCode: row.classCode,
      className: row.className,
      subject: row.subject,
      roomName: row.roomName,
      teacherName: row.teacherName,
      ssidDisplay: row.ssidDisplay,
      agentUrl: row.agentUrl,
      simulated: row.agentUrl.startsWith("/api/dev/room-proof"),
      startAt: toVnIso(row.startAt),
      endAt: toVnIso(row.endAt),
      phase: phase(toSec(now), toSec(row.startAt), toSec(row.endAt)),
    })),
  };
}

async function loadSession(db: Db, sessionId: string) {
  const [row] = await db
    .select(sessionShape)
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(rooms, eq(rooms.id, sessions.roomId))
    .innerJoin(users, eq(users.id, sessions.teacherId))
    .where(eq(sessions.id, sessionId));
  return row ?? null;
}

export async function checkIn(db: Db, studentId: string, sessionId: string | undefined, proofToken: string | undefined, ip: string) {
  await finalizeDueSessions(db);
  let targetId = sessionId;
  if (!targetId) {
    const open = await listOpenSessions(db, studentId);
    if (open.sessions.length === 0) return { http: 409, body: { code: "ATT_NONE", message: MSG.none } };
    if (open.sessions.length > 1) return { http: 409, body: { code: "ATT_AMBIGUOUS", message: MSG.ambiguous } };
    targetId = open.sessions[0]?.id;
  }
  if (!targetId) return { http: 409, body: { code: "ATT_NONE", message: MSG.none } };
  const session = await loadSession(db, targetId);
  if (!session) throw new ServiceError("NOT_FOUND", "Không tìm thấy buổi học.", 404);

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.classId, session.classId), eq(enrollments.studentId, studentId)));
  const enrolled = enrollment ? enrollmentActiveAt(enrollment.activeFrom, enrollment.activeTo, new Date()) : false;
  const tokenOk = await consumeProof(db, proofToken, session.roomId, session.secretEncrypted, ip);

  const apply = async (now: Date) => {
    const [row] = await db
      .select()
      .from(attendances)
      .where(and(eq(attendances.sessionId, session.id), eq(attendances.studentId, studentId)));
    return decideCheckIn({
      now,
      start: session.startAt,
      end: session.endAt,
      current: (row?.status as AttStatus | undefined) ?? null,
      tokenOk,
      enrolled,
      inactive: session.status === "CANCELLED" || session.status === "RESCHEDULED",
      ssid: session.ssidDisplay,
      checkedInAt: row?.checkedInAt ?? null,
    });
  };

  const first = await apply(new Date());
  if (!first.write) {
    return { http: first.http, body: { code: first.code, message: first.message } };
  }

  let written: {
    http: number;
    code: string;
    message: string;
    write: null | { checkedInAt: Date | null; lateMinutes: number | null };
    status?: string;
    checkedInAt?: Date | null;
    lateMinutes?: number | null;
  };
  try {
    written = await db.transaction(async (tx) => {
    const existing = await tx
      .select()
      .from(attendances)
      .where(and(eq(attendances.sessionId, session.id), eq(attendances.studentId, studentId)))
      .for("update");
    const now = new Date();
    const decision = decideCheckIn({
      now,
      start: session.startAt,
      end: session.endAt,
      current: (existing[0]?.status as AttStatus | undefined) ?? null,
      tokenOk,
      enrolled,
      inactive: session.status === "CANCELLED" || session.status === "RESCHEDULED",
      ssid: session.ssidDisplay,
      checkedInAt: existing[0]?.checkedInAt ?? null,
    });
    if (!decision.write) return decision;
    const write = decision.write;
    let attendanceId = existing[0]?.id;
    if (!attendanceId) {
      const [created] = await tx
        .insert(attendances)
        .values({
          sessionId: session.id,
          studentId,
          status: write.status,
          method: write.method,
          checkedInAt: write.checkedInAt,
          lateMinutes: write.lateMinutes,
          reason: write.reason,
          matchedRoomId: write.method === "WIFI" ? session.roomId : null,
          updatedAt: now,
        })
        .returning();
      attendanceId = created.id;
    } else {
      await tx
        .update(attendances)
        .set({
          status: write.status,
          method: write.method,
          checkedInAt: write.checkedInAt,
          lateMinutes: write.lateMinutes,
          reason: write.reason,
          matchedRoomId: write.method === "WIFI" ? session.roomId : existing[0]?.matchedRoomId,
          updatedAt: now,
        })
        .where(eq(attendances.id, attendanceId));
    }
    await tx.insert(attendanceAudits).values({
      attendanceId,
      actorId: write.method === "WIFI" ? studentId : null,
      fromStatus: (existing[0]?.status as AttStatus | undefined) ?? null,
      toStatus: write.status,
      reason: write.reason,
    });
    return { ...decision, checkedInAt: write.checkedInAt, lateMinutes: write.lateMinutes, status: write.status };
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const again = await apply(new Date());
    return { http: again.http, body: { code: again.code, message: again.message } };
  }

  if (!written.write || !written.status) {
    return { http: written.http, body: { code: written.code, message: written.message } };
  }
  if (written.code === "OK") {
    console.info(
      JSON.stringify({
        event: "attendance_checkin",
        roomId: session.roomId,
        ip,
        studentId,
        sessionId: session.id,
        status: written.status,
      }),
    );
  }
  return {
    http: written.http,
    body: {
      code: written.code,
      message: written.message,
      status: written.status,
      checkedInAt: written.checkedInAt ? toVnIso(written.checkedInAt) : null,
      lateMinutes: written.lateMinutes,
    },
  };
}

type HistoryRow = {
  sessionId: string;
  subject: string;
  classCode: string;
  className: string;
  roomName: string;
  teacherName: string;
  when: string;
  startAt: string;
  endAt: string;
  status: AttStatus | null;
  statusLabel: string;
  checkedInAt: string | null;
  reason: string | null;
  ended: boolean;
};

async function historyForStudent(db: Db, studentId: string) {
  await finalizeDueSessions(db);
  const now = new Date();
  const enrolled = await db.select().from(enrollments).where(eq(enrollments.studentId, studentId));
  const classIds = [...new Set(enrolled.map((row) => row.classId))];
  if (classIds.length === 0) return { rate: null, total: 0, rows: [] as HistoryRow[] };
  const sess = await db
    .select({
      id: sessions.id,
      classId: sessions.classId,
      startAt: sessions.startAt,
      endAt: sessions.endAt,
      status: sessions.status,
      subject: classes.subject,
      classCode: classes.code,
      className: classes.name,
      roomName: rooms.name,
      teacherName: users.fullName,
    })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(rooms, eq(rooms.id, sessions.roomId))
    .innerJoin(users, eq(users.id, sessions.teacherId))
    .where(inArray(sessions.classId, classIds));
  const ids = sess.map((row) => row.id);
  const marks = ids.length
    ? await db.select().from(attendances).where(and(eq(attendances.studentId, studentId), inArray(attendances.sessionId, ids)))
    : [];
  const markOf = new Map(marks.map((mark) => [mark.sessionId, mark]));
  const rateStatuses: AttStatus[] = [];
  const rows: HistoryRow[] = [];
  for (const session of sess) {
    if (session.status === "CANCELLED" || session.status === "RESCHEDULED") continue;
    const enrollment = enrolled.find((item) => item.classId === session.classId);
    if (!enrollment) continue;
    const mark = markOf.get(session.id);
    const counted = enrollmentCountsForSession(enrollment.activeFrom, enrollment.activeTo, session.endAt) || Boolean(mark && mark.status !== "PENDING");
    if (!counted) continue;
    const ended = session.endAt <= now;
    if (ended && mark) rateStatuses.push(mark.status);
    else if (ended && !mark) rateStatuses.push("ABSENT");
    rows.push({
      sessionId: session.id,
      subject: session.subject,
      classCode: session.classCode,
      className: session.className,
      roomName: session.roomName,
      teacherName: session.teacherName,
      when: formatDateTime(session.startAt),
      startAt: toVnIso(session.startAt),
      endAt: toVnIso(session.endAt),
      status: mark?.status ?? (ended ? "ABSENT" : "PENDING"),
      statusLabel: mark ? ATTENDANCE_LABEL[mark.status] : ended ? ATTENDANCE_LABEL.ABSENT : "Chờ điểm danh",
      checkedInAt: mark?.checkedInAt ? formatHm(mark.checkedInAt) : null,
      reason: mark?.reason ?? null,
      ended,
    });
  }
  rows.sort((a, b) => (a.startAt < b.startAt ? 1 : -1));
  return { rate: attendanceRate(rateStatuses), total: rateStatuses.length, rows };
}

export async function getMyAttendance(db: Db, studentId: string) {
  const history = await historyForStudent(db, studentId);
  return history;
}

export async function getParentAttendance(db: Db, parentId: string, studentId: string) {
  const { assertParentLink } = await import("@/lib/accounts");
  await assertParentLink(db, parentId, studentId);
  const [student] = await db.select().from(users).where(eq(users.id, studentId));
  const history = await historyForStudent(db, studentId);
  return { student: student ? { id: student.id, fullName: student.fullName, code: student.code } : null, ...history };
}

export async function getRoster(db: Db, actor: SessionUser, sessionId: string) {
  await finalizeDueSessions(db);
  const session = await loadSession(db, sessionId);
  if (!session) throw new ServiceError("NOT_FOUND", "Không tìm thấy buổi học.", 404);
  if (actor.role === "TEACHER" && session.teacherId !== actor.id) {
    throw new ServiceError("ATT_FORBIDDEN", MSG.forbidden, 403);
  }
  if (actor.role !== "ADMIN" && actor.role !== "TEACHER") {
    throw new ServiceError("ATT_FORBIDDEN", MSG.forbidden, 403);
  }
  await ensurePending(db, session.id);
  const rows = await db
    .select({
      attendance: attendances,
      fullName: users.fullName,
      code: users.code,
    })
    .from(attendances)
    .innerJoin(users, eq(users.id, attendances.studentId))
    .where(eq(attendances.sessionId, session.id))
    .orderBy(asc(users.fullName));
  const ids = rows.map((row) => row.attendance.id);
  const audits = ids.length
    ? await db
        .select({
          audit: attendanceAudits,
          actorName: users.fullName,
        })
        .from(attendanceAudits)
        .leftJoin(users, eq(users.id, attendanceAudits.actorId))
        .where(inArray(attendanceAudits.attendanceId, ids))
        .orderBy(asc(attendanceAudits.createdAt))
    : [];
  const nowSec = toSec(new Date());
  const locked = isLocked(nowSec, toSec(session.endAt));
  const counts = { total: rows.length, present: 0, late: 0, absent: 0, pending: 0 };
  for (const row of rows) {
    if (row.attendance.status === "PRESENT") counts.present += 1;
    else if (row.attendance.status === "LATE") counts.late += 1;
    else if (row.attendance.status === "ABSENT") counts.absent += 1;
    else counts.pending += 1;
  }
  return {
    session: {
      id: session.id,
      subject: session.subject,
      classCode: session.classCode,
      className: session.className,
      roomName: session.roomName,
      teacherName: session.teacherName,
      when: `${formatDateTime(session.startAt)} – ${formatDateTime(session.endAt)}`,
      label: sessionDisplayStatus(session.status, session.startAt, session.endAt),
      durationMinutes: Math.max(1, Math.floor((session.endAt.getTime() - session.startAt.getTime()) / 60000)),
      locked,
      inactive: session.status === "CANCELLED" || session.status === "RESCHEDULED",
    },
    canEdit: actor.role === "ADMIN" || (actor.role === "TEACHER" && !locked && session.status !== "CANCELLED" && session.status !== "RESCHEDULED"),
    counts,
    rows: rows.map((row) => ({
      studentId: row.attendance.studentId,
      fullName: row.fullName,
      code: row.code,
      status: row.attendance.status,
      statusLabel: ATTENDANCE_LABEL[row.attendance.status],
      methodLabel: row.attendance.method ? METHOD_LABEL[row.attendance.method] : "—",
      checkedInAt: row.attendance.checkedInAt ? formatHm(row.attendance.checkedInAt) : "—",
      lateMinutes: row.attendance.lateMinutes,
      reason: row.attendance.reason,
      audits: audits
        .filter((item) => item.audit.attendanceId === row.attendance.id)
        .map((item) => ({
          at: formatDateTime(item.audit.createdAt),
          actor: item.actorName ?? "Hệ thống",
          from: item.audit.fromStatus ? ATTENDANCE_LABEL[item.audit.fromStatus] : "—",
          to: ATTENDANCE_LABEL[item.audit.toStatus],
          reason: item.audit.reason,
        })),
    })),
  };
}

export async function manualUpdate(
  db: Db,
  actor: SessionUser,
  sessionId: string,
  studentId: string,
  input: { status?: string; reason?: string; lateMinutes?: number | null },
) {
  const session = await loadSession(db, sessionId);
  if (!session) throw new ServiceError("NOT_FOUND", "Không tìm thấy buổi học.", 404);
  if (actor.role === "TEACHER" && session.teacherId !== actor.id) {
    throw new ServiceError("ATT_FORBIDDEN", MSG.forbidden, 403);
  }
  if (actor.role !== "ADMIN" && actor.role !== "TEACHER") {
    throw new ServiceError("ATT_FORBIDDEN", MSG.forbidden, 403);
  }
  if (session.status === "CANCELLED" || session.status === "RESCHEDULED") {
    throw new ServiceError("ATT_SESSION_INACTIVE", MSG.inactive, 409);
  }
  const decision = validateManualEdit({
    nowSec: toSec(new Date()),
    startSec: toSec(session.startAt),
    endSec: toSec(session.endAt),
    isAdmin: actor.role === "ADMIN",
    status: input.status ?? "",
    reason: input.reason ?? "",
    lateMinutes: input.lateMinutes ?? null,
  });
  if (!decision.ok) throw new ServiceError(decision.code, decision.message, decision.code === "ATT_LOCKED" ? 403 : 400);
  const manual = decision;

  await db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(attendances)
      .where(and(eq(attendances.sessionId, sessionId), eq(attendances.studentId, studentId)))
      .for("update");
    if (!row) throw new ServiceError("NOT_FOUND", "Học viên không có trong sổ buổi này.", 404);
    await tx
      .update(attendances)
      .set({
        status: manual.status,
        method: "MANUAL",
        lateMinutes: manual.lateMinutes,
        reason: manual.reason,
        confirmedBy: actor.id,
        checkedInAt: manual.status === "ABSENT" ? null : row.checkedInAt ?? new Date(),
        updatedAt: new Date(),
      })
      .where(eq(attendances.id, row.id));
    await tx.insert(attendanceAudits).values({
      attendanceId: row.id,
      actorId: actor.id,
      fromStatus: row.status,
      toStatus: manual.status,
      reason: manual.reason,
    });
  });
}

export async function scheduleForStudent(db: Db, studentId: string) {
  const now = new Date();
  const rows = await db
    .select({
      id: sessions.id,
      startAt: sessions.startAt,
      endAt: sessions.endAt,
      status: sessions.status,
      subject: classes.subject,
      classCode: classes.code,
      className: classes.name,
      roomName: rooms.name,
      teacherName: users.fullName,
    })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(rooms, eq(rooms.id, sessions.roomId))
    .innerJoin(users, eq(users.id, sessions.teacherId))
    .innerJoin(enrollments, and(eq(enrollments.classId, sessions.classId), eq(enrollments.studentId, studentId)))
    .where(and(lte(enrollments.activeFrom, sessions.endAt), sql`(${enrollments.activeTo} IS NULL OR ${enrollments.activeTo} >= ${sessions.endAt})`))
    .orderBy(asc(sessions.startAt));
  return rows.map((row) => ({
    id: row.id,
    subject: row.subject,
    classCode: row.classCode,
    className: row.className,
    roomName: row.roomName,
    teacherName: row.teacherName,
    when: `${formatDateTime(row.startAt)} – ${formatDateTime(row.endAt)}`,
    startAt: toVnIso(row.startAt),
    endAt: toVnIso(row.endAt),
    status: row.status,
    label: sessionDisplayStatus(row.status, row.startAt, row.endAt, now),
    upcoming: row.endAt >= now && row.status !== "CANCELLED" && row.status !== "RESCHEDULED",
  }));
}
