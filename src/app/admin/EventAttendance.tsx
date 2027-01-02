"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePublicEvents } from "@/lib/usePublicEvents";
import { useCampusDate } from "@/lib/useCampusDate";

type Summary = { eventId: string; registered: number; attended: number };

export default function EventAttendance({ refresh }: { refresh: number }) {
  const events = usePublicEvents().filter(e => e.clubRegistration);
  const today = useCampusDate();
  const [stats, setStats] = useState<Summary[]>([]);
  const [error, setError] = useState("");
  const [qr, setQr] = useState<{ src: string; title: string; expires: number }>();

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/participation", { signal: controller.signal, cache: "no-store" })
      .then(async res => {
        if (!res.ok) throw new Error();
        const result = await res.json();
        setStats(result.stats);
        setError("");
      })
      .catch(() => { if (!controller.signal.aborted) setError("Attendance unavailable."); });
    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    if (!qr) return;
    const timeout = setTimeout(() => setQr(undefined), Math.max(0, qr.expires - Date.now()));
    return () => clearTimeout(timeout);
  }, [qr]);

  async function open(eventId: number, title: string) {
    setError("");
    setQr(undefined);
    try {
      const res = await fetch("/api/participation", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, action: "open" }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error);
      const QRCode = await import("qrcode");
      const src = await QRCode.toDataURL(
        window.location.origin + "/join?dashboard=1#event=" + eventId + "&token=" + data.token,
        { width: 600, margin: 4 });
      setQr({ src, title, expires: data.expires });
    } catch { setError("Unable to open check-in."); }
  }

  return <section className="rounded-3xl bg-white border-2 border-[#091529] p-5 text-sm space-y-3">
    <h3 className="font-display text-3xl uppercase">Event attendance</h3>
    {!events.length && <p>Enable club registration in the event editor to track attendance here.</p>}
    {events.map(event => {
      const statsForEvent = stats.find(row => row.eventId === String(event.id));
      return <div key={event.id} className="flex gap-3 items-center flex-wrap border-t border-slate-200 pt-3">
        <strong className="flex-1">{event.title}</strong>
        <span>{statsForEvent?.registered ?? 0} registered · {statsForEvent?.attended ?? 0} attended</span>
        {!event.isPast && event.date === today &&
          <button type="button" className="rounded-full bg-[#1246B5] text-white px-4 py-2 font-bold cursor-pointer"
            onClick={() => open(event.id, event.title)}>Show check-in QR</button>}
      </div>;
    })}
    {error && <p role="alert">{error}</p>}
    {qr && <div className="text-center bg-[#E4ECFA] p-4 rounded-2xl">
      <h4 className="font-bold">{qr.title}</h4>
      <Image unoptimized className="mx-auto my-3 w-full max-w-sm" src={qr.src} alt="Check-in QR code" width={600} height={600} />
      <p>Scan by {new Date(qr.expires).toLocaleTimeString()}. A new code replaces the previous one.</p>
      <button className="underline cursor-pointer mt-2" onClick={() => setQr(undefined)}>Hide QR</button>
    </div>}
  </section>;
}
