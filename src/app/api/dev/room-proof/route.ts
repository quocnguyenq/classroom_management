import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { json, readJson, text } from "@/lib/api";
import { getDb } from "@/lib/db/client";
import { rooms } from "@/lib/db/schema";
import { clientIp, signProof } from "@/lib/proof";
import { decryptSecret } from "@/lib/secrets";
import { toSec } from "@/lib/time";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (process.env.ALLOW_SIMULATED_AGENT !== "true") return json({ message: "Not found" }, 404);
  const body = await readJson(request).catch(() => ({}));
  const roomId = text((body as { roomId?: unknown }).roomId);
  if (!roomId) return json({ message: "Thiếu phòng." }, 400);
  const db = getDb();
  const [room] = await db.select().from(rooms).where(eq(rooms.id, roomId));
  if (!room || !room.active || !room.agentUrl.startsWith("/api/dev/room-proof")) {
    return json({ message: "Not found" }, 404);
  }
  const token = signProof(decryptSecret(room.secretEncrypted), {
    room_id: room.id,
    exp: toSec(new Date()) + 60,
    nonce: randomBytes(16).toString("base64url"),
    egress_ip: clientIp(request),
  });
  return json({ token, expiresIn: 60 });
}
