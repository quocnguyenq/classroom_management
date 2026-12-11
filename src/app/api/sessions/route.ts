import { handle, json, readJson, text } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { createSession, listSessions } from "@/lib/schedule";
import { ServiceError } from "@/lib/errors";
import { parseVnLocal } from "@/lib/time";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser(["TEACHER", "ADMIN"]);
    const url = new URL(request.url);
    return json(
      await listSessions(getDb(), {
        q: url.searchParams.get("q") ?? undefined,
        day: url.searchParams.get("ngay") ?? undefined,
        classId: url.searchParams.get("lop") ?? undefined,
        teacherId: user.role === "ADMIN" ? undefined : user.id,
      }),
    );
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const body = await readJson(request);
    const start = parseVnLocal(text(body.startLocal));
    const end = parseVnLocal(text(body.endLocal));
    if (!start || !end) throw new ServiceError("VALIDATION", "Giờ bắt đầu hoặc kết thúc không hợp lệ.", 400);
    const created = await createSession(getDb(), {
      classId: text(body.classId),
      roomId: text(body.roomId),
      teacherId: text(body.teacherId),
      start,
      end,
    });
    return json({ id: created.id }, 201);
  });
}
