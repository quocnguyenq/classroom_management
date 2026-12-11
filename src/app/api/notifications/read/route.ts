import { handle, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { markRead } from "@/lib/notify";

export const runtime = "nodejs";

export async function POST() {
  return handle(async () => {
    const user = await requireUser();
    await markRead(getDb(), user.id);
    return json({ ok: true });
  });
}
