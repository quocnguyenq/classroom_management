import { handle, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getRoster } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ sessionId: string }> }) {
  return handle(async () => {
    const user = await requireUser(["TEACHER", "ADMIN"]);
    const { sessionId } = await context.params;
    return json(await getRoster(getDb(), user, sessionId));
  });
}
