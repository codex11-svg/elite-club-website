import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { list, put } from "@vercel/blob";
import type { Event, TeamMember, FAQ, Sponsor } from "@/types";

const CONTENT_PATH = "meta/site-content.json";

export interface FeatureItem {
  title: string;
  description: string;
  icon: string;
}

export interface SiteInfo {
  instagramHandle: string;
  instagramUrl: string;
  address: string;
  phone: string;
  email: string;
  tagline: string;
}

export interface AnnouncementBanner {
  enabled: boolean;
  text: string;
  link: string;
  linkLabel: string;
  theme: "blue" | "amber" | "teal" | "dark";
  icon?: "bullhorn" | "bolt" | "calendar" | "star" | "rocket";
  dismissible?: boolean;
  expiresAt?: string;
  updatedAt?: string;
}

export interface MaintenanceConfig {
  enabled: boolean;
  message: string;
}

export interface ActivityEntry {
  id: string;
  action: string;
  section: string;
  at: string;
}

export interface SiteContentData {
  events?: Event[];
  teamMembers?: TeamMember[];
  faqs?: FAQ[];
  sponsors?: Sponsor[];
  features?: FeatureItem[];
  techStack?: string[];
  siteInfo?: SiteInfo;
  announcement?: AnnouncementBanner;
  maintenance?: MaintenanceConfig;
  activityLog?: ActivityEntry[];
}

const ALLOWED_SECTIONS = new Set([
  "events",
  "teamMembers",
  "faqs",
  "sponsors",
  "features",
  "techStack",
  "siteInfo",
  "announcement",
  "maintenance",
]);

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
      error: "ADMIN_UPLOAD_KEY is not configured in Vercel Environment Variables.",
    };
  }

  const providedKey = req.headers.get("x-admin-key") || "";
  const a = Buffer.from(providedKey);
  const b = Buffer.from(expectedKey);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: "Incorrect password." };
  }

  return { ok: true };
}

async function readContent(): Promise<SiteContentData> {
  if (!hasBlobConfig()) return {};

  const { blobs } = await list({ prefix: CONTENT_PATH, limit: 1 });
  const match = blobs.find((b) => b.pathname === CONTENT_PATH);
  if (!match) return {};

  const res = await fetch(`${match.url}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) return {};

  const data = (await res.json()) as SiteContentData;
  return data && typeof data === "object" ? data : {};
}

async function writeContent(content: SiteContentData): Promise<void> {
  await put(CONTENT_PATH, JSON.stringify(content, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
  });
}

function appendLog(
  current: SiteContentData,
  action: string,
  section: string
): ActivityEntry[] {
  const prev = Array.isArray(current.activityLog) ? current.activityLog : [];
  const entry: ActivityEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    section,
    at: new Date().toISOString(),
  };
  return [entry, ...prev].slice(0, 50);
}

export async function GET() {
  try {
    const content = await readContent();
    return NextResponse.json(content, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json({}, {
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
      action?: string;
      section?: string;
      data?: unknown;
      logNote?: string;
    };

    const current = await readContent();

    if (body?.action === "clearLog") {
      const next: SiteContentData = { ...current, activityLog: [] };
      await writeContent(next);
      return NextResponse.json({ saved: true, content: next });
    }

    if (body?.action === "import" && body?.data && typeof body.data === "object") {
      const incoming = body.data as Record<string, unknown>;
      const next: SiteContentData = { ...current };
      let importedCount = 0;

      for (const key of ALLOWED_SECTIONS) {
        if (key in incoming && incoming[key] !== undefined) {
          (next as Record<string, unknown>)[key] = incoming[key];
          importedCount++;
        }
      }

      if (importedCount === 0) {
        return NextResponse.json(
          { error: "No valid CMS sections found in backup file." },
          { status: 400 }
        );
      }

      next.activityLog = appendLog(
        current,
        body.logNote || `Restored ${importedCount} sections from JSON backup`,
        "backup"
      );

      await writeContent(next);
      return NextResponse.json({ saved: true, importedCount, content: next });
    }

    const section = String(body?.section ?? "");
    if (!ALLOWED_SECTIONS.has(section)) {
      return NextResponse.json({ error: "Invalid content section." }, { status: 400 });
    }

    const payload =
      section === "announcement" && body.data && typeof body.data === "object"
        ? { ...(body.data as Record<string, unknown>), updatedAt: new Date().toISOString() }
        : body.data;

    const next: SiteContentData = {
      ...current,
      [section]: payload,
      activityLog: appendLog(current, body.logNote || `Updated ${section}`, section),
    };
    await writeContent(next);

    return NextResponse.json({ saved: true, section, content: next });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save content.";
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
    const body = (await req.json()) as { section?: string };
    const section = String(body?.section ?? "");
    if (!ALLOWED_SECTIONS.has(section)) {
      return NextResponse.json({ error: "Invalid content section." }, { status: 400 });
    }

    const current = await readContent();
    const next: SiteContentData = { ...current };
    delete next[section as keyof SiteContentData];
    next.activityLog = appendLog(current, `Reset ${section} to defaults`, section);
    await writeContent(next);

    return NextResponse.json({ reset: true, section, content: next });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to reset section.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
