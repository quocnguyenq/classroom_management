import { handle, json } from "@/lib/api";
import { assertParentLink } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { scheduleForStudent } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ studentId: string }> }) {
  return handle(async () => {
    const user = await requireUser(["PARENT"]);
    const { studentId } = await context.params;
    const db = getDb();
    await assertParentLink(db, user.id, studentId);
    return json(await scheduleForStudent(db, studentId));
  });
}
