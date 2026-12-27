import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { checkRateLimit } from "../src/lib/rateLimit.ts";

// Mirror the exact scrypt + dual-verify + HMAC signing contract from src/lib/serverAuth.ts
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

function hashSecret(password, salt) {
  const derived = crypto
    .scryptSync(password, salt, SCRYPT_KEYLEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
    .toString("hex");
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${derived}`;
}

function legacySha256(password, salt) {
  return crypto.createHash("sha256").update(`${salt}:${password}`).digest("hex");
}

function safeEqual(aStr, bStr) {
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function verifySecret(password, salt, storedHash) {
  if (storedHash.startsWith("scrypt$")) {
    const [, n, r, p, expectedHex] = storedHash.split("$");
    const derivedHex = crypto
      .scryptSync(password, salt, expectedHex.length / 2, {
        N: Number(n),
        r: Number(r),
        p: Number(p),
      })
      .toString("hex");
    return { match: safeEqual(derivedHex, expectedHex), needsRehash: false };
  }
  return { match: safeEqual(legacySha256(password, salt), storedHash), needsRehash: true };
}

test("scrypt hash format, match, mismatch, and unique salts", () => {
  const salt1 = crypto.randomBytes(16).toString("hex");
  const salt2 = crypto.randomBytes(16).toString("hex");
  const h1 = hashSecret("elite-test-pass", salt1);
  const h2 = hashSecret("elite-test-pass", salt2);

  assert.ok(h1.startsWith("scrypt$16384$8$1$"));
  assert.notEqual(h1, h2);

  const ok = verifySecret("elite-test-pass", salt1, h1);
  assert.deepEqual(ok, { match: true, needsRehash: false });

  const bad = verifySecret("wrong-pass", salt1, h1);
  assert.deepEqual(bad, { match: false, needsRehash: false });
});

test("legacy SHA-256 dual-verifies and flags needsRehash", () => {
  const salt = crypto.randomBytes(16).toString("hex");
  const legacy = legacySha256("old-member-pass", salt);

  const ok = verifySecret("old-member-pass", salt, legacy);
  assert.deepEqual(ok, { match: true, needsRehash: true });

  const bad = verifySecret("wrong", salt, legacy);
  assert.equal(bad.match, false);
});

test("HMAC session cookie token rejects tampering and expiry", () => {
  const signingKey = crypto.createHash("sha256").update("elite-session-hmac:test-secret").digest("hex");
  const sign = (payload) => {
    const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    const sig = crypto.createHmac("sha256", signingKey).update(body).digest("base64url");
    return `${body}.${sig}`;
  };
  const verify = (token) => {
    const [body, sig] = token.split(".");
    if (!body || !sig) return null;
    const expected = crypto.createHmac("sha256", signingKey).update(body).digest("base64url");
    if (!safeEqual(sig, expected)) return null;
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return parsed.exp > Math.floor(Date.now() / 1000) ? parsed : null;
  };

  const validToken = sign({ id: "owner", isOwner: true, exp: Math.floor(Date.now() / 1000) + 3600 });
  assert.equal(verify(validToken)?.isOwner, true);

  // Tamper signature
  assert.equal(verify(`${validToken}x`), null);

  // Expired token
  const expiredToken = sign({ id: "owner", isOwner: true, exp: Math.floor(Date.now() / 1000) - 10 });
  assert.equal(verify(expiredToken), null);
});

test("rate limiter allows up to limit and blocks with Retry-After", () => {
  const key = `test-ip-${Date.now()}`;
  const r1 = checkRateLimit(key, 2, 60_000);
  const r2 = checkRateLimit(key, 2, 60_000);
  const r3 = checkRateLimit(key, 2, 60_000);

  assert.equal(r1.ok, true);
  assert.equal(r1.remaining, 1);
  assert.equal(r2.ok, true);
  assert.equal(r2.remaining, 0);
  assert.equal(r3.ok, false);
  assert.ok(r3.retryAfterSec >= 1);
});

test("cron backup bearer comparison is strict", () => {
  assert.equal(safeEqual("Bearer secret123", "Bearer secret123"), true);
  assert.equal(safeEqual("Bearer secret124", "Bearer secret123"), false);
  assert.equal(safeEqual("secret123", "Bearer secret123"), false);
});
