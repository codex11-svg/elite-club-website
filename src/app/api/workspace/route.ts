import { NextRequest, NextResponse } from "next/server";
import { list, put } from "@vercel/blob";
import {
  authorizeAdminRequest,
  hasBlobConfig,
  readContentForAuth,
} from "@/lib/serverAuth";

export const dynamic = "force-dynamic";

const WORKSPACE_PATH = "meta/workspace-state.json";
const ALLOWED_KEYS = new Set([
  "tasks",
  "notes",
  "budget",
  "checkIns",
  "agenda",
  "bookmarks",
]);

interface WorkspaceState {
  tasks: unknown[];
  notes: unknown[];
  budget: unknown[];
  checkIns: unknown[];
  agenda: unknown[];
  bookmarks: unknown[];
  updatedAt: string;
}

const DEFAULT_BOOKMARKS = [
  { id: "bm-events", label: "Public Events", url: "/events" },
  { id: "bm-team", label: "Public Team", url: "/team" },
  { id: "bm-contact", label: "Contact Page", url: "/contact" },
];

function emptyWorkspace(): WorkspaceState {
  return {
    tasks: [],
    notes: [],
    budget: [],
    checkIns: [],
    agenda: [],
    bookmarks: DEFAULT_BOOKMARKS,
    updatedAt: new Date().toISOString(),
  };
}

async function readWorkspace(): Promise<WorkspaceState> {
  if (!hasBlobConfig()) return emptyWorkspace();
  try {
    const { blobs } = await list({ prefix: WORKSPACE_PATH, limit: 1 });
    const match = blobs.find((b: { pathname: string; url: string }) => b.pathname === WORKSPACE_PATH);
    if (!match) return emptyWorkspace();
    const res = await fetch(`${match.url}?t=${Date.now()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return emptyWorkspace();
    const parsed = (await res.json()) as Partial<WorkspaceState>;
    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      budget: Array.isArray(parsed.budget) ? parsed.budget : [],
      checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
      agenda: Array.isArray(parsed.agenda) ? parsed.agenda : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : DEFAULT_BOOKMARKS,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return emptyWorkspace();
  }
}

async function writeWorkspace(state: WorkspaceState): Promise<void> {
  await put(WORKSPACE_PATH, JSON.stringify(state, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
  });
}

export async function GET(req: NextRequest) {
  const current = await readContentForAuth();
  const auth = authorizeAdminRequest(req, current);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const state = await readWorkspace();
  return NextResponse.json(
    { ok: true, workspace: state, blobConfigured: hasBlobConfig() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(req: NextRequest) {
  const current = await readContentForAuth();
  const auth = authorizeAdminRequest(req, current);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!auth.session.isOwner && auth.session.readOnly) {
    return NextResponse.json(
      { error: "Read-only role cannot modify workspace items." },
      { status: 403 }
    );
  }
  if (!hasBlobConfig()) {
    return NextResponse.json(
      { error: "Vercel Blob is not connected." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      key?: string;
      value?: unknown;
      patch?: Record<string, unknown>;
    };
    const existing = await readWorkspace();
    const next: WorkspaceState = { ...existing, updatedAt: new Date().toISOString() };

    if (body.key && ALLOWED_KEYS.has(body.key) && Array.isArray(body.value)) {
      (next as unknown as Record<string, unknown>)[body.key] = body.value;
    } else if (body.patch && typeof body.patch === "object") {
      for (const [k, v] of Object.entries(body.patch)) {
        if (ALLOWED_KEYS.has(k) && Array.isArray(v)) {
          (next as unknown as Record<string, unknown>)[k] = v;
        }
      }
    } else {
      return NextResponse.json({ error: "Invalid workspace payload." }, { status: 400 });
    }

    await writeWorkspace(next);
    return NextResponse.json({ ok: true, workspace: next });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save workspace." },
      { status: 500 }
    );
  }
}
