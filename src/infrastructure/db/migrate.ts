import { readFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

export async function runMigrations(pool: Pool) {
  const schemaPath = path.resolve(process.cwd(), "db/schema.sql");
  const sql = await readFile(schemaPath, "utf-8");
  await pool.query(sql);
}
