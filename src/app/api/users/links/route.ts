import { handle, json, readJson, text } from "@/lib/api";
import { linkParent, unlinkParent } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const body = await readJson(request);
    await linkParent(getDb(), text(body.parentId), text(body.studentId));
    return json({ ok: true });
  });
}

export async function DELETE(request: Request) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const body = await readJson(request);
    await unlinkParent(getDb(), text(body.parentId), text(body.studentId));
    return json({ ok: true });
  });
}
