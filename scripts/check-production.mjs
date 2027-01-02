// Read-only check. Never provision or migrate a database from a build.
import { Client } from "pg";

async function check() {
  const env = process.env;
  const missing = ["DATABASE_URL", "ADMIN_UPLOAD_KEY", "SESSION_SECRET", "CRON_SECRET", "NEXT_PUBLIC_SITE_URL"]
    .filter(name => !env[name]?.trim());
  if (missing.length) throw new Error("Missing production settings: " + missing.join(", "));
  const keys = [env.ADMIN_UPLOAD_KEY, env.SESSION_SECRET, env.CRON_SECRET];
  if (new Set(keys).size !== keys.length || keys.slice(1).some(key => key.trim().length < 32)) {
    throw new Error("Use distinct keys and long random session and cron secrets.");
  }
  if (!URL.canParse(env.NEXT_PUBLIC_SITE_URL) || !env.NEXT_PUBLIC_SITE_URL.startsWith("https://") ||
      new URL(env.NEXT_PUBLIC_SITE_URL).origin !== env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTPS origin.");
  }
  let db;
  try {
    db = new Client({ connectionString: env.DATABASE_URL, connectionTimeoutMillis: 8000, query_timeout: 10000 });
    await db.connect();
    const { rows } = await db.query(`
      SELECT bool_and(has_table_privilege(t,'SELECT') AND has_table_privilege(t,'INSERT')
        AND has_table_privilege(t,'UPDATE') AND has_table_privilege(t,'DELETE'))
        AND NOT pg_is_in_recovery() AND current_setting('transaction_read_only')='off' AS usable
      FROM unnest(ARRAY['elite_private.documents','elite_private.members',
        'elite_private.registrations']) AS tables(t)`);
    await db.query(`SELECT d.key,d.data,d.updated_at,m.pass_id,m.access_hash,m.profile,m.status,m.created_at,
      r.event_id,r.pass_id,r.registered_at,r.attended_at FROM elite_private.documents d,
      elite_private.members m,elite_private.registrations r LIMIT 0`);
    if (!rows[0].usable) throw new Error();
  } catch {
    throw new Error("Check DATABASE_URL connectivity, scripts/private.sql and table permissions.");
  } finally {
    await db?.end().catch(() => {});
  }
  console.log("Production settings and private schema checks passed.");
}

if (process.env.VERCEL_ENV === "production" || process.argv.includes("--check")) {
  await check().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
