import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { list, put } from "@vercel/blob";

const ASSIGNMENTS_PATH = "meta/assignments.json";
const ALLOWED_CATEGORIES = new Set(["events", "team"]);

export interface MediaAssignments {
  team: Record<string, string>;
  events: Record<string, string>;
}

const EMPTY_ASSIGNMENTS: MediaAssignments = { team: {}, events: {} };

function hasBlobConfig(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
      process.env.BLOB_STORE_ID ||
      process.env.VERCEL_OIDC_TOKEN
  );
}

function isAuthorized(req: NextRequest): { ok: true } | { ok: false; status: number; error: string } {
  const expectedKey = process.env.ADMIN_UPLOAD_KEY;
  if (!expectedKey || expectedKey.trim().length < 6) {
    return {
      ok: false,
      status: 503,
      error: "Server upload key is not configured. Set ADMIN_UPLOAD_KEY in Vercel Environment Variables.",
    };
  }

  const providedKey = req.headers.get("x-admin-key") || "";
  const a = Buffer.from(providedKey);
  const b = Buffer.from(expectedKey);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: "Invalid admin key." };
  }

  return { ok: true };
}

async function readAssignments(): Promise<MediaAssignments> {
  if (!hasBlobConfig()) return { ...EMPTY_ASSIGNMENTS };

  const { blobs } = await list({ prefix: ASSIGNMENTS_PATH, limit: 1 });
  const match = blobs.find((b) => b.pathname === ASSIGNMENTS_PATH);
  if (!match) return { ...EMPTY_ASSIGNMENTS };

  const res = await fetch(`${match.url}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) return { ...EMPTY_ASSIGNMENTS };

  const parsed = (await res.json()) as Partial<MediaAssignments>;
  return {
    team: parsed.team && typeof parsed.team === "object" ? parsed.team : {},
    events: parsed.events && typeof parsed.events === "object" ? parsed.events : {},
  };
}

async function saveAssignments(assignments: MediaAssignments): Promise<void> {
  await put(ASSIGNMENTS_PATH, JSON.stringify(assignments, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
  });
}

export async function GET() {
  try {
    const assignments = await readAssignments();
    return NextResponse.json(assignments, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json(EMPTY_ASSIGNMENTS, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }
}

export async function POST(req: NextRequest) {
  const auth = isAuthorized(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!hasBlobConfig()) {
    return NextResponse.json(
      { error: "Vercel Blob is not connected. Connect a Blob store under Storage." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      category?: string;
      targetId?: string | number;
      url?: string;
    };

    const category = body?.category || "";
    const targetId = String(body?.targetId ?? "").trim();
    const url = String(body?.url ?? "").trim();

    if (!ALLOWED_CATEGORIES.has(category)) {
      return NextResponse.json({ error: "Category must be 'events' or 'team'." }, { status: 400 });
    }
    if (!targetId) {
      return NextResponse.json({ error: "targetId is required." }, { status: 400 });
    }
    if (!url || !/^https?:\/\//i.test(url)) {
      return NextResponse.json({ error: "A valid image URL is required." }, { status: 400 });
    }

    const current = await readAssignments();
    const next: MediaAssignments = {
      team: { ...current.team },
      events: { ...current.events },
    };

    if (category === "team") {
      next.team[targetId] = url;
    } else {
      next.events[targetId] = url;
    }

    await saveAssignments(next);
    return NextResponse.json(next);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save assignment.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = isAuthorized(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!hasBlobConfig()) {
    return NextResponse.json(
      { error: "Vercel Blob is not connected. Connect a Blob store under Storage." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      category?: string;
      targetId?: string | number;
    };

    const category = body?.category || "";
    const targetId = String(body?.targetId ?? "").trim();

    if (!ALLOWED_CATEGORIES.has(category) || !targetId) {
      return NextResponse.json({ error: "Valid category and targetId are required." }, { status: 400 });
    }

    const current = await readAssignments();
    const next: MediaAssignments = {
      team: { ...current.team },
      events: { ...current.events },
    };

    if (category === "team") {
      delete next.team[targetId];
    } else {
      delete next.events[targetId];
    }

    await saveAssignments(next);
    return NextResponse.json(next);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to remove assignment.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
