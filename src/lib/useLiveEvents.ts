"use client";

import { useEffect, useState } from "react";
import type { Event } from "@/types";
import { events as staticEvents } from "@/lib/data";

export function useLiveEvents(): Event[] {
  const [customEvents, setCustomEvents] = useState<Event[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/events", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { events: [] }))
      .then((data: { events?: Event[] }) => {
        if (!active || !Array.isArray(data?.events)) return;
        setCustomEvents(data.events);
      })
      .catch(() => {
        // Fallback to static events
      });
    return () => {
      active = false;
    };
  }, []);

  // Custom events posted from /admin appear first
  return [...customEvents, ...staticEvents];
}
