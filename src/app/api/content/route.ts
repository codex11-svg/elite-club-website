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

export interface SitePagesConfig {
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroPrimaryLink: string;
  footerCopyright: string;
  showEvents: boolean;
  showTracks: boolean;
  showTeam: boolean;
  showPartners: boolean;
  showFaqs: boolean;
  showTechStack: boolean;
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
  actorName?: string;
  actorRole?: string;
}

export type RolePermissionKey =
  | "events"
  | "teamMembers"
  | "media"
  | "announcement"
  | "faqs"
  | "sponsors"
  | "features"
  | "techStack"
  | "siteInfo"
  | "sitePages"
  | "maintenance";

export interface AdminUserRecord {
  id: string;
  name: string;
  email?: string;
  roleLabel: string;
  salt: string;
  passwordHash: string;
  allowedSections: RolePermissionKey[];
  canDelete: boolean;
  draftOnly: boolean;
  canExport: boolean;
  readOnly: boolean;
  active: boolean;
  expiresAt?: string;
  createdAt: string;
  lastActiveAt?: string;
}

export type PublicAdminUser = Omit<AdminUserRecord, "salt" | "passwordHash">;

export interface AuthSessionInfo {
  isOwner: boolean;
  id: string;
  name: string;
  roleLabel: string;
  allowedSections: RolePermissionKey[];
  canDelete: boolean;
  draftOnly: boolean;
  canExport: boolean;
  readOnly: boolean;
  expiresAt?: string;
}

export interface SiteContentData {
  events?: Event[];
  teamMembers?: TeamMember[];
  faqs?: FAQ[];
  sponsors?: Sponsor[];
  features?: FeatureItem[];
  techStack?: string[];
  siteInfo?: SiteInfo;
  sitePages?: SitePagesConfig;
  announcement?: AnnouncementBanner;
  maintenance?: MaintenanceConfig;
  activityLog?: ActivityEntry[];
  adminUsers?: AdminUserRecord[];
}

const ALL_PERMISSION_KEYS: RolePermissionKey[] = [
  "events",
  "teamMembers",
  "media",
  "announcement",
  "faqs",
  "sponsors",
  "features",
  "techStack",
  "siteInfo",
  "sitePages",
  "maintenance",
];

const ALLOWED_SECTIONS = new Set([
  "events",
  "teamMembers",
  "faqs",
  "sponsors",
  "features",
  "techStack",
  "siteInfo",
  "sitePages",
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

function hashSecret(password: string, salt: string): string {
  return crypto.createHash("sha256").update(`${salt}:${password}`).digest("hex");
}

function safeEqual(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function sanitizePublicUser(u: AdminUserRecord): PublicAdminUser {
  const { salt: _s, passwordHash: _p, ...rest } = u;
  void _s;
  void _p;
  return rest;
}

function stripSensitive(data: SiteContentData): SiteContentData {
  const { adminUsers: _hidden, ...pub } = data;
  void _hidden;
  return pub;
}

function isUserExpired(expiresAt?: string): boolean {
  if (!expiresAt?.trim()) return false;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(expiresAt.trim())
    ? `${expiresAt.trim()}T23:59:59`
    : expiresAt.trim();
  const target = new Date(normalized).getTime();
  if (Number.isNaN(target)) return false;
  return target < Date.now();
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
  section: string,
  actor?: AuthSessionInfo
): ActivityEntry[] {
  const prev = Array.isArray(current.activityLog) ? current.activityLog : [];
  const prefix = actor && !actor.isOwner ? `[${actor.roleLabel} — ${actor.name}] ` : "";
  const entry: ActivityEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action: `${prefix}${action}`,
    section,
    at: new Date().toISOString(),
    actorName: actor?.name || "Owner",
    actorRole: actor?.roleLabel || "Super Admin",
  };
  return [entry, ...prev].slice(0, 100);
}

function authorizeRequest(
  req: NextRequest,
  current: SiteContentData
): { ok: true; session: AuthSessionInfo } | { ok: false; status: number; error: string } {
  const expectedKey = process.env.ADMIN_UPLOAD_KEY;
  if (!expectedKey || expectedKey.trim().length < 6) {
    return {
      ok: false,
      status: 503,
      error: "ADMIN_UPLOAD_KEY is not configured in Vercel Environment Variables.",
    };
  }

  const providedKey = req.headers.get("x-admin-key") || "";
  if (!providedKey) {
    return { ok: false, status: 401, error: "Password required." };
  }

  // 1. Check Master Owner Key
  if (safeEqual(providedKey, expectedKey)) {
    return {
      ok: true,
      session: {
        isOwner: true,
        id: "owner",
        name: "Super Admin",
        roleLabel: "Owner",
        allowedSections: ALL_PERMISSION_KEYS,
        canDelete: true,
        draftOnly: false,
        canExport: true,
        readOnly: false,
      },
    };
  }

  // 2. Check Assigned Member Access Accounts
  const users = Array.isArray(current.adminUsers) ? current.adminUsers : [];
  for (const user of users) {
    if (!user?.passwordHash || !user?.salt) continue;
    const candidateHash = hashSecret(providedKey, user.salt);
    if (safeEqual(candidateHash, user.passwordHash)) {
      if (!user.active) {
        return { ok: false, status: 403, error: "Your access has been paused by the Admin." };
      }
      if (isUserExpired(user.expiresAt)) {
        return { ok: false, status: 403, error: "Your access key has expired. Contact the Admin." };
      }
      return {
        ok: true,
        session: {
          isOwner: false,
          id: user.id,
          name: user.name,
          roleLabel: user.roleLabel,
          allowedSections: Array.isArray(user.allowedSections) ? user.allowedSections : [],
          canDelete: Boolean(user.canDelete),
          draftOnly: Boolean(user.draftOnly),
          canExport: Boolean(user.canExport),
          readOnly: Boolean(user.readOnly),
          expiresAt: user.expiresAt,
        },
      };
    }
  }

  return { ok: false, status: 401, error: "Incorrect password." };
}

export async function GET() {
  try {
    const content = await readContent();
    return NextResponse.json(stripSensitive(content), {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json(
      {},
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}

export async function POST(req: NextRequest) {
  let current: SiteContentData = {};
  try {
    current = await readContent();
  } catch {
    current = {};
  }

  const auth = authorizeRequest(req, current);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { session } = auth;

  try {
    const body = (await req.json()) as {
      action?: string;
      section?: string;
      data?: unknown;
      logNote?: string;
      user?: {
        id?: string;
        name?: string;
        email?: string;
        roleLabel?: string;
        password?: string;
        allowedSections?: RolePermissionKey[];
        canDelete?: boolean;
        draftOnly?: boolean;
        canExport?: boolean;
        readOnly?: boolean;
        active?: boolean;
        expiresAt?: string;
      };
      userId?: string;
    };

    // Auth verification endpoint for login screen
    if (body?.action === "authCheck") {
      return NextResponse.json({
        ok: true,
        session,
        adminUsers: session.isOwner
          ? (current.adminUsers || []).map(sanitizePublicUser)
          : undefined,
      });
    }

    if (!hasBlobConfig()) {
      return NextResponse.json(
        { error: "Vercel Blob is not connected. Connect a Blob store under Storage." },
        { status: 503 }
      );
    }

    // OWNER-ONLY ROLE MANAGEMENT ACTIONS
    if (body?.action === "listUsers") {
      if (!session.isOwner) {
        return NextResponse.json({ error: "Owner access required." }, { status: 403 });
      }
      return NextResponse.json({
        users: (current.adminUsers || []).map(sanitizePublicUser),
      });
    }

    if (body?.action === "upsertUser" && body.user) {
      if (!session.isOwner) {
        return NextResponse.json({ error: "Only the Owner can manage roles." }, { status: 403 });
      }
      const incoming = body.user;
      const listUsers = Array.isArray(current.adminUsers) ? [...current.adminUsers] : [];
      const existingIdx = incoming.id
        ? listUsers.findIndex((u) => u.id === incoming.id)
        : -1;

      if (existingIdx >= 0) {
        const prev = listUsers[existingIdx];
        const nextSalt = incoming.password?.trim()
          ? crypto.randomBytes(8).toString("hex")
          : prev.salt;
        const nextHash = incoming.password?.trim()
          ? hashSecret(incoming.password.trim(), nextSalt)
          : prev.passwordHash;
        listUsers[existingIdx] = {
          ...prev,
          name: incoming.name?.trim() || prev.name,
          email: incoming.email?.trim() ?? prev.email,
          roleLabel: incoming.roleLabel?.trim() || prev.roleLabel,
          salt: nextSalt,
          passwordHash: nextHash,
          allowedSections: Array.isArray(incoming.allowedSections)
            ? incoming.allowedSections
            : prev.allowedSections,
          canDelete: incoming.canDelete ?? prev.canDelete,
          draftOnly: incoming.draftOnly ?? prev.draftOnly,
          canExport: incoming.canExport ?? prev.canExport,
          readOnly: incoming.readOnly ?? prev.readOnly,
          active: incoming.active ?? prev.active,
          expiresAt: incoming.expiresAt ?? prev.expiresAt,
        };
      } else {
        const pwd = incoming.password?.trim() || "";
        if (pwd.length < 6) {
          return NextResponse.json(
            { error: "Access password must be at least 6 characters." },
            { status: 400 }
          );
        }
        const salt = crypto.randomBytes(8).toString("hex");
        const created: AdminUserRecord = {
          id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: incoming.name?.trim() || "Tech Member",
          email: incoming.email?.trim() || "",
          roleLabel: incoming.roleLabel?.trim() || "Editor",
          salt,
          passwordHash: hashSecret(pwd, salt),
          allowedSections: Array.isArray(incoming.allowedSections)
            ? incoming.allowedSections
            : ["events"],
          canDelete: Boolean(incoming.canDelete),
          draftOnly: Boolean(incoming.draftOnly),
          canExport: Boolean(incoming.canExport),
          readOnly: Boolean(incoming.readOnly),
          active: incoming.active !== false,
          expiresAt: incoming.expiresAt || "",
          createdAt: new Date().toISOString(),
        };
        listUsers.unshift(created);
      }

      const next: SiteContentData = {
        ...current,
        adminUsers: listUsers,
        activityLog: appendLog(
          current,
          existingIdx >= 0
            ? `Updated role for ${incoming.name || "member"}`
            : `Assigned new role (${incoming.roleLabel || "Editor"}) to ${incoming.name || "member"}`,
          "roles",
          session
        ),
      };
      await writeContent(next);
      return NextResponse.json({
        saved: true,
        users: listUsers.map(sanitizePublicUser),
        content: stripSensitive(next),
      });
    }

    if (body?.action === "deleteUser" && body.userId) {
      if (!session.isOwner) {
        return NextResponse.json({ error: "Only the Owner can revoke roles." }, { status: 403 });
      }
      const listUsers = (current.adminUsers || []).filter((u) => u.id !== body.userId);
      const next: SiteContentData = {
        ...current,
        adminUsers: listUsers,
        activityLog: appendLog(current, "Revoked member role access", "roles", session),
      };
      await writeContent(next);
      return NextResponse.json({
        saved: true,
        users: listUsers.map(sanitizePublicUser),
        content: stripSensitive(next),
      });
    }

    if (body?.action === "pauseAllUsers") {
      if (!session.isOwner) {
        return NextResponse.json({ error: "Only the Owner can pause all roles." }, { status: 403 });
      }
      const listUsers = (current.adminUsers || []).map((u) => ({ ...u, active: false }));
      const next: SiteContentData = {
        ...current,
        adminUsers: listUsers,
        activityLog: appendLog(current, "Paused all non-owner role accounts", "roles", session),
      };
      await writeContent(next);
      return NextResponse.json({
        saved: true,
        users: listUsers.map(sanitizePublicUser),
        content: stripSensitive(next),
      });
    }

    if (body?.action === "clearLog") {
      if (!session.isOwner) {
        return NextResponse.json({ error: "Only the Owner can clear activity logs." }, { status: 403 });
      }
      const next: SiteContentData = { ...current, activityLog: [] };
      await writeContent(next);
      return NextResponse.json({ saved: true, content: stripSensitive(next) });
    }

    if (body?.action === "import" && body?.data && typeof body.data === "object") {
      if (!session.isOwner) {
        return NextResponse.json({ error: "Only the Owner can restore full backups." }, { status: 403 });
      }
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
        "backup",
        session
      );

      await writeContent(next);
      return NextResponse.json({ saved: true, importedCount, content: stripSensitive(next) });
    }

    // Standard section save
    const section = String(body?.section ?? "");
    if (!ALLOWED_SECTIONS.has(section)) {
      return NextResponse.json({ error: "Invalid content section." }, { status: 400 });
    }

    if (session.readOnly) {
      return NextResponse.json(
        { error: "Your role is Read-Only. Changes cannot be saved." },
        { status: 403 }
      );
    }

    if (!session.isOwner && !session.allowedSections.includes(section as RolePermissionKey)) {
      return NextResponse.json(
        { error: `Your role (${session.roleLabel}) does not have permission to edit "${section}".` },
        { status: 403 }
      );
    }

    let payload =
      section === "announcement" && body.data && typeof body.data === "object"
        ? { ...(body.data as Record<string, unknown>), updatedAt: new Date().toISOString() }
        : body.data;

    // Update lastActiveAt for sub-admin
    let nextUsers = current.adminUsers;
    if (!session.isOwner && Array.isArray(current.adminUsers)) {
      nextUsers = current.adminUsers.map((u) =>
        u.id === session.id ? { ...u, lastActiveAt: new Date().toISOString() } : u
      );
    }

    // Enforce draft-only guardrail for restricted events editors
    if (section === "events" && !session.isOwner && session.draftOnly && Array.isArray(payload)) {
      const prevEvents = Array.isArray(current.events) ? current.events : [];
      const prevMap = new Map(prevEvents.map((e) => [e.id, e]));
      payload = (payload as Event[]).map((ev) => {
        const old = prevMap.get(ev.id);
        if (!old) return { ...ev, isDraft: true };
        const changed = JSON.stringify(old) !== JSON.stringify(ev);
        return changed ? { ...ev, isDraft: true } : ev;
      });
    }

    const next: SiteContentData = {
      ...current,
      [section]: payload,
      adminUsers: nextUsers,
      activityLog: appendLog(current, body.logNote || `Updated ${section}`, section, session),
    };
    await writeContent(next);

    return NextResponse.json({ saved: true, section, content: stripSensitive(next) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save content.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  let current: SiteContentData = {};
  try {
    current = await readContent();
  } catch {
    current = {};
  }

  const auth = authorizeRequest(req, current);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { session } = auth;

  if (!session.isOwner && (session.readOnly || !session.canDelete)) {
    return NextResponse.json(
      { error: "Your role does not have delete/reset permission." },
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
    const body = (await req.json()) as { section?: string };
    const section = String(body?.section ?? "");
    if (!ALLOWED_SECTIONS.has(section)) {
      return NextResponse.json({ error: "Invalid content section." }, { status: 400 });
    }

    if (!session.isOwner && !session.allowedSections.includes(section as RolePermissionKey)) {
      return NextResponse.json(
        { error: `Your role cannot reset "${section}".` },
        { status: 403 }
      );
    }

    const next: SiteContentData = { ...current };
    delete next[section as keyof SiteContentData];
    next.activityLog = appendLog(current, `Reset ${section} to defaults`, section, session);
    await writeContent(next);

    return NextResponse.json({ reset: true, section, content: stripSensitive(next) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to reset section.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
