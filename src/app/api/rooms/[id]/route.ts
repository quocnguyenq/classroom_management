import { handle, json, readJson, text } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { updateRoom } from "@/lib/rooms";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const { id } = await context.params;
    const body = await readJson(request);
    await updateRoom(getDb(), id, {
      name: text(body.name),
      ssidDisplay: text(body.ssidDisplay),
      agentUrl: text(body.agentUrl),
      active: body.active === true || body.active === "true",
    });
    return json({ ok: true });
  });
}
