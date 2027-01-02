import { boardKey } from "@/lib/discoverStore";
import { NextRequest, NextResponse } from "next/server";
import { transaction, hasPrivateStore } from "@/lib/privateStore";
import { CONTENT_PATH, safeEqual } from "@/lib/serverAuth";
import { logJson, makeRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

const BACKUP_PREFIX = "backups/site-content-";
const MAX_BACKUPS_TO_KEEP = 14;

export async function GET(req: NextRequest) {
  const requestId = makeRequestId(req.headers.get("x-request-id"));
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured in environment variables." },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get("authorization") || "";
  const expected = `Bearer ${cronSecret}`;
  if (!safeEqual(authHeader, expected)) {
    logJson("warn", "backup_unauthorized", { route: "/api/cron/backup" }, requestId);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!hasPrivateStore()) {
    return NextResponse.json(
      { error: "Private database is not connected." },
      { status: 503 }
    );
  }

  try {
    const snapshotPath = BACKUP_PREFIX + new Date().toISOString().slice(0, 10) + ".json";
    const result = await transaction(async client => {
      const saved = await client.query(
        `INSERT INTO elite_private.documents(key,data) SELECT $1,data FROM elite_private.documents WHERE key=$2
         ON CONFLICT(key) DO UPDATE SET data=excluded.data, updated_at=now()
         RETURNING octet_length(data::text) AS bytes`, [snapshotPath, CONTENT_PATH]);
      const hubPath = snapshotPath.replace("site-content-", "student-hub-");
      const hub = await client.query(
        `INSERT INTO elite_private.documents(key,data) SELECT $1,data FROM elite_private.documents WHERE key=$2
         ON CONFLICT(key) DO UPDATE SET data=excluded.data, updated_at=now()
         RETURNING octet_length(data::text) AS bytes`, [hubPath, boardKey]);
      if (!saved.rowCount && !hub.rowCount) return null;
      const removed = await client.query(
        `DELETE FROM elite_private.documents WHERE key IN
         (SELECT key FROM elite_private.documents WHERE key LIKE $1 ORDER BY key DESC OFFSET $2)`,
        [BACKUP_PREFIX + "%", MAX_BACKUPS_TO_KEEP]);
      const oldHub = await client.query(
        `DELETE FROM elite_private.documents WHERE key IN
         (SELECT key FROM elite_private.documents WHERE key LIKE $1 ORDER BY key DESC OFFSET $2)`,
        ["backups/student-hub-%", MAX_BACKUPS_TO_KEEP]);
      return { bytes: (saved.rows[0]?.bytes ?? 0) + (hub.rows[0]?.bytes ?? 0),
        pruned: (removed.rowCount ?? 0) + (oldHub.rowCount ?? 0),
        paths: [...(saved.rowCount ? [snapshotPath] : []), ...(hub.rowCount ? [hubPath] : [])] };
    });
    if (!result) return NextResponse.json({ ok: true, skipped: true });
    logJson(
      "info",
      "backup_completed",
      {
        snapshotPath: result.paths[0],
        paths: result.paths,
        bytes: result.bytes,
        pruned: result.pruned,
      },
      requestId
    );

    return NextResponse.json({
      ok: true,
      snapshotPath: result.paths[0],
      paths: result.paths,
      bytes: result.bytes,
      pruned: result.pruned,
    });
  } catch {
    const message = "Backup failed.";
    logJson("error", "backup_failed", { message }, requestId);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
