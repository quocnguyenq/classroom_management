import { cookies } from "next/headers";
import { json } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session-token";

export async function POST() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return json({ ok: true });
}
