import { handle, json, readJson, text } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { ServiceError } from "@/lib/errors";
import type { StoredSessionStatus } from "@/lib/labels";
import { updateSession } from "@/lib/schedule";
import { parseVnLocal } from "@/lib/time";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const { sessionId } = await context.params;
    const body = await readJson(request);
    const start = parseVnLocal(text(body.startLocal));
    const end = parseVnLocal(text(body.endLocal));
    if (!start || !end) throw new ServiceError("VALIDATION", "Giờ bắt đầu hoặc kết thúc không hợp lệ.", 400);
    const status = text(body.status) as StoredSessionStatus;
    await updateSession(getDb(), sessionId, {
      roomId: text(body.roomId),
      teacherId: text(body.teacherId),
      start,
      end,
      status,
    });
    return json({ ok: true });
  });
}
