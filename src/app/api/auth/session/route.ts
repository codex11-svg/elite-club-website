import { NextRequest, NextResponse } from "next/server";
import { authorizeAdminRequest, readContentForAuth } from "@/lib/serverAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const current = await readContentForAuth();
  const auth = authorizeAdminRequest(req, current);
  if (!auth.ok) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json(
    { authenticated: true, session: auth.session },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
