import { safeLink } from "@/lib/discover";
import { isDeepStrictEqual } from "node:util";
import { NextRequest, NextResponse } from "next/server";
import { hasPrivateStore, readDocument, transaction } from "@/lib/privateStore";
import {
  authorizeAdminRequest,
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
  return readDocument<WorkspaceState>(WORKSPACE_PATH, emptyWorkspace());
}

export async function GET(req: NextRequest) {
  const current = await readContentForAuth();
  const auth = authorizeAdminRequest(req, current);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const state = await readWorkspace();
  return NextResponse.json(
    { ok: true, workspace: state, blobConfigured: hasPrivateStore() },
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
  if (!hasPrivateStore()) {
    return NextResponse.json(
      { error: "Private database is not connected." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      key?: string;
      value?: unknown;
      patch?: Record<string, unknown>;
      previous?: Record<string, unknown>;
    };
    const patch = body.key ? { [body.key]: body.value } : body.patch;
    if (!patch || !Object.keys(patch).length || Object.entries(patch).some(([k,v]) =>
      !ALLOWED_KEYS.has(k) || !Array.isArray(v) || v.some(row => !row || typeof row !== "object"))) {
      return NextResponse.json({ error: "Invalid workspace payload." }, { status: 400 });
    }
    return await transaction(async client => {
      await client.query("INSERT INTO elite_private.documents(key,data) VALUES ($1,$2) ON CONFLICT DO NOTHING",
        [WORKSPACE_PATH, JSON.stringify(emptyWorkspace())]);
      const {rows} = await client.query("SELECT data FROM elite_private.documents WHERE key=$1 FOR UPDATE", [WORKSPACE_PATH]);
      const existing = rows[0].data;
      for (const [key,value] of Object.entries(patch)) {
        if (body.previous && !isDeepStrictEqual(existing[key] ?? [], body.previous[key]) &&
          !isDeepStrictEqual(existing[key], value)) {
          return NextResponse.json({error:"This list changed elsewhere. Reload before editing."}, {status:409});
        }
        if (key === "bookmarks" && Array.isArray(value) && value.some(item => typeof item.url !== "string" || !safeLink(item.url))) {
          return NextResponse.json({error:"Use an HTTPS or site link."}, {status:400});
        }
        if (!auth.session.isOwner && !auth.session.canDelete && Array.isArray(existing[key])) {
          const ids = new Set((value as {id:string}[]).map(item => item.id));
          if (existing[key].some((item:{id:string}) => !ids.has(item.id))) {
            return NextResponse.json({error:"Your role cannot delete workspace items."}, {status:403});
          }
        }
      }
      const next = { ...existing, ...patch, updatedAt: new Date().toISOString() };
      await client.query("UPDATE elite_private.documents SET data=$2,updated_at=now() WHERE key=$1",
        [WORKSPACE_PATH, JSON.stringify(next)]);
      return NextResponse.json({ok:true, workspace:next});
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save workspace." },
      { status: 500 }
    );
  }
}
