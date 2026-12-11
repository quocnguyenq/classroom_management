import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["STUDENT", "PARENT", "TEACHER", "ADMIN"]);
export const sessionStatus = pgEnum("session_status", ["SCHEDULED", "IN_PROGRESS", "DONE", "CANCELLED", "RESCHEDULED"]);
export const attendanceStatus = pgEnum("attendance_status", ["PENDING", "PRESENT", "LATE", "ABSENT"]);
export const attendanceMethod = pgEnum("attendance_method", ["WIFI", "MANUAL", "SYSTEM"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  code: text("code").notNull().unique(),
  role: userRole("role").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const parentStudents = pgTable(
  "parent_students",
  {
    parentId: uuid("parent_id")
      .notNull()
      .references(() => users.id),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
  },
  (table) => [primaryKey({ columns: [table.parentId, table.studentId] })],
);

export const rooms = pgTable("rooms", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  ssidDisplay: text("ssid_display").notNull(),
  agentUrl: text("agent_url").notNull(),
  secretEncrypted: text("secret_encrypted").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const classes = pgTable("classes", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const enrollments = pgTable(
  "enrollments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
    activeFrom: timestamp("active_from", { withTimezone: true }).notNull(),
    activeTo: timestamp("active_to", { withTimezone: true }),
  },
  (table) => [uniqueIndex("enrollments_class_student").on(table.classId, table.studentId)],
);

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  classId: uuid("class_id")
    .notNull()
    .references(() => classes.id),
  roomId: uuid("room_id")
    .notNull()
    .references(() => rooms.id),
  teacherId: uuid("teacher_id")
    .notNull()
    .references(() => users.id),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  status: sessionStatus("status").notNull().default("SCHEDULED"),
  attendanceFinalizedAt: timestamp("attendance_finalized_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const attendances = pgTable(
  "attendances",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
    status: attendanceStatus("status").notNull(),
    method: attendanceMethod("method"),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    lateMinutes: integer("late_minutes"),
    reason: text("reason"),
    confirmedBy: uuid("confirmed_by").references(() => users.id),
    matchedRoomId: uuid("matched_room_id").references(() => rooms.id),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("attendances_session_student").on(table.sessionId, table.studentId),
    check("attendances_pending_method", sql`${table.status} <> 'PENDING' OR ${table.method} IS NULL`),
    check("attendances_late_minutes", sql`${table.status} <> 'LATE' OR (${table.lateMinutes} IS NOT NULL AND ${table.lateMinutes} >= 1)`),
    check("attendances_present_minutes", sql`${table.status} <> 'PRESENT' OR ${table.lateMinutes} IS NULL`),
    check("attendances_absent_minutes", sql`${table.status} <> 'ABSENT' OR ${table.lateMinutes} IS NULL`),
    check("attendances_wifi_time", sql`${table.method} IS DISTINCT FROM 'WIFI' OR ${table.checkedInAt} IS NOT NULL`),
    check(
      "attendances_system_reason",
      sql`${table.method} IS DISTINCT FROM 'SYSTEM' OR ${table.reason} IN ('Quá thời gian điểm danh', 'Không điểm danh')`,
    ),
  ],
);

export const attendanceAudits = pgTable("attendance_audits", {
  id: uuid("id").primaryKey().defaultRandom(),
  attendanceId: uuid("attendance_id")
    .notNull()
    .references(() => attendances.id, { onDelete: "cascade" }),
  actorId: uuid("actor_id").references(() => users.id),
  fromStatus: attendanceStatus("from_status"),
  toStatus: attendanceStatus("to_status").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const wifiNonces = pgTable("wifi_nonces", {
  nonce: text("nonce").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  recipientId: uuid("recipient_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  eventType: text("event_type").notNull(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  readAt: timestamp("read_at", { withTimezone: true }),
});

export const contactMessages = pgTable("contact_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
