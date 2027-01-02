import { NextResponse } from "next/server";
import { sitePayload } from "@/lib/sitePayload";

// Old clients can still read fallback images. Current editors save images with the record.
export async function GET() {
  const { assignments } = await sitePayload();
  return NextResponse.json(assignments ?? { team: {}, events: {} }, {
    headers: { "Cache-Control": "no-store" },
  });
}
