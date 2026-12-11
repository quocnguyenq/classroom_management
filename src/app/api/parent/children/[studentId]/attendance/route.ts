import { handle, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getParentAttendance } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ studentId: string }> }) {
  return handle(async () => {
    const user = await requireUser(["PARENT"]);
    const { studentId } = await context.params;
    return json(await getParentAttendance(getDb(), user.id, studentId));
  });
}
