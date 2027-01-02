export const sections = {
  projects: { name: "Projects", title: "Project showcase", hint: "Explore club builds", intro: "Try working tools from the club and see how students put them together.", action: "Try project" },
  resources: { name: "Resources", title: "Resource library", hint: "Find guides and templates", intro: "Take a guide to your next lab or download a template for your team.", action: "Open resource" },
  opportunities: { name: "Opportunities", title: "Opportunity board", hint: "Find ways to contribute", intro: "Find a place to contribute, pitch a workshop or apply before a deadline.", action: "View opportunity" },
  achievements: { name: "Achievements", title: "Achievement wall", hint: "Celebrate club milestones", intro: "Meet the people behind the club’s milestones, from the founding team to today.", action: "Explore milestone" },
} as const;

export type Collection = keyof typeof sections;
export const collections = Object.keys(sections) as Collection[];
export type Entry = {
  id: string; collection: Collection; title: string; category: string; description: string;
  credit: string; date: string; link: string; source: string; image: string;
  featured: boolean; draft: boolean;
};

export function safeLink(value: string) {
  if (!value || /[\s\\]/.test(value)) return false;
  if (value.startsWith("/")) return !value.startsWith("//") && !value.startsWith("/api/");
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
}

export function validateEntry(item: Entry) {
  if (!collections.includes(item.collection)) return "Select a section.";
  for (const key of ["title", "category", "description"] as const) {
    if (!item[key].trim()) return "Complete the title, category and description.";
  }
  if (item.title.length > 90 || item.category.length > 40 || item.credit.length > 90 || item.description.length > 650) {
    return "Shorten the title, category, credit or description.";
  }
  if (item.date && (!/^\d{4}-\d\d-\d\d$/.test(item.date) || !Number.isFinite(Date.parse(item.date)) ||
    new Date(item.date).toISOString().slice(0, 10) !== item.date)) return "Choose a valid date.";
  if (!item.link && !item.draft && ["resources","opportunities"].includes(item.collection)) return "Add a link before publishing.";
  if ([item.link,item.source,item.image].some(url => url && (url.length > 2000 || !safeLink(url)))) return "Use an HTTPS URL or a path beginning with /.";
  return "";
}

export function orderEntries(list: Entry[], today: string) {
  const expired = (x: Entry) => Number(x.collection === "opportunities" && !!x.date && x.date < today);
  return [...list].sort((a,b) => expired(a)-expired(b) || Number(b.featured)-Number(a.featured) ||
    (a.collection === "opportunities" ? (a.date || "9999").localeCompare(b.date || "9999") : b.date.localeCompare(a.date)));
}
