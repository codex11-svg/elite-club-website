import { database, hasPrivateStore } from "@/lib/privateStore";
import { hasBlobConfig } from "@/lib/serverAuth";

export const dynamic = "force-dynamic";

const startedAt = Date.now();

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("ready") === "1") {
    let ok = false;
    try {
      await database().query(`SELECT 1 FROM elite_private.documents,
        elite_private.members, elite_private.registrations LIMIT 0`);
      ok = Boolean(process.env.SESSION_SECRET && process.env.ADMIN_UPLOAD_KEY && process.env.CRON_SECRET);
    } catch {
      // Keep connection details out of public health responses.
    }
    return Response.json({ ok }, {
      status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" },
    });
  }
  return Response.json(
    {
      ok: true,
      timestamp: new Date().toISOString(),
      privateStorageConfigured: hasPrivateStore(),
      blobConfigured: await hasBlobConfig(),
      uptimeMs: Date.now() - startedAt,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
