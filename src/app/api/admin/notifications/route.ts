import { handle, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { listAllNotifications } from "@/lib/notify";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    return json(await listAllNotifications(getDb()));
  });
}
