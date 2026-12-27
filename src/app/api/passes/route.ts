import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { list, put } from "@vercel/blob";
import {
  authorizeAdminRequest,
  hasBlobConfig,
  readContentForAuth,
} from "@/lib/serverAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const PASSES_PATH = "meta/passes-log.json";
const MAX_PASSES = 2000;

export interface IssuedPassRecord {
  id: string;
  passId: string;
  passType: "student" | "faculty";
  name: string;
  subtitle: string; // Year (student) or Designation (faculty)
  group: string; // Track (student) or Department (faculty)
  detail: string; // Roll No. (student) or Specialization (faculty)
  theme: "blue" | "amber" | "teal" | "navy";
  edition: string;
  createdAt: string;
}

async function readPasses(): Promise<IssuedPassRecord[]> {
  if (!hasBlobConfig()) return [];
  try {
    const { blobs } = await list({ prefix: PASSES_PATH, limit: 1 });
    const match = blobs.find((b: { pathname: string; url: string }) => b.pathname === PASSES_PATH);
    if (!match) return [];
    const res = await fetch(`${match.url}?t=${Date.now()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return Array.isArray(data) ? (data as IssuedPassRecord[]) : [];
  } catch {
    return [];
  }
}

async function writePasses(records: IssuedPassRecord[]): Promise<void> {
  await put(PASSES_PATH, JSON.stringify(records, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
  });
}

function generatePassId(passType: "student" | "faculty"): string {
  const year = new Date().getFullYear();
  const prefix = passType === "faculty" ? "FAC" : "STD";
  const code = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `ELT-${year}-${prefix}-${code}`;
}

function csvSafeCell(val: unknown): string {
  const s = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
  return safe;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`passes:post:${ip}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many pass requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as {
      passType?: string;
      name?: string;
      subtitle?: string;
      group?: string;
      detail?: string;
      theme?: string;
      edition?: string;
    };

    const name = String(body.name || "").trim().slice(0, 60);
    if (!name) {
      return NextResponse.json({ error: "Name is required to issue a pass." }, { status: 400 });
    }

    const passType: "student" | "faculty" = body.passType === "faculty" ? "faculty" : "student";
    const allowedThemes = new Set(["blue", "amber", "teal", "navy"]);
    const theme = allowedThemes.has(String(body.theme))
      ? (body.theme as IssuedPassRecord["theme"])
      : "blue";

    const record: IssuedPassRecord = {
      id: `pass-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      passId: generatePassId(passType),
      passType,
      name,
      subtitle: String(body.subtitle || "").trim().slice(0, 60),
      group: String(body.group || "").trim().slice(0, 60),
      detail: String(body.detail || "").trim().slice(0, 80),
      theme,
      edition: String(body.edition || "2026-27 Official Pass").trim().slice(0, 50),
      createdAt: new Date().toISOString(),
    };

    if (hasBlobConfig()) {
      const existing = await readPasses();
      const next = [record, ...existing].slice(0, MAX_PASSES);
      await writePasses(next);
    }

    return NextResponse.json({
      ok: true,
      pass: record,
      savedToCloud: hasBlobConfig(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not issue pass." },
      { status: 400 }
    );
  }
}

export async function GET(req: NextRequest) {
  const current = await readContentForAuth();
  const auth = authorizeAdminRequest(req, current);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const records = await readPasses();
  const format = req.nextUrl.searchParams.get("format");

  if (format === "csv") {
    const headers = [
      "Pass ID",
      "Type",
      "Name",
      "Year / Designation",
      "Track / Department",
      "Roll No / Specialization",
      "Theme",
      "Edition",
      "Issued At",
    ];
    const rows = records.map((r) => [
      r.passId,
      r.passType === "faculty" ? "Faculty" : "Student",
      r.name,
      r.subtitle,
      r.group,
      r.detail,
      r.theme,
      r.edition,
      r.createdAt,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(csvSafeCell).join(",")).join("\n");
    const dateStr = new Date().toISOString().slice(0, 10);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="elite-club-passes-${dateStr}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const studentCount = records.filter((r) => r.passType === "student").length;
  const facultyCount = records.filter((r) => r.passType === "faculty").length;

  return NextResponse.json(
    {
      passes: records,
      total: records.length,
      studentCount,
      facultyCount,
      blobConfigured: hasBlobConfig(),
    },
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
      { error: "Only the Admin (Owner) can delete issued passes." },
      { status: 403 }
    );
  }
  if (!hasBlobConfig()) {
    return NextResponse.json({ error: "Vercel Blob is not connected." }, { status: 503 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { passId?: string; clearAll?: boolean };
    if (body.clearAll) {
      await writePasses([]);
      return NextResponse.json({ ok: true, passes: [], total: 0 });
    }
    if (body.passId) {
      const existing = await readPasses();
      const next = existing.filter((r) => r.passId !== body.passId && r.id !== body.passId);
      await writePasses(next);
      return NextResponse.json({ ok: true, passes: next, total: next.length });
    }
    return NextResponse.json({ error: "Provide passId or clearAll: true." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete pass." },
      { status: 500 }
    );
  }
}
