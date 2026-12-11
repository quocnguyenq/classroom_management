import { handle, json, readJson, text } from "@/lib/api";
import { changeOwnPassword } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson(request);
    await changeOwnPassword(getDb(), user.id, text(body.current), text(body.next));
    return json({ ok: true });
  });
}
