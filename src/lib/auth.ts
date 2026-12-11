import { cookies } from "next/headers";
import { ServiceError } from "@/lib/errors";
import type { Role } from "@/lib/roles";
import { readSessionToken, SESSION_COOKIE, type SessionUser } from "@/lib/session-token";

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return readSessionToken(token);
}

export async function requireUser(roles?: Role[]) {
  const user = await getSession();
  if (!user) throw new ServiceError("AUTH", "Bạn cần đăng nhập.", 401);
  if (roles && !roles.includes(user.role)) {
    throw new ServiceError("ATT_FORBIDDEN", "Bạn không có quyền thực hiện việc này.", 403);
  }
  return user;
}
