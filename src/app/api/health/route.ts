import { hasBlobConfig } from "@/lib/serverAuth";

export const dynamic = "force-dynamic";

const startedAt = Date.now();

export async function GET() {
  return Response.json(
    {
      ok: true,
      timestamp: new Date().toISOString(),
      blobConfigured: hasBlobConfig(),
      uptimeMs: Date.now() - startedAt,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
