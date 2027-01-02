// Accept legacy optional fields but reject shapes that would break published pages.
const lists: Record<string, string[]> = {
  events: ["title","date","time","type","description"],
  teamMembers: ["name","role"],
  faculty: ["name"],
  mediaGallery: ["title","image","date","caption"],
  faqs: ["question","answer"],
  sponsors: ["name","tier"],
  features: ["title","description","icon"],
};

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function validSection(key: string, value: unknown): boolean {
  if (key === "techStack") return Array.isArray(value) && value.every(v => typeof v === "string");
  if (lists[key]) {
    if (!Array.isArray(value)) return false;
    const ids = new Set<number>();
    return value.every(row => {
      if (!record(row) || !lists[key].every(field => typeof row[field] === "string")) return false;
      if (key !== "features") {
        if (typeof row.id !== "number" || !Number.isSafeInteger(row.id) || ids.has(row.id)) return false;
        ids.add(row.id);
      }
      for (const field of ["image","logo","registrationLink","year","bio","email","website"]) {
        if (field in row && typeof row[field] !== "string") return false;
      }
      if (key === "events") {
        for (const field of ["spots","capacity","registered"]) {
          const n = row[field];
          if (n != null && (typeof n !== "number" || !Number.isInteger(n) || n < 0)) return false;
        }
      }
      return true;
    });
  }
  if (!record(value) || !Object.keys(value).length) return false;
  if (key === "siteInfo") return Object.values(value).every(v => typeof v === "string");
  if (key === "sitePages") return Object.entries(value).every(([k,v]) =>
    typeof v === (k.startsWith("show") ? "boolean" : "string"));
  if (key === "maintenance") return typeof value.enabled === "boolean" && typeof value.message === "string";
  if (key === "announcement") return typeof value.enabled === "boolean" &&
    !(typeof value.startsAt === "string" && typeof value.expiresAt === "string" && value.expiresAt && value.startsAt > value.expiresAt) &&
    typeof value.text === "string" && ["blue","amber","teal","dark"].includes(String(value.theme)) &&
    (value.history === undefined || (Array.isArray(value.history) && value.history.every(record)));
  return false;
}
