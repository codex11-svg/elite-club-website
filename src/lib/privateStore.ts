import { pool } from "@/db";
import type { PoolClient } from "pg";

export function hasPrivateStore() {
  return Boolean(pool);
}

export function database() {
  if (!pool) throw new Error("Private storage is not configured.");
  return pool;
}

export async function readDocument<T>(key: string, fallback: T, client?: PoolClient): Promise<T> {
  if (!pool) return fallback;
  const { rows } = await (client ?? pool).query(
    "SELECT data FROM elite_private.documents WHERE key=$1", [key]
  );
  return rows.length ? rows[0].data as T : fallback;
}

export async function writeDocument(key: string, data: unknown) {
  await database().query(
    `INSERT INTO elite_private.documents(key,data) VALUES ($1,$2)
     ON CONFLICT (key) DO UPDATE SET data=excluded.data, updated_at=now()`,
    [key, JSON.stringify(data)]
  );
}

export async function transaction<T>(work: (client: PoolClient) => Promise<T>) {
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
