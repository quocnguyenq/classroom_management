import { mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "../src/lib/db/client";
import {
  attendanceAudits,
  attendances,
  classes,
  contactMessages,
  enrollments,
  notifications,
  parentStudents,
  rooms,
  sessions,
  users,
} from "../src/lib/db/schema";
import { REASON_NO_CHECKIN } from "../src/lib/attendance-rules";
import { hashPassword } from "../src/lib/password";
import { encryptSecret, newRoomSecret } from "../src/lib/secrets";
import { addVnDays, mondayOf } from "../src/lib/week";
import { todayInput } from "../src/lib/time";

const PASSWORD = "Aurevia@123";

const SURNAMES = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý"];
const MIDDLES = ["Minh", "Thanh", "Ngọc", "Hoàng", "Anh", "Quốc", "Thu", "Gia", "Bảo", "Hữu", "Đức", "Phương"];
const GIVENS = ["An", "Bình", "Chi", "Dũng", "Hà", "Hương", "Khoa", "Linh", "My", "Nam", "Phúc", "Quân", "Trang", "Vy", "Yến", "Kiệt", "Long", "Nhi", "Phong", "Tú"];
const WEEKDAYS = ["Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];

type Slot = { dow: number; hour: number; minute: number; room: number };

type ClassPlan = {
  code: string;
  name: string;
  subject: string;
  size: number;
  slots: [Slot, Slot];
};

type TeacherPlan = {
  fullName: string;
  email: string;
  code: string;
  classes: ClassPlan[];
};

const ROOM_PLANS = [
  { name: "Phòng 201", ssid: "AUREVIA-201" },
  { name: "Phòng 202", ssid: "AUREVIA-202" },
  { name: "Phòng 203", ssid: "AUREVIA-203" },
  { name: "Phòng Lab 301", ssid: "AUREVIA-301" },
  { name: "Phòng nghệ thuật 302", ssid: "AUREVIA-302" },
  { name: "Phòng 401", ssid: "AUREVIA-401" },
];

const TEACHERS: TeacherPlan[] = [
  {
    fullName: "Nguyễn Minh Châu",
    email: "minh.chau@aurevia.academy",
    code: "GV-0101",
    classes: [
      { code: "IELTS-01", name: "IELTS Foundation", subject: "Tiếng Anh", size: 16, slots: [{ dow: 0, hour: 18, minute: 0, room: 0 }, { dow: 3, hour: 18, minute: 0, room: 0 }] },
      { code: "COM-02", name: "English Communication", subject: "Tiếng Anh", size: 14, slots: [{ dow: 1, hour: 18, minute: 0, room: 0 }, { dow: 4, hour: 18, minute: 0, room: 0 }] },
      { code: "WRT-01", name: "Academic Writing", subject: "Tiếng Anh", size: 12, slots: [{ dow: 2, hour: 18, minute: 0, room: 0 }, { dow: 5, hour: 8, minute: 0, room: 0 }] },
    ],
  },
  {
    fullName: "Trần Quốc Bảo",
    email: "quoc.bao@aurevia.academy",
    code: "GV-0102",
    classes: [
      { code: "MATH-01", name: "Toán tư duy", subject: "Toán", size: 18, slots: [{ dow: 0, hour: 18, minute: 0, room: 1 }, { dow: 3, hour: 18, minute: 0, room: 1 }] },
      { code: "MATH-02", name: "Ôn thi vào 10", subject: "Toán", size: 16, slots: [{ dow: 1, hour: 18, minute: 0, room: 1 }, { dow: 4, hour: 18, minute: 0, room: 1 }] },
      { code: "PHY-01", name: "Vật lý 10", subject: "Vật lý", size: 15, slots: [{ dow: 2, hour: 18, minute: 0, room: 1 }, { dow: 5, hour: 9, minute: 45, room: 1 }] },
    ],
  },
  {
    fullName: "Phạm Thanh Hà",
    email: "thanh.ha@aurevia.academy",
    code: "GV-0103",
    classes: [
      { code: "CHEM-01", name: "Hóa học 10", subject: "Hóa học", size: 14, slots: [{ dow: 0, hour: 19, minute: 45, room: 2 }, { dow: 3, hour: 19, minute: 45, room: 2 }] },
      { code: "BIO-01", name: "Sinh học 10", subject: "Sinh học", size: 13, slots: [{ dow: 1, hour: 19, minute: 45, room: 2 }, { dow: 4, hour: 19, minute: 45, room: 2 }] },
      { code: "STEM-01", name: "Robotics", subject: "STEM", size: 12, slots: [{ dow: 2, hour: 19, minute: 45, room: 3 }, { dow: 5, hour: 8, minute: 0, room: 3 }] },
    ],
  },
  {
    fullName: "Lê Hoàng Nam",
    email: "hoang.nam@aurevia.academy",
    code: "GV-0104",
    classes: [
      { code: "PY-01", name: "Python cơ bản", subject: "Lập trình", size: 15, slots: [{ dow: 0, hour: 18, minute: 0, room: 3 }, { dow: 3, hour: 18, minute: 0, room: 3 }] },
      { code: "DES-01", name: "Thiết kế đồ họa", subject: "Mỹ thuật số", size: 14, slots: [{ dow: 1, hour: 18, minute: 0, room: 3 }, { dow: 4, hour: 18, minute: 0, room: 3 }] },
      { code: "SPK-01", name: "Thuyết trình", subject: "Kỹ năng", size: 12, slots: [{ dow: 2, hour: 18, minute: 0, room: 5 }, { dow: 5, hour: 14, minute: 0, room: 5 }] },
    ],
  },
  {
    fullName: "Võ Ngọc Lan",
    email: "ngoc.lan@aurevia.academy",
    code: "GV-0105",
    classes: [
      { code: "PIANO-01", name: "Piano", subject: "Âm nhạc", size: 12, slots: [{ dow: 0, hour: 14, minute: 0, room: 4 }, { dow: 3, hour: 14, minute: 0, room: 4 }] },
      { code: "GTR-01", name: "Guitar", subject: "Âm nhạc", size: 13, slots: [{ dow: 1, hour: 14, minute: 0, room: 4 }, { dow: 4, hour: 14, minute: 0, room: 4 }] },
      { code: "ART-01", name: "Hội họa", subject: "Mỹ thuật", size: 15, slots: [{ dow: 2, hour: 14, minute: 0, room: 4 }, { dow: 5, hour: 14, minute: 0, room: 4 }] },
    ],
  },
  {
    fullName: "Đặng Phương Linh",
    email: "phuong.linh@aurevia.academy",
    code: "GV-0106",
    classes: [
      { code: "VAN-01", name: "Văn bản và làm văn", subject: "Ngữ văn", size: 17, slots: [{ dow: 0, hour: 19, minute: 45, room: 5 }, { dow: 3, hour: 19, minute: 45, room: 5 }] },
      { code: "JP-01", name: "Tiếng Nhật N5", subject: "Tiếng Nhật", size: 14, slots: [{ dow: 1, hour: 19, minute: 45, room: 5 }, { dow: 4, hour: 19, minute: 45, room: 5 }] },
      { code: "CN-01", name: "Tiếng Trung giao tiếp", subject: "Tiếng Trung", size: 16, slots: [{ dow: 2, hour: 19, minute: 45, room: 5 }, { dow: 5, hour: 15, minute: 45, room: 5 }] },
    ],
  },
];

function personName(index: number) {
  const space = SURNAMES.length * MIDDLES.length * GIVENS.length;
  const mixed = (Math.abs(index) * 7919 + 13) % space;
  const surname = SURNAMES[mixed % SURNAMES.length];
  let middle = MIDDLES[Math.floor(mixed / SURNAMES.length) % MIDDLES.length];
  if (middle === surname) middle = MIDDLES[(MIDDLES.indexOf(middle) + 3) % MIDDLES.length];
  const given = GIVENS[Math.floor(mixed / (SURNAMES.length * MIDDLES.length)) % GIVENS.length];
  return `${surname} ${middle} ${given}`;
}

function guardianName(studentName: string, salt: number) {
  const surname = studentName.split(" ")[0];
  const [, middle, given] = personName(salt).split(" ");
  const name = `${surname} ${middle} ${given}`;
  return name === studentName ? `${surname} ${MIDDLES[(salt + 5) % MIDDLES.length]} ${GIVENS[(salt + 3) % GIVENS.length]}` : name;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function atVn(ymd: string, hour: number, minute: number) {
  const [year, month, day] = ymd.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour - 7, minute, 0));
}

function clock(hour: number, minute: number, plusMinutes: number) {
  const total = hour * 60 + minute + plusMinutes;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function scheduleLine(slots: Slot[]) {
  return slots
    .map((slot) => `${WEEKDAYS[slot.dow]} ${clock(slot.hour, slot.minute, 0)}–${clock(slot.hour, slot.minute, 90)}, ${ROOM_PLANS[slot.room].name}`)
    .join("; ");
}

function assertNoOverlap() {
  const roomsUsed = new Set<string>();
  const teachersUsed = new Set<string>();
  for (const teacher of TEACHERS) {
    for (const klass of teacher.classes) {
      for (const slot of klass.slots) {
        const key = `${slot.dow}-${slot.hour}-${slot.minute}`;
        const roomKey = `${slot.room}|${key}`;
        const teacherKey = `${teacher.email}|${key}`;
        if (roomsUsed.has(roomKey) || teachersUsed.has(teacherKey)) {
          throw new Error(`Trùng lịch ${klass.code} ${key}`);
        }
        roomsUsed.add(roomKey);
        teachersUsed.add(teacherKey);
      }
    }
  }
}

async function insertChunks<T extends Record<string, unknown>>(table: Parameters<ReturnType<typeof getDb>["insert"]>[0], rows: T[], size = 80) {
  const db = getDb();
  for (let index = 0; index < rows.length; index += size) {
    await db.insert(table).values(rows.slice(index, index + size) as never);
  }
}

export async function seed(options?: { replace?: boolean }) {
  assertNoOverlap();
  const db = getDb();
  const [existing] = await db.select({ id: users.id }).from(users).limit(1);
  if (existing && !options?.replace) {
    console.log("Đã có tài khoản, bỏ qua.");
    return;
  }
  if (existing) {
    await db.execute(sql`TRUNCATE attendance_audits, attendances, wifi_nonces, notifications, contact_messages, sessions, enrollments, parent_students, classes, rooms, users RESTART IDENTITY CASCADE`);
  }

  const passwordHash = await hashPassword(PASSWORD);
  const now = new Date();
  const monday = mondayOf(todayInput(now));
  const enrolledFrom = atVn("2026-09-01", 8, 0);
  const adminId = randomUUID();
  const roomIds = ROOM_PLANS.map(() => randomUUID());
  const teacherIds = TEACHERS.map(() => randomUUID());

  type StudentRow = {
    id: string;
    email: string;
    fullName: string;
    code: string;
    classCode: string;
    parentId: string;
    parentName: string;
    parentEmail: string;
    parentCode: string;
  };

  const students: StudentRow[] = [];
  const classStudents = new Map<string, StudentRow[]>();
  let studentSerial = 1001;
  let parentSerial = 1001;
  let nameCursor = 0;

  for (const teacher of TEACHERS) {
    for (const klass of teacher.classes) {
      const roster: StudentRow[] = [];
      for (let index = 0; index < klass.size; index += 1) {
        const code = `HV-${studentSerial}`;
        const parentCode = `PH-${parentSerial}`;
        const row: StudentRow = {
          id: randomUUID(),
          email: `hv${studentSerial}@aurevia.academy`,
          fullName: personName(nameCursor),
          code,
          classCode: klass.code,
          parentId: randomUUID(),
          parentName: guardianName(personName(nameCursor), nameCursor + 900),
          parentEmail: `ph${parentSerial}@aurevia.academy`,
          parentCode,
        };
        studentSerial += 1;
        parentSerial += 1;
        nameCursor += 1;
        roster.push(row);
        students.push(row);
      }
      classStudents.set(klass.code, roster);
    }
  }

  const extraEnrollment: { classCode: string; student: StudentRow }[] = [];
  const ielts = classStudents.get("IELTS-01") ?? [];
  const speaking = classStudents.get("SPK-01") ?? [];
  for (const student of ielts.slice(0, 6)) {
    if (!speaking.some((item) => item.id === student.id)) extraEnrollment.push({ classCode: "SPK-01", student });
  }
  const math = classStudents.get("MATH-01") ?? [];
  for (const student of math.slice(0, 4)) extraEnrollment.push({ classCode: "PHY-01", student });

  const siblingNotes: string[] = [];
  for (let index = 0; index < 8; index += 1) {
    const first = classStudents.get(TEACHERS[index % TEACHERS.length].classes[0].code)?.[index];
    const second = classStudents.get(TEACHERS[(index + 2) % TEACHERS.length].classes[1].code)?.[index + 1];
    if (!first || !second || first.parentId === second.parentId) continue;
    second.fullName = `${first.fullName.split(" ")[0]} ${second.fullName.split(" ").slice(1).join(" ")}`;
    second.parentId = first.parentId;
    second.parentName = first.parentName;
    second.parentEmail = first.parentEmail;
    second.parentCode = first.parentCode;
    siblingNotes.push(`${first.parentName} (${first.parentEmail}) theo dõi ${first.fullName} (${first.code}) và ${second.fullName} (${second.code}).`);
  }

  const parentById = new Map<string, StudentRow>();
  for (const student of students) {
    if (!parentById.has(student.parentId)) parentById.set(student.parentId, student);
  }

  await insertChunks(users, [
    { id: adminId, email: "admin@aurevia.academy", fullName: "Đỗ Anh Tuấn", code: "AD-0001", role: "ADMIN" as const, passwordHash, active: true },
    ...TEACHERS.map((teacher, index) => ({
      id: teacherIds[index],
      email: teacher.email,
      fullName: teacher.fullName,
      code: teacher.code,
      role: "TEACHER" as const,
      passwordHash,
      active: true,
    })),
    ...students.map((student) => ({
      id: student.id,
      email: student.email,
      fullName: student.fullName,
      code: student.code,
      role: "STUDENT" as const,
      passwordHash,
      active: true,
    })),
    ...[...parentById.values()].map((student) => ({
      id: student.parentId,
      email: student.parentEmail,
      fullName: student.parentName,
      code: student.parentCode,
      role: "PARENT" as const,
      passwordHash,
      active: true,
    })),
  ]);

  await insertChunks(
    parentStudents,
    students.map((student) => ({ parentId: student.parentId, studentId: student.id })),
  );

  await db.insert(rooms).values(
    ROOM_PLANS.map((room, index) => ({
      id: roomIds[index],
      name: room.name,
      ssidDisplay: room.ssid,
      agentUrl: "/api/dev/room-proof",
      secretEncrypted: encryptSecret(newRoomSecret()),
      active: true,
    })),
  );

  const classIds = new Map<string, string>();
  const classRows = TEACHERS.flatMap((teacher) =>
    teacher.classes.map((klass) => {
      const id = randomUUID();
      classIds.set(klass.code, id);
      return { id, code: klass.code, name: klass.name, subject: klass.subject };
    }),
  );
  await db.insert(classes).values(classRows);

  const enrollmentRows = TEACHERS.flatMap((teacher) =>
    teacher.classes.flatMap((klass) =>
      (classStudents.get(klass.code) ?? []).map((student) => ({
        classId: classIds.get(klass.code)!,
        studentId: student.id,
        activeFrom: enrolledFrom,
      })),
    ),
  );
  for (const extra of extraEnrollment) {
    enrollmentRows.push({ classId: classIds.get(extra.classCode)!, studentId: extra.student.id, activeFrom: enrolledFrom });
  }
  await insertChunks(enrollments, enrollmentRows);

  type BuiltSession = {
    id: string;
    classCode: string;
    classId: string;
    roomId: string;
    teacherId: string;
    startAt: Date;
    endAt: Date;
    status: "SCHEDULED" | "DONE" | "CANCELLED" | "RESCHEDULED";
    attendanceFinalizedAt: Date | null;
    slot: Slot;
  };

  const built: BuiltSession[] = [];
  for (const [teacherIndex, teacher] of TEACHERS.entries()) {
    for (const klass of teacher.classes) {
      for (const week of [-14, -7, 0, 7, 14]) {
        for (const slot of klass.slots) {
          const day = addVnDays(monday, week + slot.dow);
          const startAt = atVn(day, slot.hour, slot.minute);
          const endAt = new Date(startAt.getTime() + 90 * 60 * 1000);
          const cancelled = klass.code === "WRT-01" && week === -14 && slot.dow === klass.slots[0].dow;
          const moved = klass.code === "MATH-02" && week === 14 && slot.dow === klass.slots[0].dow;
          const ended = endAt.getTime() <= now.getTime();
          built.push({
            id: randomUUID(),
            classCode: klass.code,
            classId: classIds.get(klass.code)!,
            roomId: roomIds[slot.room],
            teacherId: teacherIds[teacherIndex],
            startAt,
            endAt,
            status: cancelled ? "CANCELLED" : moved ? "RESCHEDULED" : ended ? "DONE" : "SCHEDULED",
            attendanceFinalizedAt: cancelled || moved || !ended ? null : endAt,
            slot,
          });
        }
      }
    }
  }
  await insertChunks(
    sessions,
    built.map((session) => ({
      id: session.id,
      classId: session.classId,
      roomId: session.roomId,
      teacherId: session.teacherId,
      startAt: session.startAt,
      endAt: session.endAt,
      status: session.status,
      attendanceFinalizedAt: session.attendanceFinalizedAt,
    })),
  );

  const attendanceRows: (typeof attendances.$inferInsert)[] = [];
  const auditRows: (typeof attendanceAudits.$inferInsert)[] = [];
  let sessionIndex = 0;
  for (const session of built) {
    sessionIndex += 1;
    if (session.status === "CANCELLED" || session.status === "RESCHEDULED") continue;
    const roster = new Map<string, StudentRow>();
    for (const student of classStudents.get(session.classCode) ?? []) roster.set(student.id, student);
    for (const extra of extraEnrollment) {
      if (extra.classCode === session.classCode) roster.set(extra.student.id, extra.student);
    }
    let studentIndex = 0;
    for (const student of roster.values()) {
      studentIndex += 1;
      const roll = (studentIndex * 13 + sessionIndex * 7) % 20;
      const attendanceId = randomUUID();
      const open = session.endAt.getTime() > now.getTime();
      if (open) {
        attendanceRows.push({ id: attendanceId, sessionId: session.id, studentId: student.id, status: "PENDING" });
        continue;
      }
      if (roll < 14) {
        const manual = roll === 0;
        const checkedInAt = new Date(session.startAt.getTime() + (4 + (studentIndex % 8)) * 60 * 1000);
        attendanceRows.push({
          id: attendanceId,
          sessionId: session.id,
          studentId: student.id,
          status: "PRESENT",
          method: manual ? "MANUAL" : "WIFI",
          checkedInAt,
          matchedRoomId: manual ? null : session.roomId,
          confirmedBy: manual ? session.teacherId : null,
          reason: manual ? "Giáo viên xác nhận học viên có mặt, điểm danh Wi-Fi không ghi nhận." : null,
        });
        auditRows.push({
          id: randomUUID(),
          attendanceId,
          actorId: manual ? session.teacherId : student.id,
          fromStatus: "PENDING",
          toStatus: "PRESENT",
          reason: manual ? "Giáo viên xác nhận học viên có mặt, điểm danh Wi-Fi không ghi nhận." : null,
        });
      } else if (roll < 17) {
        const lateMinutes = 32 + (studentIndex % 4) * 3;
        attendanceRows.push({
          id: attendanceId,
          sessionId: session.id,
          studentId: student.id,
          status: "LATE",
          method: "WIFI",
          lateMinutes,
          checkedInAt: new Date(session.startAt.getTime() + lateMinutes * 60 * 1000),
          matchedRoomId: session.roomId,
        });
        auditRows.push({
          id: randomUUID(),
          attendanceId,
          actorId: student.id,
          fromStatus: "PENDING",
          toStatus: "LATE",
        });
      } else {
        attendanceRows.push({
          id: attendanceId,
          sessionId: session.id,
          studentId: student.id,
          status: "ABSENT",
          method: "SYSTEM",
          reason: REASON_NO_CHECKIN,
        });
        auditRows.push({
          id: randomUUID(),
          attendanceId,
          actorId: null,
          fromStatus: "PENDING",
          toStatus: "ABSENT",
          reason: REASON_NO_CHECKIN,
        });
      }
    }
  }
  await insertChunks(attendances, attendanceRows);
  await insertChunks(attendanceAudits, auditRows);

  const notificationRows: (typeof notifications.$inferInsert)[] = [];
  for (const [teacherIndex, teacher] of TEACHERS.entries()) {
    for (const klass of teacher.classes) {
      const upcoming = built
        .filter((session) => session.classCode === klass.code && session.status === "SCHEDULED" && session.startAt.getTime() > now.getTime())
        .sort((a, b) => a.startAt.getTime() - b.startAt.getTime())[0];
      if (!upcoming) continue;
      const when = `${WEEKDAYS[upcoming.slot.dow]} ${clock(upcoming.slot.hour, upcoming.slot.minute, 0)}–${clock(upcoming.slot.hour, upcoming.slot.minute, 90)}`;
      const room = ROOM_PLANS[upcoming.slot.room];
      const body = `${klass.name} (${klass.code}) học ${when} tại ${room.name}. Kết nối Wi-Fi ${room.ssid} trước khi điểm danh. Giáo viên ${teacher.fullName}.`;
      notificationRows.push({
        id: randomUUID(),
        recipientId: teacherIds[teacherIndex],
        title: `Lịch dạy ${klass.code}`,
        body,
        eventType: "created",
        sessionId: upcoming.id,
      });
      for (const student of classStudents.get(klass.code) ?? []) {
        notificationRows.push({
          id: randomUUID(),
          recipientId: student.id,
          title: `Sắp đến buổi ${klass.name}`,
          body,
          eventType: "created",
          sessionId: upcoming.id,
        });
        notificationRows.push({
          id: randomUUID(),
          recipientId: student.parentId,
          title: `Lịch học của ${student.fullName}`,
          body: `${student.fullName} có buổi ${klass.name} vào ${when}, ${room.name}.`,
          eventType: "created",
          sessionId: upcoming.id,
        });
      }
    }
  }
  await insertChunks(notifications, notificationRows, 100);

  await db.insert(contactMessages).values([
    {
      fullName: "Nguyễn Thị Mai",
      email: "mai.nguyen.ielts@gmail.com",
      phone: "0903 448 216",
      message: "Chào trung tâm, tôi muốn hỏi sĩ số và học phí lớp IELTS Foundation buổi tối thứ Hai và thứ Năm.",
    },
    {
      fullName: "Trần Văn Khôi",
      email: "khoi.tran.piano@gmail.com",
      phone: "0918 662 034",
      message: "Bé nhà tôi 11 tuổi, muốn học Piano ca chiều. Nhờ tư vấn lịch Phòng nghệ thuật 302.",
    },
    {
      fullName: "Lê Phương Thảo",
      email: "thao.le.dev@gmail.com",
      phone: "0987 221 549",
      message: "Tôi quan tâm lớp Python cơ bản cho học sinh lớp 9, học tối thứ Hai. Có thể xem một buổi không?",
    },
  ]);

  const lines: string[] = [
    "# Tài khoản AUREVIA Academy",
    "",
    `Mật khẩu hiện tại của mọi tài khoản: \`${PASSWORD}\``,
    "",
    "Học viên và phụ huynh đăng nhập tại `/dang-nhap`. Giáo viên và quản trị đăng nhập tại `/gv/dang-nhap`.",
    "",
    `Đang có ${students.length} học viên, ${parentById.size} phụ huynh, ${TEACHERS.length} giáo viên, 18 lớp. Một số học viên học thêm lớp thứ hai. Một số anh chị em dùng chung tài khoản phụ huynh.`,
    "",
    "## Quản trị",
    "",
    "| Họ tên | Mã | Email |",
    "| --- | --- | --- |",
    "| Đỗ Anh Tuấn | AD-0001 | admin@aurevia.academy |",
    "",
    "## Giáo viên",
    "",
    "| Họ tên | Mã | Email | Lớp | Lịch |",
    "| --- | --- | --- | --- | --- |",
  ];
  for (const teacher of TEACHERS) {
    for (const klass of teacher.classes) {
      lines.push(`| ${teacher.fullName} | ${teacher.code} | ${teacher.email} | ${klass.code} · ${klass.name} | ${scheduleLine(klass.slots)} |`);
    }
  }
  lines.push("", "## Phụ huynh theo dõi hai học viên", "");
  for (const note of siblingNotes) lines.push(`- ${note}`);
  lines.push("", "## Học viên học thêm một lớp", "");
  for (const extra of extraEnrollment) {
    lines.push(`- ${extra.student.fullName} (${extra.student.code}, ${extra.student.email}) học thêm ${extra.classCode}, bên cạnh ${extra.student.classCode}.`);
  }

  for (const teacher of TEACHERS) {
    for (const klass of teacher.classes) {
      lines.push("", `## ${klass.code} · ${klass.name}`, "", `${klass.subject}. Giáo viên ${teacher.fullName}. ${scheduleLine(klass.slots)}. Wi-Fi ${ROOM_PLANS[klass.slots[0].room].ssid}.`, "");
      lines.push("| Học viên | Mã | Email | Phụ huynh | Mã phụ huynh | Email phụ huynh |");
      lines.push("| --- | --- | --- | --- | --- | --- |");
      for (const student of classStudents.get(klass.code) ?? []) {
        lines.push(`| ${student.fullName} | ${student.code} | ${student.email} | ${student.parentName} | ${student.parentCode} | ${student.parentEmail} |`);
      }
    }
  }
  lines.push("");
  mkdirSync(new URL("../tai-khoan", import.meta.url), { recursive: true });
  writeFileSync(new URL("../tai-khoan/Readme.md", import.meta.url), lines.join("\n"), "utf8");
  console.log(`Đã ghi ${students.length} học viên, ${parentById.size} phụ huynh, ${built.length} buổi. Xem tai-khoan/Readme.md`);
}
