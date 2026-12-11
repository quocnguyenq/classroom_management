import { handle, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { listMyNotifications } from "@/lib/notify";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return json(await listMyNotifications(getDb(), user.id));
  });
}
