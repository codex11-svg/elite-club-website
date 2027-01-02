import type { NextRequest } from "next/server";
import { database } from "@/lib/privateStore";
import { authorizeAdminRequest, hasBlobConfig } from "@/lib/serverAuth";
import { siteUrl } from "@/lib/seo";

export async function GET(req: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  // Owner cookies are self-contained. No staff record can grant owner access.
  const auth = authorizeAdminRequest(req, {});
  if (!auth.ok || !auth.session.isOwner) {
    return Response.json({ error: "Owner access required" }, { status: 403, headers });
  }
  let writable = false;
  let recent = false;
  try {
    const { rows } = await database().query(`
      SELECT bool_and(has_table_privilege(t,'SELECT') AND has_table_privilege(t,'INSERT')
        AND has_table_privilege(t,'UPDATE') AND has_table_privilege(t,'DELETE'))
        AND NOT pg_is_in_recovery() AND current_setting('transaction_read_only')='off' AS writable,
        EXISTS(SELECT FROM elite_private.documents WHERE key LIKE 'backups/%'
          AND updated_at > now() - interval '36 hours') AS recent
      FROM unnest(ARRAY['elite_private.documents','elite_private.members',
        'elite_private.registrations']) AS tables(t)`);
    writable = rows[0].writable;
    recent = rows[0].recent;
  } catch {
    // Don't expose infrastructure details or connection errors.
  }
  const secrets = [process.env.ADMIN_UPLOAD_KEY, process.env.CRON_SECRET, process.env.SESSION_SECRET];
  return Response.json({
    environment: process.env.VERCEL_ENV || "local",
    origin: siteUrl,
    checks: [
      ["Database permissions", writable, "Connect PostgreSQL and apply scripts/private.sql."],
      ["Owner, session and cron keys", secrets.every(s => s && s.trim().length >= 32)
        && new Set(secrets).size === 3, "Use three distinct random keys of at least 32 characters."],
      ["Image storage configured", await hasBlobConfig(), "Connect a public Blob store for images."],
      ["Canonical URL set explicitly", Boolean(process.env.NEXT_PUBLIC_SITE_URL) && siteUrl.startsWith("https://"),
        "Set NEXT_PUBLIC_SITE_URL before building."],
      ["Content snapshot in last 36 hours", recent, "Check the daily cron after saving content. Empty sites skip snapshots."],
    ],
  }, { headers });
}
