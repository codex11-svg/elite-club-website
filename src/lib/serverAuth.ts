import crypto from "crypto";
import type { NextRequest, NextResponse } from "next/server";
import { list } from "@vercel/blob";
import type {
  AdminUserRecord,
  AuthSessionInfo,
  RolePermissionKey,
  SiteContentData,
} from "@/lib/adminTypes";

export const CONTENT_PATH = "meta/site-content.json";
export const SESSION_COOKIE_NAME = "elite_admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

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

export function safeEqual(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Memory-hard scrypt password hashing (OWASP-recommended when Argon2id binary is unavailable).
 * Stored format: `scrypt$16384$8$1$<hex>`
 */
export function hashSecret(password: string, salt: string): string {
  const derived = crypto
    .scryptSync(password, salt, SCRYPT_KEYLEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    })
    .toString("hex");
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${derived}`;
}

function legacySha256(password: string, salt: string): string {
  return crypto.createHash("sha256").update(`${salt}:${password}`).digest("hex");
}

/**
 * Dual-verifies a password against either scrypt or legacy SHA-256 hashes.
 * Returns `needsRehash: true` when a legacy SHA-256 hash matched so the caller can upgrade it.
 */
export function verifySecret(
  password: string,
  salt: string,
  storedHash: string
): { match: boolean; needsRehash: boolean } {
  if (!password || !salt || !storedHash) {
    return { match: false, needsRehash: false };
  }

  if (storedHash.startsWith("scrypt$")) {
    const parts = storedHash.split("$");
    if (parts.length !== 5) return { match: false, needsRehash: false };
    const n = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    const expectedHex = parts[4];
    if (!Number.isFinite(n) || !Number.isFinite(r) || !Number.isFinite(p) || !expectedHex) {
      return { match: false, needsRehash: false };
    }
    try {
      const derivedHex = crypto
        .scryptSync(password, salt, expectedHex.length / 2, { N: n, r, p })
        .toString("hex");
      return { match: safeEqual(derivedHex, expectedHex), needsRehash: false };
    } catch {
      return { match: false, needsRehash: false };
    }
  }

  // Legacy SHA-256 fallback (transparently upgraded to scrypt on successful login)
  const candidateLegacy = legacySha256(password, salt);
  if (safeEqual(candidateLegacy, storedHash)) {
    return { match: true, needsRehash: true };
  }
  return { match: false, needsRehash: false };
}

function getSessionSigningSecret(): string | null {
  const secret = process.env.SESSION_SECRET || process.env.ADMIN_UPLOAD_KEY;
  if (!secret || secret.trim().length < 6) return null;
  // Derive a separate signing key so the raw ADMIN_UPLOAD_KEY is never used directly as the HMAC key
  return crypto
    .createHash("sha256")
    .update(`elite-session-hmac:${secret.trim()}`)
    .digest("hex");
}

export interface SignedSessionPayload {
  id: string;
  isOwner: boolean;
  name: string;
  roleLabel: string;
  exp: number; // unix seconds
}

export function createSessionToken(session: AuthSessionInfo): string | null {
  const key = getSessionSigningSecret();
  if (!key) return null;
  const payload: SignedSessionPayload = {
    id: session.id,
    isOwner: session.isOwner,
    name: session.name,
    roleLabel: session.roleLabel,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", key).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token?: string | null): SignedSessionPayload | null {
  if (!token) return null;
  const key = getSessionSigningSecret();
  if (!key) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const payloadB64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payloadB64 || !sig) return null;

  const expectedSig = crypto.createHmac("sha256", key).update(payloadB64).digest("base64url");
  if (!safeEqual(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as SignedSessionPayload;
    if (!parsed || typeof parsed.exp !== "number" || !parsed.id) return null;
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: NextResponse, session: AuthSessionInfo): boolean {
  const token = createSessionToken(session);
  if (!token) return false;
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return true;
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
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

function buildOwnerSession(): AuthSessionInfo {
  return {
    isOwner: true,
    id: "owner",
    name: "Super Admin",
    roleLabel: "Owner",
    allowedSections: ALL_PERMISSION_KEYS,
    canDelete: true,
    draftOnly: false,
    canExport: true,
    readOnly: false,
  };
}

export type AuthCheckResult =
  | {
      ok: true;
      session: AuthSessionInfo;
      rehashUser?: { id: string; password: string };
    }
  | { ok: false; status: number; error: string };

export function authorizeCredentials(
  providedKeyRaw: string,
  providedUserRaw: string,
  current: SiteContentData
): AuthCheckResult {
  const expectedKey = process.env.ADMIN_UPLOAD_KEY;
  if (!expectedKey || expectedKey.trim().length < 6) {
    return {
      ok: false,
      status: 503,
      error: "ADMIN_UPLOAD_KEY is not configured in Vercel Environment Variables.",
    };
  }

  const providedKey = providedKeyRaw.trim();
  const providedUser = providedUserRaw.trim();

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
      const check = verifySecret(providedKey, user.salt, user.passwordHash);
      if (check.match) {
        if (!user.active) {
          return { ok: false, status: 403, error: "Your access has been paused by the Admin." };
        }
        if (isUserExpired(user.expiresAt)) {
          return { ok: false, status: 403, error: "Your access key has expired. Contact the Admin." };
        }
        return {
          ok: true,
          session: buildMemberSession(user),
          ...(check.needsRehash ? { rehashUser: { id: user.id, password: providedKey } } : {}),
        };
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
    return { ok: true, session: buildOwnerSession() };
  }

  // 3. Fallback: direct password match for assigned member accounts
  for (const user of users) {
    if (!user?.passwordHash || !user?.salt) continue;
    const check = verifySecret(providedKey, user.salt, user.passwordHash);
    if (check.match) {
      if (!user.active) {
        return { ok: false, status: 403, error: "Your access has been paused by the Admin." };
      }
      if (isUserExpired(user.expiresAt)) {
        return { ok: false, status: 403, error: "Your access key has expired. Contact the Admin." };
      }
      return {
        ok: true,
        session: buildMemberSession(user),
        ...(check.needsRehash ? { rehashUser: { id: user.id, password: providedKey } } : {}),
      };
    }
  }

  return { ok: false, status: 401, error: "Incorrect password." };
}

export function authorizeAdminRequest(
  req: NextRequest,
  current: SiteContentData
): AuthCheckResult {
  // 1. Prefer signed HttpOnly session cookie (no password stored in browser JS storage)
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(cookieToken);
  if (payload) {
    if (payload.isOwner) {
      return { ok: true, session: buildOwnerSession() };
    }
    const users = Array.isArray(current.adminUsers) ? current.adminUsers : [];
    const user = users.find((u) => u.id === payload.id);
    if (!user) {
      return { ok: false, status: 401, error: "Session expired. Please sign in again." };
    }
    if (!user.active) {
      return { ok: false, status: 403, error: "Your access has been paused by the Admin." };
    }
    if (isUserExpired(user.expiresAt)) {
      return { ok: false, status: 403, error: "Your access key has expired. Contact the Admin." };
    }
    return { ok: true, session: buildMemberSession(user) };
  }

  // 2. Header credential fallback (supports existing clients during cookie transition)
  const providedKey = req.headers.get("x-admin-key") || "";
  const providedUser = req.headers.get("x-admin-user") || "";
  return authorizeCredentials(providedKey, providedUser, current);
}
