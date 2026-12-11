import { handle, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { scheduleForStudent } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    const user = await requireUser(["STUDENT"]);
    return json(await scheduleForStudent(getDb(), user.id));
  });
}
