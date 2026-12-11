import { handle, json, readJson, text } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { checkIn } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";
import { clientIp } from "@/lib/proof";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(async () => {
    const user = await requireUser(["STUDENT"]);
    const body = await readJson(request);
    const sessionId = text(body.sessionId) || undefined;
    const proofToken = text(body.proofToken) || undefined;
    const result = await checkIn(getDb(), user.id, sessionId, proofToken, clientIp(request));
    return json(result.body, result.http);
  });
}
