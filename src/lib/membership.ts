import crypto from "node:crypto";
import { database } from "./privateStore";

export function createAccess() {
  const code = crypto.randomBytes(16).toString("hex").toUpperCase();
  return { code, hash: accessHash(code) };
}

export function accessHash(code: string) {
  return crypto.createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

export async function memberDashboard(code: string) {
  if (!/^[0-9A-F]{32}$/i.test(code.trim())) return null;
  const { rows } = await database().query(
    `SELECT profile, status FROM elite_private.members WHERE access_hash=$1`, [accessHash(code)]
  );
  if (!rows.length) return null;
  const { profile, status } = rows[0];
  const records = await database().query(
    `SELECT event_id::text AS "eventId", attended_at AS "attendedAt"
     FROM elite_private.registrations WHERE pass_id=$1 ORDER BY registered_at DESC`,
    [profile.passId]
  );
  return { ...profile, status, registrations: records.rows };
}
