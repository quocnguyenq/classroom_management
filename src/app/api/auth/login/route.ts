import { eq } from "drizzle-orm";
import { handle, json, readJson, text } from "@/lib/api";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { ServiceError } from "@/lib/errors";
import { verifyPassword } from "@/lib/password";
import { isStaff } from "@/lib/roles";
import { signSession, SESSION_COOKIE } from "@/lib/session-token";
import { cookies } from "next/headers";

export const runtime = "nodejs";

function safeNext(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

export async function POST(request: Request) {
  return handle(async () => {
    const body = await readJson(request);
    const email = text(body.email).trim().toLowerCase();
    const password = text(body.password);
    const portal = text(body.portal);
    const db = getDb();
    const [user] = await db.select().from(users).where(eq(users.email, email));
    const matches = user ? await verifyPassword(password, user.passwordHash) : false;
    if (!user || !matches) throw new ServiceError("AUTH", "Email hoặc mật khẩu không đúng.", 401);
    if (!user.active) throw new ServiceError("AUTH", "Tài khoản đã bị khóa. Liên hệ admin.", 403);
    const staff = isStaff(user.role);
    if (portal === "staff" && !staff) {
      throw new ServiceError("AUTH", "Tài khoản học viên đăng nhập tại trang chủ: /dang-nhap", 403);
    }
    if (portal === "student" && staff) {
      throw new ServiceError("AUTH", "Tài khoản giáo viên đăng nhập tại cổng giáo viên: /gv/dang-nhap", 403);
    }
    const token = await signSession({ id: user.id, role: user.role, name: user.fullName, code: user.code });
    const jar = await cookies();
    jar.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    const fallback = staff ? "/gv" : "/";
    return json({ redirect: safeNext(body.next, fallback) });
  });
}
