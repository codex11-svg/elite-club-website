import { NextRequest, NextResponse } from "next/server";
import { list, put } from "@vercel/blob";
import {
  authorizeAdminRequest,
  hasBlobConfig,
  readContentForAuth,
} from "@/lib/serverAuth";

const ASSIGNMENTS_PATH = "meta/assignments.json";
const ALLOWED_CATEGORIES = new Set(["events", "team"]);

export interface MediaAssignments {
  team: Record<string, string>;
  events: Record<string, string>;
}

const EMPTY_ASSIGNMENTS: MediaAssignments = { team: {}, events: {} };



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
  const currentContent = await readContentForAuth();
  const auth = authorizeAdminRequest(req, currentContent);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { session } = auth;
  const canEditAssign =
    session.isOwner ||
    (!session.readOnly &&
      (session.allowedSections.includes("media") ||
        session.allowedSections.includes("events") ||
        session.allowedSections.includes("teamMembers")));
  if (!canEditAssign) {
    return NextResponse.json(
      { error: "Your role does not have permission to change media assignments." },
      { status: 403 }
    );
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
  const currentContent = await readContentForAuth();
  const auth = authorizeAdminRequest(req, currentContent);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { session } = auth;
  const canEditAssign =
    session.isOwner ||
    (!session.readOnly &&
      (session.allowedSections.includes("media") ||
        session.allowedSections.includes("events") ||
        session.allowedSections.includes("teamMembers")));
  if (!canEditAssign) {
    return NextResponse.json(
      { error: "Your role does not have permission to change media assignments." },
      { status: 403 }
    );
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
