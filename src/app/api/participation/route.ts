import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { database, hasPrivateStore, readDocument, transaction, writeDocument } from "@/lib/privateStore";
import { authorizeAdminRequest, CONTENT_PATH, readContentForAuth } from "@/lib/serverAuth";
import { accessHash } from "@/lib/membership";
import { campusDate, isPastEvent, validEventDate } from "@/lib/eventStatus";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import type { SiteContentData } from "@/lib/adminTypes";

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
const error = (message: string, status = 400) => reply({ error: message }, status);
const unavailable = () => error("Event services are unavailable.", 503);

export async function GET(req: NextRequest) {
  if (!hasPrivateStore()) return unavailable();
  const auth = authorizeAdminRequest(req, await readContentForAuth());
  if (!auth.ok || !auth.session.isOwner) return error("Owner only.", 403);
  const { rows } = await database().query(
    `SELECT event_id::text AS "eventId", count(*)::int AS registered,
     count(attended_at)::int AS attended FROM elite_private.registrations GROUP BY event_id`
  );
  return reply({ stats: rows });
}

export async function POST(req: NextRequest) {
  if (!hasPrivateStore()) return unavailable();
  if (!checkRateLimit("participation:" + getClientIp(req.headers), 40, 60000).ok) {
    return error("Too many requests. Please try again shortly.", 429);
  }
  if (!req.headers.get("content-type")?.startsWith("application/json")) return error("JSON required.", 415);
  const body = await req.json().catch(() => null);
  const id = Number(body?.eventId);
  const action = body?.action;
  if (!Number.isSafeInteger(id) || !["open", "register", "checkin"].includes(action)) {
    return error("Invalid event or action.");
  }
  try {
    if (action === "open") {
      const content = await readContentForAuth();
      const auth = authorizeAdminRequest(req, content);
      if (!auth.ok || !auth.session.isOwner) return error("Owner only.", 403);
      const event = content.events?.find(item => item.id === id);
      if (!event?.clubRegistration || event.isDraft || event.date !== campusDate() || event.isPast) {
        return error("Open check-in on the event day.");
      }
      const token = crypto.randomBytes(20).toString("hex");
      const expires = Date.now() + 300000;
      await writeDocument("checkin/" + id, { hash: accessHash(token), expires });
      return reply({ token, expires });
    }

    return await transaction(async client => {
      // Serialize seat allocation for this event, including across server instances.
      await client.query("SELECT pg_advisory_xact_lock($1::bigint)", [id]);
      const content = await readDocument<SiteContentData>(CONTENT_PATH, {}, client);
      const event = content.events?.find(item => item.id === id);
      if (!event?.clubRegistration || event.isDraft || !validEventDate(event.date) || isPastEvent(event, campusDate())) {
        return error("Event unavailable.", 409);
      }
      const result = await client.query(
        "SELECT pass_id FROM elite_private.members WHERE access_hash=$1 AND status='approved' FOR SHARE",
        [accessHash(String(body.code || ""))]
      );
      if (!result.rowCount) return error("An approved membership is required.", 403);
      const params = [id, result.rows[0].pass_id];
      if (action === "checkin") {
        const challenge = await readDocument<{ hash: string; expires: number } | null>("checkin/" + id, null, client);
        if (event.date !== campusDate() || !challenge || challenge.expires <= Date.now() ||
            challenge.hash !== accessHash(String(body.token || ""))) {
          return error("Scan the current event QR code.", 403);
        }
        const attendance = await client.query(
          "UPDATE elite_private.registrations SET attended_at=coalesce(attended_at,now()) WHERE event_id=$1 AND pass_id=$2", params);
        return attendance.rowCount ? reply({ ok: true }) : error("Register before checking in.", 409);
      }
      const count = await client.query("SELECT count(*)::int AS seats FROM elite_private.registrations WHERE event_id=$1", [id]);
      const limit = Number(event.spots ?? event.capacity);
      if (!Number.isInteger(limit) || count.rows[0].seats >= limit) return error("No seats available.", 409);
      const added = await client.query(
        "INSERT INTO elite_private.registrations(event_id,pass_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", params);
      return added.rowCount ? reply({ ok: true }) : error("Already registered.", 409);
    });
  } catch {
    return unavailable();
  }
}
