import { NextResponse } from "next/server";
import { ServiceError } from "@/lib/errors";

export async function readJson(request: Request) {
  try {
    return (await request.json()) as Record<string, unknown>;
  } catch {
    throw new ServiceError("VALIDATION", "Dữ liệu không đọc được.", 400);
  }
}

export function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export async function handle(fn: () => Promise<NextResponse>) {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ServiceError) {
      return json({ code: error.code, message: error.message, field: error.field }, error.http);
    }
    console.error(error);
    return json({ code: "INTERNAL", message: "Hệ thống đang bận. Thử lại sau." }, 500);
  }
}
