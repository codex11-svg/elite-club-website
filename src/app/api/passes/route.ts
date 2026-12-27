import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { list, put } from "@vercel/blob";
import {
  authorizeAdminRequest,
  hasBlobConfig,
  readContentForAuth,
} from "@/lib/serverAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import type { FacultyMember } from "@/types";

export const dynamic = "force-dynamic";

const PASSES_PATH = "meta/passes-log.json";
const MAX_PASSES = 2000;
const ROLL_NO_REGEX = /^\d{2}EC\d{2}$/i;
const MAX_PHOTO_DATA_URL_LEN = 220_000; // ~165 KB binary image

const FALLBACK_FACULTY: Array<Pick<FacultyMember, "id" | "name" | "designation" | "department" | "specialization" | "image" | "isVisible">> = [
  {
    id: 1,
    name: "Dr Geeta Tushar Desai",
    designation: "Head of Department & Faculty Mentor",
    department: "Electronics & Computer Science Engineering, AIKTC",
    specialization: "Image Processing, Machine learning and remote sensing",
    image: "/faculty/dr-geeta-desai.jpg",
    isVisible: true,
  },
  {
    id: 2,
    name: "Muhammed Ismaeel Ab Saeed Shaikh",
    designation: "Faculty Coordinator",
    department: "Electronics & Computer Science Engineering, AIKTC",
    specialization: "Cyber security, Networking, Electronic Devices, Linux, Embedded System.",
    image: "/faculty/prof-ismaeel-shaikh.jpg",
    isVisible: true,
  },
];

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
  photoDataUrl?: string;
  facultyId?: number;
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

function sanitizePhoto(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") || trimmed.startsWith("https://")) {
    return trimmed.slice(0, 1000);
  }
  if (trimmed.startsWith("data:image/") && trimmed.length <= MAX_PHOTO_DATA_URL_LEN) {
    return trimmed;
  }
  return undefined;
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
      photoDataUrl?: string;
      facultyId?: number;
    };

    const passType: "student" | "faculty" = body.passType === "faculty" ? "faculty" : "student";
    const allowedThemes = new Set(["blue", "amber", "teal", "navy"]);
    const theme = allowedThemes.has(String(body.theme))
      ? (body.theme as IssuedPassRecord["theme"])
      : "blue";

    const existing = await readPasses();
    const photoDataUrl = sanitizePhoto(body.photoDataUrl);

    if (passType === "student") {
      const name = String(body.name || "").trim().slice(0, 60);
      if (!name) {
        return NextResponse.json({ error: "Full name is required to issue a pass." }, { status: 400 });
      }

      const rawRoll = String(body.detail || "").trim().toUpperCase();
      if (!ROLL_NO_REGEX.test(rawRoll)) {
        return NextResponse.json(
          {
            error:
              "Only ECS students with a valid Roll No (format: XXECXX, e.g. 24EC40) can build a pass.",
          },
          { status: 400 }
        );
      }

      const duplicate = existing.find(
        (r) =>
          r.passType === "student" &&
          (r.passId.toUpperCase() === rawRoll || r.detail.trim().toUpperCase() === rawRoll)
      );
      if (duplicate) {
        return NextResponse.json(
          {
            error: `A pass has already been generated for Roll No ${rawRoll} (Pass ID: ${duplicate.passId}). Passes cannot be generated again.`,
            existingPassId: duplicate.passId,
          },
          { status: 409 }
        );
      }

      const record: IssuedPassRecord = {
        id: `pass-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
        passId: rawRoll,
        passType: "student",
        name,
        subtitle: String(body.subtitle || "ECS").trim().slice(0, 60),
        group: String(body.group || "Core Member").trim().slice(0, 60),
        detail: rawRoll,
        theme,
        edition: String(body.edition || `${new Date().getFullYear()} Official Pass`)
          .trim()
          .slice(0, 50),
        ...(photoDataUrl ? { photoDataUrl } : {}),
        createdAt: new Date().toISOString(),
      };

      if (hasBlobConfig()) {
        await writePasses([record, ...existing].slice(0, MAX_PASSES));
      }

      return NextResponse.json({
        ok: true,
        pass: record,
        savedToCloud: hasBlobConfig(),
      });
    }

    // Faculty pass: MUST match an admin-added faculty member
    const content = await readContentForAuth();
    const facultyList =
      Array.isArray(content.faculty) && content.faculty.length > 0
        ? content.faculty
        : FALLBACK_FACULTY;
    const requestedName = String(body.name || "").trim().toLowerCase();
    const requestedId = Number(body.facultyId);

    const matchedFaculty = facultyList.find(
      (f) =>
        (Number.isFinite(requestedId) && requestedId > 0 && f.id === requestedId) ||
        (requestedName && f.name.trim().toLowerCase() === requestedName)
    );

    if (!matchedFaculty) {
      return NextResponse.json(
        {
          error:
            "Only faculty members added by the Admin can build a Faculty Pass. Please select your name from the verified list.",
        },
        { status: 403 }
      );
    }

    const facultyPassId = `FAC-${String(matchedFaculty.id).slice(-6).toUpperCase()}`;
    const duplicateFaculty = existing.find(
      (r) =>
        r.passType === "faculty" &&
        (r.passId.toUpperCase() === facultyPassId ||
          r.facultyId === matchedFaculty.id ||
          r.name.trim().toLowerCase() === matchedFaculty.name.trim().toLowerCase())
    );
    if (duplicateFaculty) {
      return NextResponse.json(
        {
          error: `A pass has already been generated for ${matchedFaculty.name} (Pass ID: ${duplicateFaculty.passId}). Passes cannot be generated again.`,
          existingPassId: duplicateFaculty.passId,
        },
        { status: 409 }
      );
    }

    const record: IssuedPassRecord = {
      id: `pass-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      passId: facultyPassId,
      passType: "faculty",
      name: matchedFaculty.name,
      subtitle:
        String(body.subtitle || matchedFaculty.designation || "Faculty Mentor")
          .trim()
          .slice(0, 60),
      group:
        String(body.group || matchedFaculty.department || "Dept. of ECS")
          .trim()
          .slice(0, 60),
      detail: String(body.detail || matchedFaculty.specialization || "")
        .trim()
        .slice(0, 80),
      theme,
      edition: String(body.edition || `${new Date().getFullYear()} Official Pass`)
        .trim()
        .slice(0, 50),
      facultyId: matchedFaculty.id,
      ...(photoDataUrl || sanitizePhoto(matchedFaculty.image)
        ? { photoDataUrl: photoDataUrl || sanitizePhoto(matchedFaculty.image) }
        : {}),
      createdAt: new Date().toISOString(),
    };

    if (hasBlobConfig()) {
      await writePasses([record, ...existing].slice(0, MAX_PASSES));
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
  // Public Pass ID lookup (both students & faculty can view their saved pass)
  const lookupParam = req.nextUrl.searchParams.get("passId")?.trim();
  if (lookupParam) {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`passes:lookup:${ip}`, 40, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many lookup requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const query = lookupParam.toUpperCase();
    const records = await readPasses();
    const found = records.find(
      (r) =>
        r.passId.toUpperCase() === query ||
        (r.passType === "student" && r.detail.trim().toUpperCase() === query)
    );

    if (!found) {
      return NextResponse.json(
        { error: `No issued pass found for "${query}". Double-check your Pass ID or Roll No.` },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { ok: true, pass: found },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  // Admin-only full list / CSV export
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
