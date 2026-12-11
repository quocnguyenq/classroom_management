import { createHmac, timingSafeEqual } from "node:crypto";

export type ProofBody = {
  room_id: string;
  exp: number;
  nonce: string;
  egress_ip: string;
};

export function signProof(secret: string, body: ProofBody) {
  const payload = Buffer.from(JSON.stringify(body)).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySignature(secret: string, token: string): ProofBody | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const actualBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) return null;
  try {
    const json = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<ProofBody>;
    if (!json || typeof json.room_id !== "string" || typeof json.exp !== "number") return null;
    if (typeof json.nonce !== "string" || typeof json.egress_ip !== "string") return null;
    if (!json.room_id || !json.nonce || json.nonce.length > 200 || !json.egress_ip) return null;
    if (!Number.isFinite(json.exp)) return null;
    return {
      room_id: json.room_id,
      exp: json.exp,
      nonce: json.nonce,
      egress_ip: json.egress_ip,
    };
  } catch {
    return null;
  }
}

export function normalizeIp(ip: string) {
  const value = ip.trim();
  if (value === "::1" || value === "::ffff:127.0.0.1") return "127.0.0.1";
  if (value.startsWith("::ffff:")) return value.slice(7);
  return value;
}

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return normalizeIp(forwarded.split(",")[0] ?? "");
  const real = request.headers.get("x-real-ip");
  if (real) return normalizeIp(real);
  return "0.0.0.0";
}
