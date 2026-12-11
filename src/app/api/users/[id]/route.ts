import { handle, json, readJson, text } from "@/lib/api";
import { updateUser } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const actor = await requireUser(["ADMIN"]);
    const { id } = await context.params;
    const body = await readJson(request);
    await updateUser(getDb(), actor.id, id, {
      fullName: text(body.fullName),
      code: text(body.code),
      role: text(body.role),
      active: body.active === true || body.active === "true",
      password: text(body.password) || undefined,
    });
    return json({ ok: true });
  });
}
