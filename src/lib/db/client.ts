import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import ws from "ws";
import { ServiceError } from "@/lib/errors";
import * as schema from "@/lib/db/schema";

neonConfig.webSocketConstructor = ws;

const globalForDb = globalThis as unknown as { pool?: Pool };

export type Db = NeonDatabase<typeof schema>;

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new ServiceError("NO_DATABASE", "Chưa cấu hình DATABASE_URL.", 500);
  }
  if (!globalForDb.pool) {
    globalForDb.pool = new Pool({ connectionString: url });
  }
  return drizzle(globalForDb.pool, { schema });
}

export async function closeDb() {
  if (globalForDb.pool) {
    await globalForDb.pool.end();
    globalForDb.pool = undefined;
  }
}
