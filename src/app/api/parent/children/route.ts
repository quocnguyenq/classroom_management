import { handle, json } from "@/lib/api";
import { listChildren } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    const user = await requireUser(["PARENT"]);
    return json(await listChildren(getDb(), user.id));
  });
}
