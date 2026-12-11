#!/usr/bin/env node
/**
 * Room Agent chạy trên một máy trong mạng phòng học.
 * Ký token 60 giây. egress_ip là IP ra ngoài của chính máy này, không lấy IP của học viên.
 * Giữ cùng thứ tự khóa JSON với src/lib/proof.ts: room_id, exp, nonce, egress_ip.
 *
 *   ROOM_ID=... ROOM_SECRET=... ALLOWED_ORIGIN=https://ten-app.vercel.app node agent/room-agent.mjs
 */
import { createHmac, randomBytes } from "node:crypto";
import { createServer } from "node:http";

const roomId = process.env.ROOM_ID ?? "";
const secret = process.env.ROOM_SECRET ?? "";
const port = Number(process.env.PORT ?? 8787);
const allowedOrigin = process.env.ALLOWED_ORIGIN || "*";

if (!roomId || !secret) {
  console.error("Cần ROOM_ID và ROOM_SECRET.");
  process.exit(1);
}

let egressCache = { ip: "", at: 0 };

async function egressIp() {
  if (process.env.EGRESS_IP) return process.env.EGRESS_IP.trim();
  if (egressCache.ip && Date.now() - egressCache.at < 5 * 60 * 1000) return egressCache.ip;
  const response = await fetch("https://api.ipify.org");
  if (!response.ok) throw new Error("Không lấy được IP ra ngoài của phòng.");
  egressCache = { ip: (await response.text()).trim(), at: Date.now() };
  return egressCache.ip;
}

function sign(body) {
  const payload = Buffer.from(JSON.stringify(body)).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

const server = createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, roomId }));
    return;
  }
  if (req.method !== "POST" || !req.url?.startsWith("/aurevia/proof")) {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: "Not found" }));
    return;
  }
  try {
    const ip = await egressIp();
    const exp = Math.floor(Date.now() / 1000) + 60;
    const token = sign({
      room_id: roomId,
      exp,
      nonce: randomBytes(16).toString("base64url"),
      egress_ip: ip,
    });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ token, expiresIn: 60 }));
  } catch (error) {
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: error instanceof Error ? error.message : "Agent lỗi" }));
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Room Agent lắng nghe cổng ${port} cho phòng ${roomId}`);
});
