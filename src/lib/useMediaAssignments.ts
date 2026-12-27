"use client";

import { useEffect, useState } from "react";

export interface MediaAssignments {
  team: Record<string, string>;
  events: Record<string, string>;
}

const EMPTY: MediaAssignments = { team: {}, events: {} };

export function useMediaAssignments(): MediaAssignments {
  const [assignments, setAssignments] = useState<MediaAssignments>(EMPTY);

  useEffect(() => {
    let active = true;
    fetch("/api/media/assignments", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : EMPTY))
      .then((data: Partial<MediaAssignments>) => {
        if (!active) return;
        setAssignments({
          team: data?.team && typeof data.team === "object" ? data.team : {},
          events: data?.events && typeof data.events === "object" ? data.events : {},
        });
      })
      .catch(() => {
        // Keep static fallback images from data.ts
      });
    return () => {
      active = false;
    };
  }, []);

  return assignments;
}
