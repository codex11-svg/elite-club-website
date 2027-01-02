import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { database, hasPrivateStore } from "@/lib/privateStore";
import { createAccess, memberDashboard } from "@/lib/membership";
import {
  authorizeAdminRequest,
  readContentForAuth,
} from "@/lib/serverAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import type { FacultyMember } from "@/types";

export const dynamic = "force-dynamic";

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
  status?: string;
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

function storageUnavailable() {
  return NextResponse.json({ error: "Could not load pass records. Try again later." }, { status: 503 });
}

async function readPasses(): Promise<IssuedPassRecord[]> {
  const { rows } = await database().query(
    "SELECT profile - 'photoDataUrl' AS profile, status FROM elite_private.members ORDER BY created_at DESC"
  );
  return rows.map(row => ({ ...row.profile, status: row.status }));
}

async function apply(record: IssuedPassRecord) {
  const { code, hash } = createAccess();
  const result = await database().query(
    "INSERT INTO elite_private.members(pass_id, access_hash, profile) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
    [record.passId, hash, JSON.stringify(record)]
  );
  if (!result.rowCount) {
    return NextResponse.json({ error: "This ID cannot be registered again. Use your private code or contact the club.", existingPassId: record.passId }, { status: 409 });
  }
  return NextResponse.json({ pass: { ...record, status: "pending" }, accessCode: code, savedToCloud: true },
    { headers: { "Cache-Control": "no-store" } });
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
  if (!hasPrivateStore()) {
    return NextResponse.json(
      { error: "Pass storage is unavailable. You can still download a preview or contact the club." },
      { status: 503 }
    );
  }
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
      action?: string;
      code?: string;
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

    if (body.action === "lookup") {
      const pass = await memberDashboard(String(body.code ?? ""));
      return NextResponse.json(pass ? { pass } : { error: "Private code not recognized." },
        { status: pass ? 200 : 401, headers: { "Cache-Control": "no-store" } });
    }

    const passType: "student" | "faculty" = body.passType === "faculty" ? "faculty" : "student";
    const allowedThemes = new Set(["blue", "amber", "teal", "navy"]);
    const theme = allowedThemes.has(String(body.theme))
      ? (body.theme as IssuedPassRecord["theme"])
      : "blue";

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

      return await apply(record);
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

    return await apply(record);
  } catch {
    return storageUnavailable();
  }
}

export async function PATCH(req: NextRequest) {
  const auth = authorizeAdminRequest(req, await readContentForAuth());
  if (!auth.ok || !auth.session.isOwner) return NextResponse.json({ error: "Owner only." }, { status: 403 });
  if (!hasPrivateStore()) return storageUnavailable();
  const { passId, status } = await req.json().catch(() => ({}));
  const { code, hash } = createAccess();
  if (!["approved", "declined", "pending", "rotate"].includes(status)) {
    return NextResponse.json({ error: "Invalid decision." }, { status: 400 });
  }
  const result = status === "rotate"
    ? await database().query("UPDATE elite_private.members SET access_hash=$1 WHERE pass_id=$2", [hash, passId])
    : await database().query("UPDATE elite_private.members SET status=$1 WHERE pass_id=$2", [status, passId]);
  if (!result.rowCount) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  return NextResponse.json({ ok: true, accessCode: status === "rotate" ? code : undefined },
    { headers: { "Cache-Control": "no-store" } });
}

export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.has("passId")) {
    return NextResponse.json({ error: "Use the private code form." }, { status: 410 });
  }

  // Admin-only full list / CSV export
  const current = await readContentForAuth();
  const auth = authorizeAdminRequest(req, current);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!auth.session.isOwner) return NextResponse.json({ error: "Owner only." }, { status: 403 });
  if (!hasPrivateStore()) return storageUnavailable();
  const records = await readPasses();
  const format = req.nextUrl.searchParams.get("format");

  if (format === "csv") {
    const headers = [
      "Pass ID",
      "Membership",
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
      r.status,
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
      blobConfigured: hasPrivateStore(),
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
  if (!hasPrivateStore()) {
    return NextResponse.json({ error: "Private database is not connected." }, { status: 503 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { passId?: string; clearAll?: boolean };
    if (body.clearAll) {
      await database().query("DELETE FROM elite_private.members");
      return NextResponse.json({ ok: true, passes: [], total: 0 });
    }
    if (body.passId) {
      await database().query("DELETE FROM elite_private.members WHERE pass_id=$1", [body.passId]);
      const next = await readPasses();
      return NextResponse.json({ ok: true, passes: next, total: next.length });
    }
    return NextResponse.json({ error: "Provide passId or clearAll: true." }, { status: 400 });
  } catch {
    return storageUnavailable();
  }
}
