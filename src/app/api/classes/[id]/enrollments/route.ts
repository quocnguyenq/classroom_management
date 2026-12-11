import { handle, json, readJson, text } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { enrollStudent, withdrawStudent } from "@/lib/schedule";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const { id } = await context.params;
    const body = await readJson(request);
    await enrollStudent(getDb(), id, text(body.studentId));
    return json({ ok: true });
  });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const { id } = await context.params;
    const body = await readJson(request);
    await withdrawStudent(getDb(), id, text(body.studentId));
    return json({ ok: true });
  });
}
