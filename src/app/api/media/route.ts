import { NextRequest, NextResponse } from "next/server";
import type { AuthSessionInfo } from "@/lib/adminTypes";
import { readDocument } from "@/lib/privateStore";
import { readBoard } from "@/lib/discoverStore";
import { put, list, del } from "@vercel/blob";
import {
  authorizeAdminRequest,
  hasBlobConfig,
  readContentForAuth,
} from "@/lib/serverAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { logJson, makeRequestId } from "@/lib/logger";

const folderPermissions = {
  events: "events", team: "teamMembers", faculty: "faculty", showcase: "mediaGallery",
} as const;

function canAccessFolder(category: string, session: AuthSessionInfo) {
  return session.isOwner || session.allowedSections.includes("media") ||
    session.allowedSections.includes(folderPermissions[category as keyof typeof folderPermissions]);
}
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB



function sanitizeName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "image";
}

function getExtension(mimeType: string, originalName: string): string {
  const extMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  };
  if (extMap[mimeType]) return extMap[mimeType];
  const match = originalName.toLowerCase().match(/\.(jpg|jpeg|png|webp|gif)$/);
  return match ? (match[1] === "jpeg" ? "jpg" : match[1]) : "jpg";
}

export async function GET(req: NextRequest) {
  const currentContent = await readContentForAuth();
  const auth = authorizeAdminRequest(req, currentContent);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!await hasBlobConfig()) {
    return NextResponse.json(
      { error: "Vercel Blob is not connected. Connect a Blob store under Storage." },
      { status: 503 }
    );
  }

  const category = req.nextUrl.searchParams.get("category") || "events";
  if (!Object.hasOwn(folderPermissions, category)) {
    return NextResponse.json({ error: "Invalid category." }, { status: 400 });
  }

  if (!canAccessFolder(category, auth.session)) return NextResponse.json({error:"Folder access denied."}, {status:403});
  const requestId = makeRequestId(req.headers.get("x-request-id"));
  const rawLimit = Number(req.nextUrl.searchParams.get("limit") || "50");
  const rawOffset = Number(req.nextUrl.searchParams.get("offset") || "0");
  const limit = Number.isFinite(rawLimit) ? Math.min(200, Math.max(1, Math.trunc(rawLimit))) : 50;
  const offset = Number.isFinite(rawOffset) ? Math.max(0, Math.trunc(rawOffset)) : 0;

  try {
    if (req.nextUrl.searchParams.get("paging") === "cursor") {
      const cursor = req.nextUrl.searchParams.get("cursor") || undefined;
      const result = await list({ prefix: `${category}/`, cursor, limit });
      return NextResponse.json({
        blobs: result.blobs.map(({ url, pathname, size, uploadedAt }) => ({url, pathname, size, uploadedAt})),
        cursor: result.hasMore ? result.cursor : null,
      }, { headers: { "Cache-Control": "private, no-store" } });
    }
    const { blobs } = await list({ prefix: `${category}/` });
    const sorted = blobs
      .map((blob) => ({
        url: blob.url,
        pathname: blob.pathname,
        size: blob.size,
        uploadedAt: blob.uploadedAt,
      }))
      .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

    const page = sorted.slice(offset, offset + limit);
    return NextResponse.json({
      blobs: page,
      pagination: {
        total: sorted.length,
        limit,
        offset,
        hasMore: offset + limit < sorted.length,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list images.";
    logJson("error", "media_list_failed", { category, message }, requestId);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const requestId = makeRequestId(req.headers.get("x-request-id"));
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`media:post:${ip}`, 40, 60_000);
  if (!rl.ok) {
    logJson("warn", "rate_limit_exceeded", { route: "/api/media", method: "POST" }, requestId);
    return NextResponse.json(
      { error: "Too many uploads. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }
  const currentContent = await readContentForAuth();
  const auth = authorizeAdminRequest(req, currentContent);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { session } = auth;
  const canUpload =
    session.isOwner ||
    (!session.readOnly &&
      (session.allowedSections.includes("media") ||
        session.allowedSections.includes("events") ||
        session.allowedSections.includes("teamMembers") ||
        session.allowedSections.includes("faculty") ||
        session.allowedSections.includes("mediaGallery")));
  if (!canUpload) {
    return NextResponse.json(
      { error: "Your role does not have permission to upload media." },
      { status: 403 }
    );
  }

  if (!await hasBlobConfig()) {
    return NextResponse.json(
      { error: "Vercel Blob is not connected. Connect a Blob store under Storage." },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const category = String(formData.get("category") || "events");
    const label = String(formData.get("label") || "");

    if (!Object.hasOwn(folderPermissions, category)) {
      return NextResponse.json({ error: "Category must be 'events', 'team', 'faculty', or 'showcase'." }, { status: 400 });
    }

    if (!canAccessFolder(category, session)) return NextResponse.json({error:"Folder access denied."}, {status:403});
    if (!(file instanceof File) || !file.size) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, or GIF images are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Image must be 5 MB or smaller." },
        { status: 400 }
      );
    }

    const baseName = sanitizeName(label.trim() || file.name);
    const ext = getExtension(file.type, file.name);
    const timestamp = Date.now().toString(36);
    const pathname = `${category}/${baseName}-${timestamp}.${ext}`;

    const blob = await put(pathname, file, {
      access: "public",
      contentType: file.type,
      addRandomSuffix: true,
    });

    logJson("info", "media_uploaded", { category, mimeType: file.type, sizeBytes: file.size }, requestId);
    return NextResponse.json({
      url: blob.url,
      pathname: blob.pathname,
      category,
      size: file.size,
      contentType: file.type,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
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
  const canDeleteMedia =
    session.isOwner ||
    (!session.readOnly && session.canDelete && session.allowedSections.includes("media"));
  if (!canDeleteMedia) {
    return NextResponse.json(
      { error: "Your role does not have permission to delete media." },
      { status: 403 }
    );
  }

  if (!await hasBlobConfig()) {
    return NextResponse.json(
      { error: "Vercel Blob is not connected. Connect a Blob store under Storage." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as { url?: string };
    const url = body?.url;
    if (typeof url !== "string" ||
        !/^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/(events|team|faculty|showcase)\/[a-z0-9_.-]+$/i.test(url) ||
        new URL(url).href !== url) {
      return NextResponse.json({ error: "Invalid blob URL." }, { status: 400 });
    }

    if (!currentContent.events || !currentContent.teamMembers) {
      const legacy = await readDocument<Record<string, Record<string,string>>>("meta/assignments.json", {});
      if ((!currentContent.events && Object.values(legacy.events || {}).includes(url)) ||
          (!currentContent.teamMembers && Object.values(legacy.team || {}).includes(url))) {
        return NextResponse.json({error:"This file is still in use."}, {status:409});
      }
      if (!currentContent.events) {
        const old = await readDocument<{events?: {image?:string}[]}>("meta/events.json", {});
        if (old.events?.some(event => event.image === url))
          return NextResponse.json({error:"This file is still in use."}, {status:409});
      }
    }
    const inUse = currentContent.teamMembers?.some(member => member.image === url)
      || currentContent.events?.some(event => event.image === url)
      || currentContent.faculty?.some(member => member.image === url)
      || currentContent.sponsors?.some(partner => partner.logo === url)
      || currentContent.mediaGallery?.some(photo => photo.image === url)
      || (await readBoard()).items.some(item => [item.image,item.link,item.source].includes(url));
    if (inUse) return NextResponse.json({error:"This file is still in use."}, {status:409});
    await del(url);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Delete failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
