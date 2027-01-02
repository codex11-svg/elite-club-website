"use client";

import { useSiteContent } from "./SiteContentContext";
import { isPastEvent } from "./eventStatus";
import { useCampusDate } from "./useCampusDate";

export function usePublicEvents() {
  const { events } = useSiteContent();
  const today = useCampusDate();
  if (!today) return [];
  return events.filter(event => !event.isDraft)
    .map(event => ({ ...event, isPast: isPastEvent(event, today) }))
    .sort((a, b) => Number(a.isPast) - Number(b.isPast) ||
      (a.isPast ? -1 : 1) * a.date.localeCompare(b.date));
}
