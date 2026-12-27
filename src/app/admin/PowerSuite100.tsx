"use client";

import { useState, useMemo } from "react";
import {
  FaSearch,
  FaBolt,
  FaCopy,
  FaCheck,
  FaShieldAlt,
  FaCalendarAlt,
  FaUsers,
  FaRocket,
  FaGlobe,
  FaTachometerAlt,
  FaHandshake,
  FaClipboardCheck,
  FaDatabase,
  FaPenNib,
} from "react-icons/fa";
import type { Event, TeamMember, FAQ, Sponsor } from "@/types";
import type { AnnouncementBanner, SiteInfo } from "@/lib/SiteContentContext";
import type { PublicAdminUser } from "@/lib/adminTypes";

interface PowerSuite100Props {
  events: Event[];
  teamMembers: TeamMember[];
  faqs: FAQ[];
  sponsors: Sponsor[];
  siteInfo: SiteInfo;
  announcement: AnnouncementBanner;
  mediaCount: number;
  roleUsers: PublicAdminUser[];
  isOwner: boolean;
  onCopyText: (text: string, label?: string) => void;
  onNavigateTab: (tab: string) => void;
  onClearSiteCache: () => void;
}

type CategoryId =
  | "all"
  | "security"
  | "events"
  | "attendance"
  | "team"
  | "content"
  | "seo"
  | "speed"
  | "sponsors"
  | "engagement"
  | "devops";

interface FeatureTool {
  id: number;
  cat: Exclude<CategoryId, "all">;
  title: string;
  desc: string;
  badge?: string;
  value?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const CATEGORIES: Array<{ id: CategoryId; label: string; icon: typeof FaBolt }> = [
  { id: "all", label: "All 100", icon: FaBolt },
  { id: "security", label: "Security & Login", icon: FaShieldAlt },
  { id: "events", label: "Events Ops", icon: FaCalendarAlt },
  { id: "attendance", label: "Check-In", icon: FaClipboardCheck },
  { id: "team", label: "Team", icon: FaUsers },
  { id: "content", label: "Content", icon: FaPenNib },
  { id: "seo", label: "SEO", icon: FaGlobe },
  { id: "speed", label: "Speed", icon: FaTachometerAlt },
  { id: "sponsors", label: "Sponsors", icon: FaHandshake },
  { id: "engagement", label: "Engagement", icon: FaRocket },
  { id: "devops", label: "Backup & Ops", icon: FaDatabase },
];

function generateStrongPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  let out = "EC-";
  for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

async function measureApiPingMs(): Promise<string> {
  const start = performance.now();
  try {
    await fetch("/api/content", { cache: "no-store" });
    return `${Math.round(performance.now() - start)} ms`;
  } catch {
    return "Error";
  }
}

export default function PowerSuite100({
  events,
  teamMembers,
  faqs,
  sponsors,
  siteInfo,
  announcement,
  mediaCount,
  roleUsers,
  isOwner,
  onCopyText,
  onNavigateTab,
  onClearSiteCache,
}: PowerSuite100Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId>("all");
  const [pwdTest, setPwdTest] = useState("");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [pingResult, setPingResult] = useState<string>("Click to test");
  const [walkIns, setWalkIns] = useState<number>(15);
  const [budgetPlan, setBudgetPlan] = useState<number>(25000);
  const [budgetSpent, setBudgetSpent] = useState<number>(14200);
  const [roomCap, setRoomCap] = useState<number>(60);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://your-site.vercel.app";

  const copyWithTick = (id: number, text: string, label: string) => {
    onCopyText(text, label);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1400);
  };

  const upcoming = useMemo(() => events.filter((e) => !e.isPast && !e.isDraft), [events]);
  const drafts = useMemo(() => events.filter((e) => e.isDraft), [events]);
  const past = useMemo(() => events.filter((e) => e.isPast && !e.isDraft), [events]);
  const totalSeats = useMemo(
    () => events.reduce((a, e) => a + (e.spots ?? e.capacity ?? 0), 0),
    [events]
  );
  const totalReg = useMemo(() => events.reduce((a, e) => a + (e.registered || 0), 0), [events]);
  const fillPct = totalSeats > 0 ? Math.min(100, Math.round((totalReg / totalSeats) * 100)) : 0;
  const missingPhotos = useMemo(
    () => teamMembers.filter((m) => !m.image?.trim()).length,
    [teamMembers]
  );
  const missingPosters = useMemo(
    () => events.filter((e) => !e.image?.trim()).length,
    [events]
  );
  const missingRegLinks = useMemo(
    () => upcoming.filter((e) => !e.registrationLink || e.registrationLink === "#").length,
    [upcoming]
  );
  const missingSponsorLogos = useMemo(
    () => sponsors.filter((s) => !s.logo?.trim()).length,
    [sponsors]
  );
  const activeRoles = useMemo(() => roleUsers.filter((u) => u.active).length, [roleUsers]);
  const genCounts = useMemo(() => {
    const map: Record<string, number> = {};
    teamMembers.forEach((m) => {
      const g = m.generation || "Other";
      map[g] = (map[g] || 0) + 1;
    });
    return Object.entries(map)
      .map(([k, v]) => `${k}: ${v}`)
      .join(" · ");
  }, [teamMembers]);

  const cmsKb = useMemo(() => {
    try {
      const bytes = new Blob([
        JSON.stringify({ events, teamMembers, faqs, sponsors, siteInfo, announcement }),
      ]).size;
      return (bytes / 1024).toFixed(1);
    } catch {
      return "—";
    }
  }, [events, teamMembers, faqs, sponsors, siteInfo, announcement]);

  const storageKb = useMemo(() => {
    if (typeof window === "undefined") return "—";
    try {
      let total = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        total += k.length + (localStorage.getItem(k)?.length || 0);
      }
      return (total / 1024).toFixed(1);
    } catch {
      return "—";
    }
  }, []);

  const pwdScore = useMemo(() => {
    let s = 0;
    if (pwdTest.length >= 8) s += 25;
    if (pwdTest.length >= 12) s += 15;
    if (/[A-Z]/.test(pwdTest)) s += 20;
    if (/[0-9]/.test(pwdTest)) s += 20;
    if (/[^A-Za-z0-9]/.test(pwdTest)) s += 20;
    return s;
  }, [pwdTest]);

  const pingApi = async () => {
    setPingResult("Pinging...");
    const result = await measureApiPingMs();
    setPingResult(result);
  };

  const tools: FeatureTool[] = [
    // 1. SECURITY & LOGIN (1-10)
    { id: 1, cat: "security", title: "Copy Member Login Link", desc: "Direct link asking for Member Name + Password.", badge: "/member-login", actionLabel: "Copy Link", onAction: () => copyWithTick(1, `${origin}/member-login`, "Member Login URL copied!") },
    { id: 2, cat: "security", title: "Copy Owner Admin Link", desc: "Standalone Owner & Staff portal URL.", badge: "/admin", actionLabel: "Copy Link", onAction: () => copyWithTick(2, `${origin}/admin`, "Admin URL copied!") },
    { id: 3, cat: "security", title: "Strong Password Generator", desc: "Generate a fresh 15-char role access password.", actionLabel: "Generate & Copy", onAction: () => copyWithTick(3, generateStrongPassword(), "Strong password generated & copied!") },
    { id: 4, cat: "security", title: "Password Strength Checker", desc: "Type in the security bar above to score strength.", value: pwdTest ? `${pwdScore}/100` : "Type above" },
    { id: 5, cat: "security", title: "Active Role Accounts", desc: "Team members currently allowed to sign in.", value: `${activeRoles} / ${roleUsers.length}`, actionLabel: isOwner ? "Manage" : undefined, onAction: isOwner ? () => onNavigateTab("roles") : undefined },
    { id: 6, cat: "security", title: "Paused Accounts Monitor", desc: "Accounts blocked from signing in.", value: `${roleUsers.length - activeRoles}` },
    { id: 7, cat: "security", title: "Expiring Keys Watch", desc: "Members with an expiry date configured.", value: `${roleUsers.filter((u) => Boolean(u.expiresAt)).length}` },
    { id: 8, cat: "security", title: "Member Invite Template", desc: "Ready-to-send WhatsApp invite with /member-login.", actionLabel: "Copy Template", onAction: () => copyWithTick(8, `Elite Club Workspace Access\nLogin Link: ${origin}/member-login\nName: <Member Name>\nPassword: <Assigned Password>`, "Invite template copied!") },
    { id: 9, cat: "security", title: "RBAC Security Status", desc: "Timing-safe SHA-256 verification active on all APIs.", badge: "Active", value: "ON" },
    { id: 10, cat: "security", title: "Session Storage Scope", desc: "Keys cleared automatically when browser tab closes.", badge: "Safe", value: "Tab-only" },

    // 2. EVENTS OPS (11-20)
    { id: 11, cat: "events", title: "Upcoming Live Events", desc: "Published future events visible to students.", value: `${upcoming.length}`, actionLabel: "Open Events", onAction: () => onNavigateTab("events") },
    { id: 12, cat: "events", title: "Draft Event Queue", desc: "Events waiting for Owner approval.", value: `${drafts.length}` },
    { id: 13, cat: "events", title: "Past Archived Events", desc: "Completed events stored for showcase.", value: `${past.length}` },
    { id: 14, cat: "events", title: "Seat Fill Percentage", desc: "Overall registrations vs total event capacity.", value: `${fillPct}% (${totalReg}/${totalSeats})` },
    { id: 15, cat: "events", title: "Missing Registration Links", desc: "Upcoming events without live form URLs.", value: `${missingRegLinks}` },
    { id: 16, cat: "events", title: "Missing Event Posters", desc: "Events missing a cover image URL.", value: `${missingPosters}` },
    { id: 17, cat: "events", title: "WhatsApp Promo Broadcast", desc: "Copy-ready event blast for student groups.", actionLabel: "Copy Blast", onAction: () => copyWithTick(17, `🚀 *The Elite Club — Upcoming Events*\n${upcoming.map((e) => `• ${e.title} (${e.date}) — ${e.registrationLink || `${origin}/events`}`).join("\n")}\n\nExplore more: ${origin}/events`, "WhatsApp promo copied!") },
    { id: 18, cat: "events", title: "Instagram Reel Caption", desc: "Event announcement caption + AIKTC hashtags.", actionLabel: "Copy Caption", onAction: () => copyWithTick(18, `Next up at ${siteInfo.instagramHandle} ⚡\n${upcoming[0]?.title || "Hands-on Tech Workshop"} — register now at ${origin}/events\n#EliteClubAIKTC #AIKTC #ECSEngineering #TechClub #NewPanvel`, "Instagram caption copied!") },
    { id: 19, cat: "events", title: "Duplicate Event Title Check", desc: "Scans for accidentally duplicated event names.", value: `${events.length - new Set(events.map((e) => e.title.trim().toLowerCase())).size} dupes` },
    { id: 20, cat: "events", title: "Quick Event Page Link", desc: "Shareable public URL to the live events page.", actionLabel: "Copy URL", onAction: () => copyWithTick(20, `${origin}/events`, "Events page URL copied!") },

    // 3. ATTENDANCE & CHECK-IN (21-30)
    { id: 21, cat: "attendance", title: "Total Registrations", desc: "Combined registered students across all events.", value: `${totalReg}` },
    { id: 22, cat: "attendance", title: "Walk-In Estimator", desc: "Registered + expected walk-ins (adjustable above).", value: `${totalReg + walkIns}` },
    { id: 23, cat: "attendance", title: "Rooms Needed Calculator", desc: `Based on ${roomCap} seats per lab/room.`, value: `${Math.max(1, Math.ceil((upcoming[0]?.registered || 30) / Math.max(1, roomCap)))} room(s)` },
    { id: 24, cat: "attendance", title: "Certificate Batch Est.", desc: "Estimated certificates (85% completion rate).", value: `${Math.round(totalReg * 0.85)}` },
    { id: 25, cat: "attendance", title: "No-Show Buffer (20%)", desc: "Extra seats to release before event starts.", value: `${Math.round(totalReg * 0.2)}` },
    { id: 26, cat: "attendance", title: "Registration QR Link", desc: "Clean URL to paste into QR code generators.", actionLabel: "Copy URL", onAction: () => copyWithTick(26, `${origin}/events`, "QR target URL copied!") },
    { id: 27, cat: "attendance", title: "Desk Shift Checklist", desc: "Copy quick check-in desk SOP for volunteers.", actionLabel: "Copy SOP", onAction: () => copyWithTick(27, `Check-In Desk SOP:\n1. Verify name & college ID\n2. Tap +1 on Admin Check-In\n3. Share Wi-Fi & repo link\n4. Send feedback link at end`, "Desk SOP copied!") },
    { id: 28, cat: "attendance", title: "Certificate ID Format", desc: "Standard serial format for club certificates.", value: "EC-2027-001", actionLabel: "Copy Pattern", onAction: () => copyWithTick(28, "EC-2027-XXX", "Certificate pattern copied!") },
    { id: 29, cat: "attendance", title: "Average Event Size", desc: "Mean seats allocated per club event.", value: `${events.length ? Math.round(totalSeats / events.length) : 0}` },
    { id: 30, cat: "attendance", title: "Attendance CSV Header", desc: "Starter header for Excel attendance sheets.", actionLabel: "Copy CSV", onAction: () => copyWithTick(30, "RollNo,FullName,Year,Branch,Email,Phone,CheckInTime,CertificateIssued", "CSV header copied!") },

    // 4. TEAM & GENERATIONS (31-40)
    { id: 31, cat: "team", title: "Total Roster Count", desc: "Members across all club generations.", value: `${teamMembers.length}`, actionLabel: "Open Team", onAction: () => onNavigateTab("team") },
    { id: 32, cat: "team", title: "Generation Split", desc: "Live count per generation tag.", value: genCounts || "—" },
    { id: 33, cat: "team", title: "Missing Member Photos", desc: "Profiles needing a headshot uploaded.", value: `${missingPhotos}` },
    { id: 34, cat: "team", title: "Duplicate Member Check", desc: "Detects duplicate names in roster.", value: `${teamMembers.length - new Set(teamMembers.map((m) => m.name.trim().toLowerCase())).size} dupes` },
    { id: 35, cat: "team", title: "Onboarding Welcome Msg", desc: "Welcome DM for newly inducted club members.", actionLabel: "Copy Msg", onAction: () => copyWithTick(35, `Welcome to The Elite Club, AIKTC! 🎉\nYou're officially part of the team. Check our live roster at ${origin}/team and log into your workspace at ${origin}/member-login.`, "Welcome message copied!") },
    { id: 36, cat: "team", title: "Alumni Shoutout Copy", desc: "LinkedIn/IG template for graduating leads.", actionLabel: "Copy Copy", onAction: () => copyWithTick(36, `Grateful to our graduating Elite Club leaders who built workshops, hackathons, and community at AIKTC! Wishing them the best ahead 🚀`, "Alumni copy copied!") },
    { id: 37, cat: "team", title: "Public Team URL", desc: "Direct link to share with faculty & recruiters.", actionLabel: "Copy Link", onAction: () => copyWithTick(37, `${origin}/team`, "Team URL copied!") },
    { id: 38, cat: "team", title: "Core Leads Counter", desc: "Members whose role includes Lead/Head/President.", value: `${teamMembers.filter((m) => /lead|head|president|secretary|founder/i.test(m.role || "")).length}` },
    { id: 39, cat: "team", title: "Team Roster CSV Header", desc: "Bulk paste format for adding new members.", actionLabel: "Copy Header", onAction: () => copyWithTick(39, "Name, Role, Year, Gen", "Roster header copied!") },
    { id: 40, cat: "team", title: "Recruitment Callout Copy", desc: "Short announcement for opening new cohorts.", actionLabel: "Copy Copy", onAction: () => copyWithTick(40, `⚡ Elite Club Recruitment Open! Builders, coders, IoT tinkerers & designers — apply at ${origin}/join`, "Recruitment copy copied!") },

    // 5. CONTENT & COPYWRITING (41-50)
    { id: 41, cat: "content", title: "Club Tagline Length", desc: "Recommended under 160 chars for clean hero display.", value: `${(siteInfo.tagline || "").length} chars` },
    { id: 42, cat: "content", title: "Announcement Status", desc: "Live top banner visibility state.", value: announcement.enabled ? "LIVE" : "Hidden", actionLabel: "Edit Banner", onAction: () => onNavigateTab("banner") },
    { id: 43, cat: "content", title: "Banner Template: Event Live", desc: "One-click copy for a high-converting banner.", actionLabel: "Copy Text", onAction: () => copyWithTick(43, "🔥 Registrations are LIVE for our next hands-on workshop — grab your seat!", "Banner text copied!") },
    { id: 44, cat: "content", title: "Banner Template: Hiring", desc: "One-click copy for club inductions.", actionLabel: "Copy Text", onAction: () => copyWithTick(44, "🚀 Join The Elite Club! Applications open for Gen-3 builders & designers.", "Hiring banner copied!") },
    { id: 45, cat: "content", title: "FAQ Coverage Count", desc: "Total Q&A items answering student doubts.", value: `${faqs.length}`, actionLabel: "Open FAQs", onAction: () => onNavigateTab("faqs") },
    { id: 46, cat: "content", title: "Short Club Bio (1-line)", desc: "For Instagram bio & posters.", actionLabel: "Copy Bio", onAction: () => copyWithTick(46, `Official ECS Technical Club @ AIKTC • IoT | AI/ML | Full-Stack | CyberSec`, "Short bio copied!") },
    { id: 47, cat: "content", title: "Email Newsletter Opener", desc: "Starter copy for monthly club digest.", actionLabel: "Copy Email", onAction: () => copyWithTick(47, `Subject: Elite Club Monthly Digest — What's Next at AIKTC\n\nHi everyone,\nHere are our upcoming sessions, projects, and highlights...`, "Newsletter starter copied!") },
    { id: 48, cat: "content", title: "Press Note Snippet", desc: "Formal campus newsletter summary paragraph.", actionLabel: "Copy Note", onAction: () => copyWithTick(48, `The Elite Club (Dept. of ECS, AIKTC, New Panvel) empowers students through hands-on engineering workshops, hackathons, and peer mentorship.`, "Press snippet copied!") },
    { id: 49, cat: "content", title: "Site Contact Block", desc: "Email + Phone + Handle in one copy.", actionLabel: "Copy Info", onAction: () => copyWithTick(49, `${siteInfo.email} | ${siteInfo.phone} | ${siteInfo.instagramHandle}`, "Contact block copied!") },
    { id: 50, cat: "content", title: "Double-Space Scanner", desc: "Checks events & FAQs for messy double spaces.", value: `${[...events.map((e) => e.title), ...faqs.map((f) => f.question)].filter((s) => s.includes("  ")).length} found` },

    // 6. SEO & DISCOVERABILITY (51-60)
    { id: 51, cat: "seo", title: "Meta Title Preview", desc: "Ideal length is 50–60 characters.", value: "The Elite Club — AIKTC ECS" },
    { id: 52, cat: "seo", title: "Meta Description Generator", desc: "Search-friendly description snippet.", actionLabel: "Copy Meta", onAction: () => copyWithTick(52, `The Elite Club is the official ECS technical club at AIKTC, New Panvel. Join workshops, hackathons, and real-world engineering projects.`, "Meta description copied!") },
    { id: 53, cat: "seo", title: "JSON-LD Event Schema", desc: "Structured data for the next upcoming event.", actionLabel: "Copy JSON-LD", onAction: () => copyWithTick(53, JSON.stringify({ "@context": "https://schema.org", "@type": "Event", name: upcoming[0]?.title || "Elite Club Workshop", startDate: upcoming[0]?.date || "2027-01-15", location: { "@type": "Place", name: "AIKTC, New Panvel" } }, null, 2), "Event JSON-LD copied!") },
    { id: 54, cat: "seo", title: "robots.txt Starter", desc: "Standard crawl rules hiding /admin & /member-login.", actionLabel: "Copy robots", onAction: () => copyWithTick(54, `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /member-login\nSitemap: ${origin}/sitemap.xml`, "robots.txt copied!") },
    { id: 55, cat: "seo", title: "Sitemap URL List", desc: "Key public routes for Google Search Console.", actionLabel: "Copy URLs", onAction: () => copyWithTick(55, ["/", "/about", "/events", "/team", "/contact", "/join"].map((p) => `${origin}${p}`).join("\n"), "Sitemap URLs copied!") },
    { id: 56, cat: "seo", title: "OpenGraph Tag Pack", desc: "Rich preview tags for WhatsApp/Discord links.", actionLabel: "Copy OG", onAction: () => copyWithTick(56, `<meta property="og:title" content="The Elite Club — AIKTC" />\n<meta property="og:url" content="${origin}" />`, "OG tags copied!") },
    { id: 57, cat: "seo", title: "Canonical URL Check", desc: "Primary domain origin detected.", value: origin.replace(/^https?:\/\//, "") },
    { id: 58, cat: "seo", title: "Image Coverage Score", desc: "Percent of events & members with images.", value: `${Math.round((((events.length - missingPosters) + (teamMembers.length - missingPhotos)) / Math.max(1, events.length + teamMembers.length)) * 100)}%` },
    { id: 59, cat: "seo", title: "Keyword Pack", desc: "Core ranking keywords for AIKTC & Navi Mumbai.", actionLabel: "Copy Tags", onAction: () => copyWithTick(59, "Elite Club AIKTC, ECS engineering club, AIKTC workshops, New Panvel hackathon, student tech club", "Keywords copied!") },
    { id: 60, cat: "seo", title: "Social Handle Link", desc: "Verified Instagram URL from Club Info.", actionLabel: "Copy IG", onAction: () => copyWithTick(60, siteInfo.instagramUrl, "Instagram URL copied!") },

    // 7. SPEED & PERFORMANCE (61-70)
    { id: 61, cat: "speed", title: "Live API Latency Ping", desc: "Measures roundtrip time to /api/content.", value: pingResult, actionLabel: "Ping Now", onAction: () => void pingApi() },
    { id: 62, cat: "speed", title: "CMS JSON Payload Size", desc: "Estimated payload delivered to public visitors.", value: `${cmsKb} KB` },
    { id: 63, cat: "speed", title: "Browser Cache Usage", desc: "Total localStorage footprint in this browser.", value: `${storageKb} KB` },
    { id: 64, cat: "speed", title: "Clear Site SWR Cache", desc: "Force-refresh cached site content instantly.", actionLabel: "Clear Cache", onAction: onClearSiteCache },
    { id: 65, cat: "speed", title: "Media Files Count", desc: "Total uploaded posters & team images.", value: `${mediaCount}` },
    { id: 66, cat: "speed", title: "Instant Login Validation", desc: "Verifies credentials before mounting dashboard.", badge: "Fast", value: "ON" },
    { id: 67, cat: "speed", title: "Lazy-Loaded Tools Tab", desc: "PowerSuite loads on demand for smaller bundle.", badge: "Fast", value: "ON" },
    { id: 68, cat: "speed", title: "Package Import Tree-Shake", desc: "react-icons & framer-motion optimized in Next.js.", badge: "Fast", value: "ON" },
    { id: 69, cat: "speed", title: "Conditional API Fetches", desc: "Skips legacy API calls when CMS data is live.", badge: "Fast", value: "ON" },
    { id: 70, cat: "speed", title: "Gzip/Brotli Compression", desc: "Enabled in next.config.ts for faster loads.", badge: "Fast", value: "ON" },

    // 8. SPONSORS & FUNDING (71-80)
    { id: 71, cat: "sponsors", title: "Total Partners Count", desc: "Recruiters, training & placement partners.", value: `${sponsors.length}`, actionLabel: "Open Partners", onAction: () => onNavigateTab("partners") },
    { id: 72, cat: "sponsors", title: "Missing Partner Logos", desc: "Partners needing logo images added.", value: `${missingSponsorLogos}` },
    { id: 73, cat: "sponsors", title: "Budget Remaining", desc: "Planned minus spent (adjustable above).", value: `₹${(budgetPlan - budgetSpent).toLocaleString("en-IN")}` },
    { id: 74, cat: "sponsors", title: "Cost Per Attendee", desc: "Spent budget divided by total registrations.", value: `₹${totalReg > 0 ? Math.round(budgetSpent / totalReg) : 0}` },
    { id: 75, cat: "sponsors", title: "Sponsor Pitch Email", desc: "Cold outreach template for campus sponsors.", actionLabel: "Copy Pitch", onAction: () => copyWithTick(75, `Subject: Partnership Opportunity — The Elite Club, AIKTC\n\nHello,\nWe are The Elite Club (Dept. of ECS, AIKTC, New Panvel), reaching ${totalReg}+ engineering students through hands-on workshops & hackathons. Would love to collaborate on our next event!`, "Sponsor pitch copied!") },
    { id: 76, cat: "sponsors", title: "Sponsor Thank-You Post", desc: "Post-event gratitude caption for LinkedIn/IG.", actionLabel: "Copy Post", onAction: () => copyWithTick(76, `A huge thank you to our partners for supporting The Elite Club's latest event at AIKTC! 🙌`, "Thank-you post copied!") },
    { id: 77, cat: "sponsors", title: "MoU Quick Checklist", desc: "Key deliverables before signing a sponsor.", actionLabel: "Copy List", onAction: () => copyWithTick(77, `Sponsor MoU Checklist:\n- Logo placement on posters & website\n- Speaking slot / booth timing\n- Social media mentions\n- Invoice & receipt`, "MoU checklist copied!") },
    { id: 78, cat: "sponsors", title: "Partner CSV Header", desc: "Starter format for spreadsheet tracking.", actionLabel: "Copy CSV", onAction: () => copyWithTick(78, "PartnerName,Tier,ContactPerson,Email,AmountINR,Status", "Partner CSV copied!") },
    { id: 79, cat: "sponsors", title: "Budget Utilization %", desc: "Share of planned budget already used.", value: `${budgetPlan > 0 ? Math.round((budgetSpent / budgetPlan) * 100) : 0}%` },
    { id: 80, cat: "sponsors", title: "Tier Breakdown Summary", desc: "Counts of partners grouped by tier.", value: `${new Set(sponsors.map((s) => s.tier || "Partner")).size} tiers` },

    // 9. STUDENT ENGAGEMENT (81-90)
    { id: 81, cat: "engagement", title: "Feedback Form Questions", desc: "5 proven post-workshop survey questions.", actionLabel: "Copy Qs", onAction: () => copyWithTick(81, `1. Rate the session (1–5)\n2. What topic should we run next?\n3. Was the pacing too fast/slow/just right?\n4. Favorite takeaway?\n5. Would you recommend us to a friend?`, "Feedback questions copied!") },
    { id: 82, cat: "engagement", title: "Hackathon Judging Rubric", desc: "100-point rubric for demo day judges.", actionLabel: "Copy Rubric", onAction: () => copyWithTick(82, `Hackathon Rubric (100 pts):\n• Innovation: 25\n• Technical Execution: 30\n• UI/UX & Demo: 20\n• Real-World Impact: 25`, "Rubric copied!") },
    { id: 83, cat: "engagement", title: "Interview Scoring Rubric", desc: "Quick rubric for recruiting new club members.", actionLabel: "Copy Rubric", onAction: () => copyWithTick(83, `Recruitment Rubric:\n• Fundamentals / Portfolio (40)\n• Problem Solving (30)\n• Ownership & Teamwork (30)`, "Interview rubric copied!") },
    { id: 84, cat: "engagement", title: "Story Poll Ideas", desc: "3 interactive Instagram story poll prompts.", actionLabel: "Copy Polls", onAction: () => copyWithTick(84, `Poll 1: Next workshop? AI Agents vs ESP32 IoT\nPoll 2: Weekend hackathon? Yes / Definitely!\nPoll 3: Beginner track? Needed / Skip to Advanced`, "Poll ideas copied!") },
    { id: 85, cat: "engagement", title: "Project Demo Checklist", desc: "Remind teams what to prepare before pitching.", actionLabel: "Copy List", onAction: () => copyWithTick(85, `Demo Checklist:\n- Live link or working hardware\n- 2-min pitch script\n- Public GitHub README\n- Backup screen recording`, "Demo checklist copied!") },
    { id: 86, cat: "engagement", title: "Join Page Share Link", desc: "Direct link to recruit students.", actionLabel: "Copy Link", onAction: () => copyWithTick(86, `${origin}/join`, "Join link copied!") },
    { id: 87, cat: "engagement", title: "Contact Page Share Link", desc: "Public inquiry link for clubs & colleges.", actionLabel: "Copy Link", onAction: () => copyWithTick(87, `${origin}/contact`, "Contact link copied!") },
    { id: 88, cat: "engagement", title: "Post-Event Quiz Prompt", desc: "Starter 3-question quiz format.", actionLabel: "Copy Prompt", onAction: () => copyWithTick(88, `Quick Post-Event Check:\nQ1: Name one core tool used today.\nQ2: What error did we debug?\nQ3: Share your GitHub link!`, "Quiz starter copied!") },
    { id: 89, cat: "engagement", title: "Mentor Matching Note", desc: "Template pairing juniors with Gen-2 leads.", actionLabel: "Copy Note", onAction: () => copyWithTick(89, `Mentor: <Lead Name> | Mentee: <Student> | Track: <IoT/AI/Web> | Goal: 1 mini-project in 3 weeks`, "Mentor template copied!") },
    { id: 90, cat: "engagement", title: "FAQ Quick-Add Template", desc: "JSON snippet ready for bulk FAQ entry.", actionLabel: "Copy JSON", onAction: () => copyWithTick(90, JSON.stringify({ question: "Do I need prior coding experience?", answer: "No! Beginners are always welcome." }, null, 2), "FAQ JSON copied!") },

    // 10. BACKUP, EXPORT & DEVOPS (91-100)
    { id: 91, cat: "devops", title: "Open Backup & Restore", desc: "Export/import full website JSON backups.", actionLabel: isOwner ? "Open Backup" : "Owner only", onAction: isOwner ? () => onNavigateTab("backup") : undefined },
    { id: 92, cat: "devops", title: "Git Deploy Command", desc: "One-click copy for pushing updates to Vercel.", actionLabel: "Copy Cmd", onAction: () => copyWithTick(92, `cd /Users/nihalmujawar/Downloads/elite-club-website-main && git push origin main`, "Deploy command copied!") },
    { id: 93, cat: "devops", title: "Release Notes Template", desc: "Quick summary block for team updates.", actionLabel: "Copy Notes", onAction: () => copyWithTick(93, `Elite Club Website Update (${new Date().toISOString().slice(0, 10)})\n- New standalone Member Login (/member-login)\n- Faster SWR caching & media APIs\n- 100 Admin & Team Tools Suite`, "Release notes copied!") },
    { id: 94, cat: "devops", title: "Markdown Changelog Line", desc: "Commit-ready changelog entry.", actionLabel: "Copy Line", onAction: () => copyWithTick(94, `- ${new Date().toISOString().slice(0, 10)}: Updated events, team, and workspace features.`, "Changelog line copied!") },
    { id: 95, cat: "devops", title: "Vercel Env Checklist", desc: "Required server variables for full operation.", actionLabel: "Copy List", onAction: () => copyWithTick(95, `Required Vercel Env Vars:\n- ADMIN_UPLOAD_KEY\n- BLOB_READ_WRITE_TOKEN (auto when Blob attached)`, "Env checklist copied!") },
    { id: 96, cat: "devops", title: "Keyboard Shortcuts Sheet", desc: "⌘K Command Palette · ⌘S Save · ⌘Z Undo.", actionLabel: "Copy Sheet", onAction: () => copyWithTick(96, `Shortcuts:\n⌘K / Ctrl+K: Command Palette\n⌘S / Ctrl+S: Save Unsaved Changes\n⌘Z / Ctrl+Z: Undo Last Action`, "Shortcuts copied!") },
    { id: 97, cat: "devops", title: "API Endpoints List", desc: "Core backend routes for debugging.", actionLabel: "Copy Routes", onAction: () => copyWithTick(97, `/api/content\n/api/media\n/api/media/assignments\n/api/events`, "API routes copied!") },
    { id: 98, cat: "devops", title: "CMS Snapshot Summary", desc: "One-line status readout of all live content.", value: `${events.length}E · ${teamMembers.length}T · ${faqs.length}F · ${sponsors.length}P` },
    { id: 99, cat: "devops", title: "Print Status Sheet", desc: "Open browser print dialog for this dashboard.", actionLabel: "Print", onAction: () => window.print() },
    { id: 100, cat: "devops", title: "Copy Full Status Report", desc: "Complete health report for WhatsApp or email.", actionLabel: "Copy Report", onAction: () => copyWithTick(100, `Elite Club Status Report\n• Events: ${events.length} (${upcoming.length} live, ${drafts.length} draft)\n• Registrations: ${totalReg}/${totalSeats} (${fillPct}%)\n• Team: ${teamMembers.length} (${missingPhotos} missing photo)\n• Partners: ${sponsors.length}\n• FAQs: ${faqs.length}\n• Roles: ${activeRoles}/${roleUsers.length} active\n• Portal: ${origin}/member-login`, "Full status report copied!") },
  ];

  const qLower = query.trim().toLowerCase();
  const filtered = tools.filter((t) => {
    if (category !== "all" && t.cat !== category) return false;
    if (!qLower) return true;
    return (
      t.title.toLowerCase().includes(qLower) ||
      t.desc.toLowerCase().includes(qLower) ||
      String(t.id).includes(qLower) ||
      t.cat.includes(qLower)
    );
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl uppercase text-[#091529] leading-none flex items-center gap-2">
              <FaBolt className="w-6 h-6 text-[#F2A900]" />
              100 Power <span className="text-[#1246B5]">Tools</span>
            </h2>
            <p className="text-xs text-[#43526B] mt-1">
              Fast, searchable toolkit covering login security, events, check-in, team, SEO, speed, sponsors &amp; backups.
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase">
            {filtered.length} / 100 Tools
          </span>
        </div>

        {/* Search + Quick Interactive Calculators */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative md:col-span-2">
            <FaSearch className="w-3.5 h-3.5 text-[#43526B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 100 tools (e.g. login, SEO, QR, budget, WhatsApp)..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/25 text-xs font-medium focus:outline-none focus:border-[#1246B5]"
            />
          </div>
          <input
            type="text"
            value={pwdTest}
            onChange={(e) => setPwdTest(e.target.value)}
            placeholder="Test password strength (#4)..."
            className="px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/25 text-xs font-medium focus:outline-none focus:border-[#1246B5]"
          />
          <div className="flex items-center gap-1.5 text-[11px] font-bold">
            <input
              type="number"
              value={walkIns}
              onChange={(e) => setWalkIns(Number(e.target.value) || 0)}
              title="Walk-ins"
              className="w-1/3 px-2 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/25 text-xs"
            />
            <input
              type="number"
              value={roomCap}
              onChange={(e) => setRoomCap(Number(e.target.value) || 60)}
              title="Room seats"
              className="w-1/3 px-2 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/25 text-xs"
            />
            <input
              type="number"
              value={budgetPlan}
              onChange={(e) => setBudgetPlan(Number(e.target.value) || 0)}
              title="Budget plan"
              className="w-1/3 px-2 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/25 text-xs"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#43526B] font-semibold">
          <span>Quick Budget Spent (₹):</span>
          <input
            type="number"
            value={budgetSpent}
            onChange={(e) => setBudgetSpent(Number(e.target.value) || 0)}
            className="w-28 px-2 py-1 rounded-lg bg-[#F4F7FC] border border-[#091529]/25 text-xs font-bold text-[#091529]"
          />
          <span className="ml-auto">Showing live data from your website</span>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            const active = category === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setCategory(c.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border-2 transition-colors cursor-pointer ${
                  active
                    ? "bg-[#091529] text-[#F2A900] border-[#091529]"
                    : "bg-[#F4F7FC] text-[#091529] border-transparent hover:border-[#091529]/30"
                }`}
              >
                <Icon className="w-3 h-3" />
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((t) => (
          <div
            key={t.id}
            className="bg-white border-2 border-[#091529] rounded-2xl shadow-[3px_3px_0px_0px_#091529] p-4 flex flex-col justify-between gap-2.5"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#E4ECFA] text-[#1246B5]">
                  #{t.id} · {t.cat}
                </span>
                {t.badge && (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#F2A900]/25 text-[#091529]">
                    {t.badge}
                  </span>
                )}
              </div>
              <h3 className="font-display text-lg uppercase text-[#091529] leading-tight">
                {t.title}
              </h3>
              <p className="text-[11px] text-[#43526B] mt-0.5 leading-snug">{t.desc}</p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#091529]/10">
              <span className="text-xs font-extrabold text-[#091529] truncate">
                {t.value || ""}
              </span>
              {t.actionLabel && t.onAction && (
                <button
                  onClick={t.onAction}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1246B5] text-white text-[11px] font-bold hover:bg-[#0B2F80] cursor-pointer shrink-0"
                >
                  {copiedId === t.id ? (
                    <>
                      <FaCheck className="w-2.5 h-2.5" /> Copied
                    </>
                  ) : (
                    <>
                      <FaCopy className="w-2.5 h-2.5" /> {t.actionLabel}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
