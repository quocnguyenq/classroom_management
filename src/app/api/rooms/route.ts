import { handle, json, readJson, text } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { createRoom, listRooms } from "@/lib/rooms";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    return json(await listRooms(getDb()));
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const body = await readJson(request);
    const created = await createRoom(getDb(), {
      name: text(body.name),
      ssidDisplay: text(body.ssidDisplay),
      agentUrl: text(body.agentUrl),
      secret: text(body.secret),
    });
    return json(created, 201);
  });
}
