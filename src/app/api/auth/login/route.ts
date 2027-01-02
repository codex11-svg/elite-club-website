import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { hasPrivateStore, writeDocument } from "@/lib/privateStore";
import {
  authorizeCredentials,
  CONTENT_PATH,
  hashSecret,
  readContentForAuth,
  setSessionCookie,
} from "@/lib/serverAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { logJson, makeRequestId } from "@/lib/logger";
import { recordAttendanceCheckIn } from "@/lib/attendance";

export async function POST(req: NextRequest) {
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ error: "JSON required." }, { status: 415 });
  }
  const requestId = makeRequestId(req.headers.get("x-request-id"));
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`auth:login:${ip}`, 10, 15 * 60_000);
  if (!rl.ok) {
    logJson("warn", "login_rate_limited", { route: "/api/auth/login" }, requestId);
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as { password?: string; user?: string };
    const password = String(body?.password || "");
    const user = String(body?.user || "");

    const current = await readContentForAuth();
    const auth = authorizeCredentials(password, user, current);
    if (!auth.ok) {
      logJson("warn", "login_failed", { status: auth.status }, requestId);
      return NextResponse.json({ error: "Sign-in failed. Check your credentials or contact the owner." }, { status: auth.status });
    }

    // Transparently migrate legacy SHA-256 hash to scrypt on successful login
    if (auth.rehashUser && hasPrivateStore() && Array.isArray(current.adminUsers)) {
      try {
        const newSalt = crypto.randomBytes(16).toString("hex");
        const newHash = hashSecret(auth.rehashUser.password, newSalt);
        const updatedUsers = current.adminUsers.map((u) =>
          u.id === auth.rehashUser!.id ? { ...u, salt: newSalt, passwordHash: newHash } : u
        );
        await writeDocument(CONTENT_PATH, { ...current, adminUsers: updatedUsers });
        logJson("info", "password_rehashed_to_scrypt", { userId: auth.rehashUser.id }, requestId);
      } catch (err) {
        logJson(
          "error",
          "password_rehash_failed",
          { message: err instanceof Error ? err.message : "unknown" },
          requestId
        );
      }
    }

    const res = NextResponse.json({ ok: true, session: auth.session });
    const cookieSet = setSessionCookie(res, auth.session);
    if (!cookieSet) {
      return NextResponse.json(
        { error: "Session signing secret is not configured." },
        { status: 503 }
      );
    }

    await recordAttendanceCheckIn(
      auth.session,
      auth.session.isOwner ? "admin-login" : "member-login"
    );
    logJson("info", "login_succeeded", { isOwner: auth.session.isOwner }, requestId);
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Login failed.";
    logJson("error", "login_error", { message }, requestId);
    return NextResponse.json({ error: "Sign-in unavailable." }, { status: 503 });
  }
}
