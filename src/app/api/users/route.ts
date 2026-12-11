import { handle, json, readJson, text } from "@/lib/api";
import { createUser, listUsers } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { isRole } from "@/lib/roles";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const role = new URL(request.url).searchParams.get("role") ?? "";
    return json(await listUsers(getDb(), isRole(role) ? role : undefined));
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    await requireUser(["ADMIN"]);
    const body = await readJson(request);
    const created = await createUser(getDb(), {
      email: text(body.email),
      fullName: text(body.fullName),
      code: text(body.code),
      role: text(body.role),
      password: text(body.password),
    });
    return json(created, 201);
  });
}
