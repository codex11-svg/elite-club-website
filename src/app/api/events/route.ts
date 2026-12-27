import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { list, put } from "@vercel/blob";
import type { Event } from "@/types";

const EVENTS_PATH = "meta/events.json";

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

async function readCustomEvents(): Promise<Event[]> {
  if (!hasBlobConfig()) return [];

  const { blobs } = await list({ prefix: EVENTS_PATH, limit: 1 });
  const match = blobs.find((b) => b.pathname === EVENTS_PATH);
  if (!match) return [];

  const res = await fetch(`${match.url}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) return [];

  const data = (await res.json()) as { events?: Event[] };
  return Array.isArray(data?.events) ? data.events : [];
}

async function writeCustomEvents(events: Event[]): Promise<void> {
  await put(EVENTS_PATH, JSON.stringify({ events }, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
  });
}

export async function GET() {
  try {
    const events = await readCustomEvents();
    return NextResponse.json(
      { events },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { events: [] },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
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
    const body = (await req.json()) as Partial<Event>;
    const title = String(body.title ?? "").trim();
    const date = String(body.date ?? "").trim();
    const time = String(body.time ?? "").trim();
    const venue = String(body.venue ?? "").trim();
    const type = String(body.type ?? "Workshop").trim();
    const description = String(body.description ?? "").trim();
    const registrationLink = String(body.registrationLink ?? "").trim();
    const image = String(body.image ?? "").trim();
    const spots = Number(body.spots ?? 60);
    const registered = Number(body.registered ?? 0);
    const isPast = Boolean(body.isPast);

    if (!title || !date || !venue) {
      return NextResponse.json(
        { error: "Title, date, and venue are required." },
        { status: 400 }
      );
    }

    if (registrationLink && registrationLink !== "#" && !/^https?:\/\//i.test(registrationLink)) {
      return NextResponse.json(
        { error: "Registration link must start with http:// or https://." },
        { status: 400 }
      );
    }

    const current = await readCustomEvents();
    const incomingId = Number(body.id);
    const isUpdate = Number.isFinite(incomingId) && current.some((e) => e.id === incomingId);

    const record: Event = {
      id: isUpdate ? incomingId : Date.now(),
      title,
      date,
      time: time || "10:00 AM - 01:00 PM",
      venue,
      type: type || "Workshop",
      description: description || "Hands-on session hosted by The Elite Club, Dept. of ECS, AIKTC.",
      registrationLink: registrationLink || "#",
      image,
      spots: Number.isFinite(spots) && spots > 0 ? spots : 60,
      registered: Number.isFinite(registered) && registered >= 0 ? registered : 0,
      isPast,
    };

    const next = isUpdate
      ? current.map((e) => (e.id === incomingId ? record : e))
      : [record, ...current];

    await writeCustomEvents(next);
    return NextResponse.json({ event: record, events: next });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save event.";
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
    const body = (await req.json()) as { id?: number | string };
    const targetId = Number(body?.id);
    if (!Number.isFinite(targetId)) {
      return NextResponse.json({ error: "Valid event id is required." }, { status: 400 });
    }

    const current = await readCustomEvents();
    const next = current.filter((e) => e.id !== targetId);
    await writeCustomEvents(next);
    return NextResponse.json({ deleted: true, events: next });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete event.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
