import { config } from "dotenv";
import { readFileSync } from "node:fs";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { closeDb } from "../src/lib/db/client";
import { seed } from "./seed";

config({ path: ".env" });
config({ path: ".env.local", override: true });

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Thiếu DATABASE_URL. Xem .env.example.");
  if (!/^[0-9a-fA-F]{64}$/.test(process.env.ROOM_SECRET_KEY ?? "")) {
    throw new Error("ROOM_SECRET_KEY phải là 64 ký tự hex.");
  }
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 16) {
    throw new Error("AUTH_SECRET cần ít nhất 16 ký tự.");
  }
  neonConfig.webSocketConstructor = ws;
  const pool = new Pool({ connectionString: url });
  const sql = readFileSync(new URL("../drizzle/0000_init.sql", import.meta.url), "utf8");
  const parts = sql
    .split("-- >>>")
    .map((part) => part.trim())
    .filter(Boolean);
  const client = await pool.connect();
  try {
    for (const part of parts) {
      const statement = part.endsWith(";") ? part : `${part};`;
      await client.query(statement);
    }
  } finally {
    client.release();
    await pool.end();
  }
  await seed();
  await closeDb();
  console.log("Schema và seed đã xong.");
}

main().catch(async (error) => {
  console.error(error instanceof Error ? error.message : error);
  await closeDb().catch(() => undefined);
  process.exit(1);
});
