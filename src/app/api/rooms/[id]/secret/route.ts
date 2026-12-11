import { handle, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { rotateRoomSecret } from "@/lib/rooms";

export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const { id } = await context.params;
    return json(await rotateRoomSecret(getDb(), id));
  });
}
