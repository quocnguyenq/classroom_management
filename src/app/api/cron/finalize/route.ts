import { json } from "@/lib/api";
import { finalizeDueSessions } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

async function run(request: Request) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!secret || token !== secret) return json({ code: "FORBIDDEN", message: "Không được phép." }, 401);
  await finalizeDueSessions(getDb());
  return json({ ok: true });
}

export async function GET(request: Request) {
  return run(request);
}

export async function POST(request: Request) {
  return run(request);
}
