import { NextRequest, NextResponse } from "next/server";
import {
  clearAttendanceLog,
  formatAttendanceCsv,
  readAttendanceLog,
} from "@/lib/attendance";
import {
  authorizeAdminRequest,

  readContentForAuth,
} from "@/lib/serverAuth";

import { hasPrivateStore } from "@/lib/privateStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const current = await readContentForAuth();
  const auth = authorizeAdminRequest(req, current);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!auth.session.isOwner) {
    return NextResponse.json(
      { error: "Only the Admin (Owner) can view or download attendance logs." },
      { status: 403 }
    );
  }

  const records = await readAttendanceLog();
  const format = req.nextUrl.searchParams.get("format");

  if (format === "csv") {
    const csv = formatAttendanceCsv(records);
    const dateStr = new Date().toISOString().slice(0, 10);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="elite-club-attendance-${dateStr}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json(
    { records, total: records.length, blobConfigured: hasPrivateStore() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function DELETE(req: NextRequest) {
  const current = await readContentForAuth();
  const auth = authorizeAdminRequest(req, current);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!auth.session.isOwner) {
    return NextResponse.json(
      { error: "Only the Admin (Owner) can clear attendance logs." },
      { status: 403 }
    );
  }

  if (!hasPrivateStore()) {
    return NextResponse.json(
      { error: "Private database is not connected." },
      { status: 503 }
    );
  }

  await clearAttendanceLog();
  return NextResponse.json({ ok: true, records: [], total: 0 });
}
