import { and, asc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { rooms, sessions } from "@/lib/db/schema";
import { ServiceError } from "@/lib/errors";
import { encryptSecret, newRoomSecret } from "@/lib/secrets";

export async function listRooms(db: Db) {
  const rows = await db.select().from(rooms).orderBy(asc(rooms.name));
  return rows.map((room) => ({
    id: room.id,
    name: room.name,
    ssidDisplay: room.ssidDisplay,
    agentUrl: room.agentUrl,
    active: room.active,
    simulated: room.agentUrl.startsWith("/api/dev/room-proof"),
  }));
}

function required(value: string | undefined, field: string, label: string) {
  const text = value?.trim() ?? "";
  if (!text) throw new ServiceError("VALIDATION", `Thiếu ${label}.`, 400, field);
  return text;
}

export async function createRoom(db: Db, input: { name?: string; ssidDisplay?: string; agentUrl?: string; secret?: string }) {
  const name = required(input.name, "name", "tên phòng");
  const ssidDisplay = required(input.ssidDisplay, "ssidDisplay", "tên Wi-Fi hiển thị");
  const agentUrl = required(input.agentUrl, "agentUrl", "địa chỉ Room Agent");
  const secret = required(input.secret, "secret", "bí mật HMAC");
  if (secret.length < 16) throw new ServiceError("VALIDATION", "Bí mật cần ít nhất 16 ký tự.", 400, "secret");
  const [created] = await db
    .insert(rooms)
    .values({ name, ssidDisplay, agentUrl, secretEncrypted: encryptSecret(secret), active: true })
    .returning({ id: rooms.id });
  return { id: created.id, secret };
}

export async function updateRoom(
  db: Db,
  id: string,
  input: { name?: string; ssidDisplay?: string; agentUrl?: string; active?: boolean },
) {
  const [current] = await db.select().from(rooms).where(eq(rooms.id, id));
  if (!current) throw new ServiceError("NOT_FOUND", "Không tìm thấy phòng.", 404);
  const name = input.name == null ? current.name : required(input.name, "name", "tên phòng");
  const ssidDisplay = input.ssidDisplay == null ? current.ssidDisplay : required(input.ssidDisplay, "ssidDisplay", "tên Wi-Fi hiển thị");
  const agentUrl = input.agentUrl == null ? current.agentUrl : required(input.agentUrl, "agentUrl", "địa chỉ Room Agent");
  if (input.active === false && current.active) {
    const busy = await db
      .select({ id: sessions.id })
      .from(sessions)
      .where(and(eq(sessions.roomId, id), inArray(sessions.status, ["SCHEDULED", "IN_PROGRESS"])));
    if (busy.length) {
      throw new ServiceError("VALIDATION", "Không thể ngừng phòng vì còn buổi học đã lên lịch hoặc đang diễn ra.", 409);
    }
  }
  await db.update(rooms).set({ name, ssidDisplay, agentUrl, active: input.active ?? current.active }).where(eq(rooms.id, id));
}

export async function rotateRoomSecret(db: Db, id: string) {
  const [current] = await db.select().from(rooms).where(eq(rooms.id, id));
  if (!current) throw new ServiceError("NOT_FOUND", "Không tìm thấy phòng.", 404);
  const secret = newRoomSecret();
  await db.update(rooms).set({ secretEncrypted: encryptSecret(secret) }).where(eq(rooms.id, id));
  return { secret };
}
