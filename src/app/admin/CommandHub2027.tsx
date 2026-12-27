"use client";

import { useState, useEffect, useMemo } from "react";
import {
  FaRocket,
  FaCalendarAlt,
  FaShieldAlt,
  FaBullhorn,
  FaClipboardCheck,
  FaUsers,
  FaCoins,
  FaGift,
  FaBookmark,
  FaCopy,
  FaDownload,
  FaPlus,
  FaTrash,
  FaCheck,
  FaPrint,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaClock,
  FaChartBar,
  FaFileCsv,
  FaFileCode,
  FaListAlt,
  FaSyncAlt,
} from "react-icons/fa";
import type { Event, TeamMember, FAQ, Sponsor } from "@/types";
import type {
  FeatureItem,
  SiteInfo,
  AnnouncementBanner,
} from "@/lib/SiteContentContext";

type HubSubTab = "season" | "audit" | "promo" | "ops" | "governance";

interface CommandHubProps {
  events: Event[];
  teamMembers: TeamMember[];
  faqs: FAQ[];
  sponsors: Sponsor[];
  features: FeatureItem[];
  techStack: string[];
  siteInfo: SiteInfo;
  announcement: AnnouncementBanner;
  mediaCount: number;
  scratchpad: string;
  onCreateEventFromTemplate: (ev: Event) => void;
  onCopyText: (text: string, label?: string) => void;
  onUpdateEventRegistered?: (eventId: number, nextRegistered: number) => void;
}

interface KpiTargets {
  events: number;
  registrations: number;
  workshops: number;
  partners: number;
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

const CHECKLIST_STEPS = [
  "Poster designed & uploaded",
  "Registration form link verified",
  "Venue & AV booked",
  "Instagram Reel / Story scheduled",
  "WhatsApp promo blast sent",
  "Attendance sheet ready",
  "Certificate template ready",
];

const HASHTAG_POOL = [
  "#EliteClub",
  "#AIKTC",
  "#ECS",
  "#Tech2027",
  "#NaviMumbai",
  "#Hackathon",
  "#Workshop",
  "#IoT",
  "#WebDev",
  "#AIML",
];

const EVENT_BLUEPRINTS: Array<{
  name: string;
  type: Event["type"];
  time: string;
  spots: number;
  description: string;
}> = [
  {
    name: "Hackathon 24h Sprint 2027",
    type: "Hackathon",
    time: "09:00 AM - 09:00 AM",
    spots: 120,
    description:
      "24-hour hardware & software build marathon with mentors, live demos, and cash prizes.",
  },
  {
    name: "ESP32 & IoT Hardware Lab",
    type: "Workshop",
    time: "10:00 AM - 01:00 PM",
    spots: 60,
    description:
      "Hands-on embedded lab covering sensors, MQTT telemetry, and live cloud dashboards.",
  },
  {
    name: "AI/ML & GenAI Bootcamp",
    type: "Bootcamp",
    time: "09:30 AM - 04:30 PM",
    spots: 80,
    description:
      "Build practical ML pipelines and LLM-powered web apps from scratch with guided labs.",
  },
  {
    name: "Placement Prep & Mock Interviews",
    type: "Seminar",
    time: "02:00 PM - 05:00 PM",
    spots: 100,
    description:
      "Alumni & recruiter-led session covering DSA strategy, resume reviews, and system design.",
  },
  {
    name: "Freshers Tech Orientation 2027",
    type: "Seminar",
    time: "10:30 AM - 01:00 PM",
    spots: 150,
    description:
      "Welcome session introducing the Dept. of ECS, Elite Club tracks, and upcoming 2027 roadmap.",
  },
  {
    name: "Annual ECS Demo Day 2027",
    type: "Competition",
    time: "10:00 AM - 04:00 PM",
    spots: 100,
    description:
      "Showcase student prototypes, robotics builds, and full-stack apps in front of industry judges.",
  },
];

const MONTHS_2027 = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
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

export default function CommandHub2027({
  events,
  teamMembers,
  faqs,
  sponsors,
  features,
  techStack,
  siteInfo,
  announcement,
  mediaCount,
  scratchpad,
  onCreateEventFromTemplate,
  onCopyText,
  onUpdateEventRegistered,
}: CommandHubProps) {
  const [subTab, setSubTab] = useState<HubSubTab>("season");
  const [nowMs, setNowMs] = useState<number | null>(null);

  // Persistent 2027 workspace states
  const [kpis, setKpis] = useState<KpiTargets>({
    events: 12,
    registrations: 600,
    workshops: 8,
    partners: 10,
  });
  const [checklist, setChecklist] = useState<Record<string, Record<string, boolean>>>({});
  const [budget, setBudget] = useState<BudgetItem[]>([]);
  const [newBudgetLabel, setNewBudgetLabel] = useState("");
  const [newBudgetCategory, setNewBudgetCategory] = useState<BudgetItem["category"]>("Food");
  const [newBudgetAmount, setNewBudgetAmount] = useState("");
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [checkInName, setCheckInName] = useState("");
  const [agenda, setAgenda] = useState<AgendaItem[]>([]);
  const [newAgendaText, setNewAgendaText] = useState("");
  const [newAgendaOwner, setNewAgendaOwner] = useState("Lead");
  const [newAgendaMin, setNewAgendaMin] = useState(10);
  const [bookmarks, setBookmarks] = useState<QuickBookmark[]>([
    { id: "bm-events", label: "Public Events", url: "/events" },
    { id: "bm-team", label: "Public Team", url: "/team" },
    { id: "bm-contact", label: "Contact Page", url: "/contact" },
  ]);
  const [newBmLabel, setNewBmLabel] = useState("");
  const [newBmUrl, setNewBmUrl] = useState("");

  // Ephemeral UI states
  const [selectedEventId, setSelectedEventId] = useState<number | null>(events[0]?.id ?? null);
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(sponsors[0]?.id ?? null);
  const [activeHashtags, setActiveHashtags] = useState<string[]>([
    "#EliteClub",
    "#AIKTC",
    "#ECS",
    "#Tech2027",
  ]);
  const [certNames, setCertNames] = useState("");
  const [raffleInput, setRaffleInput] = useState("");
  const [raffleWinner, setRaffleWinner] = useState<string | null>(null);
  const [raffleSpinning, setRaffleSpinning] = useState(false);

  // Hydrate localStorage safely
  useEffect(() => {
    const id = window.setTimeout(() => {
      setNowMs(Date.now());
      const load = <T,>(key: string, setter: (v: T) => void) => {
        try {
          const raw = localStorage.getItem(key);
          if (raw) setter(JSON.parse(raw) as T);
        } catch {
          // ignore
        }
      };
      load("elite_2027_kpis", setKpis);
      load("elite_2027_checklist", setChecklist);
      load("elite_2027_budget", setBudget);
      load("elite_2027_checkins", setCheckIns);
      load("elite_2027_agenda", setAgenda);
      load("elite_2027_bookmarks", setBookmarks);
    }, 0);

    const ticker = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      window.clearTimeout(id);
      window.clearInterval(ticker);
    };
  }, []);

  const persist = <T,>(key: string, value: T, setter: (v: T) => void) => {
    setter(value);
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore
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

  // 2027 Countdown calculation
  const countdown2027 = useMemo(() => {
    if (nowMs === null) {
      return { label: "Loading...", days: 0, hours: 0, mins: 0, secs: 0, in2027: false };
    }
    const start2027 = new Date("2027-01-01T00:00:00+05:30").getTime();
    const end2027 = new Date("2027-12-31T23:59:59+05:30").getTime();
    const in2027 = nowMs >= start2027;
    const diff = Math.max(0, (in2027 ? end2027 : start2027) - nowMs);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);
    return {
      label: in2027 ? "2027 Season Time Left" : "Countdown to 2027 Season",
      days,
      hours,
      mins,
      secs,
      in2027,
    };
  }, [nowMs]);

  const readinessScore = useMemo(
    () => computeReadinessScore({ events, teamMembers, faqs, sponsors, siteInfo }),
    [events, teamMembers, faqs, sponsors, siteInfo]
  );

  const totalRegistered = events.reduce((a, e) => a + (e.registered || 0), 0);
  const workshopsCount = events.filter((e) => (e.type || "").toLowerCase() === "workshop").length;

  const soonestUpcoming = useMemo(() => {
    return (
      events
        .filter((e) => !e.isPast && !e.isDraft && e.date)
        .sort((a, b) => (a.date || "").localeCompare(b.date || ""))[0] || null
    );
  }, [events]);

  // Audit signals
  const auditData = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const evTitleCount = new Map<string, number>();
    events.forEach((e) => {
      const k = (e.title || "").trim().toLowerCase();
      if (k) evTitleCount.set(k, (evTitleCount.get(k) || 0) + 1);
    });
    const dupEvents = events.filter(
      (e) => (evTitleCount.get((e.title || "").trim().toLowerCase()) || 0) > 1
    );

    const dateCount = new Map<string, Event[]>();
    events.forEach((e) => {
      if (e.date && !e.isDraft) {
        const arr = dateCount.get(e.date) || [];
        arr.push(e);
        dateCount.set(e.date, arr);
      }
    });
    const dateConflicts = Array.from(dateCount.entries()).filter(([, list]) => list.length > 1);

    const memNameCount = new Map<string, number>();
    teamMembers.forEach((m) => {
      const k = (m.name || "").trim().toLowerCase();
      if (k) memNameCount.set(k, (memNameCount.get(k) || 0) + 1);
    });
    const dupMembers = teamMembers.filter(
      (m) => (memNameCount.get((m.name || "").trim().toLowerCase()) || 0) > 1
    );

    const expiredUpcoming = events.filter(
      (e) =>
        !e.isPast &&
        !e.isDraft &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.date || "") &&
        e.date < todayStr
    );

    const highDemand = events.filter((e) => {
      const cap = e.spots ?? e.capacity ?? 60;
      return !e.isPast && !e.isDraft && cap > 0 && (e.registered || 0) / cap >= 0.8;
    });

    const lowReg = events.filter((e) => {
      const cap = e.spots ?? e.capacity ?? 60;
      return !e.isPast && !e.isDraft && cap > 0 && (e.registered || 0) / cap < 0.3;
    });

    const shortBios = teamMembers.filter((m) => (m.bio || "").trim().length < 25);

    const badLinks: string[] = [];
    events.forEach((e) => {
      if (
        !e.isPast &&
        (!e.registrationLink ||
          e.registrationLink === "#" ||
          !/^https?:\/\//i.test(e.registrationLink))
      ) {
        badLinks.push(`Event "${e.title}" — missing/invalid registration link`);
      }
    });
    sponsors.forEach((s) => {
      if (s.website && !/^https?:\/\//i.test(s.website)) {
        badLinks.push(`Partner "${s.name}" — malformed website URL`);
      }
    });
    if (
      announcement.enabled &&
      announcement.link &&
      announcement.link !== "/" &&
      !announcement.link.startsWith("/") &&
      !/^https?:\/\//i.test(announcement.link)
    ) {
      badLinks.push(`Banner link "${announcement.link}" — should start with / or https`);
    }

    const missingDescriptions = events.filter((e) => (e.description || "").trim().length < 20).length;
    const missingPhotos = teamMembers.filter((m) => !m.image?.trim()).length;
    const missingPosters = events.filter((e) => !e.image?.trim()).length;

    return {
      dupEvents,
      dateConflicts,
      dupMembers,
      expiredUpcoming,
      highDemand,
      lowReg,
      shortBios,
      badLinks,
      missingDescriptions,
      missingPhotos,
      missingPosters,
    };
  }, [events, teamMembers, sponsors, announcement]);

  // Role breakdown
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

  const budgetTotal = budget.reduce((acc, item) => acc + (item.amount || 0), 0);
  const selectedCheckIns = selectedEvent
    ? checkIns.filter((c) => c.eventId === selectedEvent.id)
    : [];

  // Multi-platform promo text builder
  const buildMultiPromo = (platform: "whatsapp" | "instagram" | "linkedin" | "email") => {
    if (!selectedEvent) return "";
    const tags = activeHashtags.join(" ");
    const link =
      selectedEvent.registrationLink && selectedEvent.registrationLink !== "#"
        ? selectedEvent.registrationLink
        : "/events";
    const venue = selectedEvent.venue || selectedEvent.location || "AIKTC SOET, New Panvel";

    if (platform === "whatsapp") {
      return [
        `*${selectedEvent.title}* (${selectedEvent.type})`,
        `Date: ${selectedEvent.date} | ${selectedEvent.time}`,
        `Venue: ${venue}`,
        "",
        selectedEvent.description || "",
        "",
        `Register now: ${link}`,
        `Seats: ${selectedEvent.registered}/${selectedEvent.spots ?? selectedEvent.capacity ?? 60}`,
      ].join("\n");
    }
    if (platform === "instagram") {
      return [
        `${selectedEvent.title} is happening soon!`,
        `${selectedEvent.date} · ${selectedEvent.time} @ ${venue}`,
        "",
        selectedEvent.description || "",
        "",
        `Link in bio to register (${siteInfo.instagramHandle || "@eliteclub.aiktc"}).`,
        "",
        tags,
      ].join("\n");
    }
    if (platform === "linkedin") {
      return [
        `Excited to announce "${selectedEvent.title}" hosted by The Elite Club, Dept. of ECS, AIKTC!`,
        "",
        `Format: ${selectedEvent.type}`,
        `When: ${selectedEvent.date} | ${selectedEvent.time}`,
        `Where: ${venue}`,
        "",
        selectedEvent.description || "",
        "",
        `Open for registrations: ${link}`,
        "",
        tags,
      ].join("\n");
    }
    return [
      `Subject: You're invited: ${selectedEvent.title} (${selectedEvent.date})`,
      "",
      `Hi everyone,`,
      "",
      `The Elite Club (Dept. of ECS, AIKTC) invites you to ${selectedEvent.title}.`,
      `Date: ${selectedEvent.date} | Time: ${selectedEvent.time}`,
      `Venue: ${venue}`,
      "",
      selectedEvent.description || "",
      "",
      `Register here: ${link}`,
      "",
      `Best regards,`,
      `The Elite Club Team`,
      siteInfo.email || "",
    ].join("\n");
  };

  const handleBuildNewsletterHtml = () => {
    const upcoming = events.filter((e) => !e.isPast && !e.isDraft).slice(0, 6);
    const itemsHtml = upcoming
      .map(
        (ev) => `
      <div style="border:2px solid #091529;border-radius:12px;padding:16px;margin-bottom:12px;background:#ffffff;">
        <div style="font-size:11px;font-weight:bold;color:#1246B5;text-transform:uppercase;">${escapeHtml(ev.type)} · ${escapeHtml(ev.date)}</div>
        <h3 style="margin:6px 0;color:#091529;">${escapeHtml(ev.title)}</h3>
        <p style="margin:0 0 8px;color:#43526B;font-size:14px;">${escapeHtml(ev.description || "")}</p>
        <div style="font-size:12px;color:#091529;"><strong>Venue:</strong> ${escapeHtml(ev.venue || ev.location || "AIKTC")}</div>
      </div>`
      )
      .join("");
    const html = `<!doctype html>
<html><body style="font-family:system-ui,sans-serif;background:#F4F7FC;padding:24px;color:#091529;">
  <div style="max-width:600px;margin:0 auto;">
    <div style="background:#1246B5;color:#fff;padding:24px;border-radius:16px;border:2px solid #091529;margin-bottom:16px;">
      <h1 style="margin:0;">The Elite Club Newsletter</h1>
      <p style="margin:6px 0 0;color:#F2A900;font-weight:bold;">${escapeHtml(siteInfo.tagline || "Dept. of ECS, AIKTC")}</p>
    </div>
    ${itemsHtml || "<p>Stay tuned for our upcoming 2027 lineup!</p>"}
    <p style="font-size:12px;color:#43526B;margin-top:20px;">${escapeHtml(siteInfo.address || "")} · ${escapeHtml(siteInfo.email || "")}</p>
  </div>
</body></html>`;
    downloadFile(`elite-newsletter-${new Date().toISOString().slice(0, 10)}.html`, html, "text/html");
    onCopyText(html, "Newsletter HTML downloaded & copied!");
  };

  const handlePrintPoster = () => {
    if (!selectedEvent) return;
    const w = window.open("", "_blank", "width=800,height=1000");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>${escapeHtml(selectedEvent.title)}</title></head>
      <body style="font-family:system-ui,sans-serif;background:#F4F7FC;padding:40px;color:#091529;text-align:center;">
        <div style="max-width:650px;margin:0 auto;background:#fff;border:6px solid #091529;border-radius:28px;padding:40px;box-shadow:10px 10px 0 #1246B5;">
          <div style="display:inline-block;background:#F2A900;border:2px solid #091529;padding:6px 16px;border-radius:999px;font-weight:800;font-size:12px;text-transform:uppercase;">${escapeHtml(selectedEvent.type)}</div>
          <h1 style="font-size:44px;margin:20px 0 12px;line-height:1.05;color:#1246B5;">${escapeHtml(selectedEvent.title)}</h1>
          <p style="font-size:18px;color:#43526B;margin-bottom:24px;">${escapeHtml(selectedEvent.description || "")}</p>
          <div style="background:#091529;color:#F2A900;border-radius:16px;padding:18px;font-size:18px;font-weight:800;">
            ${escapeHtml(selectedEvent.date)} · ${escapeHtml(selectedEvent.time)}<br/>
            <span style="color:#fff;font-size:15px;">${escapeHtml(selectedEvent.venue || selectedEvent.location || "AIKTC SOET")}</span>
          </div>
          ${selectedEvent.registrationLink && selectedEvent.registrationLink !== "#" ? `<p style="margin-top:20px;font-weight:700;word-break:break-all;">Register: ${escapeHtml(selectedEvent.registrationLink)}</p>` : ""}
          <p style="margin-top:28px;font-size:12px;color:#43526B;">The Elite Club · Dept. of ECS, AIKTC · ${escapeHtml(siteInfo.instagramHandle || "")}</p>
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

  const handleExportCertificatesCsv = () => {
    if (!selectedEvent) return;
    const names = certNames
      .split("\n")
      .map((n) => n.trim())
      .filter(Boolean);
    if (names.length === 0) return;
    const headers = ["Recipient Name", "Event Title", "Event Type", "Date", "Award Line"];
    const rows = names.map((name) => [
      name,
      selectedEvent.title,
      selectedEvent.type,
      selectedEvent.date,
      `Awarded to ${name} for active participation in ${selectedEvent.title} on ${selectedEvent.date}.`,
    ]);
    const csv = [headers, ...rows].map((r) => r.map(toCsvCell).join(",")).join("\n");
    downloadFile(
      `certificates-${selectedEvent.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`,
      csv,
      "text/csv"
    );
    onCopyText(
      rows.map((r) => r[4]).join("\n"),
      `Exported ${names.length} certificate rows!`
    );
  };

  const handleSpinRaffle = () => {
    const pool = raffleInput
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (pool.length === 0) return;
    setRaffleSpinning(true);
    let ticks = 0;
    const iv = window.setInterval(() => {
      setRaffleWinner(pool[Math.floor(Math.random() * pool.length)]);
      ticks++;
      if (ticks > 12) {
        window.clearInterval(iv);
        setRaffleSpinning(false);
      }
    }, 80);
  };

  const handleExportHandoverKit = () => {
    const md = [
      `# The Elite Club — 2027 Handover Kit`,
      `Generated: ${new Date().toISOString().slice(0, 10)}`,
      "",
      `## Club Info`,
      `- **Tagline:** ${siteInfo.tagline}`,
      `- **Address:** ${siteInfo.address}`,
      `- **Email:** ${siteInfo.email}`,
      `- **Phone:** ${siteInfo.phone}`,
      `- **Instagram:** ${siteInfo.instagramHandle} (${siteInfo.instagramUrl})`,
      "",
      `## Snapshot`,
      `- Events: ${events.length} (${events.filter((e) => !e.isPast && !e.isDraft).length} upcoming)`,
      `- Total Registrations: ${totalRegistered}`,
      `- Team Members: ${teamMembers.length} (${teamMembers.filter((m) => m.isLead).length} leads)`,
      `- Partners: ${sponsors.length}`,
      `- Media Files: ${mediaCount}`,
      `- Readiness Score: ${readinessScore}%`,
      "",
      `## Active Team Roster`,
      ...teamMembers.map((m) => `- **${m.name}** — ${m.role} (Gen-${m.generation}, ${m.year})`),
      "",
      `## Events List`,
      ...events.map((e) => `- [${e.isDraft ? "Draft" : e.isPast ? "Past" : "Upcoming"}] **${e.title}** (${e.date}) — ${e.registered}/${e.spots ?? e.capacity ?? 60}`),
      "",
      `## Tracks & Tech Stack`,
      ...features.map((f) => `- **${f.title}**: ${f.description}`),
      `- Stack: ${techStack.join(", ")}`,
      "",
      `## Partners`,
      ...sponsors.map((s) => `- **${s.name}** (${s.tier}) ${s.website || ""}`),
      "",
      `## Scratchpad Notes`,
      scratchpad || "_No notes recorded._",
    ].join("\n");
    downloadFile(`elite-club-2027-handover.md`, md, "text/markdown");
    onCopyText(md, "2027 Handover Kit downloaded!");
  };

  const handleExportMonthlyDigest = () => {
    const md = [
      `# Elite Club Monthly Digest (${new Date().toLocaleString("en-IN", { month: "long", year: "numeric" })})`,
      "",
      `- **Upcoming Events:** ${events.filter((e) => !e.isPast && !e.isDraft).length}`,
      `- **Total Registrations:** ${totalRegistered}`,
      `- **Readiness Score:** ${readinessScore}%`,
      "",
      `## Coming Up`,
      ...events
        .filter((e) => !e.isPast && !e.isDraft)
        .map((e) => `- **${e.title}** · ${e.date} · ${e.venue || "AIKTC"}`),
      "",
      `## Recently Completed`,
      ...events
        .filter((e) => e.isPast && !e.isDraft)
        .slice(0, 6)
        .map((e) => `- **${e.title}** (${e.registered} attended)`),
    ].join("\n");
    onCopyText(md, "Monthly digest copied as Markdown!");
  };

  const subTabs: Array<{ id: HubSubTab; label: string; icon: typeof FaRocket }> = [
    { id: "season", label: "2027 Season", icon: FaCalendarAlt },
    { id: "audit", label: `Audit (${readinessScore}%)`, icon: FaShieldAlt },
    { id: "promo", label: "Promo Studio", icon: FaBullhorn },
    { id: "ops", label: "Desk & Budget", icon: FaCoins },
    { id: "governance", label: "Team & Handover", icon: FaUsers },
  ];

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-[#091529] text-[#F4F7FC] border-2 border-[#091529] rounded-3xl shadow-[6px_6px_0px_0px_#1246B5] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F2A900] text-[#091529] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            <FaRocket className="w-2.5 h-2.5" /> 2027 Command Suite
          </span>
          <h2 className="font-display text-4xl uppercase leading-none tracking-wide">
            Elite Hub <span className="text-[#F2A900]">2027</span>
          </h2>
          <p className="text-xs text-white/75 mt-1">
            Season planner, readiness audit, promo studio, desk check-in, budget tracker &amp; handover kit.
          </p>
        </div>

        <div className="bg-white/10 border border-white/20 rounded-2xl px-4 py-3 text-right min-w-[210px]">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#F2A900] flex items-center justify-end gap-1">
            <FaClock className="w-2.5 h-2.5" /> {countdown2027.label}
          </p>
          <p className="font-display text-2xl tracking-wider mt-0.5">
            {countdown2027.days}d {String(countdown2027.hours).padStart(2, "0")}h{" "}
            {String(countdown2027.mins).padStart(2, "0")}m{" "}
            {String(countdown2027.secs).padStart(2, "0")}s
          </p>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold border-2 transition-all cursor-pointer ${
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

      {/* SUBTAB 1: 2027 SEASON */}
      {subTab === "season" && (
        <div className="space-y-5">
          {soonestUpcoming && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1246B5]">
                  Next Upcoming Spotlight
                </p>
                <h3 className="font-display text-2xl uppercase text-[#091529]">
                  {soonestUpcoming.title}
                </h3>
                <p className="text-xs text-[#43526B]">
                  {soonestUpcoming.date} · {soonestUpcoming.time} ·{" "}
                  {soonestUpcoming.venue || soonestUpcoming.location || "AIKTC"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    onCopyText(
                      `Reminder: ${soonestUpcoming.title} is on ${soonestUpcoming.date} at ${soonestUpcoming.venue || "AIKTC"}. Register: ${soonestUpcoming.registrationLink || ""}`,
                      "Reminder copied!"
                    )
                  }
                  className="px-3.5 py-1.5 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold cursor-pointer"
                >
                  Copy Reminder
                </button>
                <button
                  onClick={() => {
                    setSelectedEventId(soonestUpcoming.id);
                    setSubTab("promo");
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold cursor-pointer"
                >
                  Open Promo Studio
                </button>
              </div>
            </div>
          )}

          {/* 2027 KPI Goals */}
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-4">
            <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
              <FaChartBar className="w-4 h-4 text-[#1246B5]" /> 2027 Annual Goal Tracker
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {([
                { key: "events" as const, label: "Events Hosted", actual: events.length },
                { key: "registrations" as const, label: "Registrations", actual: totalRegistered },
                { key: "workshops" as const, label: "Workshops", actual: workshopsCount },
                { key: "partners" as const, label: "Partners", actual: sponsors.length },
              ]).map((g) => {
                const target = Math.max(1, kpis[g.key]);
                const pct = Math.min(100, Math.round((g.actual / target) * 100));
                return (
                  <div
                    key={g.key}
                    className="border-2 border-[#091529]/15 rounded-2xl p-3.5 bg-[#F4F7FC] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{g.label}</span>
                      <span className="text-[#1246B5]">{pct}%</span>
                    </div>
                    <p className="font-display text-2xl text-[#091529]">
                      {g.actual} <span className="text-sm text-[#43526B]">/ {kpis[g.key]}</span>
                    </p>
                    <div className="h-2 rounded-full bg-white overflow-hidden border border-[#091529]/15">
                      <div className="h-full bg-[#1246B5]" style={{ width: `${pct}%` }} />
                    </div>
                    <label className="flex items-center justify-between text-[10px] font-bold text-[#43526B]">
                      Target:
                      <input
                        type="number"
                        min={1}
                        value={kpis[g.key]}
                        onChange={(e) =>
                          persist(
                            "elite_2027_kpis",
                            { ...kpis, [g.key]: Number(e.target.value) || 1 },
                            setKpis
                          )
                        }
                        className="w-16 px-1.5 py-0.5 rounded bg-white border border-[#091529]/20 text-right"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2027 Monthly Planner Grid */}
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
            <h3 className="font-display text-2xl uppercase text-[#091529]">
              2027 Season Calendar Grid
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {MONTHS_2027.map((mName, idx) => {
                const mm = String(idx + 1).padStart(2, "0");
                const monthEvents = events.filter((e) => (e.date || "").startsWith(`2027-${mm}`));
                return (
                  <div
                    key={mName}
                    className={`rounded-2xl border-2 p-3 min-h-[82px] ${
                      monthEvents.length > 0
                        ? "border-[#1246B5] bg-[#E4ECFA]/50"
                        : "border-[#091529]/15 bg-[#F4F7FC]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#091529]">{mName} 2027</span>
                      <span className="text-[10px] font-bold text-[#1246B5]">
                        {monthEvents.length}
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {monthEvents.length === 0 ? (
                        <p className="text-[10px] text-[#43526B]">Open slot</p>
                      ) : (
                        monthEvents.map((ev) => (
                          <p
                            key={ev.id}
                            className="text-[10px] font-bold text-[#091529] bg-white border border-[#091529]/15 rounded px-1.5 py-0.5 truncate"
                          >
                            {ev.title}
                          </p>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2027 Event Blueprint Templates */}
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
            <h3 className="font-display text-2xl uppercase text-[#091529]">
              2027 Event Blueprint Templates
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {EVENT_BLUEPRINTS.map((bp) => (
                <div
                  key={bp.name}
                  className="border-2 border-[#091529]/15 rounded-2xl p-4 bg-[#F4F7FC] flex flex-col justify-between gap-3"
                >
                  <div>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#E4ECFA] text-[#1246B5]">
                      {bp.type} · {bp.spots} seats
                    </span>
                    <h4 className="text-sm font-extrabold text-[#091529] mt-2">{bp.name}</h4>
                    <p className="text-xs text-[#43526B] mt-1">{bp.description}</p>
                  </div>
                  <button
                    onClick={() =>
                      onCreateEventFromTemplate({
                        id: Date.now(),
                        title: bp.name,
                        date: "2027-02-15",
                        time: bp.time,
                        venue: "AIKTC SOET Auditorium",
                        type: bp.type,
                        description: bp.description,
                        registrationLink: "",
                        image: "",
                        spots: bp.spots,
                        registered: 0,
                        isPast: false,
                        isDraft: true,
                      })
                    }
                    className="w-full py-1.5 rounded-xl bg-[#1246B5] text-white text-xs font-extrabold cursor-pointer hover:bg-[#0B2F80]"
                  >
                    + Use Blueprint
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: AUDIT & CHECKLIST */}
      {subTab === "audit" && (
        <div className="space-y-5">
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-3xl uppercase text-[#091529]">
                Site Readiness Score: <span className="text-[#1246B5]">{readinessScore}%</span>
              </h3>
              <p className="text-xs text-[#43526B]">
                Live audit across posters, form links, team photos, FAQs, partners &amp; contact info.
              </p>
            </div>
            <div className="w-48 h-4 rounded-full bg-[#E4ECFA] overflow-hidden border-2 border-[#091529]">
              <div
                className={`h-full ${
                  readinessScore >= 85
                    ? "bg-[#0E7C94]"
                    : readinessScore >= 60
                    ? "bg-[#F2A900]"
                    : "bg-red-500"
                }`}
                style={{ width: `${readinessScore}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                title: "Duplicate Events",
                count: auditData.dupEvents.length,
                detail: auditData.dupEvents.map((e) => e.title).join(", ") || "All unique",
              },
              {
                title: "Date Conflicts",
                count: auditData.dateConflicts.length,
                detail:
                  auditData.dateConflicts.map(([d, list]) => `${d} (${list.length})`).join(", ") ||
                  "No overlapping dates",
              },
              {
                title: "Duplicate Members",
                count: auditData.dupMembers.length,
                detail: auditData.dupMembers.map((m) => m.name).join(", ") || "All unique",
              },
              {
                title: "Expired Upcoming",
                count: auditData.expiredUpcoming.length,
                detail:
                  auditData.expiredUpcoming.map((e) => e.title).join(", ") || "All dates current",
              },
              {
                title: "Almost Full (≥80%)",
                count: auditData.highDemand.length,
                detail:
                  auditData.highDemand.map((e) => e.title).join(", ") || "None near capacity",
              },
              {
                title: "Low Reg (<30%)",
                count: auditData.lowReg.length,
                detail: auditData.lowReg.map((e) => e.title).join(", ") || "Healthy turnout",
              },
              {
                title: "Broken / Weak Links",
                count: auditData.badLinks.length,
                detail: auditData.badLinks.slice(0, 3).join(" · ") || "All links look valid",
              },
              {
                title: "Short Member Bios (<25 chars)",
                count: auditData.shortBios.length,
                detail: `${auditData.shortBios.length} members could use richer bios`,
              },
              {
                title: "SEO / Alt-Text Gaps",
                count:
                  auditData.missingDescriptions +
                  auditData.missingPhotos +
                  auditData.missingPosters,
                detail: `${auditData.missingPosters} posters · ${auditData.missingPhotos} photos · ${auditData.missingDescriptions} short descs`,
              },
            ].map((card) => (
              <div
                key={card.title}
                className="bg-white border-2 border-[#091529] rounded-2xl p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#091529]">{card.title}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      card.count === 0
                        ? "bg-[#E0F5F9] text-[#0E7C94]"
                        : "bg-[#F2A900] text-[#091529]"
                    }`}
                  >
                    {card.count === 0 ? "OK" : card.count}
                  </span>
                </div>
                <p className="text-[11px] text-[#43526B] flex items-start gap-1">
                  {card.count > 0 && (
                    <FaExclamationTriangle className="w-3 h-3 text-[#F2A900] shrink-0 mt-0.5" />
                  )}
                  <span>{card.detail}</span>
                </p>
              </div>
            ))}
          </div>

          {/* Pre-Event Launch Checklist */}
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
                <FaClipboardCheck className="w-4 h-4 text-[#1246B5]" /> Pre-Event Launch Checklist
              </h3>
              <select
                value={selectedEvent?.id ?? ""}
                onChange={(e) => setSelectedEventId(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
            {selectedEvent && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CHECKLIST_STEPS.map((step) => {
                  const evKey = String(selectedEvent.id);
                  const checked = Boolean(checklist[evKey]?.[step]);
                  return (
                    <label
                      key={step}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border-2 text-xs font-bold cursor-pointer ${
                        checked
                          ? "bg-[#E0F5F9] border-[#0E7C94] text-[#091529]"
                          : "bg-[#F4F7FC] border-[#091529]/15 text-[#43526B]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = {
                            ...checklist,
                            [evKey]: {
                              ...(checklist[evKey] || {}),
                              [step]: e.target.checked,
                            },
                          };
                          persist("elite_2027_checklist", next, setChecklist);
                        }}
                      />
                      <span className={checked ? "line-through opacity-80" : ""}>{step}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 3: PROMO STUDIO */}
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
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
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
                      setActiveHashtags((prev) =>
                        on ? prev.filter((t) => t !== tag) : [...prev, tag]
                      )
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                      on
                        ? "bg-[#1246B5] text-white border-[#091529]"
                        : "bg-[#F4F7FC] text-[#43526B] border-[#091529]/20"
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
              <button
                onClick={handlePrintPoster}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
              >
                <FaPrint className="w-3 h-3" /> Print Poster Flyer
              </button>
              <button
                onClick={handlePrintAttendanceSheet}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E4ECFA] border border-[#091529]/30 text-xs font-bold cursor-pointer"
              >
                <FaListAlt className="w-3 h-3" /> Print Sign-In Sheet
              </button>
              <button
                onClick={handleBuildNewsletterHtml}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E4ECFA] border border-[#091529]/30 text-xs font-bold cursor-pointer"
              >
                <FaFileCode className="w-3 h-3" /> Newsletter HTML
              </button>
              <button
                onClick={handleExportMonthlyDigest}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E4ECFA] border border-[#091529]/30 text-xs font-bold cursor-pointer"
              >
                <FaDownload className="w-3 h-3" /> Monthly Digest MD
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Certificate Bulk Generator */}
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
              <h3 className="font-display text-2xl uppercase text-[#091529]">
                Certificate Bulk CSV Generator
              </h3>
              <textarea
                rows={4}
                value={certNames}
                onChange={(e) => setCertNames(e.target.value)}
                placeholder={"Paste attendee names (one per line)...\nAarav Sharma\nZoya Khan"}
                className="w-full px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs"
              />
              <button
                onClick={handleExportCertificatesCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold cursor-pointer"
              >
                <FaFileCsv className="w-3 h-3" /> Export Bulk Certificate CSV
              </button>
            </div>

            {/* Sponsor Pitch & Partner Post */}
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
              <h3 className="font-display text-2xl uppercase text-[#091529]">
                Sponsor Pitch &amp; Thank-You
              </h3>
              <button
                onClick={() =>
                  onCopyText(
                    `Subject: Partner with The Elite Club (Dept. of ECS, AIKTC) for 2027\n\nHi Team,\n\nWe are The Elite Club at AIKTC New Panvel (${teamMembers.length} active members, ${events.length} hosted events, ${totalRegistered}+ student registrations). We would love to collaborate for our 2027 hackathons, workshops, and placement drives.\n\nReach us at ${siteInfo.email} or ${siteInfo.phone}.`,
                    "Sponsor pitch email copied!"
                  )
                }
                className="w-full py-2 rounded-xl bg-[#F2A900] text-[#091529] text-xs font-extrabold cursor-pointer"
              >
                Copy Sponsor Pitch Email (with live stats)
              </button>
              <div className="flex gap-2">
                <select
                  value={selectedPartner?.id ?? ""}
                  onChange={(e) => setSelectedPartnerId(Number(e.target.value))}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
                >
                  {sponsors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.tier})
                    </option>
                  ))}
                </select>
                <button
                  disabled={!selectedPartner}
                  onClick={() =>
                    selectedPartner &&
                    onCopyText(
                      `Huge thank you to ${selectedPartner.name} (${selectedPartner.tier}) for supporting The Elite Club, Dept. of ECS, AIKTC! Looking forward to an impactful 2027 together. #EliteClub #AIKTC #Partnerships`,
                      "Partner thank-you post copied!"
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-[#091529] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                >
                  Copy Post
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: DESK, BUDGET & RAFFLE */}
      {subTab === "ops" && (
        <div className="space-y-5">
          {/* Live Check-In Desk */}
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl uppercase text-[#091529]">
                Live Check-In Desk ({selectedCheckIns.length} checked in)
              </h3>
              <select
                value={selectedEvent?.id ?? ""}
                onChange={(e) => setSelectedEventId(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!selectedEvent || !checkInName.trim()) return;
                const rec: CheckInRecord = {
                  id: `${Date.now()}`,
                  eventId: selectedEvent.id,
                  name: checkInName.trim(),
                  at: new Date().toISOString(),
                };
                const next = [rec, ...checkIns];
                persist("elite_2027_checkins", next, setCheckIns);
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
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1246B5] text-white text-xs font-extrabold cursor-pointer"
              >
                Check In
              </button>
              {selectedEvent && onUpdateEventRegistered && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEventRegistered(selectedEvent.id, selectedCheckIns.length)
                  }
                  className="px-3 py-2 rounded-xl bg-[#E4ECFA] border border-[#1246B5] text-[#1246B5] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                  title="Sync desk count to event registered count"
                >
                  <FaSyncAlt className="w-3 h-3" /> Sync
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const csv = [
                    ["Name", "Timestamp"],
                    ...selectedCheckIns.map((c) => [c.name, c.at]),
                  ]
                    .map((r) => r.map(toCsvCell).join(","))
                    .join("\n");
                  downloadFile("checkin-log.csv", csv, "text/csv");
                }}
                className="px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-xs font-bold cursor-pointer"
              >
                CSV
              </button>
            </form>
            {selectedCheckIns.length > 0 && (
              <div className="max-h-36 overflow-y-auto divide-y divide-[#091529]/10 text-xs">
                {selectedCheckIns.slice(0, 15).map((c) => (
                  <div key={c.id} className="py-1.5 flex items-center justify-between">
                    <span className="font-bold text-[#091529]">{c.name}</span>
                    <span className="text-[10px] text-[#43526B]">
                      {new Date(c.at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Budget Estimator */}
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl uppercase text-[#091529]">
                  Budget Estimator
                </h3>
                <span className="text-sm font-extrabold text-[#1246B5]">
                  ₹{budgetTotal.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newBudgetLabel}
                  onChange={(e) => setNewBudgetLabel(e.target.value)}
                  placeholder="Expense item..."
                  className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
                />
                <select
                  value={newBudgetCategory}
                  onChange={(e) => setNewBudgetCategory(e.target.value as BudgetItem["category"])}
                  className="px-2 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-xs font-bold"
                >
                  {["Venue", "Food", "Swag", "Prizes", "Marketing", "Other"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={newBudgetAmount}
                  onChange={(e) => setNewBudgetAmount(e.target.value)}
                  placeholder="₹"
                  className="w-20 px-2 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
                />
                <button
                  onClick={() => {
                    if (!newBudgetLabel.trim() || !newBudgetAmount) return;
                    const next = [
                      ...budget,
                      {
                        id: `${Date.now()}`,
                        label: newBudgetLabel.trim(),
                        category: newBudgetCategory,
                        amount: Number(newBudgetAmount) || 0,
                      },
                    ];
                    persist("elite_2027_budget", next, setBudget);
                    setNewBudgetLabel("");
                    setNewBudgetAmount("");
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
                >
                  <FaPlus className="w-3 h-3" />
                </button>
              </div>
              <p className="text-[11px] text-[#43526B]">
                Est. cost/attendee:{" "}
                <strong>
                  ₹{totalRegistered > 0 ? Math.round(budgetTotal / totalRegistered) : 0}
                </strong>
              </p>
              <div className="max-h-36 overflow-y-auto divide-y divide-[#091529]/10 text-xs">
                {budget.map((b) => (
                  <div key={b.id} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">
                      {b.label}{" "}
                      <span className="text-[10px] text-[#43526B]">({b.category})</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold">₹{b.amount.toLocaleString("en-IN")}</span>
                      <button
                        onClick={() =>
                          persist(
                            "elite_2027_budget",
                            budget.filter((x) => x.id !== b.id),
                            setBudget
                          )
                        }
                        className="text-red-600 cursor-pointer"
                      >
                        <FaTrash className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Lucky Draw Raffle Picker */}
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
                  <FaGift className="w-4 h-4 text-[#F2A900]" /> Lucky Draw Picker
                </h3>
                {selectedCheckIns.length > 0 && (
                  <button
                    onClick={() => setRaffleInput(selectedCheckIns.map((c) => c.name).join("\n"))}
                    className="text-[10px] font-bold text-[#1246B5] hover:underline cursor-pointer"
                  >
                    Load check-ins
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={raffleInput}
                onChange={(e) => setRaffleInput(e.target.value)}
                placeholder="Paste participant names (one per line)..."
                className="w-full px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs"
              />
              <button
                onClick={handleSpinRaffle}
                disabled={raffleSpinning}
                className="w-full py-2 rounded-full bg-[#F2A900] text-[#091529] border-2 border-[#091529] text-xs font-extrabold uppercase cursor-pointer"
              >
                {raffleSpinning ? "Picking winner..." : "Pick Random Winner"}
              </button>
              {raffleWinner && (
                <div className="p-3 rounded-2xl bg-[#091529] text-[#F2A900] text-center font-display text-2xl tracking-wide">
                  {raffleWinner}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 5: TEAM, HANDOVER & GOVERNANCE */}
      {subTab === "governance" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Role Distribution */}
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
              <h3 className="font-display text-2xl uppercase text-[#091529]">
                Role Distribution
              </h3>
              <div className="space-y-2">
                {Object.entries(roleBreakdown).map(([role, count]) => {
                  const pct = teamMembers.length ? Math.round((count / teamMembers.length) * 100) : 0;
                  return (
                    <div key={role} className="space-y-0.5 text-xs">
                      <div className="flex justify-between font-bold">
                        <span>{role}</span>
                        <span>
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E4ECFA] overflow-hidden">
                        <div className="h-full bg-[#1246B5]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <button
                onClick={handleExportHandoverKit}
                className="w-full mt-2 py-2.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <FaDownload className="w-3 h-3" /> Export 2027 Handover Kit (.md)
              </button>
            </div>

            {/* Meeting Agenda Builder */}
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl uppercase text-[#091529]">
                  Meeting Agenda
                </h3>
                <button
                  onClick={() =>
                    onCopyText(
                      agenda
                        .map(
                          (a, i) =>
                            `${i + 1}. [${a.done ? "x" : " "}] ${a.text} (${a.owner}, ${a.minutes}m)`
                        )
                        .join("\n"),
                      "Agenda copied for WhatsApp!"
                    )
                  }
                  className="text-xs font-bold text-[#1246B5] hover:underline cursor-pointer"
                >
                  Copy
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newAgendaText}
                  onChange={(e) => setNewAgendaText(e.target.value)}
                  placeholder="Topic..."
                  className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
                />
                <input
                  type="text"
                  value={newAgendaOwner}
                  onChange={(e) => setNewAgendaOwner(e.target.value)}
                  placeholder="Owner"
                  className="w-20 px-2 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
                />
                <input
                  type="number"
                  value={newAgendaMin}
                  onChange={(e) => setNewAgendaMin(Number(e.target.value) || 5)}
                  className="w-14 px-2 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
                />
                <button
                  onClick={() => {
                    if (!newAgendaText.trim()) return;
                    persist(
                      "elite_2027_agenda",
                      [
                        ...agenda,
                        {
                          id: `${Date.now()}`,
                          text: newAgendaText.trim(),
                          owner: newAgendaOwner.trim() || "Team",
                          minutes: newAgendaMin,
                          done: false,
                        },
                      ],
                      setAgenda
                    );
                    setNewAgendaText("");
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
                >
                  Add
                </button>
              </div>
              <div className="max-h-40 overflow-y-auto divide-y divide-[#091529]/10 text-xs">
                {agenda.map((a) => (
                  <div key={a.id} className="py-1.5 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={a.done}
                        onChange={(e) =>
                          persist(
                            "elite_2027_agenda",
                            agenda.map((x) =>
                              x.id === a.id ? { ...x, done: e.target.checked } : x
                            ),
                            setAgenda
                          )
                        }
                      />
                      <span
                        className={`truncate font-semibold ${
                          a.done ? "line-through opacity-60" : ""
                        }`}
                      >
                        {a.text}
                      </span>
                    </label>
                    <span className="text-[10px] text-[#43526B] shrink-0">
                      {a.owner} · {a.minutes}m
                    </span>
                    <button
                      onClick={() =>
                        persist(
                          "elite_2027_agenda",
                          agenda.filter((x) => x.id !== a.id),
                          setAgenda
                        )
                      }
                      className="text-red-600 cursor-pointer"
                    >
                      <FaTrash className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Admin Quick Bookmarks */}
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
            <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
              <FaBookmark className="w-4 h-4 text-[#1246B5]" /> Admin Quick Bookmarks
            </h3>
            <div className="flex flex-wrap gap-2">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E4ECFA] border border-[#091529]/25 text-xs font-bold"
                >
                  <a
                    href={bm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#1246B5] hover:underline"
                  >
                    {bm.label} <FaExternalLinkAlt className="w-2.5 h-2.5" />
                  </a>
                  <button
                    onClick={() =>
                      persist(
                        "elite_2027_bookmarks",
                        bookmarks.filter((x) => x.id !== bm.id),
                        setBookmarks
                      )
                    }
                    className="text-[#43526B] hover:text-red-600 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newBmLabel}
                onChange={(e) => setNewBmLabel(e.target.value)}
                placeholder="Label (e.g. Drive Assets)"
                className="px-3 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
              />
              <input
                type="url"
                value={newBmUrl}
                onChange={(e) => setNewBmUrl(e.target.value)}
                placeholder="Paste URL..."
                className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
              />
              <button
                onClick={() => {
                  if (!newBmLabel.trim() || !newBmUrl.trim()) return;
                  persist(
                    "elite_2027_bookmarks",
                    [
                      ...bookmarks,
                      {
                        id: `${Date.now()}`,
                        label: newBmLabel.trim(),
                        url: newBmUrl.trim(),
                      },
                    ],
                    setBookmarks
                  );
                  setNewBmLabel("");
                  setNewBmUrl("");
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <FaCheck className="w-3 h-3" /> Save Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
