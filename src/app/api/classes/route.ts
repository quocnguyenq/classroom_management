import { handle, json, readJson, text } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { createClass, listClasses } from "@/lib/schedule";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    return json(await listClasses(getDb()));
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const body = await readJson(request);
    const created = await createClass(getDb(), { code: text(body.code), name: text(body.name), subject: text(body.subject) });
    return json({ id: created.id }, 201);
  });
}
