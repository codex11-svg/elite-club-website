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

export interface SiteContentData {
  events?: Event[];
  teamMembers?: TeamMember[];
  faqs?: FAQ[];
  sponsors?: Sponsor[];
  features?: FeatureItem[];
  techStack?: string[];
  siteInfo?: SiteInfo;
}

const ALLOWED_SECTIONS = new Set([
  "events",
  "teamMembers",
  "faqs",
  "sponsors",
  "features",
  "techStack",
  "siteInfo",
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
    return { ok: false, status: 401, error: "Invalid admin key." };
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
      section?: string;
      data?: unknown;
    };

    const section = String(body?.section ?? "");
    if (!ALLOWED_SECTIONS.has(section)) {
      return NextResponse.json({ error: "Invalid content section." }, { status: 400 });
    }

    const current = await readContent();
    const next: SiteContentData = { ...current, [section]: body.data };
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
    await writeContent(next);

    return NextResponse.json({ reset: true, section, content: next });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to reset section.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
