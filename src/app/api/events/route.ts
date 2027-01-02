import { NextRequest, NextResponse } from "next/server";
import { hasPrivateStore, readDocument, writeDocument } from "@/lib/privateStore";
import {
  authorizeAdminRequest,
  readContentForAuth,
} from "@/lib/serverAuth";
import type { Event } from "@/types";

const EVENTS_PATH = "meta/events.json";

async function readCustomEvents(): Promise<Event[]> {
  return (await readDocument<{ events: Event[] }>(EVENTS_PATH, { events: [] })).events;
}

async function writeCustomEvents(events: Event[]): Promise<void> {
  await writeDocument(EVENTS_PATH, { events });
}

export async function GET() {
  try {
    const events = await readCustomEvents();
    return NextResponse.json(
      { events: events.filter(event => !event.isDraft) },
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
  const currentContent = await readContentForAuth();
  const auth = authorizeAdminRequest(req, currentContent);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { session } = auth;
  if (!(session.isOwner || (!session.readOnly && session.allowedSections.includes("events")))) {
    return NextResponse.json({ error: "Your role does not have permission to modify events." }, { status: 403 });
  }

  if (!hasPrivateStore()) {
    return NextResponse.json(
      { error: "Private database is not connected." },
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
  const currentContent = await readContentForAuth();
  const auth = authorizeAdminRequest(req, currentContent);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { session } = auth;
  if (!(session.isOwner || (!session.readOnly && session.canDelete && session.allowedSections.includes("events")))) {
    return NextResponse.json({ error: "Your role does not have permission to modify events." }, { status: 403 });
  }

  if (!hasPrivateStore()) {
    return NextResponse.json(
      { error: "Private database is not connected." },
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
