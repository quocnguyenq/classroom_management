import { describe, expect, it } from "vitest";
import { normalizeIp, signProof, verifySignature } from "@/lib/proof";

const secret = "room-secret-value";
const body = {
  room_id: "room-1",
  exp: 1_700_000_000,
  nonce: "nonce-1",
  egress_ip: "203.0.113.10",
};

describe("room proof token", () => {
  it("ký và đọc lại đúng thân token", () => {
    const token = signProof(secret, body);
    expect(verifySignature(secret, token)).toEqual(body);
  });

  it("từ chối sai bí mật hoặc token bị sửa", () => {
    const token = signProof(secret, body);
    expect(verifySignature("other-secret", token)).toBeNull();
    expect(verifySignature(secret, `${token}x`)).toBeNull();
    expect(verifySignature(secret, "not-a-token")).toBeNull();
  });

  it("chuẩn hóa IP localhost", () => {
    expect(normalizeIp("::ffff:127.0.0.1")).toBe("127.0.0.1");
    expect(normalizeIp("::ffff:203.0.113.10")).toBe("203.0.113.10");
  });
});
