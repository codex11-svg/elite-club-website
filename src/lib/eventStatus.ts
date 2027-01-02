import type { Event } from "../types/index";

export function campusDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}

export function validEventDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date;
}

export function isPastEvent(event: Event, today: string) {
  return event.isPast || (validEventDate(event.date) && event.date < today);
}

export function registration(event: Event) {
  if (event.isDraft) return { label: "Draft" };
  if (event.isPast) return { label: "Completed" };
  if (!validEventDate(event.date)) return { label: "Date to be confirmed" };
  const capacity = event.spots ?? event.capacity;
  if (capacity != null && event.registered >= capacity) return { label: "Event full" };
  if (event.clubRegistration) return { label: "Member registration", href: "/join?dashboard=1#build-my-pass" };
  const href = registrationUrl(event.registrationLink);
  if (href) return { label: "Register Now", href };
  return { label: "Registration unavailable" };
}

export function registrationUrl(input?: string) {
  const link = input?.trim();
  if (!link || !/^https?:\/\//i.test(link)) return null;
  try {
    const url = new URL(link);
    return url.username || url.password ? null : url.href;
  } catch {
    return null;
  }
}
