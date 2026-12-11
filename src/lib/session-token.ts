import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";
import { isRole, type Role } from "@/lib/roles";

export const SESSION_COOKIE = "aurevia_session";

export type SessionUser = {
  id: string;
  role: Role;
  name: string;
  code: string;
};

function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) return null;
  return new TextEncoder().encode(secret);
}

export async function signSession(user: SessionUser) {
  const secret = key();
  if (!secret) throw new Error("AUTH_SECRET chưa được cấu hình.");
  return new SignJWT({ role: user.role, name: user.name, code: user.code })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function readSessionToken(token: string): Promise<SessionUser | null> {
  const secret = key();
  if (!secret) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub || typeof payload.role !== "string" || !isRole(payload.role)) return null;
    return {
      id: payload.sub,
      role: payload.role,
      name: typeof payload.name === "string" ? payload.name : "",
      code: typeof payload.code === "string" ? payload.code : "",
    };
  } catch {
    return null;
  }
}
