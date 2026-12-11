import { sql } from "drizzle-orm";
import { json } from "@/lib/api";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function GET() {
  try {
    await getDb().execute(sql`select 1`);
    return json({ ok: true });
  } catch {
    return json({ ok: false }, 500);
  }
}
