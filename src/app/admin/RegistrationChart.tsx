"use client";

import { useState } from "react";
import type { Event } from "@/types";
import { isPastEvent } from "@/lib/eventStatus";
import { ArrowUpRight, ChartNoAxesColumn } from "lucide-react";

export default function RegistrationChart({ events, today, open }: {
  events: Event[]; today: string; open: (event: Event) => void;
}) {
  const [filter, setFilter] = useState("all");
  const rows = events.filter(event => !event.isDraft && (filter === "all" ||
    isPastEvent(event, today) === (filter === "past")))
    .sort((a,b) => b.date.localeCompare(a.date));
  return <section className="ac-chart">
    <header><h3><ChartNoAxesColumn size={19}/> Event registrations</h3>
      <select aria-label="Registration period" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="all">All events</option><option value="upcoming">Upcoming</option><option value="past">Past events</option>
      </select>
    </header>
    {rows.length === 0 ? <p>No published events in this view.</p> :
      <div className="ac-bars">{rows.map(event => {
        const seats = event.spots ?? event.capacity ?? 0;
        const used = event.registered || 0;
        const pct = seats > 0 ? Math.min(100, 100 * used / seats) : 0;
        return <button key={event.id} onClick={() => open(event)} title={event.title}>
          <span>{event.title}</span>
          <span className="ac-track"><i style={{width:pct+"%", background:pct >= 100 ? "#078475" : undefined}}/></span>
          <strong>{used} / {seats || "—"}</strong><ArrowUpRight size={14}/>
        </button>;
      })}</div>}
  </section>;
}
