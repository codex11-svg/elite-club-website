import { database, hasPrivateStore } from "./privateStore";
import { CONTENT_PATH } from "./serverAuth";
import type { AuthSessionInfo, SiteContentData } from "./adminTypes";
import type { Event } from "@/types";

export const allowedSections = new Set([
  "events","teamMembers","faculty","mediaGallery","faqs","sponsors","features",
  "techStack","siteInfo","sitePages","announcement","maintenance",
]);

export function stripSensitive(data: SiteContentData): SiteContentData {
  return Object.fromEntries(Object.entries(data).filter(([key]) =>
    allowedSections.has(key) || key === "activityLog"
  )) as SiteContentData;
}

type Assignments = { events?: Record<string,string>; team?: Record<string,string> };
export type SitePayload = {
  content: SiteContentData;
  assignments?: Assignments;
  legacyEvents?: Event[];
};

// The public server render always omits the editor argument. Only the authenticated
// editor endpoint can request unpublished content.
export async function sitePayload(editor?: AuthSessionInfo): Promise<SitePayload> {
  if (!hasPrivateStore()) return { content: {} };
  const { rows } = await database().query(
    "SELECT key, data - 'adminUsers' AS data FROM elite_private.documents WHERE key = ANY($1::text[])",
    [[CONTENT_PATH, "meta/assignments.json", "meta/events.json"]]
  );
  const docs = new Map(rows.map(row => [row.key, row.data]));
  const content = stripSensitive(docs.get(CONTENT_PATH) ?? {});
  if (!editor?.isOwner) delete content.activityLog;
  if (!editor) {
    content.events = content.events?.filter(event => !event.isDraft);
    content.faculty = content.faculty?.filter(person => person.isVisible !== false);
    content.mediaGallery = content.mediaGallery?.filter(item => !item.isHidden);
    if (content.announcement) delete content.announcement.history;
  }
  if (content.events?.some(event => event.clubRegistration)) {
    const counts = await database().query("SELECT event_id, count(*)::int AS seats FROM elite_private.registrations GROUP BY event_id");
    const seats = new Map(counts.rows.map(row => [String(row.event_id), row.seats]));
    content.events = content.events.map(event => event.clubRegistration
      ? { ...event, registered: seats.get(String(event.id)) ?? 0 } : event);
  }
  const legacy = docs.get("meta/events.json")?.events;
  const assignments = docs.get("meta/assignments.json");
  return {
    content,
    legacyEvents: !content.events && Array.isArray(legacy) ? legacy.filter((event: Event) => !event.isDraft) : [],
    assignments: {
      events: content.events ? {} : assignments?.events ?? {},
      team: content.teamMembers ? {} : assignments?.team ?? {},
    }
  };
}
