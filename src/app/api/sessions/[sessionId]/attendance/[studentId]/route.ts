import { handle, json, readJson, text } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { manualUpdate } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ sessionId: string; studentId: string }> }) {
  return handle(async () => {
    const user = await requireUser(["TEACHER", "ADMIN"]);
    const { sessionId, studentId } = await context.params;
    const body = await readJson(request);
    const late = body.lateMinutes == null || body.lateMinutes === "" ? null : Number(body.lateMinutes);
    await manualUpdate(getDb(), user, sessionId, studentId, {
      status: text(body.status),
      reason: text(body.reason),
      lateMinutes: Number.isFinite(late) ? late : null,
    });
    return json({ ok: true });
  });
}
