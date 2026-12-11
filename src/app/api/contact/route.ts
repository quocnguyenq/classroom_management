import { handle, json, readJson, text } from "@/lib/api";
import { saveContact } from "@/lib/accounts";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(async () => {
    const body = await readJson(request);
    await saveContact(getDb(), {
      fullName: text(body.fullName),
      email: text(body.email),
      phone: text(body.phone),
      message: text(body.message),
    });
    return json({ ok: true }, 201);
  });
}
