import { config } from "dotenv";
import { closeDb } from "../src/lib/db/client";
import { seed } from "./seed";

config({ path: ".env" });
config({ path: ".env.local", override: true });

async function main() {
  await seed({ replace: true });
  await closeDb();
}

main().catch(async (error) => {
  console.error(error instanceof Error ? error.message : error);
  await closeDb().catch(() => undefined);
  process.exit(1);
});
