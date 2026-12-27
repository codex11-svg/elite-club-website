import crypto from "crypto";
import type { NextRequest } from "next/server";
import { list } from "@vercel/blob";
import type {
  AuthSessionInfo,
  RolePermissionKey,
  SiteContentData,
} from "@/lib/adminTypes";

export const CONTENT_PATH = "meta/site-content.json";

export const ALL_PERMISSION_KEYS: RolePermissionKey[] = [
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
    const match = blobs.find((b: { pathname: string; url: string }) => b.pathname === CONTENT_PATH);
    if (!match) return {};
    const res = await fetch(`${match.url}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return {};
    const data = (await res.json()) as SiteContentData;
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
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
  if (!providedKey) {
    return { ok: false, status: 401, error: "Password required." };
  }

  // 1. Check Master Owner Key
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
