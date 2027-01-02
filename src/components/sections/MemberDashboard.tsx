"use client";

import { useState } from "react";
import { usePublicEvents } from "@/lib/usePublicEvents";
import type { Event } from "@/types";

export type Membership = {
  name: string;
  status: "pending" | "approved" | "declined";
  registrations?: { eventId: string; attendedAt: string | null }[];
};

function certificate(name: string, event: Event) {
  const canvas = document.createElement("canvas");
  canvas.width = 1800;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#F4F7FC";
  ctx.fillRect(0, 0, 1800, 1200);
  ctx.fillStyle = "#1246B5";
  ctx.fillRect(0, 0, 1800, 32);
  ctx.strokeStyle = "#091529";
  ctx.lineWidth = 5;
  ctx.strokeRect(55, 55, 1690, 1090);
  ctx.textAlign = "center";
  const line = (text: string, y: number, size: number, color = "#091529") => {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px Arial";
    ctx.fillText(text, 900, y, 1490);
  }
  line("THE ELITE CLUB     /     AIKTC ECS", 190, 38, "#1246B5");
  line("Certificate of Participation", 365, 100);
  ctx.fillStyle = "#F2A900";
  ctx.fillRect(780, 418, 240, 12);
  line(name, 615, 96, "#1246B5");
  line("participated in", 725, 36);
  line(event.title, 860, 72);
  line(event.date + "     •     " + (event.venue || event.location || "AIKTC"), 1030, 36);
  const link = document.createElement("a");
  link.download = "elite-participation-" + event.id + ".png";
  link.href = canvas.toDataURL();
  link.click();
}

export default function MemberDashboard({ member, code, refresh, close }: {
  member: Membership; code: string; refresh: () => Promise<void>; close: () => void;
}) {
  const events = usePublicEvents();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const scan = new URLSearchParams(window.location.hash.slice(1));
  async function submit(eventId: number, action: "register" | "checkin") {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/participation", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, action, eventId, token: scan.get("token") }),
      });
      const result = await res.json();
      if (!res.ok) return setMessage(result.error);
      await refresh();
    } catch {
      setMessage("Connection interrupted. Refresh to confirm your status.");
    } finally {
      setBusy(false);
    }
  }
  const registered = member.registrations || [];
  const available = events.filter(event => event.clubRegistration &&
    (!event.isPast || registered.some(record => record.eventId === String(event.id))));
  return <section className="rounded-2xl bg-[#091529] text-white p-5 space-y-4 text-sm">
    <div className="flex flex-wrap justify-between gap-3">
      <h3 className="font-bold text-lg break-all">{member.name}</h3>
      <button type="button" className="underline cursor-pointer" onClick={close}>Close dashboard</button>
    </div>
    <p className="text-[#F2A900] uppercase font-black tracking-wider">Membership · {member.status}</p>
    {member.status !== "approved" ? <p>{member.status === "pending"
      ? "The club is reviewing your application. Check back with your private code."
      : "Please contact the club about your application."}</p> : <>
      <p>{registered.length} registered · {registered.filter(r => r.attendedAt).length} attended</p>
      {!available.length && <p>No club registrations are open yet.</p>}
      {available.map(event => {
        const record = registered.find(item => item.eventId === String(event.id));
        const scanned = scan.get("event") === String(event.id) && !!scan.get("token");
        const full = event.registered >= (event.spots ?? event.capacity ?? 0);
        const style = "rounded-xl px-4 py-2 bg-[#F2A900] text-[#091529] font-bold cursor-pointer disabled:opacity-60";
        return <div key={event.id} className="border-t border-white/25 pt-3 space-y-2">
          <h4 className="font-bold">{event.title} · {event.date}</h4>
          {record?.attendedAt ? <button type="button" className={style} onClick={() => certificate(member.name, event)}>Download certificate</button>
            : !record ? <button type="button" className={style} disabled={busy || full} onClick={() => submit(event.id, "register")}>{full ? "Event full" : "Register"}</button>
            : scanned ? <button type="button" className={style} disabled={busy} onClick={() => submit(event.id, "checkin")}>Confirm check-in</button>
            : <p>{event.isPast ? "No attendance recorded" : "Registered · Scan the QR at the venue to check in."}</p>}
        </div>;
      })}
    </>}
    <p role="status">{message}</p>
    <button className="underline cursor-pointer" type="button" onClick={refresh}>Refresh membership</button>
  </section>;
}
