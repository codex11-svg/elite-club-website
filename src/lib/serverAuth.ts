import crypto from "crypto";
import type { NextRequest } from "next/server";
import { list } from "@vercel/blob";
import type {
  AdminUserRecord,
  AuthSessionInfo,
  RolePermissionKey,
  SiteContentData,
} from "@/lib/adminTypes";

export const CONTENT_PATH = "meta/site-content.json";

export const ALL_PERMISSION_KEYS: RolePermissionKey[] = [
  "events",
  "teamMembers",
  "faculty",
  "mediaGallery",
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

export function hasBlobConfig(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
      process.env.BLOB_STORE_ID ||
      process.env.VERCEL_OIDC_TOKEN
  );
}

export function hashSecret(password: string, salt: string): string {
  return crypto.createHash("sha256").update(`${salt}:${password}`).digest("hex");
}

export function safeEqual(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function isUserExpired(expiresAt?: string): boolean {
  if (!expiresAt?.trim()) return false;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(expiresAt.trim())
    ? `${expiresAt.trim()}T23:59:59`
    : expiresAt.trim();
  const target = new Date(normalized).getTime();
  if (Number.isNaN(target)) return false;
  return target < Date.now();
}

export async function readContentForAuth(): Promise<SiteContentData> {
  if (!hasBlobConfig()) return {};
  try {
    const { blobs } = await list({ prefix: CONTENT_PATH, limit: 1 });
    const match = blobs.find(
      (b: { pathname: string; url: string }) => b.pathname === CONTENT_PATH
    );
    if (!match) return {};
    const res = await fetch(`${match.url}?t=${Date.now()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return {};
    const data = (await res.json()) as SiteContentData;
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

function userMatchesIdentifier(user: AdminUserRecord, identifier: string): boolean {
  const target = identifier.trim().toLowerCase();
  if (!target) return false;
  const nameMatch = (user.name || "").trim().toLowerCase() === target;
  const emailMatch = (user.email || "").trim().toLowerCase() === target;
  return nameMatch || emailMatch;
}

function buildMemberSession(user: AdminUserRecord): AuthSessionInfo {
  return {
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
  };
}

export function authorizeAdminRequest(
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

  const providedKey = (req.headers.get("x-admin-key") || "").trim();
  const providedUser = (req.headers.get("x-admin-user") || "").trim();

  if (!providedKey) {
    return { ok: false, status: 401, error: "Password required." };
  }

  const users = Array.isArray(current.adminUsers) ? current.adminUsers : [];

  // 1. Member Name/Email + Password Login Mode
  if (providedUser) {
    const matchedUsers = users.filter((u) => userMatchesIdentifier(u, providedUser));
    if (matchedUsers.length === 0) {
      return {
        ok: false,
        status: 401,
        error: `Member "${providedUser}" not found. Check spelling or ask the Admin.`,
      };
    }

    for (const user of matchedUsers) {
      if (!user?.passwordHash || !user?.salt) continue;
      const candidateHash = hashSecret(providedKey, user.salt);
      if (safeEqual(candidateHash, user.passwordHash)) {
        if (!user.active) {
          return { ok: false, status: 403, error: "Your access has been paused by the Admin." };
        }
        if (isUserExpired(user.expiresAt)) {
          return { ok: false, status: 403, error: "Your access key has expired. Contact the Admin." };
        }
        return { ok: true, session: buildMemberSession(user) };
      }
    }

    return {
      ok: false,
      status: 401,
      error: `Incorrect password for ${matchedUsers[0].name}.`,
    };
  }

  // 2. Owner Master Key Mode
  if (safeEqual(providedKey, expectedKey.trim())) {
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

  // 3. Fallback: direct password match for assigned member accounts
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
      return { ok: true, session: buildMemberSession(user) };
    }
  }

  return { ok: false, status: 401, error: "Incorrect password." };
}
