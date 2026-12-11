import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { contactMessages, parentStudents, users } from "@/lib/db/schema";
import { ServiceError, isUniqueViolation } from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/password";
import { isRole, type Role } from "@/lib/roles";

function cleanEmail(value: string) {
  const email = value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ServiceError("VALIDATION", "Email không hợp lệ.", 400, "email");
  }
  return email;
}

function cleanCode(value: string) {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9-]{2,20}$/.test(code)) {
    throw new ServiceError("VALIDATION", "Mã người dùng chỉ gồm chữ, số và dấu gạch, từ 2 đến 20 ký tự.", 400, "code");
  }
  return code;
}

export async function listUsers(db: Db, role?: Role) {
  return db
    .select({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      code: users.code,
      role: users.role,
      active: users.active,
    })
    .from(users)
    .where(role ? eq(users.role, role) : undefined)
    .orderBy(asc(users.fullName));
}

export async function createUser(
  db: Db,
  input: { email: string; fullName: string; code: string; role: string; password: string },
) {
  if (!isRole(input.role)) throw new ServiceError("VALIDATION", "Vai trò không hợp lệ.", 400, "role");
  const fullName = input.fullName.trim();
  if (fullName.length < 2) throw new ServiceError("VALIDATION", "Thiếu họ tên.", 400, "fullName");
  if (input.password.length < 8) throw new ServiceError("VALIDATION", "Mật khẩu cần ít nhất 8 ký tự.", 400, "password");
  try {
    const [created] = await db
      .insert(users)
      .values({
        email: cleanEmail(input.email),
        fullName,
        code: cleanCode(input.code),
        role: input.role,
        passwordHash: await hashPassword(input.password),
        active: true,
      })
      .returning({ id: users.id });
    return created;
  } catch (error) {
    if (isUniqueViolation(error)) throw new ServiceError("VALIDATION", "Email hoặc mã người dùng đã tồn tại.", 409);
    throw error;
  }
}

async function assertAdminRemains(db: Db, userId: string, nextRole: Role, nextActive: boolean) {
  const [current] = await db.select().from(users).where(eq(users.id, userId));
  if (!current) throw new ServiceError("NOT_FOUND", "Không tìm thấy tài khoản.", 404);
  const losingAdmin = current.role === "ADMIN" && current.active && (nextRole !== "ADMIN" || !nextActive);
  if (!losingAdmin) return current;
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(users)
    .where(and(eq(users.role, "ADMIN"), eq(users.active, true)));
  if ((row?.total ?? 0) <= 1) {
    throw new ServiceError("VALIDATION", "Cần giữ ít nhất một admin đang hoạt động.", 409);
  }
  return current;
}

export async function updateUser(
  db: Db,
  actorId: string,
  userId: string,
  input: { fullName?: string; code?: string; role?: string; active?: boolean; password?: string },
) {
  const [existing] = await db.select().from(users).where(eq(users.id, userId));
  if (!existing) throw new ServiceError("NOT_FOUND", "Không tìm thấy tài khoản.", 404);
  const nextRole = input.role == null ? existing.role : input.role;
  if (!isRole(nextRole)) throw new ServiceError("VALIDATION", "Vai trò không hợp lệ.", 400, "role");
  const nextActive = input.active ?? existing.active;
  if (actorId === userId && nextActive === false) {
    throw new ServiceError("VALIDATION", "Bạn không thể tự khóa tài khoản đang dùng.", 409);
  }
  await assertAdminRemains(db, userId, nextRole, nextActive);
  const fullName = input.fullName == null ? existing.fullName : input.fullName.trim();
  if (fullName.length < 2) throw new ServiceError("VALIDATION", "Thiếu họ tên.", 400, "fullName");
  if (input.password && input.password.length < 8) {
    throw new ServiceError("VALIDATION", "Mật khẩu cần ít nhất 8 ký tự.", 400, "password");
  }
  try {
    await db
      .update(users)
      .set({
        fullName,
        code: input.code == null ? existing.code : cleanCode(input.code),
        role: nextRole,
        active: nextActive,
        ...(input.password ? { passwordHash: await hashPassword(input.password) } : {}),
      })
      .where(eq(users.id, userId));
  } catch (error) {
    if (isUniqueViolation(error)) throw new ServiceError("VALIDATION", "Email hoặc mã người dùng đã tồn tại.", 409);
    throw error;
  }
}

export async function changeOwnPassword(db: Db, userId: string, current: string, next: string) {
  if (next.length < 8) throw new ServiceError("VALIDATION", "Mật khẩu mới cần ít nhất 8 ký tự.", 400);
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) throw new ServiceError("NOT_FOUND", "Không tìm thấy tài khoản.", 404);
  const matches = await verifyPassword(current, user.passwordHash);
  if (!matches) throw new ServiceError("VALIDATION", "Mật khẩu hiện tại không đúng.", 400);
  await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, userId));
}

export async function linkParent(db: Db, parentId: string, studentId: string) {
  const [parent] = await db.select().from(users).where(eq(users.id, parentId));
  const [student] = await db.select().from(users).where(eq(users.id, studentId));
  if (!parent || parent.role !== "PARENT") throw new ServiceError("VALIDATION", "Tài khoản phụ huynh không hợp lệ.", 400);
  if (!student || student.role !== "STUDENT") throw new ServiceError("VALIDATION", "Tài khoản học viên không hợp lệ.", 400);
  try {
    await db.insert(parentStudents).values({ parentId, studentId });
  } catch (error) {
    if (isUniqueViolation(error)) throw new ServiceError("VALIDATION", "Liên kết này đã có.", 409);
    throw error;
  }
}

export async function unlinkParent(db: Db, parentId: string, studentId: string) {
  await db.delete(parentStudents).where(and(eq(parentStudents.parentId, parentId), eq(parentStudents.studentId, studentId)));
}

export async function listLinks(db: Db) {
  const parents = await listUsers(db, "PARENT");
  const nameOf = new Map(parents.map((parent) => [parent.id, parent]));
  const students = await listUsers(db, "STUDENT");
  const studentName = new Map(students.map((student) => [student.id, student]));
  const links = await db.select().from(parentStudents);
  return links.map((link) => ({
    parentId: link.parentId,
    studentId: link.studentId,
    parentName: nameOf.get(link.parentId)?.fullName ?? "Phụ huynh",
    studentName: studentName.get(link.studentId)?.fullName ?? "Học viên",
    studentCode: studentName.get(link.studentId)?.code ?? "",
  }));
}

export async function listChildren(db: Db, parentId: string) {
  const links = await db
    .select({ id: users.id, fullName: users.fullName, code: users.code })
    .from(parentStudents)
    .innerJoin(users, eq(users.id, parentStudents.studentId))
    .where(eq(parentStudents.parentId, parentId))
    .orderBy(asc(users.fullName));
  return links;
}

export async function assertParentLink(db: Db, parentId: string, studentId: string) {
  const [link] = await db
    .select()
    .from(parentStudents)
    .where(and(eq(parentStudents.parentId, parentId), eq(parentStudents.studentId, studentId)));
  if (!link) throw new ServiceError("ATT_FORBIDDEN", "Bạn không được xem dữ liệu của học viên này.", 403);
}

export async function saveContact(db: Db, input: { fullName?: string; email?: string; phone?: string; message?: string }) {
  const fullName = input.fullName?.trim() ?? "";
  const email = input.email?.trim().toLowerCase() ?? "";
  const message = input.message?.trim() ?? "";
  const phone = input.phone?.trim() || null;
  if (fullName.length < 2) throw new ServiceError("VALIDATION", "Thiếu họ tên.", 400, "fullName");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ServiceError("VALIDATION", "Email không hợp lệ.", 400, "email");
  if (message.length < 10 || message.length > 2000) {
    throw new ServiceError("VALIDATION", "Nội dung cần từ 10 đến 2000 ký tự.", 400, "message");
  }
  await db.insert(contactMessages).values({ fullName, email, phone, message });
}

export async function listContacts(db: Db) {
  return db.select().from(contactMessages).orderBy(sql`${contactMessages.createdAt} desc`).limit(20);
}
