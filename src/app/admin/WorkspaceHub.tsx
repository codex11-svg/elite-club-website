"use client";

import { useState, useEffect, useMemo } from "react";
import {
  FaTasks,
  FaCheckCircle,
  FaStickyNote,
  FaUserShield,
  FaShieldAlt,
  FaBullhorn,
  FaCoins,
  FaBookmark,
  FaCopy,
  FaDownload,
  FaPlus,
  FaTrash,
  FaCheck,
  FaPrint,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaFileCsv,
  FaFileCode,
  FaListAlt,
  FaSyncAlt,
  FaThumbtack,
  FaRocket,
  FaCalendarAlt,
  FaUsers,
  FaImage,
} from "react-icons/fa";
import type { Event, TeamMember, FAQ, Sponsor } from "@/types";
import type {
  FeatureItem,
  SiteInfo,
  AnnouncementBanner,
  RolePermissionKey,
  PublicAdminUser,
} from "@/lib/adminTypes";

type HubSubTab = "tasks" | "approvals" | "audit" | "promo" | "ops";

interface WorkspaceTask {
  id: string;
  title: string;
  assignee: string;
  priority: "High" | "Med" | "Low";
  status: "todo" | "doing" | "done";
  dueDate: string;
}

interface ShiftNote {
  id: string;
  text: string;
  author: string;
  role: string;
  at: string;
  pinned: boolean;
}

interface BudgetItem {
  id: string;
  label: string;
  category: "Venue" | "Food" | "Swag" | "Prizes" | "Marketing" | "Other";
  amount: number;
}

interface CheckInRecord {
  id: string;
  eventId: number;
  name: string;
  at: string;
}

interface AgendaItem {
  id: string;
  text: string;
  owner: string;
  minutes: number;
  done: boolean;
}

interface QuickBookmark {
  id: string;
  label: string;
  url: string;
}

export interface WorkspaceHubProps {
  adminKey?: string;
  authUser?: string;
  events: Event[];
  teamMembers: TeamMember[];
  faqs: FAQ[];
  sponsors: Sponsor[];
  features: FeatureItem[];
  techStack: string[];
  siteInfo: SiteInfo;
  announcement: AnnouncementBanner;
  mediaCount: number;
  isOwner: boolean;
  userName: string;
  roleLabel: string;
  allowedSections: RolePermissionKey[];
  draftOnly: boolean;
  readOnly: boolean;
  canDelete: boolean;
  canExport: boolean;
  expiresAt?: string;
  roleUsers: PublicAdminUser[];
  onPublishEvent: (eventId: number) => void;
  onEditEvent: (ev: Event) => void;
  onNavigateTab: (tab: string) => void;
  onCopyText: (text: string, label?: string) => void;
  onUpdateEventRegistered: (eventId: number, nextRegistered: number) => void;
}

const HASHTAG_POOL = [
  "#EliteClub",
  "#AIKTC",
  "#ECS",
  "#TechClub",
  "#NaviMumbai",
  "#Hackathon",
  "#Workshop",
  "#IoT",
  "#WebDev",
  "#AIML",
];

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toCsvCell(val: unknown): string {
  const str = String(val ?? "");
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function computeReadinessScore(props: {
  events: Event[];
  teamMembers: TeamMember[];
  faqs: FAQ[];
  sponsors: Sponsor[];
  siteInfo: SiteInfo;
}): number {
  let score = 0;
  const totalEvents = props.events.length || 1;
  const eventsWithPoster = props.events.filter((e) => Boolean(e.image?.trim())).length;
  const upcomingWithLink = props.events.filter(
    (e) => e.isPast || e.isDraft || (e.registrationLink && e.registrationLink !== "#")
  ).length;
  const teamTotal = props.teamMembers.length || 1;
  const teamWithPhoto = props.teamMembers.filter((m) => Boolean(m.image?.trim())).length;
  const validFaqs = props.faqs.filter((f) => f.question.trim() && f.answer.trim()).length;

  score += Math.round((eventsWithPoster / totalEvents) * 20);
  score += Math.round((upcomingWithLink / totalEvents) * 20);
  score += Math.round((teamWithPhoto / teamTotal) * 25);
  score += Math.round((validFaqs / Math.max(1, props.faqs.length)) * 15);
  score += props.sponsors.length > 0 ? 10 : 0;
  score += props.siteInfo.email?.includes("@") && props.siteInfo.phone?.trim() ? 10 : 5;
  return Math.min(100, Math.max(0, score));
}

export default function WorkspaceHub({
  adminKey = "",
  authUser = "",
  events,
  teamMembers,
  faqs,
  sponsors,
  features,
  techStack,
  siteInfo,
  announcement,
  mediaCount,
  isOwner,
  userName,
  roleLabel,
  allowedSections,
  draftOnly,
  readOnly,
  canDelete,
  canExport,
  expiresAt,
  roleUsers,
  onPublishEvent,
  onEditEvent,
  onNavigateTab,
  onCopyText,
  onUpdateEventRegistered,
}: WorkspaceHubProps) {
  const [subTab, setSubTab] = useState<HubSubTab>("tasks");

  // Persistent shared workspace state (localStorage)
  const [tasks, setTasks] = useState<WorkspaceTask[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState(userName || "Team");
  const [newTaskPriority, setNewTaskPriority] = useState<WorkspaceTask["priority"]>("Med");
  const [newTaskDue, setNewTaskDue] = useState("");
  const [taskFilter, setTaskFilter] = useState<"all" | "mine" | "high">("all");

  const [notes, setNotes] = useState<ShiftNote[]>([]);
  const [newNoteText, setNewNoteText] = useState("");

  const [budget, setBudget] = useState<BudgetItem[]>([]);
  const [newBudgetLabel, setNewBudgetLabel] = useState("");
  const [newBudgetCategory, setNewBudgetCategory] = useState<BudgetItem["category"]>("Food");
  const [newBudgetAmount, setNewBudgetAmount] = useState("");

  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [checkInName, setCheckInName] = useState("");

  const [agenda, setAgenda] = useState<AgendaItem[]>([]);
  const [newAgendaText, setNewAgendaText] = useState("");
  const [newAgendaOwner, setNewAgendaOwner] = useState(userName || "Lead");
  const [newAgendaMin, setNewAgendaMin] = useState(10);

  const [bookmarks, setBookmarks] = useState<QuickBookmark[]>([
    { id: "bm-events", label: "Public Events", url: "/events" },
    { id: "bm-team", label: "Public Team", url: "/team" },
    { id: "bm-contact", label: "Contact Page", url: "/contact" },
  ]);
  const [newBmLabel, setNewBmLabel] = useState("");
  const [newBmUrl, setNewBmUrl] = useState("");

  const [selectedEventId, setSelectedEventId] = useState<number | null>(events[0]?.id ?? null);
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(sponsors[0]?.id ?? null);
  const [activeHashtags, setActiveHashtags] = useState<string[]>([
    "#EliteClub",
    "#AIKTC",
    "#ECS",
  ]);
  const [certNames, setCertNames] = useState("");
  const [wsSync, setWsSync] = useState<"idle" | "syncing" | "synced" | "local">("idle");

  // Keep selectedEventId valid once events load asynchronously
  useEffect(() => {
    if (events.length > 0 && !events.some((e) => e.id === selectedEventId)) {
      setSelectedEventId(events[0].id);
    }
  }, [events, selectedEventId]);

  const buildAuthHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { "Content-Type": "application/json" };
    if (adminKey) h["x-admin-key"] = adminKey;
    if (authUser) h["x-admin-user"] = authUser;
    return h;
  };

  const fetchCloudWorkspace = async () => {
    setWsSync("syncing");
    try {
      const res = await fetch("/api/workspace", {
        headers: buildAuthHeaders(),
        cache: "no-store",
      });
      if (!res.ok) {
        setWsSync("local");
        return;
      }
      const json = (await res.json()) as {
        blobConfigured?: boolean;
        workspace?: {
          tasks?: WorkspaceTask[];
          notes?: ShiftNote[];
          budget?: BudgetItem[];
          checkIns?: CheckInRecord[];
          agenda?: AgendaItem[];
          bookmarks?: QuickBookmark[];
        };
      };
      if (!json.blobConfigured || !json.workspace) {
        setWsSync("local");
        return;
      }
      const ws = json.workspace;
      if (Array.isArray(ws.tasks)) {
        setTasks(ws.tasks);
        try { localStorage.setItem("elite_ws_tasks", JSON.stringify(ws.tasks)); } catch {}
      }
      if (Array.isArray(ws.notes)) {
        setNotes(ws.notes);
        try { localStorage.setItem("elite_ws_notes", JSON.stringify(ws.notes)); } catch {}
      }
      if (Array.isArray(ws.budget)) {
        setBudget(ws.budget);
        try { localStorage.setItem("elite_2027_budget", JSON.stringify(ws.budget)); } catch {}
      }
      if (Array.isArray(ws.checkIns)) {
        setCheckIns(ws.checkIns);
        try { localStorage.setItem("elite_2027_checkins", JSON.stringify(ws.checkIns)); } catch {}
      }
      if (Array.isArray(ws.agenda)) {
        setAgenda(ws.agenda);
        try { localStorage.setItem("elite_2027_agenda", JSON.stringify(ws.agenda)); } catch {}
      }
      if (Array.isArray(ws.bookmarks) && ws.bookmarks.length > 0) {
        setBookmarks(ws.bookmarks);
        try { localStorage.setItem("elite_2027_bookmarks", JSON.stringify(ws.bookmarks)); } catch {}
      }
      setWsSync("synced");
    } catch {
      setWsSync("local");
    }
  };

  useEffect(() => {
    const loadLocal = <T,>(key: string, setter: (v: T) => void) => {
      try {
        const raw = localStorage.getItem(key);
        if (raw) setter(JSON.parse(raw) as T);
      } catch {
        // ignore
      }
    };
    const id = window.setTimeout(() => {
      loadLocal("elite_ws_tasks", setTasks);
      loadLocal("elite_ws_notes", setNotes);
      loadLocal("elite_2027_budget", setBudget);
      loadLocal("elite_2027_checkins", setCheckIns);
      loadLocal("elite_2027_agenda", setAgenda);
      loadLocal("elite_2027_bookmarks", setBookmarks);
      void fetchCloudWorkspace();
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminKey, authUser]);

  const CLOUD_KEY_MAP: Record<string, string> = {
    elite_ws_tasks: "tasks",
    elite_ws_notes: "notes",
    elite_2027_budget: "budget",
    elite_2027_checkins: "checkIns",
    elite_2027_agenda: "agenda",
    elite_2027_bookmarks: "bookmarks",
  };

  const persist = <T,>(key: string, value: T, setter: (v: T) => void) => {
    if (readOnly && !isOwner) {
      onCopyText("", "Read-only role cannot modify workspace.");
      return;
    }
    setter(value);
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore
    }
    const apiKey = CLOUD_KEY_MAP[key];
    if (apiKey) {
      setWsSync("syncing");
      void fetch("/api/workspace", {
        method: "PUT",
        headers: buildAuthHeaders(),
        body: JSON.stringify({ key: apiKey, value }),
      })
        .then((res) => setWsSync(res.ok ? "synced" : "local"))
        .catch(() => setWsSync("local"));
    }
  };

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || events[0] || null,
    [events, selectedEventId]
  );

  const selectedPartner = useMemo(
    () => sponsors.find((s) => s.id === selectedPartnerId) || sponsors[0] || null,
    [sponsors, selectedPartnerId]
  );

  const readinessScore = useMemo(
    () => computeReadinessScore({ events, teamMembers, faqs, sponsors, siteInfo }),
    [events, teamMembers, faqs, sponsors, siteInfo]
  );

  const draftEvents = useMemo(() => events.filter((e) => e.isDraft), [events]);
  const totalRegistered = events.reduce((a, e) => a + (e.registered || 0), 0);
  const budgetTotal = budget.reduce((a, b) => a + (b.amount || 0), 0);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (taskFilter === "mine") {
        return t.assignee.toLowerCase() === (userName || "").toLowerCase();
      }
      if (taskFilter === "high") return t.priority === "High";
      return true;
    });
  }, [tasks, taskFilter, userName]);

  const sortedNotes = useMemo(
    () => [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned)),
    [notes]
  );

  const selectedCheckIns = selectedEvent
    ? checkIns.filter((c) => c.eventId === selectedEvent.id)
    : [];

  const assigneeOptions = useMemo(() => {
    const set = new Set<string>(["All Team", "Super Admin"]);
    if (userName) set.add(userName);
    roleUsers.forEach((u) => set.add(u.name));
    return Array.from(set);
  }, [roleUsers, userName]);

  // Audit calculations
  const auditData = useMemo(() => {
    const evTitleCount = new Map<string, number>();
    events.forEach((e) => {
      const k = (e.title || "").trim().toLowerCase();
      if (k) evTitleCount.set(k, (evTitleCount.get(k) || 0) + 1);
    });
    const dupEvents = events.filter(
      (e) => (evTitleCount.get((e.title || "").trim().toLowerCase()) || 0) > 1
    );

    const dateMap = new Map<string, Event[]>();
    events.forEach((e) => {
      if (e.date && !e.isDraft) {
        const arr = dateMap.get(e.date) || [];
        arr.push(e);
        dateMap.set(e.date, arr);
      }
    });
    const dateConflicts = Array.from(dateMap.entries()).filter(([, list]) => list.length > 1);

    const memCount = new Map<string, number>();
    teamMembers.forEach((m) => {
      const k = (m.name || "").trim().toLowerCase();
      if (k) memCount.set(k, (memCount.get(k) || 0) + 1);
    });
    const dupMembers = teamMembers.filter(
      (m) => (memCount.get((m.name || "").trim().toLowerCase()) || 0) > 1
    );

    const badLinks: string[] = [];
    events.forEach((e) => {
      if (
        !e.isPast &&
        (!e.registrationLink ||
          e.registrationLink === "#" ||
          !/^https?:\/\//i.test(e.registrationLink))
      ) {
        badLinks.push(`Event "${e.title}" — missing/invalid form link`);
      }
    });
    sponsors.forEach((s) => {
      if (s.website && !/^https?:\/\//i.test(s.website)) {
        badLinks.push(`Partner "${s.name}" — malformed URL`);
      }
    });
    if (
      announcement.enabled &&
      announcement.link &&
      !announcement.link.startsWith("/") &&
      !/^https?:\/\//i.test(announcement.link)
    ) {
      badLinks.push(`Banner link "${announcement.link}" — should start with / or https`);
    }

    const almostFull = events.filter((e) => {
      const cap = e.spots ?? e.capacity ?? 60;
      return !e.isPast && !e.isDraft && cap > 0 && (e.registered || 0) / cap >= 0.8;
    });
    const lowReg = events.filter((e) => {
      const cap = e.spots ?? e.capacity ?? 60;
      return !e.isPast && !e.isDraft && cap > 0 && (e.registered || 0) / cap < 0.3;
    });

    const missingPosters = events.filter((e) => !e.image?.trim()).length;
    const missingPhotos = teamMembers.filter((m) => !m.image?.trim()).length;
    const blankFaqs = faqs.filter((f) => !f.question.trim() || !f.answer.trim()).length;

    return {
      dupEvents,
      dateConflicts,
      dupMembers,
      badLinks,
      almostFull,
      lowReg,
      missingPosters,
      missingPhotos,
      blankFaqs,
    };
  }, [events, teamMembers, sponsors, faqs, announcement]);

  const roleBreakdown = useMemo(() => {
    const counts = { Leads: 0, Tech: 0, Design: 0, Outreach: 0, Core: 0 };
    teamMembers.forEach((m) => {
      const r = (m.role || "").toLowerCase();
      if (m.isLead || /president|secretary|treasurer|lead|head/.test(r)) counts.Leads++;
      else if (/dev|tech|embed|iot|ai|robot|hardware|code/.test(r)) counts.Tech++;
      else if (/design|media|edit|ui|ux|photo|brand|creative/.test(r)) counts.Design++;
      else if (/pr|outreach|event|social|market|content|comm/.test(r)) counts.Outreach++;
      else counts.Core++;
    });
    return counts;
  }, [teamMembers]);

  const buildMultiPromo = (platform: "whatsapp" | "instagram" | "linkedin" | "email") => {
    if (!selectedEvent) return "";
    const tags = activeHashtags.join(" ");
    const link =
      selectedEvent.registrationLink && selectedEvent.registrationLink !== "#"
        ? selectedEvent.registrationLink
        : "/events";
    const venue = selectedEvent.venue || selectedEvent.location || "AIKTC SOET, New Panvel";

    if (platform === "whatsapp") {
      return `*${selectedEvent.title}* (${selectedEvent.type})\nDate: ${selectedEvent.date} | ${selectedEvent.time}\nVenue: ${venue}\n\n${selectedEvent.description || ""}\n\nRegister: ${link}`;
    }
    if (platform === "instagram") {
      return `${selectedEvent.title}\n${selectedEvent.date} · ${selectedEvent.time} @ ${venue}\n\n${selectedEvent.description || ""}\n\nLink in bio (${siteInfo.instagramHandle})\n\n${tags}`;
    }
    if (platform === "linkedin") {
      return `Excited to share "${selectedEvent.title}" by The Elite Club, Dept. of ECS, AIKTC!\n\nWhen: ${selectedEvent.date} | ${selectedEvent.time}\nWhere: ${venue}\n\n${selectedEvent.description || ""}\n\nRegister: ${link}\n\n${tags}`;
    }
    return `Subject: You're invited: ${selectedEvent.title}\n\nHi everyone,\n\nJoin The Elite Club for ${selectedEvent.title} on ${selectedEvent.date} (${selectedEvent.time}) at ${venue}.\n\n${selectedEvent.description || ""}\n\nRegister: ${link}\n\nBest,\nThe Elite Club Team`;
  };

  const handlePrintPoster = () => {
    if (!selectedEvent) return;
    const w = window.open("", "_blank", "width=800,height=1000");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>${escapeHtml(selectedEvent.title)}</title></head>
      <body style="font-family:system-ui,sans-serif;background:#F4F7FC;padding:40px;color:#091529;text-align:center;">
        <div style="max-width:650px;margin:0 auto;background:#fff;border:6px solid #091529;border-radius:28px;padding:40px;box-shadow:10px 10px 0 #1246B5;">
          <div style="display:inline-block;background:#F2A900;border:2px solid #091529;padding:6px 16px;border-radius:999px;font-weight:800;font-size:12px;text-transform:uppercase;">${escapeHtml(selectedEvent.type)}</div>
          <h1 style="font-size:44px;margin:20px 0 12px;color:#1246B5;">${escapeHtml(selectedEvent.title)}</h1>
          <p style="font-size:17px;color:#43526B;margin-bottom:24px;">${escapeHtml(selectedEvent.description || "")}</p>
          <div style="background:#091529;color:#F2A900;border-radius:16px;padding:18px;font-size:18px;font-weight:800;">
            ${escapeHtml(selectedEvent.date)} · ${escapeHtml(selectedEvent.time)}<br/>
            <span style="color:#fff;font-size:15px;">${escapeHtml(selectedEvent.venue || selectedEvent.location || "AIKTC SOET")}</span>
          </div>
          <p style="margin-top:24px;font-size:12px;color:#43526B;">The Elite Club · Dept. of ECS, AIKTC</p>
        </div>
        <script>window.onload = () => window.print();</script>
      </body></html>`);
    w.document.close();
  };

  const handlePrintAttendanceSheet = () => {
    if (!selectedEvent) return;
    const rows = Array.from({ length: 25 })
      .map(
        (_, i) =>
          `<tr><td style="border:1px solid #091529;padding:8px;">${i + 1}</td><td style="border:1px solid #091529;padding:8px;"></td><td style="border:1px solid #091529;padding:8px;"></td><td style="border:1px solid #091529;padding:8px;"></td><td style="border:1px solid #091529;padding:8px;"></td></tr>`
      )
      .join("");
    const w = window.open("", "_blank", "width=900,height=1000");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>Attendance - ${escapeHtml(selectedEvent.title)}</title></head>
      <body style="font-family:system-ui,sans-serif;padding:24px;color:#091529;">
        <h2 style="margin:0;">${escapeHtml(selectedEvent.title)} — Attendance Sheet</h2>
        <p style="margin:4px 0 16px;font-size:13px;">Date: ${escapeHtml(selectedEvent.date)} | Venue: ${escapeHtml(selectedEvent.venue || "AIKTC")}</p>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead style="background:#E4ECFA;"><tr><th style="border:1px solid #091529;padding:8px;width:40px;">#</th><th style="border:1px solid #091529;padding:8px;">Full Name</th><th style="border:1px solid #091529;padding:8px;">Roll / Year</th><th style="border:1px solid #091529;padding:8px;">Email / Phone</th><th style="border:1px solid #091529;padding:8px;width:110px;">Signature</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <script>window.onload = () => window.print();</script>
      </body></html>`);
    w.document.close();
  };

  const handleBuildNewsletterHtml = () => {
    const upcoming = events.filter((e) => !e.isPast && !e.isDraft).slice(0, 6);
    const itemsHtml = upcoming
      .map(
        (ev) => `<div style="border:2px solid #091529;border-radius:12px;padding:16px;margin-bottom:12px;background:#fff;">
          <div style="font-size:11px;font-weight:bold;color:#1246B5;text-transform:uppercase;">${escapeHtml(ev.type)} · ${escapeHtml(ev.date)}</div>
          <h3 style="margin:6px 0;color:#091529;">${escapeHtml(ev.title)}</h3>
          <p style="margin:0;color:#43526B;font-size:14px;">${escapeHtml(ev.description || "")}</p>
        </div>`
      )
      .join("");
    const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;background:#F4F7FC;padding:24px;color:#091529;">
      <div style="max-width:600px;margin:0 auto;">
        <div style="background:#1246B5;color:#fff;padding:24px;border-radius:16px;border:2px solid #091529;margin-bottom:16px;">
          <h1 style="margin:0;">The Elite Club Newsletter</h1>
          <p style="margin:6px 0 0;color:#F2A900;font-weight:bold;">${escapeHtml(siteInfo.tagline || "")}</p>
        </div>
        ${itemsHtml || "<p>Stay tuned for our upcoming events!</p>"}
      </div></body></html>`;
    downloadFile(`elite-newsletter-${new Date().toISOString().slice(0, 10)}.html`, html, "text/html");
    onCopyText(html, "Newsletter HTML downloaded!");
  };

  const handleExportCertificatesCsv = () => {
    if (!selectedEvent) return;
    const names = certNames.split("\n").map((n) => n.trim()).filter(Boolean);
    if (names.length === 0) return;
    const headers = ["Recipient Name", "Event Title", "Date", "Award Line"];
    const rows = names.map((name) => [
      name,
      selectedEvent.title,
      selectedEvent.date,
      `Awarded to ${name} for participating in ${selectedEvent.title} on ${selectedEvent.date}.`,
    ]);
    downloadFile(
      `certificates-${selectedEvent.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`,
      [headers, ...rows].map((r) => r.map(toCsvCell).join(",")).join("\n"),
      "text/csv"
    );
    onCopyText(rows.map((r) => r[3]).join("\n"), `Exported ${names.length} certificates!`);
  };

  const handleExportWorkspaceReport = () => {
    const md = [
      `# Elite Club Team Workspace Report`,
      `Exported by: ${userName} (${roleLabel}) · ${new Date().toISOString().slice(0, 10)}`,
      "",
      `## Snapshot`,
      `- Events: ${events.length} (${draftEvents.length} pending drafts)`,
      `- Total Registrations: ${totalRegistered}`,
      `- Team: ${teamMembers.length} (${roleUsers.length} assigned admin roles)`,
      `- Media Files: ${mediaCount}`,
      `- Readiness Score: ${readinessScore}%`,
      "",
      `## Pending Tasks`,
      ...tasks.filter((t) => t.status !== "done").map((t) => `- [${t.priority}] ${t.title} — ${t.assignee} (${t.status})`),
      "",
      `## Shift Notes`,
      ...sortedNotes.map((n) => `- ${n.pinned ? "📌 " : ""}${n.text} (${n.author}, ${n.role})`),
      "",
      `## Tracks & Stack`,
      ...features.map((f) => `- **${f.title}**: ${f.description}`),
      `- Stack: ${techStack.join(", ")}`,
    ].join("\n");
    downloadFile(`elite-workspace-report-${new Date().toISOString().slice(0, 10)}.md`, md, "text/markdown");
    onCopyText(md, "Workspace report downloaded!");
  };

  const subTabs: Array<{ id: HubSubTab; label: string; icon: typeof FaTasks }> = [
    { id: "tasks", label: `Tasks & Notes (${tasks.filter((t) => t.status !== "done").length})`, icon: FaTasks },
    { id: "approvals", label: `Approvals (${draftEvents.length})`, icon: FaCheckCircle },
    { id: "audit", label: `Site Audit (${readinessScore}%)`, icon: FaShieldAlt },
    { id: "promo", label: "Promo & Print", icon: FaBullhorn },
    { id: "ops", label: "Desk, Budget & Links", icon: FaCoins },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#091529] text-[#F4F7FC] border-2 border-[#091529] rounded-3xl shadow-[6px_6px_0px_0px_#1246B5] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F2A900] text-[#091529] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            <FaRocket className="w-2.5 h-2.5" /> {roleLabel} Workspace
          </span>
          <h2 className="font-display text-4xl uppercase leading-none tracking-wide">
            Team <span className="text-[#F2A900]">Workspace</span>
          </h2>
          <p className="text-xs text-white/75 mt-1">
            Shared tasks, draft approvals, shift handover notes, live check-in desk, promo studio &amp; site audit.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchCloudWorkspace()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/25 text-white text-[11px] font-bold cursor-pointer hover:bg-white/20"
            title="Refresh shared workspace from cloud"
          >
            <FaSyncAlt className={`w-2.5 h-2.5 ${wsSync === "syncing" ? "animate-spin" : ""}`} />
            {wsSync === "synced"
              ? "Cloud Synced"
              : wsSync === "syncing"
                ? "Syncing..."
                : "Local Cache"}
          </button>
          <button
            onClick={handleExportWorkspaceReport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase cursor-pointer"
          >
            <FaDownload className="w-3 h-3" /> Export Report
          </button>
        </div>
      </div>

      {/* Role Permissions Summary + Role-Aware Quick Launcher */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border-2 border-[#091529] rounded-2xl p-4 space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1246B5] flex items-center gap-1.5">
            <FaUserShield className="w-3.5 h-3.5" /> My Access Card
          </p>
          <p className="text-sm font-extrabold text-[#091529]">{userName}</p>
          <div className="flex flex-wrap gap-1">
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#1246B5] text-white">
              {roleLabel}
            </span>
            {draftOnly && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                Draft-Only
              </span>
            )}
            {readOnly && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">
                Read-Only
              </span>
            )}
            {!canDelete && !isOwner && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F4F7FC] text-[#43526B]">
                No Delete
              </span>
            )}
            {canExport && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E0F5F9] text-[#0E7C94]">
                Export OK
              </span>
            )}
          </div>
          {expiresAt && (
            <p className="text-[10px] text-[#43526B]">Access expires: {expiresAt}</p>
          )}
        </div>

        <div className="lg:col-span-2 bg-white border-2 border-[#091529] rounded-2xl p-4 space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
            Quick Jump Launcher
          </p>
          <div className="flex flex-wrap gap-2">
            {(isOwner || allowedSections.includes("events")) && (
              <button onClick={() => onNavigateTab("events")} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E4ECFA] border border-[#1246B5] text-[#1246B5] text-xs font-bold cursor-pointer">
                <FaCalendarAlt className="w-3 h-3" /> Events Manager
              </button>
            )}
            {(isOwner || allowedSections.includes("teamMembers")) && (
              <button onClick={() => onNavigateTab("team")} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E4ECFA] border border-[#1246B5] text-[#1246B5] text-xs font-bold cursor-pointer">
                <FaUsers className="w-3 h-3" /> Team Roster
              </button>
            )}
            {(isOwner || allowedSections.includes("media")) && (
              <button onClick={() => onNavigateTab("media")} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E4ECFA] border border-[#1246B5] text-[#1246B5] text-xs font-bold cursor-pointer">
                <FaImage className="w-3 h-3" /> Media Library
              </button>
            )}
            {(isOwner || allowedSections.includes("announcement")) && (
              <button onClick={() => onNavigateTab("banner")} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2A900]/25 border border-[#091529]/30 text-[#091529] text-xs font-bold cursor-pointer">
                <FaBullhorn className="w-3 h-3" /> Announcement Banner
              </button>
            )}
            {isOwner && (
              <button onClick={() => onNavigateTab("roles")} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer">
                <FaUserShield className="w-3 h-3" /> Manage Roles
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold border-2 cursor-pointer ${
                active
                  ? "bg-[#1246B5] text-white border-[#091529] shadow-[3px_3px_0px_0px_#091529]"
                  : "bg-white text-[#091529] border-[#091529]/25 hover:bg-[#E4ECFA]"
              }`}
            >
              <Icon className="w-3 h-3" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. SHARED TASKS & SHIFT NOTES */}
      {subTab === "tasks" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Task Board */}
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
                <FaTasks className="w-4 h-4 text-[#1246B5]" /> Shared Task Board
              </h3>
              <div className="flex gap-1">
                {(["all", "mine", "high"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setTaskFilter(f)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase cursor-pointer ${
                      taskFilter === f ? "bg-[#091529] text-[#F2A900]" : "bg-[#E4ECFA] text-[#091529]"
                    }`}
                  >
                    {f === "mine" ? "My Tasks" : f}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Task (e.g. Upload IoT workshop poster)..."
                className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
              />
              <select
                value={newTaskAssignee}
                onChange={(e) => setNewTaskAssignee(e.target.value)}
                className="px-2 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-xs font-bold"
              >
                {assigneeOptions.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              <select
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value as WorkspaceTask["priority"])}
                className="px-2 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-xs font-bold"
              >
                <option value="High">High</option>
                <option value="Med">Med</option>
                <option value="Low">Low</option>
              </select>
              <input
                type="date"
                value={newTaskDue}
                onChange={(e) => setNewTaskDue(e.target.value)}
                className="px-2 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
              />
              <button
                onClick={() => {
                  if (!newTaskTitle.trim()) return;
                  persist(
                    "elite_ws_tasks",
                    [
                      {
                        id: `${Date.now()}`,
                        title: newTaskTitle.trim(),
                        assignee: newTaskAssignee,
                        priority: newTaskPriority,
                        status: "todo",
                        dueDate: newTaskDue,
                      },
                      ...tasks,
                    ],
                    setTasks
                  );
                  setNewTaskTitle("");
                }}
                className="px-3 py-1.5 rounded-xl bg-[#1246B5] text-white text-xs font-bold cursor-pointer"
              >
                <FaPlus className="w-3 h-3" />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2">
              {filteredTasks.length === 0 ? (
                <p className="text-xs text-[#43526B] py-4 text-center">No tasks matching this filter.</p>
              ) : (
                filteredTasks.map((t) => (
                  <div
                    key={t.id}
                    className={`border-2 rounded-2xl p-3 text-xs space-y-1.5 ${
                      t.status === "done"
                        ? "border-[#0E7C94]/40 bg-[#E0F5F9]/40 opacity-75"
                        : "border-[#091529]/15 bg-[#F4F7FC]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`font-bold ${t.status === "done" ? "line-through" : ""}`}>
                        {t.title}
                      </span>
                      <span
                        className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase shrink-0 ${
                          t.priority === "High"
                            ? "bg-red-100 text-red-700"
                            : t.priority === "Med"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-[#E4ECFA] text-[#1246B5]"
                        }`}
                      >
                        {t.priority}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#43526B]">
                      <span>
                        Assigned: <strong>{t.assignee}</strong>
                        {t.dueDate ? ` · Due ${t.dueDate}` : ""}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={t.status}
                          onChange={(e) =>
                            persist(
                              "elite_ws_tasks",
                              tasks.map((x) =>
                                x.id === t.id
                                  ? { ...x, status: e.target.value as WorkspaceTask["status"] }
                                  : x
                              ),
                              setTasks
                            )
                          }
                          className="px-1.5 py-0.5 rounded bg-white border border-[#091529]/20 font-bold"
                        >
                          <option value="todo">To Do</option>
                          <option value="doing">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                        <button
                          onClick={() =>
                            persist("elite_ws_tasks", tasks.filter((x) => x.id !== t.id), setTasks)
                          }
                          className="text-red-600 cursor-pointer"
                        >
                          <FaTrash className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Shift Handover Notes */}
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
            <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
              <FaStickyNote className="w-4 h-4 text-[#F2A900]" /> Team Handover Notes
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newNoteText.trim()) {
                    persist(
                      "elite_ws_notes",
                      [
                        {
                          id: `${Date.now()}`,
                          text: newNoteText.trim(),
                          author: userName,
                          role: roleLabel,
                          at: new Date().toISOString(),
                          pinned: false,
                        },
                        ...notes,
                      ],
                      setNotes
                    );
                    setNewNoteText("");
                  }
                }}
                placeholder="Post a note for the next admin/member..."
                className="flex-1 px-3 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
              />
              <button
                onClick={() => {
                  if (!newNoteText.trim()) return;
                  persist(
                    "elite_ws_notes",
                    [
                      {
                        id: `${Date.now()}`,
                        text: newNoteText.trim(),
                        author: userName,
                        role: roleLabel,
                        at: new Date().toISOString(),
                        pinned: false,
                      },
                      ...notes,
                    ],
                    setNotes
                  );
                  setNewNoteText("");
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
              >
                Post
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2">
              {sortedNotes.length === 0 ? (
                <p className="text-xs text-[#43526B] py-4 text-center">No handover notes yet.</p>
              ) : (
                sortedNotes.map((n) => (
                  <div
                    key={n.id}
                    className={`border-2 rounded-2xl p-3 text-xs space-y-1 ${
                      n.pinned ? "border-[#F2A900] bg-[#F2A900]/10" : "border-[#091529]/15 bg-[#F4F7FC]"
                    }`}
                  >
                    <p className="font-semibold text-[#091529]">{n.text}</p>
                    <div className="flex items-center justify-between text-[10px] text-[#43526B]">
                      <span>
                        {n.author} ({n.role}) ·{" "}
                        {new Date(n.at).toLocaleDateString()}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            persist(
                              "elite_ws_notes",
                              notes.map((x) => (x.id === n.id ? { ...x, pinned: !x.pinned } : x)),
                              setNotes
                            )
                          }
                          className={`cursor-pointer ${n.pinned ? "text-[#1246B5]" : "text-[#43526B]"}`}
                          title="Pin note"
                        >
                          <FaThumbtack className="w-2.5 h-2.5" />
                        </button>
                        <button
                          onClick={() =>
                            persist("elite_ws_notes", notes.filter((x) => x.id !== n.id), setNotes)
                          }
                          className="text-red-600 cursor-pointer"
                        >
                          <FaTrash className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. APPROVAL / REVIEW QUEUE */}
      {subTab === "approvals" && (
        <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-4">
          <div>
            <h3 className="font-display text-2xl uppercase text-[#091529]">
              Draft Approval Queue ({draftEvents.length})
            </h3>
            <p className="text-xs text-[#43526B]">
              Events submitted by Draft-Only role users appear here for Owner review &amp; publishing.
            </p>
          </div>
          {draftEvents.length === 0 ? (
            <p className="text-sm text-[#43526B] py-6 text-center">
              All clear — no draft events waiting for approval!
            </p>
          ) : (
            <div className="divide-y divide-[#091529]/10">
              {draftEvents.map((ev) => (
                <div key={ev.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold text-[#091529]">{ev.title}</p>
                    <p className="text-xs text-[#43526B]">
                      {ev.type} · {ev.date || "No date"} · {ev.venue || "No venue"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onEditEvent(ev)}
                      className="px-3 py-1.5 rounded-full bg-[#F4F7FC] border border-[#091529]/25 text-xs font-bold cursor-pointer"
                    >
                      Review / Edit
                    </button>
                    {isOwner && (
                      <button
                        onClick={() => onPublishEvent(ev.id)}
                        className="px-3.5 py-1.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold cursor-pointer inline-flex items-center gap-1"
                      >
                        <FaCheck className="w-2.5 h-2.5" /> Approve &amp; Publish
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. SITE AUDIT */}
      {subTab === "audit" && (
        <div className="space-y-5">
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-3xl uppercase text-[#091529]">
                Site Completeness: <span className="text-[#1246B5]">{readinessScore}%</span>
              </h3>
              <p className="text-xs text-[#43526B]">
                {auditData.missingPosters} events missing posters · {auditData.missingPhotos} members missing photos · {auditData.blankFaqs} blank FAQs
              </p>
            </div>
            <div className="w-48 h-4 rounded-full bg-[#E4ECFA] overflow-hidden border-2 border-[#091529]">
              <div
                className={`h-full ${readinessScore >= 85 ? "bg-[#0E7C94]" : readinessScore >= 60 ? "bg-[#F2A900]" : "bg-red-500"}`}
                style={{ width: `${readinessScore}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { title: "Duplicate Events", count: auditData.dupEvents.length, detail: auditData.dupEvents.map((e) => e.title).join(", ") || "All unique" },
              { title: "Date Conflicts", count: auditData.dateConflicts.length, detail: auditData.dateConflicts.map(([d, l]) => `${d} (${l.length})`).join(", ") || "No conflicts" },
              { title: "Duplicate Members", count: auditData.dupMembers.length, detail: auditData.dupMembers.map((m) => m.name).join(", ") || "All unique" },
              { title: "Broken / Weak Links", count: auditData.badLinks.length, detail: auditData.badLinks.slice(0, 2).join(" · ") || "All valid" },
              { title: "Almost Full (≥80%)", count: auditData.almostFull.length, detail: auditData.almostFull.map((e) => e.title).join(", ") || "None near full" },
              { title: "Low Reg (<30%)", count: auditData.lowReg.length, detail: auditData.lowReg.map((e) => e.title).join(", ") || "Healthy turnout" },
            ].map((card) => (
              <div key={card.title} className="bg-white border-2 border-[#091529] rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold">{card.title}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${card.count === 0 ? "bg-[#E0F5F9] text-[#0E7C94]" : "bg-[#F2A900] text-[#091529]"}`}>
                    {card.count === 0 ? "OK" : card.count}
                  </span>
                </div>
                <p className="text-[11px] text-[#43526B] flex items-start gap-1">
                  {card.count > 0 && <FaExclamationTriangle className="w-3 h-3 text-[#F2A900] shrink-0 mt-0.5" />}
                  <span>{card.detail}</span>
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white border-2 border-[#091529] rounded-3xl p-5 space-y-2">
            <h3 className="font-display text-2xl uppercase text-[#091529]">Team Role Distribution</h3>
            {Object.entries(roleBreakdown).map(([role, count]) => {
              const pct = teamMembers.length ? Math.round((count / teamMembers.length) * 100) : 0;
              return (
                <div key={role} className="space-y-0.5 text-xs">
                  <div className="flex justify-between font-bold">
                    <span>{role}</span>
                    <span>{count} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E4ECFA] overflow-hidden">
                    <div className="h-full bg-[#1246B5]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. PROMO, PRINT & CERTIFICATES */}
      {subTab === "promo" && (
        <div className="space-y-5">
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl uppercase text-[#091529]">
                Multi-Platform Promo Studio
              </h3>
              <select
                value={selectedEvent?.id ?? ""}
                onChange={(e) => setSelectedEventId(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>{ev.title}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {HASHTAG_POOL.map((tag) => {
                const on = activeHashtags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() =>
                      setActiveHashtags((prev) => (on ? prev.filter((t) => t !== tag) : [...prev, tag]))
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                      on ? "bg-[#1246B5] text-white border-[#091529]" : "bg-[#F4F7FC] text-[#43526B] border-[#091529]/20"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(["whatsapp", "instagram", "linkedin", "email"] as const).map((plat) => (
                <button
                  key={plat}
                  onClick={() => onCopyText(buildMultiPromo(plat), `Copied ${plat} copy!`)}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-xs font-extrabold capitalize hover:bg-[#F2A900] cursor-pointer"
                >
                  <FaCopy className="w-3 h-3" /> {plat}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#091529]/10">
              <button onClick={handlePrintPoster} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer">
                <FaPrint className="w-3 h-3" /> Print Poster Flyer
              </button>
              <button onClick={handlePrintAttendanceSheet} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E4ECFA] border border-[#091529]/30 text-xs font-bold cursor-pointer">
                <FaListAlt className="w-3 h-3" /> Print Sign-In Sheet
              </button>
              <button onClick={handleBuildNewsletterHtml} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E4ECFA] border border-[#091529]/30 text-xs font-bold cursor-pointer">
                <FaFileCode className="w-3 h-3" /> Newsletter HTML
              </button>
              <button
                onClick={() =>
                  onCopyText(
                    `# Elite Club Monthly Recap\n- Events: ${events.length}\n- Total Registrations: ${totalRegistered}\n- Readiness: ${readinessScore}%`,
                    "Monthly recap copied!"
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E4ECFA] border border-[#091529]/30 text-xs font-bold cursor-pointer"
              >
                <FaDownload className="w-3 h-3" /> Monthly Recap MD
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border-2 border-[#091529] rounded-3xl p-5 space-y-3">
              <h3 className="font-display text-2xl uppercase text-[#091529]">Bulk Certificate CSV</h3>
              <textarea
                rows={4}
                value={certNames}
                onChange={(e) => setCertNames(e.target.value)}
                placeholder="Paste attendee names (one per line)..."
                className="w-full px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs"
              />
              <button onClick={handleExportCertificatesCsv} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold cursor-pointer">
                <FaFileCsv className="w-3 h-3" /> Export Certificate CSV
              </button>
            </div>

            <div className="bg-white border-2 border-[#091529] rounded-3xl p-5 space-y-3">
              <h3 className="font-display text-2xl uppercase text-[#091529]">Sponsor Pitch &amp; Thanks</h3>
              <button
                onClick={() =>
                  onCopyText(
                    `Subject: Partner with The Elite Club (Dept. of ECS, AIKTC)\n\nWe have ${teamMembers.length} active members, ${events.length} hosted events, and ${totalRegistered}+ registrations. Contact: ${siteInfo.email}`,
                    "Sponsor pitch copied!"
                  )
                }
                className="w-full py-2 rounded-xl bg-[#F2A900] text-[#091529] text-xs font-extrabold cursor-pointer"
              >
                Copy Sponsor Pitch Email
              </button>
              <div className="flex gap-2">
                <select
                  value={selectedPartner?.id ?? ""}
                  onChange={(e) => setSelectedPartnerId(Number(e.target.value))}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
                >
                  {sponsors.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.tier})</option>
                  ))}
                </select>
                <button
                  disabled={!selectedPartner}
                  onClick={() =>
                    selectedPartner &&
                    onCopyText(`Thank you ${selectedPartner.name} (${selectedPartner.tier}) for supporting The Elite Club, AIKTC!`, "Thank-you post copied!")
                  }
                  className="px-3 py-1.5 rounded-xl bg-[#091529] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                >
                  Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. DESK, BUDGET, AGENDA & LINKS */}
      {subTab === "ops" && (
        <div className="space-y-5">
          {/* Live Check-In Desk */}
          <div className="bg-white border-2 border-[#091529] rounded-3xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl uppercase text-[#091529]">
                Live Check-In Desk ({selectedCheckIns.length})
              </h3>
              <select
                value={selectedEvent?.id ?? ""}
                onChange={(e) => setSelectedEventId(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>{ev.title}</option>
                ))}
              </select>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!selectedEvent || !checkInName.trim()) return;
                persist(
                  "elite_2027_checkins",
                  [{ id: `${Date.now()}`, eventId: selectedEvent.id, name: checkInName.trim(), at: new Date().toISOString() }, ...checkIns],
                  setCheckIns
                );
                setCheckInName("");
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={checkInName}
                onChange={(e) => setCheckInName(e.target.value)}
                placeholder="Type attendee name & press Enter..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#1246B5] text-white text-xs font-extrabold cursor-pointer">
                Check In
              </button>
              {selectedEvent && (
                <button
                  type="button"
                  onClick={() => onUpdateEventRegistered(selectedEvent.id, selectedCheckIns.length)}
                  className="px-3 py-2 rounded-xl bg-[#E4ECFA] border border-[#1246B5] text-[#1246B5] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <FaSyncAlt className="w-3 h-3" /> Sync
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    "checkin-log.csv",
                    [["Name", "Timestamp"], ...selectedCheckIns.map((c) => [c.name, c.at])]
                      .map((r) => r.map(toCsvCell).join(","))
                      .join("\n"),
                    "text/csv"
                  )
                }
                className="px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-xs font-bold cursor-pointer"
              >
                CSV
              </button>
            </form>
            <div className="max-h-44 overflow-y-auto divide-y divide-[#091529]/10 text-xs">
              {selectedCheckIns.length === 0 ? (
                <p className="text-[#43526B] py-3 text-center">
                  No attendees checked in for this event yet.
                </p>
              ) : (
                selectedCheckIns.map((c) => (
                  <div key={c.id} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="font-bold text-[#091529] truncate">{c.name}</span>
                    <div className="flex items-center gap-2 shrink-0 text-[10px] text-[#43526B]">
                      <span>{new Date(c.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      <button
                        type="button"
                        onClick={() =>
                          persist(
                            "elite_2027_checkins",
                            checkIns.filter((x) => x.id !== c.id),
                            setCheckIns
                          )
                        }
                        className="text-red-600 cursor-pointer"
                        title="Remove check-in"
                      >
                        <FaTrash className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Budget */}
            <div className="bg-white border-2 border-[#091529] rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl uppercase text-[#091529]">Budget Tracker</h3>
                <span className="text-sm font-extrabold text-[#1246B5]">₹{budgetTotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <input type="text" value={newBudgetLabel} onChange={(e) => setNewBudgetLabel(e.target.value)} placeholder="Item..." className="flex-1 min-w-[110px] px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs" />
                <select value={newBudgetCategory} onChange={(e) => setNewBudgetCategory(e.target.value as BudgetItem["category"])} className="px-2 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-xs font-bold">
                  {["Venue", "Food", "Swag", "Prizes", "Marketing", "Other"].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input type="number" value={newBudgetAmount} onChange={(e) => setNewBudgetAmount(e.target.value)} placeholder="₹" className="w-20 px-2 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs" />
                <button
                  onClick={() => {
                    if (!newBudgetLabel.trim() || !newBudgetAmount) return;
                    persist("elite_2027_budget", [...budget, { id: `${Date.now()}`, label: newBudgetLabel.trim(), category: newBudgetCategory, amount: Number(newBudgetAmount) || 0 }], setBudget);
                    setNewBudgetLabel("");
                    setNewBudgetAmount("");
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
                >
                  <FaPlus className="w-3 h-3" />
                </button>
              </div>
              <div className="max-h-32 overflow-y-auto divide-y divide-[#091529]/10 text-xs">
                {budget.map((b) => (
                  <div key={b.id} className="py-1 flex items-center justify-between">
                    <span>{b.label} ({b.category})</span>
                    <div className="flex items-center gap-2">
                      <strong>₹{b.amount.toLocaleString("en-IN")}</strong>
                      <button onClick={() => persist("elite_2027_budget", budget.filter((x) => x.id !== b.id), setBudget)} className="text-red-600 cursor-pointer"><FaTrash className="w-2.5 h-2.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Agenda */}
            <div className="bg-white border-2 border-[#091529] rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl uppercase text-[#091529]">Meeting Agenda</h3>
                <button
                  onClick={() =>
                    onCopyText(
                      agenda.map((a, i) => `${i + 1}. [${a.done ? "x" : " "}] ${a.text} (${a.owner}, ${a.minutes}m)`).join("\n"),
                      "Agenda copied!"
                    )
                  }
                  className="text-xs font-bold text-[#1246B5] hover:underline cursor-pointer"
                >
                  Copy
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <input type="text" value={newAgendaText} onChange={(e) => setNewAgendaText(e.target.value)} placeholder="Topic..." className="flex-1 min-w-[110px] px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs" />
                <input type="text" value={newAgendaOwner} onChange={(e) => setNewAgendaOwner(e.target.value)} placeholder="Owner" className="w-20 px-2 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs" />
                <input type="number" value={newAgendaMin} onChange={(e) => setNewAgendaMin(Number(e.target.value) || 5)} className="w-14 px-2 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs" />
                <button
                  onClick={() => {
                    if (!newAgendaText.trim()) return;
                    persist("elite_2027_agenda", [...agenda, { id: `${Date.now()}`, text: newAgendaText.trim(), owner: newAgendaOwner.trim() || "Team", minutes: newAgendaMin, done: false }], setAgenda);
                    setNewAgendaText("");
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
                >
                  Add
                </button>
              </div>
              <div className="max-h-32 overflow-y-auto divide-y divide-[#091529]/10 text-xs">
                {agenda.map((a) => (
                  <div key={a.id} className="py-1 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                      <input type="checkbox" checked={a.done} onChange={(e) => persist("elite_2027_agenda", agenda.map((x) => (x.id === a.id ? { ...x, done: e.target.checked } : x)), setAgenda)} />
                      <span className={`truncate ${a.done ? "line-through opacity-60" : ""}`}>{a.text}</span>
                    </label>
                    <button onClick={() => persist("elite_2027_agenda", agenda.filter((x) => x.id !== a.id), setAgenda)} className="text-red-600 cursor-pointer"><FaTrash className="w-2.5 h-2.5" /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Bookmarks */}
          <div className="bg-white border-2 border-[#091529] rounded-3xl p-5 space-y-3">
            <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
              <FaBookmark className="w-4 h-4 text-[#1246B5]" /> Team Quick Links
            </h3>
            <div className="flex flex-wrap gap-2">
              {bookmarks.map((bm) => (
                <div key={bm.id} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E4ECFA] border border-[#091529]/25 text-xs font-bold">
                  <a href={bm.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#1246B5] hover:underline">
                    {bm.label} <FaExternalLinkAlt className="w-2.5 h-2.5" />
                  </a>
                  <button onClick={() => persist("elite_2027_bookmarks", bookmarks.filter((x) => x.id !== bm.id), setBookmarks)} className="text-[#43526B] hover:text-red-600 cursor-pointer">×</button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <input type="text" value={newBmLabel} onChange={(e) => setNewBmLabel(e.target.value)} placeholder="Label..." className="px-3 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs" />
              <input type="url" value={newBmUrl} onChange={(e) => setNewBmUrl(e.target.value)} placeholder="Paste URL..." className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs" />
              <button
                onClick={() => {
                  if (!newBmLabel.trim() || !newBmUrl.trim()) return;
                  persist("elite_2027_bookmarks", [...bookmarks, { id: `${Date.now()}`, label: newBmLabel.trim(), url: newBmUrl.trim() }], setBookmarks);
                  setNewBmLabel("");
                  setNewBmUrl("");
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
              >
                Save Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
