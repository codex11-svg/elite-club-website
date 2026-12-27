import { NextRequest, NextResponse } from "next/server";
import { del, list, put } from "@vercel/blob";
import { CONTENT_PATH, hasBlobConfig, safeEqual } from "@/lib/serverAuth";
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

  if (!hasBlobConfig()) {
    return NextResponse.json(
      { error: "Vercel Blob is not connected." },
      { status: 503 }
    );
  }

  try {
    const { blobs } = await list({ prefix: CONTENT_PATH, limit: 1 });
    const match = blobs.find((b) => b.pathname === CONTENT_PATH);
    if (!match) {
      return NextResponse.json({ ok: true, skipped: true, reason: "No site-content.json found." });
    }

    const res = await fetch(`${match.url}?t=${Date.now()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch content snapshot: HTTP ${res.status}`);
    }
    const rawJson = await res.text();

    const dateStamp = new Date().toISOString().slice(0, 10);
    const snapshotPath = `${BACKUP_PREFIX}${dateStamp}.json`;

    await put(snapshotPath, rawJson, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 0,
    });

    // Retain the latest 14 daily snapshots
    const existing = await list({ prefix: BACKUP_PREFIX });
    const sorted = [...existing.blobs].sort((a, b) =>
      b.pathname.localeCompare(a.pathname)
    );
    const toDelete = sorted.slice(MAX_BACKUPS_TO_KEEP);
    if (toDelete.length > 0) {
      await Promise.all(toDelete.map((b) => del(b.url)));
    }

    logJson(
      "info",
      "backup_completed",
      {
        snapshotPath,
        bytes: rawJson.length,
        retained: Math.min(sorted.length, MAX_BACKUPS_TO_KEEP),
        pruned: toDelete.length,
      },
      requestId
    );

    return NextResponse.json({
      ok: true,
      snapshotPath,
      bytes: rawJson.length,
      pruned: toDelete.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backup failed.";
    logJson("error", "backup_failed", { message }, requestId);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
