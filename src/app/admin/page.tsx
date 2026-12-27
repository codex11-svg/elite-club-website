"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import {
  FaThLarge,
  FaCalendarAlt,
  FaUsers,
  FaQuestionCircle,
  FaBuilding,
  FaLayerGroup,
  FaInfoCircle,
  FaImage,
  FaPlus,
  FaTrash,
  FaEdit,
  FaSearch,
  FaTimes,
  FaCopy,
  FaCheck,
  FaLock,
  FaSignOutAlt,
  FaUpload,
  FaUndo,
  FaExternalLinkAlt,
  FaUnlink,
  FaBullhorn,
  FaDownload,
  FaFileImport,
  FaFileCsv,
  FaArrowUp,
  FaArrowDown,
  FaClone,
  FaEye,
  FaEyeSlash,
  FaLink,
  FaHistory,
  FaExclamationTriangle,
  FaStar,
  FaRegStar,
  FaUserCheck,
  FaDatabase,
  FaList,
  FaTh,
  FaBolt,
  FaRocket,
  FaTools,
  FaWhatsapp,
  FaCalendarPlus,
  FaSyncAlt,
  FaMinus,
  FaArrowRight,
  FaArchive,
  FaUserGraduate,
  FaPaste,
  FaExpand,
  FaChevronLeft,
  FaChevronRight,
  FaBroom,
  FaUserShield,
  FaGlobe,
  FaChalkboardTeacher,
  FaIdBadge,
  FaPhotoVideo,
} from "react-icons/fa";
import type { Event, TeamMember, FAQ, Sponsor, FacultyMember, MediaPost } from "@/types";
import WorkspaceHub, { computeReadinessScore } from "./WorkspaceHub";
import {
  useSiteContent,
  type FeatureItem,
  type SiteInfo,
  type AnnouncementBanner,
  type MaintenanceConfig,
  type SitePagesConfig,
} from "@/lib/SiteContentContext";
import type {
  AuthSessionInfo,
  PublicAdminUser,
  RolePermissionKey,
} from "@/lib/adminTypes";
import RolesManager from "./RolesManager";
import AttendancePanel from "./AttendancePanel";
import FacultyManager from "./FacultyManager";
import PassesManager from "./PassesManager";
import MediaShowcaseManager from "./MediaShowcaseManager";

type SectionTab =
  | "overview"
  | "workspace"
  | "events"
  | "team"
  | "faculty"
  | "passes"
  | "media"
  | "showcase"
  | "banner"
  | "faqs"
  | "partners"
  | "tracks"
  | "info"
  | "pages"
  | "roles"
  | "backup";

type MediaFolder = "events" | "team";
type EventSort = "custom" | "date_desc" | "date_asc" | "registered_desc" | "title_asc";
type TeamSort = "custom" | "name_asc" | "role_asc" | "gen_desc" | "year_asc";
type MediaSort = "newest" | "oldest" | "largest" | "smallest" | "name_asc";
type MediaExtFilter = "all" | "jpg" | "png" | "webp" | "gif";
type CmsSectionKey =
  | "events"
  | "teamMembers"
  | "faculty"
  | "mediaGallery"
  | "faqs"
  | "sponsors"
  | "features"
  | "techStack"
  | "siteInfo"
  | "sitePages"
  | "announcement"
  | "maintenance";

interface BlobItem {
  url: string;
  pathname: string;
  size: number;
  uploadedAt: string;
}

interface ToastItem {
  id: string;
  type: "ok" | "err" | "info";
  text: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface OptimisticSaveOptions<T> {
  logNote?: string;
  clearDirtyTab?: SectionTab;
  applyLocal?: (d: T) => void;
  allowUndo?: boolean;
}

const EVENT_TYPES = ["Workshop", "Hackathon", "Bootcamp", "Seminar", "Competition"];
const TECH_PRESETS = ["ESP32", "Arduino", "STM32", "React", "Next.js", "Python", "KiCad", "Docker"];
const TIME_PRESETS = [
  { label: "Morning", value: "10:00 AM - 01:00 PM" },
  { label: "Afternoon", value: "02:00 PM - 05:00 PM" },
  { label: "Full Day", value: "09:30 AM - 05:00 PM" },
];
const BIO_TEMPLATES = [
  "Building full-stack web apps and hardware prototypes with The Elite Club, Dept. of ECS.",
  "Exploring embedded systems, IoT, and robotics at AIKTC New Panvel.",
  "Focused on UI/UX design, branding, and visual storytelling for campus tech events.",
  "Leading community outreach, workshops, and peer learning in Electronics & Computer Science.",
];
const PARTNER_TIERS: Sponsor["tier"][] = [
  "Placement Partner",
  "Recruiter",
  "Training Partner",
];
const BANNER_PRESETS: Array<{
  label: string;
  text: string;
  linkLabel: string;
  link: string;
  theme: AnnouncementBanner["theme"];
  icon: NonNullable<AnnouncementBanner["icon"]>;
}> = [
  {
    label: "Registrations Open",
    text: "Registrations are live for our next hands-on ECS workshop! Limited seats.",
    linkLabel: "Register now",
    link: "/events",
    theme: "amber",
    icon: "bullhorn",
  },
  {
    label: "Event Today",
    text: "Today at AIKTC! Join us for the live session — check venue & timings.",
    linkLabel: "Event details",
    link: "/events",
    theme: "blue",
    icon: "calendar",
  },
  {
    label: "Deadline Tonight",
    text: "Final call! Registrations close tonight at 11:59 PM. Grab your spot now.",
    linkLabel: "Join now",
    link: "/events",
    theme: "dark",
    icon: "bolt",
  },
  {
    label: "Results Out",
    text: "Hackathon & event results are live! Congratulations to all winning teams.",
    linkLabel: "See highlights",
    link: "/events",
    theme: "teal",
    icon: "star",
  },
];

const BANNER_PREVIEW_CLASSES: Record<AnnouncementBanner["theme"], string> = {
  blue: "bg-[#1246B5] text-[#F4F7FC]",
  amber: "bg-[#F2A900] text-[#091529]",
  teal: "bg-[#0E7C94] text-[#F4F7FC]",
  dark: "bg-[#091529] text-[#F2A900]",
};

const BANNER_ICONS = {
  bullhorn: FaBullhorn,
  bolt: FaBolt,
  calendar: FaCalendarAlt,
  star: FaStar,
  rocket: FaRocket,
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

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

function toCsvCell(val: unknown): string {
  const str = String(val ?? "");
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function buildIcsFile(ev: Event): string {
  const rawDate = (ev.date || "").replace(/-/g, "");
  const datePart = /^\d{8}$/.test(rawDate)
    ? rawDate
    : new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const escapeIcs = (s: string) =>
    s.replace(/[\n\r]+/g, " ").replace(/([,;\\])/g, "\\$1");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Elite Club AIKTC//Event Calendar//EN",
    "BEGIN:VEVENT",
    `UID:${ev.id}@elite.aiktc.ac.in`,
    `DTSTART;VALUE=DATE:${datePart}`,
    `SUMMARY:${escapeIcs(ev.title)}`,
    `DESCRIPTION:${escapeIcs(ev.description || "")}${
      ev.registrationLink && ev.registrationLink !== "#"
        ? ` Register: ${ev.registrationLink}`
        : ""
    }`,
    `LOCATION:${escapeIcs(ev.venue || ev.location || "AIKTC SOET, New Panvel")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

function buildPromoText(ev: Event, handle: string): string {
  const lines = [
    `🚀 ${ev.title}`,
    `📌 ${ev.type}`,
    `📅 ${ev.date}${ev.time ? ` · ${ev.time}` : ""}`,
    `📍 ${ev.venue || ev.location || "AIKTC Campus"}`,
  ];
  if (ev.description) lines.push("", ev.description);
  if (ev.registrationLink && ev.registrationLink !== "#") {
    lines.push("", `👉 Register now: ${ev.registrationLink}`);
  }
  if (handle) lines.push("", `Follow ${handle} for updates!`);
  return lines.join("\n");
}

function getExpiryStatus(
  expiresAt: string | undefined,
  nowMs: number | null
): { label: string; expired: boolean } | null {
  if (!expiresAt?.trim() || nowMs === null) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(expiresAt.trim())
    ? `${expiresAt.trim()}T23:59:59`
    : expiresAt.trim();
  const target = new Date(normalized).getTime();
  if (Number.isNaN(target)) return null;
  const diffDays = Math.ceil((target - nowMs) / (1000 * 60 * 60 * 24));
  if (target < nowMs) return { label: "Expired", expired: true };
  if (diffDays <= 1) return { label: "Expires today", expired: false };
  return { label: `Expires in ${diffDays}d`, expired: false };
}

function getFileExt(pathname: string): MediaExtFilter {
  const lower = pathname.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "jpg";
  if (lower.endsWith(".png")) return "png";
  if (lower.endsWith(".webp")) return "webp";
  if (lower.endsWith(".gif")) return "gif";
  return "all";
}

async function compressImageIfNeeded(
  file: File
): Promise<{ file: File; savedText: string | null }> {
  if (
    file.type === "image/gif" ||
    !file.type.startsWith("image/") ||
    file.size < 180 * 1024
  ) {
    return { file, savedText: null };
  }
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });
    const maxSide = 1400;
    let { width, height } = img;
    if (width > maxSide || height > maxSide) {
      if (width >= height) {
        height = Math.round((height * maxSide) / width);
        width = maxSide;
      } else {
        width = Math.round((width * maxSide) / height);
        height = maxSide;
      }
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { file, savedText: null };
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82)
    );
    if (!blob || blob.size >= file.size) return { file, savedText: null };
    const cleanBase = file.name.replace(/\.[^/.]+$/, "");
    const compressed = new File([blob], `${cleanBase}.webp`, { type: "image/webp" });
    return {
      file: compressed,
      savedText: `${formatBytes(file.size)} → ${formatBytes(compressed.size)}`,
    };
  } catch {
    return { file, savedText: null };
  }
}

export default function AdminCMSPage() {
  const site = useSiteContent();

  const [adminKey, setAdminKey] = useState("");
  const [authUser, setAuthUser] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [memberNameInput, setMemberNameInput] = useState("");
  const [loginMode, setLoginMode] = useState<"member" | "owner">("member");
  const [showPwd, setShowPwd] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<SectionTab>("overview");
  const [sidebarCompact, setSidebarCompact] = useState(false);
  const [darkAdmin, setDarkAdmin] = useState(false);
  const [pinnedEventIds, setPinnedEventIds] = useState<number[]>([]);
  const [teamYearFilter, setTeamYearFilter] = useState<string>("All");
  const [partnerSearch, setPartnerSearch] = useState("");
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "error">("idle");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [nowMs, setNowMs] = useState<number | null>(null);

  // Local editable drafts synced from live site context
  const [eventsDraft, setEventsDraft] = useState<Event[]>(site.events);
  const [teamDraft, setTeamDraft] = useState<TeamMember[]>(site.teamMembers);
  const [facultyDraft, setFacultyDraft] = useState<FacultyMember[]>(site.faculty);
  const [mediaGalleryDraft, setMediaGalleryDraft] = useState<MediaPost[]>(site.mediaGallery);
  const [faqsDraft, setFaqsDraft] = useState<FAQ[]>(site.faqs);
  const [sponsorsDraft, setSponsorsDraft] = useState<Sponsor[]>(site.sponsors);
  const [featuresDraft, setFeaturesDraft] = useState<FeatureItem[]>(site.features);
  const [stackDraft, setStackDraft] = useState<string[]>(site.techStack);
  const [infoDraft, setInfoDraft] = useState<SiteInfo>(site.siteInfo);
  const [pagesDraft, setPagesDraft] = useState<SitePagesConfig>(site.sitePages);
  const [authSession, setAuthSession] = useState<AuthSessionInfo | null>(null);
  const [roleUsers, setRoleUsers] = useState<PublicAdminUser[]>([]);
  const [previewAsUser, setPreviewAsUser] = useState<PublicAdminUser | null>(null);
  const [bannerDraft, setBannerDraft] = useState<AnnouncementBanner>(site.announcement);
  const [maintenanceDraft, setMaintenanceDraft] = useState<MaintenanceConfig>(site.maintenance);

  const [dirtyTabs, setDirtyTabs] = useState<Partial<Record<SectionTab, boolean>>>({});
  const dirtyRef = useRef<Partial<Record<SectionTab, boolean>>>({});
  useEffect(() => {
    dirtyRef.current = dirtyTabs;
  }, [dirtyTabs]);

  // Warn before leaving page with unsaved edits
  useEffect(() => {
    const hasAnyDirty = Object.values(dirtyTabs).some(Boolean);
    if (!hasAnyDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirtyTabs]);

  // Sync from context into tabs that are NOT currently being edited
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!dirtyRef.current.events) setEventsDraft(site.events);
      if (!dirtyRef.current.team) setTeamDraft(site.teamMembers);
      if (!dirtyRef.current.faculty) setFacultyDraft(site.faculty);
      if (!dirtyRef.current.showcase) setMediaGalleryDraft(site.mediaGallery);
      if (!dirtyRef.current.faqs) setFaqsDraft(site.faqs);
      if (!dirtyRef.current.partners) setSponsorsDraft(site.sponsors);
      if (!dirtyRef.current.tracks) {
        setFeaturesDraft(site.features);
        setStackDraft(site.techStack);
      }
      if (!dirtyRef.current.info) setInfoDraft(site.siteInfo);
      if (!dirtyRef.current.pages) setPagesDraft(site.sitePages);
      if (!dirtyRef.current.banner) {
        setBannerDraft(site.announcement);
        setMaintenanceDraft(site.maintenance);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [
    site.events,
    site.teamMembers,
    site.faculty,
    site.mediaGallery,
    site.faqs,
    site.sponsors,
    site.features,
    site.techStack,
    site.siteInfo,
    site.sitePages,
    site.announcement,
    site.maintenance,
  ]);

  // View & Filter states
  const [eventSearch, setEventSearch] = useState("");
  const [eventFilter, setEventFilter] = useState<"all" | "upcoming" | "past" | "draft" | "missing_poster" | "missing_link">("all");
  const [eventTypeFilter, setEventTypeFilter] = useState<string>("All");
  const [eventSort, setEventSort] = useState<EventSort>("custom");
  const [eventView, setEventView] = useState<"cards" | "table">("cards");
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [inlineEditEventId, setInlineEditEventId] = useState<number | null>(null);
  const [inlineEventTitle, setInlineEventTitle] = useState("");
  const [selectedEventIds, setSelectedEventIds] = useState<number[]>([]);
  const eventFileRef = useRef<HTMLInputElement | null>(null);

  const [teamGenFilter, setTeamGenFilter] = useState<number | "all" | "missing_photo" | "leads">(2);
  const [teamSearch, setTeamSearch] = useState("");
  const [teamSort, setTeamSort] = useState<TeamSort>("custom");
  const [teamView, setTeamView] = useState<"cards" | "table">("cards");
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [selectedTeamIds, setSelectedTeamIds] = useState<number[]>([]);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [bulkImportText, setBulkImportText] = useState("");
  const memberFileRef = useRef<HTMLInputElement | null>(null);

  const [faqSearch, setFaqSearch] = useState("");
  const [faqsCollapsed, setFaqsCollapsed] = useState(false);
  const [partnerTierFilter, setPartnerTierFilter] = useState<"All" | Sponsor["tier"]>("All");
  const [newTech, setNewTech] = useState("");
  const [logSearch, setLogSearch] = useState("");

  // Media library state
  const [mediaFolder, setMediaFolder] = useState<MediaFolder>("team");
  const [allMedia, setAllMedia] = useState<{ events: BlobItem[]; team: BlobItem[] }>({
    events: [],
    team: [],
  });
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaSearch, setMediaSearch] = useState("");
  const [mediaSort, setMediaSort] = useState<MediaSort>("newest");
  const [mediaExtFilter, setMediaExtFilter] = useState<MediaExtFilter>("all");
  const [showUnusedOnly, setShowUnusedOnly] = useState(false);
  const [selectedMediaUrls, setSelectedMediaUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [compressImages, setCompressImages] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [lightboxItem, setLightboxItem] = useState<BlobItem | null>(null);
  const mediaFileRef = useRef<HTMLInputElement | null>(null);

  // Modals
  const [assignModal, setAssignModal] = useState<{
    url: string;
    pathname: string;
    targetType: "team" | "events";
    search: string;
  } | null>(null);

  const [pickerModal, setPickerModal] = useState<{
    folder: MediaFolder;
    onSelect: (url: string) => void;
  } | null>(null);

  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [quickJumpQuery, setQuickJumpQuery] = useState("");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [scratchpad, setScratchpad] = useState("");

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<{
    fileName: string;
    data: Record<string, unknown>;
    summary: string[];
  } | null>(null);

  const lastUndoRef = useRef<(() => void) | null>(null);
  const optimisticSaveRef = useRef<
    (<T,>(
      section: CmsSectionKey,
      nextData: T,
      prevData: T,
      label: string,
      opts?: OptimisticSaveOptions<T>
    ) => Promise<boolean>) | null
  >(null);

  // Hydrate saved session key + timestamp safely on client
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = sessionStorage.getItem("elite_admin_key");
        const savedUser = sessionStorage.getItem("elite_admin_user") || "";
        if (saved) {
          setAuthUser(savedUser);
          setAdminKey(saved);
        }
      } catch {
        // ignore
      }
      try {
        const note = localStorage.getItem("elite_admin_scratchpad");
        if (note) setScratchpad(note);
        if (localStorage.getItem("elite_admin_dark") === "1") setDarkAdmin(true);
        const pins = localStorage.getItem("elite_pinned_events");
        if (pins) setPinnedEventIds(JSON.parse(pins) as number[]);
      } catch {
        // ignore
      }
      setNowMs(Date.now());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  // Auto-save recovery for event & member editors
  useEffect(() => {
    if (editingEvent && editingEvent.title.trim()) {
      try {
        localStorage.setItem("elite_draft_event", JSON.stringify(editingEvent));
      } catch {
        // ignore
      }
    }
  }, [editingEvent]);

  useEffect(() => {
    if (editingMember && editingMember.name.trim()) {
      try {
        localStorage.setItem("elite_draft_member", JSON.stringify(editingMember));
      } catch {
        // ignore
      }
    }
  }, [editingMember]);

  const pushToast = useCallback(
    (type: "ok" | "err" | "info", text: string, undo?: { label: string; fn: () => void }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (undo) lastUndoRef.current = undo.fn;
      setToasts((prev) =>
        [{ id, type, text, undoLabel: undo?.label, onUndo: undo?.fn }, ...prev].slice(0, 4)
      );
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, undo ? 6500 : 3200);
    },
    []
  );

  const markDirty = (sectionTab: SectionTab) => {
    setDirtyTabs((prev) => ({ ...prev, [sectionTab]: true }));
  };

  /**
   * FAST OPTIMISTIC SAVE (0ms UI update, background Vercel Blob write, rollback on error)
   */
  const optimisticSave = useCallback(
    async <T,>(
      section: CmsSectionKey,
      nextData: T,
      prevData: T,
      label: string,
      opts?: OptimisticSaveOptions<T>
    ): Promise<boolean> => {
      if (!adminKey) return false;

      opts?.applyLocal?.(nextData);
      site.patchSection(section, nextData as never);
      if (opts?.clearDirtyTab) {
        setDirtyTabs((prev) => ({ ...prev, [opts.clearDirtyTab!]: false }));
      }
      setSyncState("syncing");

      const undoFn = opts?.allowUndo
        ? () => {
            void optimisticSaveRef.current?.(
              section,
              prevData,
              nextData,
              `Restored ${label}`,
              {
                logNote: `Undo: restored ${label}`,
                applyLocal: opts?.applyLocal,
                allowUndo: false,
              }
            );
          }
        : undefined;

      pushToast("ok", label, undoFn ? { label: "Undo", fn: undoFn } : undefined);

      try {
        const res = await fetch("/api/content", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": adminKey,
            ...(authUser ? { "x-admin-user": authUser } : {}),
          },
          body: JSON.stringify({
            section,
            data: nextData,
            logNote: opts?.logNote || label,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          if (res.status === 401) {
            sessionStorage.removeItem("elite_admin_key");
            sessionStorage.removeItem("elite_admin_user");
            setAdminKey("");
            setAuthUser("");
            setAuthSession(null);
            setRoleUsers([]);
            setPreviewAsUser(null);
            setAuthError(json.error || "Session expired. Please sign in again.");
          }
          opts?.applyLocal?.(prevData);
          site.patchSection(section, prevData as never);
          setSyncState("error");
          pushToast("err", json.error || `Failed to save ${label}. Reverted.`);
          return false;
        }
        if (json?.content) {
          site.applyServerContent(json.content);
        }
        setSyncState("idle");
        return true;
      } catch {
        opts?.applyLocal?.(prevData);
        site.patchSection(section, prevData as never);
        setSyncState("error");
        pushToast("err", "Network error — change reverted.");
        return false;
      }
    },
    [authUser, adminKey, pushToast, site]
  );

  useEffect(() => {
    optimisticSaveRef.current = optimisticSave;
  }, [optimisticSave]);

  const syncLegacyAssignment = (
    category: MediaFolder,
    targetId: number,
    url: string | null
  ) => {
    if (!adminKey) return;
    void fetch("/api/media/assignments", {
      method: url ? "POST" : "DELETE",
      headers: {
        "Content-Type": "application/json",
        "x-admin-key": adminKey,
            ...(authUser ? { "x-admin-user": authUser } : {}),
      },
      body: JSON.stringify(url ? { category, targetId, url } : { category, targetId }),
    }).catch(() => {});
  };

  const resetSection = async (section: string, label: string) => {
    if (!adminKey) return;
    if (!window.confirm(`Reset ${label} back to the built-in defaults from data.ts?`)) return;
    setSyncState("syncing");
    try {
      const res = await fetch("/api/content", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
            ...(authUser ? { "x-admin-user": authUser } : {}),
        },
        body: JSON.stringify({ section }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSyncState("error");
        pushToast("err", json.error || `Could not reset ${label}.`);
        return;
      }
      await site.refreshContent();
      setSyncState("idle");
      pushToast("ok", `${label} reset to defaults.`);
    } catch {
      setSyncState("error");
      pushToast("err", "Network error resetting section.");
    }
  };

  const loadAllMedia = useCallback(
    async (key: string) => {
      setMediaLoading(true);
      try {
        const [evRes, tmRes] = await Promise.all([
          fetch("/api/media?category=events", { headers: { "x-admin-key": key, ...(authUser ? { "x-admin-user": authUser } : {}) } }),
          fetch("/api/media?category=team", { headers: { "x-admin-key": key, ...(authUser ? { "x-admin-user": authUser } : {}) } }),
        ]);
        const evJson = evRes.ok ? await evRes.json() : { blobs: [] };
        const tmJson = tmRes.ok ? await tmRes.json() : { blobs: [] };
        if (evRes.status === 401 || tmRes.status === 401 || evRes.status === 403 || tmRes.status === 403) {
          setAllMedia({ events: [], team: [] });
          return;
        }
        setAllMedia({
          events: Array.isArray(evJson.blobs) ? evJson.blobs : [],
          team: Array.isArray(tmJson.blobs) ? tmJson.blobs : [],
        });
      } catch {
        pushToast("err", "Could not load Media Library.");
      } finally {
        setMediaLoading(false);
      }
    },
    [authUser, pushToast]
  );

  useEffect(() => {
    if (!adminKey) return;
    let cancelled = false;
    fetch("/api/content", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-key": adminKey, ...(authUser ? { "x-admin-user": authUser } : {}) },
      body: JSON.stringify({ action: "authCheck" }),
    })
      .then(async (res) => {
        if (cancelled) return;
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          sessionStorage.removeItem("elite_admin_key");
          sessionStorage.removeItem("elite_admin_user");
          setAdminKey("");
          setAuthUser("");
          setAuthSession(null);
          setRoleUsers([]);
          setPreviewAsUser(null);
          setAuthError(json.error || "Session expired. Please sign in again.");
          return;
        }
        if (json.session) setAuthSession(json.session as AuthSessionInfo);
        if (Array.isArray(json.adminUsers)) setRoleUsers(json.adminUsers as PublicAdminUser[]);
      })
      .catch(() => {});
    Promise.all([
      fetch("/api/media?category=events", { headers: { "x-admin-key": adminKey, ...(authUser ? { "x-admin-user": authUser } : {}) } }),
      fetch("/api/media?category=team", { headers: { "x-admin-key": adminKey, ...(authUser ? { "x-admin-user": authUser } : {}) } }),
    ])
      .then(async ([evRes, tmRes]) => {
        if (cancelled) return;
        if (evRes.status === 401 || tmRes.status === 401 || evRes.status === 403 || tmRes.status === 403) {
          setAllMedia({ events: [], team: [] });
          return;
        }
        const evJson = evRes.ok ? await evRes.json() : { blobs: [] };
        const tmJson = tmRes.ok ? await tmRes.json() : { blobs: [] };
        if (cancelled) return;
        setAllMedia({
          events: Array.isArray(evJson.blobs) ? evJson.blobs : [],
          team: Array.isArray(tmJson.blobs) ? tmJson.blobs : [],
        });
      })
      .catch(() => {
        if (!cancelled) pushToast("err", "Could not load Media Library.");
      });
    return () => {
      cancelled = true;
    };
  }, [adminKey, authUser, pushToast]);

  const discardTab = (targetTab: SectionTab) => {
    if (targetTab === "faqs") setFaqsDraft(site.faqs);
    if (targetTab === "partners") setSponsorsDraft(site.sponsors);
    if (targetTab === "tracks") {
      setFeaturesDraft(site.features);
      setStackDraft(site.techStack);
    }
    if (targetTab === "info") setInfoDraft(site.siteInfo);
    if (targetTab === "pages") setPagesDraft(site.sitePages);
    if (targetTab === "banner") {
      setBannerDraft(site.announcement);
      setMaintenanceDraft(site.maintenance);
    }
    setDirtyTabs((prev) => ({ ...prev, [targetTab]: false }));
    pushToast("info", "Unsaved edits discarded.");
  };

  // Global keyboard shortcuts
  useEffect(() => {
    if (!adminKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      const targetTag = (e.target as HTMLElement)?.tagName;
      const isTyping =
        targetTag === "INPUT" || targetTag === "TEXTAREA" || targetTag === "SELECT";

      if (isMod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      } else if (isMod && e.key.toLowerCase() === "s") {
        if (tab === "faqs") {
          e.preventDefault();
          void optimisticSave("faqs", faqsDraft, site.faqs, "FAQs saved", {
            clearDirtyTab: "faqs",
          });
        } else if (tab === "partners") {
          e.preventDefault();
          void optimisticSave("sponsors", sponsorsDraft, site.sponsors, "Partners saved", {
            clearDirtyTab: "partners",
          });
        } else if (tab === "tracks") {
          e.preventDefault();
          void optimisticSave("features", featuresDraft, site.features, "Tracks saved", {
            clearDirtyTab: "tracks",
          });
          void optimisticSave("techStack", stackDraft, site.techStack, "Tech stack saved", {
            clearDirtyTab: "tracks",
          });
        } else if (tab === "info") {
          e.preventDefault();
          void optimisticSave("siteInfo", infoDraft, site.siteInfo, "Club info saved", {
            clearDirtyTab: "info",
          });
        } else if (tab === "pages") {
          e.preventDefault();
          void optimisticSave("sitePages", pagesDraft, site.sitePages, "Site pages saved", {
            clearDirtyTab: "pages",
          });
        } else if (tab === "banner") {
          e.preventDefault();
          void optimisticSave(
            "announcement",
            bannerDraft,
            site.announcement,
            "Announcement updated",
            { clearDirtyTab: "banner" }
          );
        }
      } else if (isMod && e.key.toLowerCase() === "z" && !isTyping && lastUndoRef.current) {
        e.preventDefault();
        const fn = lastUndoRef.current;
        lastUndoRef.current = null;
        fn();
      } else if (e.key === "?" && !isTyping) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setQuickJumpOpen(false);
        setShortcutsOpen(false);
        setAssignModal(null);
        setPickerModal(null);
        setLightboxItem(null);
        setBulkImportOpen(false);
        setInlineEditEventId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    adminKey,
    tab,
    faqsDraft,
    sponsorsDraft,
    featuresDraft,
    stackDraft,
    infoDraft,
    pagesDraft,
    bannerDraft,
    site.faqs,
    site.sponsors,
    site.features,
    site.techStack,
    site.siteInfo,
    site.sitePages,
    site.announcement,
    optimisticSave,
  ]);

  // --- ALL HOOKS (useMemo) MUST STAY ABOVE ANY EARLY RETURN ---
  const usageMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const m of teamDraft) {
      if (m.image?.trim()) {
        const arr = map.get(m.image) || [];
        arr.push(`Member: ${m.name}`);
        map.set(m.image, arr);
      }
    }
    for (const ev of eventsDraft) {
      if (ev.image?.trim()) {
        const arr = map.get(ev.image) || [];
        arr.push(`Event: ${ev.title}`);
        map.set(ev.image, arr);
      }
    }
    return map;
  }, [teamDraft, eventsDraft]);

  const knownVenues = useMemo(
    () =>
      Array.from(
        new Set(
          eventsDraft
            .map((e) => (e.venue || e.location || "").trim())
            .filter(Boolean)
        )
      ),
    [eventsDraft]
  );

  const knownRoles = useMemo(
    () => Array.from(new Set(teamDraft.map((m) => m.role.trim()).filter(Boolean))),
    [teamDraft]
  );

  const visibleEvents = useMemo(() => {
    const filtered = (Array.isArray(eventsDraft) ? eventsDraft : []).filter((ev) => {
      if (!ev) return false;
      const matchFilter =
        eventFilter === "all" ||
        (eventFilter === "draft"
          ? Boolean(ev.isDraft)
          : eventFilter === "upcoming"
          ? !ev.isPast && !ev.isDraft
          : eventFilter === "past"
          ? ev.isPast && !ev.isDraft
          : eventFilter === "missing_poster"
          ? !ev.image?.trim()
          : !ev.isPast && (!ev.registrationLink || ev.registrationLink === "#"));
      const matchType =
        eventTypeFilter === "All" ||
        (ev.type || "").toLowerCase() === eventTypeFilter.toLowerCase();
      const q = eventSearch.trim().toLowerCase();
      const matchQuery =
        !q ||
        (ev.title || "").toLowerCase().includes(q) ||
        (ev.type || "").toLowerCase().includes(q) ||
        (ev.venue || ev.location || "").toLowerCase().includes(q);
      return matchFilter && matchType && matchQuery;
    });

    const sortPinned = (arr: Event[]) =>
      [...arr].sort((a, b) => Number(pinnedEventIds.includes(b.id)) - Number(pinnedEventIds.includes(a.id)));
    if (eventSort === "custom") return sortPinned(filtered);
    const copy = [...filtered];
    if (eventSort === "date_desc") copy.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    if (eventSort === "date_asc") copy.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    if (eventSort === "registered_desc")
      copy.sort((a, b) => (b.registered || 0) - (a.registered || 0));
    if (eventSort === "title_asc") copy.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    return copy;
  }, [eventsDraft, eventFilter, eventTypeFilter, eventSearch, eventSort, pinnedEventIds]);

  const visibleTeam = useMemo(() => {
    const filtered = (Array.isArray(teamDraft) ? teamDraft : []).filter((m) => {
      if (!m) return false;
      const matchGen =
        teamGenFilter === "all" ||
        (teamGenFilter === "missing_photo"
          ? !m.image?.trim()
          : teamGenFilter === "leads"
          ? Boolean(m.isLead)
          : m.generation === teamGenFilter);
      const q = teamSearch.trim().toLowerCase();
      const matchQuery =
        !q ||
        (m.name || "").toLowerCase().includes(q) ||
        (m.role || "").toLowerCase().includes(q);
      const matchYear = teamYearFilter === "All" || (m.year || "") === teamYearFilter;
      return matchGen && matchQuery && matchYear;
    });

    if (teamSort === "custom") return filtered;
    const copy = [...filtered];
    if (teamSort === "name_asc") copy.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    if (teamSort === "role_asc") copy.sort((a, b) => (a.role || "").localeCompare(b.role || ""));
    if (teamSort === "gen_desc") copy.sort((a, b) => (b.generation || 0) - (a.generation || 0));
    if (teamSort === "year_asc") copy.sort((a, b) => (a.year || "").localeCompare(b.year || ""));
    return copy;
  }, [teamDraft, teamGenFilter, teamSearch, teamSort, teamYearFilter]);

  const activeFolderMedia = useMemo(() => {
    const listItems = allMedia[mediaFolder].filter((item) => {
      const q = mediaSearch.trim().toLowerCase();
      const matchQuery = !q || item.pathname.toLowerCase().includes(q);
      const usedBy = usageMap.get(item.url) || [];
      const matchUnused = !showUnusedOnly || usedBy.length === 0;
      const matchExt =
        mediaExtFilter === "all" || getFileExt(item.pathname) === mediaExtFilter;
      return matchQuery && matchUnused && matchExt;
    });
    const copy = [...listItems];
    if (mediaSort === "newest")
      copy.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    if (mediaSort === "oldest")
      copy.sort((a, b) => new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime());
    if (mediaSort === "largest") copy.sort((a, b) => b.size - a.size);
    if (mediaSort === "smallest") copy.sort((a, b) => a.size - b.size);
    if (mediaSort === "name_asc") copy.sort((a, b) => a.pathname.localeCompare(b.pathname));
    return copy;
  }, [allMedia, mediaFolder, mediaSearch, mediaSort, mediaExtFilter, showUnusedOnly, usageMap]);

  const unusedMediaStats = useMemo(() => {
    const list = allMedia[mediaFolder].filter((i) => (usageMap.get(i.url) || []).length === 0);
    return {
      count: list.length,
      bytes: list.reduce((sum, i) => sum + i.size, 0),
    };
  }, [allMedia, mediaFolder, usageMap]);

  // --- Helper actions ---
  const uploadToBlob = async (
    rawFile: File,
    category: MediaFolder,
    label?: string
  ): Promise<string | null> => {
    if (!adminKey) return null;
    setUploading(true);
    try {
      const { file, savedText } = compressImages
        ? await compressImageIfNeeded(rawFile)
        : { file: rawFile, savedText: null };
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category);
      if (label?.trim()) formData.append("label", label.trim());

      const res = await fetch("/api/media", {
        method: "POST",
        headers: {
          "x-admin-key": adminKey,
          ...(authUser ? { "x-admin-user": authUser } : {}),
        },
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast("err", json.error || "Upload failed.");
        return null;
      }
      const newBlob: BlobItem = {
        url: json.url,
        pathname: json.pathname,
        size: json.size || file.size,
        uploadedAt: new Date().toISOString(),
      };
      setAllMedia((prev) => ({
        ...prev,
        [category]: [newBlob, ...prev[category]],
      }));
      pushToast(
        "ok",
        savedText
          ? `Uploaded to ${category}/ (${savedText})`
          : `Uploaded to ${category}/`
      );
      return json.url as string;
    } catch {
      pushToast("err", "Network error uploading image.");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const deleteBlobOptimistic = async (items: BlobItem[], folder: MediaFolder) => {
    if (!adminKey || items.length === 0) return;
    const prevFolder = allMedia[folder];
    const urlSet = new Set(items.map((i) => i.url));
    setAllMedia((prev) => ({
      ...prev,
      [folder]: prev[folder].filter((i) => !urlSet.has(i.url)),
    }));
    setSelectedMediaUrls((prev) => prev.filter((u) => !urlSet.has(u)));
    setSyncState("syncing");
    pushToast("ok", `Deleted ${items.length} file${items.length > 1 ? "s" : ""}`);

    try {
      const results = await Promise.all(
        items.map((item) =>
          fetch("/api/media", {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
              "x-admin-key": adminKey,
            ...(authUser ? { "x-admin-user": authUser } : {}),
            },
            body: JSON.stringify({ url: item.url }),
          })
        )
      );
      if (results.some((r) => !r.ok)) {
        setAllMedia((prev) => ({ ...prev, [folder]: prevFolder }));
        setSyncState("error");
        pushToast("err", "Some files could not be deleted.");
        return;
      }
      setSyncState("idle");
    } catch {
      setAllMedia((prev) => ({ ...prev, [folder]: prevFolder }));
      setSyncState("error");
      pushToast("err", "Network error deleting files.");
    }
  };

  const handleAssignFromLibrary = (
    url: string,
    targetType: "team" | "events",
    targetId: number,
    targetName: string
  ) => {
    if (targetType === "team") {
      const prev = teamDraft;
      const next = teamDraft.map((m) => (m.id === targetId ? { ...m, image: url } : m));
      setAssignModal(null);
      syncLegacyAssignment("team", targetId, url);
      void optimisticSave("teamMembers", next, prev, `Assigned photo to ${targetName}`, {
        applyLocal: setTeamDraft,
        allowUndo: true,
      });
    } else {
      const prev = eventsDraft;
      const next = eventsDraft.map((ev) => (ev.id === targetId ? { ...ev, image: url } : ev));
      setAssignModal(null);
      syncLegacyAssignment("events", targetId, url);
      void optimisticSave("events", next, prev, `Assigned poster to ${targetName}`, {
        applyLocal: setEventsDraft,
        allowUndo: true,
      });
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = keyInput.trim();
    const cleanName = loginMode === "member" ? memberNameInput.trim() : "";
    if (!cleanKey) {
      setAuthError("Please enter your password.");
      return;
    }
    if (loginMode === "member" && !cleanName) {
      setAuthError("Please enter your assigned Member Name or Email.");
      return;
    }
    setSigningIn(true);
    setAuthError(null);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "x-admin-key": cleanKey,
      };
      if (cleanName) headers["x-admin-user"] = cleanName;
      const res = await fetch("/api/content", {
        method: "POST",
        headers,
        body: JSON.stringify({ action: "authCheck" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(json.error || "Incorrect login details.");
        setSigningIn(false);
        return;
      }
      try {
        sessionStorage.setItem("elite_admin_key", cleanKey);
        if (cleanName) {
          sessionStorage.setItem("elite_admin_user", cleanName);
          localStorage.setItem("elite_saved_member_name", cleanName);
        } else {
          sessionStorage.removeItem("elite_admin_user");
        }
      } catch {
        // ignore storage errors in private mode
      }
      if (json.session) setAuthSession(json.session as AuthSessionInfo);
      if (Array.isArray(json.adminUsers)) setRoleUsers(json.adminUsers as PublicAdminUser[]);
      setAuthUser(cleanName);
      setAdminKey(cleanKey);
      setKeyInput("");
      setAuthError(null);
    } catch {
      setAuthError("Network error while signing in. Please try again.");
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = () => {
    sessionStorage.removeItem("elite_admin_key");
    sessionStorage.removeItem("elite_admin_user");
    setAdminKey("");
    setAuthUser("");
    setAuthSession(null);
    setRoleUsers([]);
    setPreviewAsUser(null);
    setTab("overview");
    setAuthError(null);
  };

  const copyText = async (text: string, label = "Copied!") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUrl(text);
      pushToast("ok", label);
      window.setTimeout(() => setCopiedUrl(null), 1500);
    } catch {
      pushToast("err", "Clipboard blocked by browser.");
    }
  };

  const moveItem = <T,>(arr: T[], index: number, direction: -1 | 1): T[] => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= arr.length) return arr;
    const copy = [...arr];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item);
    return copy;
  };

function moveInVisibleList<T extends { id: number }>(
  fullList: T[],
  visibleList: T[],
  itemId: number,
  dir: -1 | 1
): T[] {
  const visIdx = visibleList.findIndex((x) => x.id === itemId);
  const neighbor = visibleList[visIdx + dir];
  if (visIdx < 0 || !neighbor) return fullList;
  const fromIdx = fullList.findIndex((x) => x.id === itemId);
  const toIdx = fullList.findIndex((x) => x.id === neighbor.id);
  if (fromIdx < 0 || toIdx < 0) return fullList;
  const copy = [...fullList];
  [copy[fromIdx], copy[toIdx]] = [copy[toIdx], copy[fromIdx]];
  return copy;
}

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      events: eventsDraft,
      teamMembers: teamDraft,
      faculty: site.faculty,
      mediaGallery: site.mediaGallery,
      faqs: faqsDraft,
      sponsors: sponsorsDraft,
      features: featuresDraft,
      techStack: stackDraft,
      siteInfo: infoDraft,
      sitePages: site.sitePages,
      announcement: bannerDraft,
      maintenance: maintenanceDraft,
    };
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadFile(
      `elite-club-backup-${dateStr}.json`,
      JSON.stringify(payload, null, 2),
      "application/json"
    );
    pushToast("ok", `Exported elite-club-backup-${dateStr}.json`);
  };

  const handleExportSectionJson = (section: string, data: unknown) => {
    downloadFile(
      `elite-club-${section}-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({ [section]: data }, null, 2),
      "application/json"
    );
    pushToast("ok", `Exported ${section}.json`);
  };

  const handleExportTeamCsv = () => {
    const headers = ["Name", "Role", "Generation", "Year", "Leadership", "Has Photo", "Bio"];
    const rows = teamDraft.map((m) => [
      m.name,
      m.role,
      `Gen-${m.generation}`,
      m.year,
      m.isLead ? "Yes" : "No",
      m.image ? "Yes" : "No",
      m.bio,
    ]);
    const csv = [headers, ...rows].map((r) => r.map(toCsvCell).join(",")).join("\n");
    downloadFile(`elite-club-team-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv");
    pushToast("ok", "Exported team roster CSV.");
  };

  const handleExportEventsCsv = () => {
    const headers = [
      "Title",
      "Type",
      "Status",
      "Date",
      "Time",
      "Venue",
      "Registered",
      "Spots",
      "Registration Link",
    ];
    const rows = eventsDraft.map((ev) => [
      ev.title,
      ev.type,
      ev.isDraft ? "Draft" : ev.isPast ? "Past" : "Upcoming",
      ev.date,
      ev.time,
      ev.venue || ev.location || "",
      ev.registered,
      ev.spots ?? ev.capacity ?? "",
      ev.registrationLink || "",
    ]);
    const csv = [headers, ...rows].map((r) => r.map(toCsvCell).join(",")).join("\n");
    downloadFile(`elite-club-events-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv");
    pushToast("ok", "Exported events CSV.");
  };

  const handleExportPartnersCsv = () => {
    const headers = ["Name", "Tier", "Logo URL", "Website"];
    const rows = sponsorsDraft.map((s) => [s.name, s.tier, s.logo || "", s.website || ""]);
    const csv = [headers, ...rows].map((r) => r.map(toCsvCell).join(",")).join("\n");
    downloadFile(
      `elite-club-partners-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      "text/csv"
    );
    pushToast("ok", "Exported partners CSV.");
  };

  const handleExportLogCsv = () => {
    const headers = ["Timestamp", "Section", "Action"];
    const rows = site.activityLog.map((l) => [l.at, l.section, l.action]);
    const csv = [headers, ...rows].map((r) => r.map(toCsvCell).join(",")).join("\n");
    downloadFile(
      `elite-club-activity-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      "text/csv"
    );
    pushToast("ok", "Exported activity log CSV.");
  };

  const handleBackupFilePick = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const summary: string[] = [];
      if (Array.isArray(parsed.events)) summary.push(`${parsed.events.length} events`);
      if (Array.isArray(parsed.teamMembers)) summary.push(`${parsed.teamMembers.length} team members`);
      if (Array.isArray(parsed.faculty)) summary.push(`${parsed.faculty.length} faculty`);
      if (Array.isArray(parsed.mediaGallery)) summary.push(`${parsed.mediaGallery.length} media posts`);
      if (Array.isArray(parsed.faqs)) summary.push(`${parsed.faqs.length} FAQs`);
      if (Array.isArray(parsed.sponsors)) summary.push(`${parsed.sponsors.length} partners`);
      if (Array.isArray(parsed.features)) summary.push(`${parsed.features.length} tracks`);
      if (Array.isArray(parsed.techStack)) summary.push(`${parsed.techStack.length} tech pills`);
      if (parsed.siteInfo && typeof parsed.siteInfo === "object") summary.push("Club Info");
      if (parsed.sitePages && typeof parsed.sitePages === "object") summary.push("Site Pages");
      if (parsed.announcement && typeof parsed.announcement === "object")
        summary.push("Announcement Banner");
      if (parsed.maintenance && typeof parsed.maintenance === "object")
        summary.push("Maintenance Mode");
      if (summary.length === 0) {
        pushToast("err", "No valid CMS sections found in this JSON file.");
        return;
      }
      setImportPreview({ fileName: file.name, data: parsed, summary });
    } catch {
      pushToast("err", "Could not read JSON file.");
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview || !adminKey) return;
    setSyncState("syncing");
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
            ...(authUser ? { "x-admin-user": authUser } : {}),
        },
        body: JSON.stringify({
          action: "import",
          data: importPreview.data,
          logNote: `Restored backup (${importPreview.fileName})`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSyncState("error");
        pushToast("err", json.error || "Import failed.");
        return;
      }
      if (json.content) site.applyServerContent(json.content);
      setImportPreview(null);
      setSyncState("idle");
      pushToast("ok", `Backup restored (${json.importedCount} sections).`);
    } catch {
      setSyncState("error");
      pushToast("err", "Network error restoring backup.");
    }
  };

  const handleBulkPasteMembers = () => {
    const lines = bulkImportText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const added: TeamMember[] = lines.map((line, i) => {
      const parts = line.split(",").map((p) => p.trim());
      const name = parts[0] || `Member ${i + 1}`;
      const role = parts[1] || "Core Member";
      const year = parts[2] || "Third Year";
      const genRaw = Number((parts[3] || "2").replace(/[^0-9]/g, ""));
      const generation = genRaw === 0 || genRaw === 1 ? genRaw : 2;
      return {
        id: Date.now() + i,
        name,
        role,
        department: "Electronics & Computer Science Engineering",
        year,
        image: "",
        bio: "Member of The Elite Club, Dept. of ECS at AIKTC.",
        gradient: "from-[#1246B5] to-[#2E6FF2]",
        isLead: /lead|president|head|secretary|treasurer/i.test(role),
        generation,
      };
    });

    const prev = teamDraft;
    const next = [...added, ...teamDraft];
    setBulkImportOpen(false);
    setBulkImportText("");
    void optimisticSave("teamMembers", next, prev, `Imported ${added.length} members`, {
      applyLocal: setTeamDraft,
      allowUndo: true,
    });
  };

  const handleAutoArchivePast = () => {
    const today = new Date().toISOString().slice(0, 10);
    let count = 0;
    const prev = eventsDraft;
    const next = eventsDraft.map((ev) => {
      if (!ev.isPast && !ev.isDraft && /^\d{4}-\d{2}-\d{2}$/.test(ev.date) && ev.date < today) {
        count++;
        return { ...ev, isPast: true };
      }
      return ev;
    });
    if (count === 0) {
      pushToast("info", "No past-dated upcoming events to archive.");
      return;
    }
    void optimisticSave(
      "events",
      next,
      prev,
      `Archived ${count} past event${count > 1 ? "s" : ""}`,
      { applyLocal: setEventsDraft, allowUndo: true }
    );
  };

  const handleClearLog = async () => {
    if (!adminKey || !window.confirm("Clear all activity log history?")) return;
    const prevLog = site.activityLog;
    site.patchSection("activityLog", []);
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
          ...(authUser ? { "x-admin-user": authUser } : {}),
        },
        body: JSON.stringify({ action: "clearLog" }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        site.patchSection("activityLog", prevLog);
        pushToast("err", err.error || "Failed to clear log.");
        return;
      }
      pushToast("ok", "Activity log cleared.");
    } catch {
      site.patchSection("activityLog", prevLog);
      pushToast("err", "Failed to clear log.");
    }
  };

  // --- SIGN-IN SCREEN ---
  if (!adminKey) {
    return (
      <main className="min-h-[100dvh] w-full bg-[#F4F7FC] crav-grain flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border-2 border-[#091529] rounded-3xl shadow-[8px_8px_0px_0px_#091529] p-7 sm:p-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-[#1246B5] text-[#F2A900] border-2 border-[#091529] shadow-[3px_3px_0px_0px_#091529] flex items-center justify-center shrink-0">
              {loginMode === "member" ? <FaUserShield className="w-5 h-5" /> : <FaLock className="w-4 h-4" />}
            </div>
            <div>
              <h1 className="font-display text-3xl uppercase text-[#091529] leading-none tracking-wide">
                Elite Club <span className="text-[#1246B5]">{loginMode === "member" ? "Member" : "Admin"}</span>
              </h1>
              <p className="text-xs text-[#43526B] font-medium mt-0.5">
                {loginMode === "member"
                  ? "Sign in with your assigned Member Name & Password."
                  : "Owner master key login."}
              </p>
            </div>
          </div>

          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 mb-5 rounded-2xl bg-[#E4ECFA] border-2 border-[#091529]">
            <button
              type="button"
              onClick={() => {
                setLoginMode("member");
                setAuthError(null);
              }}
              className={`py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                loginMode === "member"
                  ? "bg-[#1246B5] text-white shadow-[2px_2px_0px_0px_#091529]"
                  : "text-[#091529] hover:bg-white/60"
              }`}
            >
              Team Member
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode("owner");
                setAuthError(null);
              }}
              className={`py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                loginMode === "owner"
                  ? "bg-[#091529] text-[#F2A900] shadow-[2px_2px_0px_0px_#1246B5]"
                  : "text-[#091529] hover:bg-white/60"
              }`}
            >
              Owner / Admin
            </button>
          </div>

          <form onSubmit={handleSignIn} className="space-y-4">
            {loginMode === "member" && (
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-1.5">
                  Member Name or Email
                </label>
                <input
                  type="text"
                  value={memberNameInput}
                  onChange={(e) => setMemberNameInput(e.target.value)}
                  placeholder="e.g. Rahul Patil or rahul@aiktc.ac.in"
                  autoComplete="username"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-medium text-[#091529] placeholder-[#43526B] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-1.5">
                {loginMode === "member" ? "Assigned Password" : "Owner Admin Password"}
              </label>
              <div className="relative">
                <input
                  type={showPwd ? "text" : "password"}
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder={loginMode === "member" ? "Paste assigned password" : "Type admin password"}
                  autoComplete="current-password"
                  className="w-full px-4 py-2.5 pr-11 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-medium text-[#091529] placeholder-[#43526B] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#43526B] hover:text-[#091529] cursor-pointer"
                >
                  {showPwd ? <FaEyeSlash className="w-4 h-4" /> : <FaEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="crav-sticker-sm w-full py-3 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider hover:bg-[#0B2F80] disabled:opacity-60 cursor-pointer"
            >
              {signingIn ? "Verifying..." : loginMode === "member" ? "Sign in as Member" : "Sign in as Owner"}
            </button>
          </form>

          {authError && (
            <p className="mt-4 text-xs text-red-800 bg-red-50 border-2 border-red-600 rounded-xl px-3.5 py-2.5 font-semibold">
              {authError}
            </p>
          )}

          <div className="mt-5 pt-4 border-t border-[#091529]/10 flex items-center justify-between text-xs font-bold">
            <Link
              href="/"
              className="text-[#43526B] hover:text-[#1246B5] transition-colors"
            >
              ← Back to Website
            </Link>
            <Link
              href="/member-login"
              className="text-[#1246B5] hover:underline"
            >
              Dedicated Member URL ↗
            </Link>
          </div>
        </div>
      </main>
    );
  }

    // Computed Metrics
  const upcomingEventsCount = eventsDraft.filter((e) => !e.isPast && !e.isDraft).length;
  const draftEventsCount = eventsDraft.filter((e) => e.isDraft).length;
  const pastEventsCount = eventsDraft.filter((e) => e.isPast && !e.isDraft).length;
  const membersMissingPhoto = teamDraft.filter((m) => !m.image?.trim()).length;
  const eventsMissingPoster = eventsDraft.filter((e) => !e.image?.trim()).length;
  const eventsMissingLink = eventsDraft.filter(
    (e) => !e.isPast && (!e.registrationLink || e.registrationLink === "#")
  ).length;
  const totalSpots = eventsDraft.reduce((acc, e) => acc + (e.spots ?? e.capacity ?? 0), 0);
  const totalRegistered = eventsDraft.reduce((acc, e) => acc + (e.registered || 0), 0);
  const fillPct = totalSpots > 0 ? Math.min(100, Math.round((totalRegistered / totalSpots) * 100)) : 0;
  const eventsBytes = allMedia.events.reduce((a, b) => a + b.size, 0);
  const teamBytes = allMedia.team.reduce((a, b) => a + b.size, 0);
  const totalMediaCount = allMedia.events.length + allMedia.team.length;
  const bannerExpiry = getExpiryStatus(bannerDraft.expiresAt, nowMs);

  const navItems: {
    id: SectionTab;
    label: string;
    count?: number;
    icon: typeof FaThLarge;
    dirty?: boolean;
  }[] = [
    { id: "overview", label: "Overview", icon: FaThLarge },
    { id: "workspace", label: "Workspace", count: computeReadinessScore({ events: eventsDraft, teamMembers: teamDraft, faqs: faqsDraft, sponsors: sponsorsDraft, siteInfo: infoDraft }), icon: FaRocket },
    { id: "events", label: "Events", count: eventsDraft.length, icon: FaCalendarAlt },
    { id: "team", label: "Team", count: teamDraft.length, icon: FaUsers },
    { id: "faculty", label: "Faculty", count: facultyDraft.length, icon: FaChalkboardTeacher },
    { id: "passes", label: "Passes", count: undefined, icon: FaIdBadge },
    { id: "media", label: "Media Uploads", count: totalMediaCount, icon: FaImage },
    { id: "showcase", label: "Media Tab", count: mediaGalleryDraft.length, icon: FaPhotoVideo },
    { id: "banner", label: "Banner", icon: FaBullhorn, dirty: dirtyTabs.banner },
    { id: "faqs", label: "FAQs", count: faqsDraft.length, icon: FaQuestionCircle, dirty: dirtyTabs.faqs },
    { id: "partners", label: "Partners", count: sponsorsDraft.length, icon: FaBuilding, dirty: dirtyTabs.partners },
    { id: "tracks", label: "Tracks", count: featuresDraft.length, icon: FaLayerGroup, dirty: dirtyTabs.tracks },
    { id: "info", label: "Club Info", icon: FaInfoCircle, dirty: dirtyTabs.info },
    { id: "pages", label: "Site Pages", icon: FaGlobe, dirty: dirtyTabs.pages },
    { id: "roles", label: "Roles", count: roleUsers.length, icon: FaUserShield },
    { id: "backup", label: "Backup", icon: FaDatabase },
  ];

  const effectiveIsOwner = previewAsUser ? false : authSession ? authSession.isOwner : true;
  const effectiveAllowed: RolePermissionKey[] = previewAsUser
    ? previewAsUser.allowedSections
    : authSession
    ? authSession.allowedSections
    : [
        "events",
        "teamMembers",
        "faculty",
        "media",
        "mediaGallery",
        "announcement",
        "faqs",
        "sponsors",
        "features",
        "techStack",
        "siteInfo",
        "sitePages",
        "maintenance",
      ];
  const effectiveDraftOnly = previewAsUser ? previewAsUser.draftOnly : Boolean(authSession?.draftOnly);
  const effectiveReadOnly = previewAsUser ? previewAsUser.readOnly : Boolean(authSession?.readOnly);
  const effectiveRoleLabel = previewAsUser
    ? previewAsUser.roleLabel
    : authSession?.roleLabel || "Owner";
  const effectiveUserName = previewAsUser
    ? previewAsUser.name
    : authSession?.name || "Super Admin";

  const canAccessTab = (t: SectionTab): boolean => {
    if (effectiveIsOwner) return true;
    if (t === "overview" || t === "workspace") return true;
    if (t === "roles" || t === "backup") return false;
    if (t === "events") return effectiveAllowed.includes("events");
    if (t === "team") return effectiveAllowed.includes("teamMembers");
    if (t === "faculty") return effectiveAllowed.includes("faculty");
    if (t === "media") return effectiveAllowed.includes("media");
    if (t === "showcase") return effectiveAllowed.includes("mediaGallery");
    if (t === "banner")
      return effectiveAllowed.includes("announcement") || effectiveAllowed.includes("maintenance");
    if (t === "faqs") return effectiveAllowed.includes("faqs");
    if (t === "partners") return effectiveAllowed.includes("sponsors");
    if (t === "tracks")
      return effectiveAllowed.includes("features") || effectiveAllowed.includes("techStack");
    if (t === "info") return effectiveAllowed.includes("siteInfo");
    if (t === "pages") return effectiveAllowed.includes("sitePages");
    return false;
  };

  const visibleNavItems = navItems.filter((item) => canAccessTab(item.id));

  const filteredFaqs = faqsDraft.filter((f) => {
    const q = faqSearch.trim().toLowerCase();
    return !q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
  });

  const filteredPartners = sponsorsDraft.filter((s) => {
    const matchTier = partnerTierFilter === "All" || s.tier === partnerTierFilter;
    const q = partnerSearch.trim().toLowerCase();
    return matchTier && (!q || (s.name || "").toLowerCase().includes(q));
  });

  const filteredLog = site.activityLog.filter((entry) => {
    const q = logSearch.trim().toLowerCase();
    return !q || entry.action.toLowerCase().includes(q) || entry.section.toLowerCase().includes(q);
  });

  const qjQuery = quickJumpQuery.trim().toLowerCase();
  const qjEvents = eventsDraft
    .filter((e) => !qjQuery || e.title.toLowerCase().includes(qjQuery))
    .slice(0, 5);
  const qjTeam = teamDraft
    .filter(
      (m) =>
        !qjQuery ||
        m.name.toLowerCase().includes(qjQuery) ||
        m.role.toLowerCase().includes(qjQuery)
    )
    .slice(0, 5);
  const BannerPreviewIcon = BANNER_ICONS[bannerDraft.icon || "bullhorn"] || FaBullhorn;

  const isCurrentTabDirty = Boolean(dirtyTabs[tab]);
  const allVisibleEventsSelected =
    visibleEvents.length > 0 && visibleEvents.every((e) => selectedEventIds.includes(e.id));
  const allVisibleTeamSelected =
    visibleTeam.length > 0 && visibleTeam.every((m) => selectedTeamIds.includes(m.id));
  const allVisibleMediaSelected =
    activeFolderMedia.length > 0 &&
    activeFolderMedia.every((i) => selectedMediaUrls.includes(i.url));
  const hasEventFilters =
    Boolean(eventSearch.trim()) ||
    eventFilter !== "all" ||
    eventTypeFilter !== "All" ||
    eventSort !== "custom";
  const hasTeamFilters =
    Boolean(teamSearch.trim()) || teamGenFilter !== 2 || teamSort !== "custom";
  const hasMediaFilters =
    Boolean(mediaSearch.trim()) ||
    mediaExtFilter !== "all" ||
    showUnusedOnly ||
    mediaSort !== "newest";

  return (
    <main className={`min-h-[100dvh] crav-grain pt-6 pb-28 px-4 transition-colors ${darkAdmin ? "bg-[#091529]/95" : "bg-[#F4F7FC]"}`}>
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar */}
        <aside
          className={`w-full shrink-0 bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-3 lg:sticky lg:top-6 transition-all ${
            sidebarCompact ? "lg:w-20" : "lg:w-64"
          }`}
        >
          <div className="px-2 py-2 mb-2 border-b-2 border-[#091529]/10 flex items-center justify-between gap-2">
            {!sidebarCompact && (
              <div className="min-w-0">
                <h1 className="font-display text-2xl uppercase text-[#091529] leading-none tracking-wide truncate">
                  Elite <span className="text-[#1246B5]">Admin</span>
                </h1>
                <p className="text-[11px] font-semibold mt-0.5 flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      syncState === "syncing"
                        ? "bg-[#F2A900] animate-pulse"
                        : syncState === "error"
                        ? "bg-red-500"
                        : "bg-[#0E7C94]"
                    }`}
                  />
                  <span className="text-[#43526B]">
                    {syncState === "syncing"
                      ? "Syncing..."
                      : syncState === "error"
                      ? "Sync error"
                      : "All saved"}
                  </span>
                </p>
              </div>
            )}
            <div className="flex items-center gap-1">
              {!sidebarCompact && (
                <>
                  <button
                    onClick={() => setQuickJumpOpen(true)}
                    title="Quick jump (Ctrl+K)"
                    className="px-2 py-1 rounded-lg border-2 border-[#091529]/20 bg-[#F4F7FC] text-[10px] font-extrabold text-[#091529] hover:border-[#1246B5] cursor-pointer"
                  >
                    ⌘K
                  </button>
                  <button
                    onClick={() => setShortcutsOpen(true)}
                    title="Keyboard shortcuts (?)"
                    className="px-2 py-1 rounded-lg border-2 border-[#091529]/20 bg-[#F4F7FC] text-[10px] font-extrabold text-[#091529] hover:border-[#1246B5] cursor-pointer"
                  >
                    ?
                  </button>
                  <button
                    onClick={() => {
                      const next = !darkAdmin;
                      setDarkAdmin(next);
                      try { localStorage.setItem("elite_admin_dark", next ? "1" : "0"); } catch {}
                    }}
                    title="Toggle dark canvas"
                    className="px-2 py-1 rounded-lg border-2 border-[#091529]/20 bg-[#F4F7FC] text-[10px] font-extrabold text-[#091529] hover:border-[#1246B5] cursor-pointer"
                  >
                    {darkAdmin ? "☀" : "☾"}
                  </button>
                </>
              )}
              <button
                onClick={() => setSidebarCompact((c) => !c)}
                title={sidebarCompact ? "Expand sidebar" : "Collapse sidebar"}
                className="hidden lg:inline-flex p-1.5 rounded-lg border-2 border-[#091529]/15 bg-[#F4F7FC] text-[#091529] hover:border-[#1246B5] cursor-pointer"
              >
                {sidebarCompact ? (
                  <FaChevronRight className="w-3 h-3" />
                ) : (
                  <FaChevronLeft className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  title={item.label}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? "bg-[#1246B5] text-[#F4F7FC] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529]"
                      : "text-[#091529] border-2 border-transparent hover:bg-[#E4ECFA]"
                  } ${sidebarCompact ? "lg:justify-center lg:px-2" : ""}`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {!sidebarCompact && item.label}
                    {item.dirty && <span className="w-2 h-2 rounded-full bg-[#F2A900]" />}
                  </span>
                  {!sidebarCompact && item.count !== undefined && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                        active
                          ? "bg-[#F2A900] text-[#091529] font-extrabold"
                          : "bg-[#E4ECFA] text-[#1D2F4F] font-bold"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-3 pt-3 border-t-2 border-[#091529]/10 space-y-2">
            {!sidebarCompact && (
              <div className="px-3 flex flex-wrap gap-2 text-[11px] font-bold text-[#43526B]">
                <a href="/" target="_blank" rel="noopener noreferrer" className="hover:text-[#1246B5] underline">
                  Home
                </a>
                <a href="/events" target="_blank" rel="noopener noreferrer" className="hover:text-[#1246B5] underline">
                  Events
                </a>
                <a href="/team" target="_blank" rel="noopener noreferrer" className="hover:text-[#1246B5] underline">
                  Team
                </a>
                <a href="/faculty" target="_blank" rel="noopener noreferrer" className="hover:text-[#1246B5] underline">
                  Faculty
                </a>
                <a href="/media" target="_blank" rel="noopener noreferrer" className="hover:text-[#1246B5] underline">
                  Media
                </a>
                <a href="/contact" target="_blank" rel="noopener noreferrer" className="hover:text-[#1246B5] underline">
                  Contact
                </a>
                <a href="/admin" target="_blank" rel="noopener noreferrer" className="text-[#1246B5] hover:underline">
                  Open in New Tab ↗
                </a>
              </div>
            )}
            <button
              onClick={handleSignOut}
              title="Sign out"
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider text-[#43526B] hover:bg-[#E4ECFA] cursor-pointer ${
                sidebarCompact ? "lg:justify-center" : ""
              }`}
            >
              <FaSignOutAlt className="w-3.5 h-3.5" />
              {!sidebarCompact && "Sign out"}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <section className="flex-1 min-w-0 w-full space-y-5">
          {/* PREVIEW AS ROLE BANNER */}
          {previewAsUser && (
            <div className="bg-[#F2A900] text-[#091529] border-2 border-[#091529] rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
              <span>
                Previewing as {previewAsUser.name} ({previewAsUser.roleLabel}) — restricted view active
              </span>
              <button
                onClick={() => setPreviewAsUser(null)}
                className="px-3 py-1 rounded-full bg-[#091529] text-[#F2A900] cursor-pointer"
              >
                Exit Preview
              </button>
            </div>
          )}

          {/* ASSIGNED MEMBER ROLE BADGE */}
          {!effectiveIsOwner && (
            <div className="bg-white border-2 border-[#1246B5] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#1246B5] text-white font-extrabold uppercase text-[10px]">
                  {effectiveRoleLabel}
                </span>
                <span className="font-bold text-[#091529]">Signed in as {effectiveUserName}</span>
                {effectiveDraftOnly && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                    Draft-Only (Owner publishes)
                  </span>
                )}
                {effectiveReadOnly && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 font-bold text-[10px]">
                    Read-Only
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[#43526B] font-semibold">
                {effectiveAllowed.length} section{effectiveAllowed.length === 1 ? "" : "s"} enabled
              </span>
            </div>
          )}

          {/* OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-5">
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-4xl uppercase text-[#091529] leading-none tracking-wide">
                    Club <span className="text-[#1246B5]">Control Center</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#43526B] mt-1 font-medium">
                    Instant optimistic saves ·{" "}
                    <kbd className="px-1.5 py-0.5 rounded bg-[#E4ECFA] border border-[#091529]/20 text-[11px] font-bold">
                      ⌘K
                    </kbd>{" "}
                    command palette ·{" "}
                    <kbd className="px-1.5 py-0.5 rounded bg-[#E4ECFA] border border-[#091529]/20 text-[11px] font-bold">
                      ⌘Z
                    </kbd>{" "}
                    undo ·{" "}
                    <kbd className="px-1.5 py-0.5 rounded bg-[#E4ECFA] border border-[#091529]/20 text-[11px] font-bold">
                      ⌘S
                    </kbd>{" "}
                    save
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleExportBackup}
                    className="crav-sticker-sm inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <FaDownload className="w-3 h-3" /> Backup
                  </button>
                  <button
                    onClick={() => {
                      setTab("events");
                      setEditingEvent({
                        id: Date.now(),
                        title: "",
                        date: "",
                        time: "10:00 AM - 01:00 PM",
                        venue: "",
                        type: "Workshop",
                        description: "",
                        registrationLink: "",
                        image: "",
                        spots: 60,
                        registered: 0,
                        isPast: false,
                        isDraft: true,
                      });
                    }}
                    className="crav-sticker-sm inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> New Event
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: "Upcoming", value: upcomingEventsCount, hint: `${draftEventsCount} drafts`, go: "events" as SectionTab },
                  { label: "Past Events", value: pastEventsCount, hint: "Archived", go: "events" as SectionTab },
                  { label: "Spots Filled", value: `${fillPct}%`, hint: `${totalRegistered}/${totalSpots}`, go: "events" as SectionTab },
                  { label: "Team", value: teamDraft.length, hint: `${teamDraft.filter((m) => m.isLead).length} leads`, go: "team" as SectionTab },
                  { label: "Media", value: totalMediaCount, hint: formatBytes(eventsBytes + teamBytes), go: "media" as SectionTab },
                  { label: "Banner", value: bannerDraft.enabled ? "LIVE" : "OFF", hint: maintenanceDraft.enabled ? "Maint ON" : "Site open", go: "banner" as SectionTab },
                ].map((card) => (
                  <button
                    key={card.label}
                    onClick={() => setTab(card.go)}
                    className="text-left bg-white border-2 border-[#091529] rounded-2xl shadow-[4px_4px_0px_0px_#091529] p-4 hover:-translate-y-0.5 transition-transform cursor-pointer"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#43526B]">{card.label}</p>
                    <p className="font-display text-3xl text-[#091529] leading-none mt-1">{card.value}</p>
                    <p className="text-[11px] text-[#1246B5] font-bold mt-1">{card.hint}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
                      <FaExclamationTriangle className="w-4 h-4 text-[#F2A900]" />
                      Health Checks
                    </h3>
                    <button
                      onClick={handleAutoArchivePast}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E4ECFA] border border-[#091529]/30 text-[11px] font-bold text-[#091529] hover:bg-[#F2A900] cursor-pointer"
                    >
                      <FaArchive className="w-3 h-3" /> Auto-archive past
                    </button>
                  </div>
                  <div className="space-y-2">
                    <button
                      onClick={() => {
                        setTeamGenFilter("missing_photo");
                        setTab("team");
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F4F7FC] hover:bg-[#E4ECFA] border-2 border-[#091529]/15 text-xs font-bold cursor-pointer"
                    >
                      <span>Members missing photos</span>
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          membersMissingPhoto > 0
                            ? "bg-[#F2A900] text-[#091529]"
                            : "bg-[#E0F5F9] text-[#0E7C94]"
                        }`}
                      >
                        {membersMissingPhoto}
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        setEventFilter("missing_poster");
                        setTab("events");
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F4F7FC] hover:bg-[#E4ECFA] border-2 border-[#091529]/15 text-xs font-bold cursor-pointer"
                    >
                      <span>Events missing posters</span>
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          eventsMissingPoster > 0
                            ? "bg-[#F2A900] text-[#091529]"
                            : "bg-[#E0F5F9] text-[#0E7C94]"
                        }`}
                      >
                        {eventsMissingPoster}
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        setEventFilter("missing_link");
                        setTab("events");
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F4F7FC] hover:bg-[#E4ECFA] border-2 border-[#091529]/15 text-xs font-bold cursor-pointer"
                    >
                      <span>Upcoming events missing form link</span>
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          eventsMissingLink > 0
                            ? "bg-[#F2A900] text-[#091529]"
                            : "bg-[#E0F5F9] text-[#0E7C94]"
                        }`}
                      >
                        {eventsMissingLink}
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        setShowUnusedOnly(true);
                        setTab("media");
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F4F7FC] hover:bg-[#E4ECFA] border-2 border-[#091529]/15 text-xs font-bold cursor-pointer"
                    >
                      <span>Unused media in {mediaFolder}/</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#E4ECFA] text-[#1246B5]">
                        {unusedMediaStats.count} ({formatBytes(unusedMediaStats.bytes)})
                      </span>
                    </button>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
                      <FaHistory className="w-4 h-4 text-[#1246B5]" />
                      Activity Log
                    </h3>
                    <div className="flex items-center gap-2">
                      {site.activityLog.length > 0 && (
                        <>
                          <button
                            onClick={handleExportLogCsv}
                            className="text-[11px] font-bold text-[#1246B5] hover:underline cursor-pointer"
                          >
                            CSV
                          </button>
                          <button
                            onClick={() => void handleClearLog()}
                            className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Filter history..."
                    className="w-full px-3 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
                  />
                  {filteredLog.length === 0 ? (
                    <p className="text-xs text-[#43526B] py-4">No activity recorded yet.</p>
                  ) : (
                    <div className="max-h-48 overflow-y-auto divide-y divide-[#091529]/10">
                      {filteredLog.slice(0, 20).map((entry) => (
                        <div
                          key={entry.id}
                          className="py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="text-[#091529] font-semibold truncate">
                            {entry.action}
                          </span>
                          <span className="text-[10px] text-[#43526B] shrink-0 font-medium">
                            {new Date(entry.at).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-2xl uppercase text-[#091529]">
                    Admin <span className="text-[#1246B5]">Scratchpad</span>
                  </h3>
                  <span className="text-[10px] font-bold text-[#43526B]">Saved locally in browser</span>
                </div>
                <textarea
                  rows={3}
                  value={scratchpad}
                  onChange={(e) => {
                    setScratchpad(e.target.value);
                    try {
                      localStorage.setItem("elite_admin_scratchpad", e.target.value);
                    } catch {
                      // ignore
                    }
                  }}
                  placeholder="Jot down upcoming workshop ideas, reminders, pending poster requests..."
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-medium text-[#091529]"
                />
              </div>
            </div>
          )}

          {/* ADMIN & TEAM WORKSPACE */}
          {tab === "workspace" && (
            <WorkspaceHub
              adminKey={adminKey}
              authUser={authUser}
              events={eventsDraft}
              teamMembers={teamDraft}
              faqs={faqsDraft}
              sponsors={sponsorsDraft}
              features={featuresDraft}
              techStack={stackDraft}
              siteInfo={infoDraft}
              announcement={bannerDraft}
              mediaCount={totalMediaCount}
              isOwner={effectiveIsOwner}
              userName={effectiveUserName}
              roleLabel={effectiveRoleLabel}
              allowedSections={effectiveAllowed}
              draftOnly={effectiveDraftOnly}
              readOnly={effectiveReadOnly}
              canDelete={effectiveIsOwner || (previewAsUser ? previewAsUser.canDelete : Boolean(authSession?.canDelete))}
              canExport={effectiveIsOwner || (previewAsUser ? previewAsUser.canExport : Boolean(authSession?.canExport))}
              expiresAt={previewAsUser ? previewAsUser.expiresAt : authSession?.expiresAt}
              roleUsers={roleUsers}
              onPublishEvent={(eventId) => {
                const prev = eventsDraft;
                const next = eventsDraft.map((e) => (e.id === eventId ? { ...e, isDraft: false } : e));
                void optimisticSave("events", next, prev, "Published draft event", {
                  applyLocal: setEventsDraft,
                  allowUndo: true,
                });
              }}
              onEditEvent={(ev) => {
                setTab("events");
                setEditingEvent({ ...ev });
              }}
              onNavigateTab={(t) => setTab(t as SectionTab)}
              onCopyText={(text, label) => void copyText(text, label)}
              onUpdateEventRegistered={(eventId, nextRegistered) => {
                const prev = eventsDraft;
                const next = eventsDraft.map((e) =>
                  e.id === eventId ? { ...e, registered: nextRegistered } : e
                );
                void optimisticSave("events", next, prev, "Synced check-in count", {
                  applyLocal: setEventsDraft,
                  allowUndo: true,
                });
              }}
            />
          )}

          {/* EVENTS */}
          {tab === "events" && (
            <div className="space-y-5">
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none">
                    Events <span className="text-[#1246B5]">Manager</span>
                  </h2>
                  <p className="text-xs text-[#43526B] mt-1">
                    Instant delete with Undo, inline title edits, live fill bars, .ics invites &amp; promo copy.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleAutoArchivePast}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold text-[#091529] hover:bg-[#E4ECFA] cursor-pointer"
                  >
                    <FaArchive className="w-3 h-3" /> Auto-archive
                  </button>
                  <button
                    onClick={handleExportEventsCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold text-[#091529] hover:bg-[#E4ECFA] cursor-pointer"
                  >
                    <FaFileCsv className="w-3 h-3" /> CSV
                  </button>
                  <button
                    onClick={() => void resetSection("events", "Events")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-white text-xs font-bold text-[#091529] hover:bg-[#E4ECFA] cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" /> Reset
                  </button>
                  <button
                    onClick={() => {
                      const savedDraft = (() => {
                        try {
                          const raw = localStorage.getItem("elite_draft_event");
                          return raw ? (JSON.parse(raw) as Event) : null;
                        } catch {
                          return null;
                        }
                      })();
                      if (
                        savedDraft &&
                        !eventsDraft.some((e) => e.id === savedDraft.id) &&
                        window.confirm(`Resume unsaved draft "${savedDraft.title}"?`)
                      ) {
                        setEditingEvent(savedDraft);
                        return;
                      }
                      setEditingEvent({
                        id: Date.now(),
                        title: "",
                        date: "",
                        time: "10:00 AM - 01:00 PM",
                        venue: "",
                        type: "Workshop",
                        description: "",
                        registrationLink: "",
                        image: "",
                        spots: 60,
                        registered: 0,
                        isPast: false,
                        isDraft: true,
                      });
                    }}
                    className="crav-sticker-sm inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> New Event
                  </button>
                </div>
              </div>

              {editingEvent && (
                <div className="bg-white border-2 border-[#1246B5] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl uppercase text-[#091529]">
                      {eventsDraft.some((e) => e.id === editingEvent.id)
                        ? "Edit Event"
                        : "New Event"}
                    </h3>
                    <button
                      onClick={() => {
                        localStorage.removeItem("elite_draft_event");
                        setEditingEvent(null);
                      }}
                      className="text-xs font-bold text-[#43526B] hover:text-[#091529] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Title *</label>
                      <input
                        type="text"
                        value={editingEvent.title}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, title: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Type</label>
                      <select
                        value={editingEvent.type}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, type: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm bg-white"
                      >
                        {EVENT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Date *</label>
                      <input
                        type="date"
                        value={editingEvent.date}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, date: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Time</label>
                      <input
                        type="text"
                        value={editingEvent.time}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, time: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {TIME_PRESETS.map((p) => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => setEditingEvent({ ...editingEvent, time: p.value })}
                            className="px-2 py-0.5 rounded-full bg-[#E4ECFA] text-[10px] font-bold text-[#1246B5] hover:bg-[#1246B5] hover:text-white cursor-pointer"
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Venue *</label>
                      <input
                        type="text"
                        list="venue-suggestions"
                        value={editingEvent.venue || ""}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, venue: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                      <datalist id="venue-suggestions">
                        {knownVenues.map((v) => (
                          <option key={v} value={v} />
                        ))}
                      </datalist>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold text-[#091529] mb-1">Spots</label>
                        <input
                          type="number"
                          value={editingEvent.spots ?? 60}
                          onChange={(e) =>
                            setEditingEvent({ ...editingEvent, spots: Number(e.target.value) })
                          }
                          className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#091529] mb-1">
                          Registered
                        </label>
                        <input
                          type="number"
                          value={editingEvent.registered}
                          onChange={(e) =>
                            setEditingEvent({
                              ...editingEvent,
                              registered: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-[#091529]">
                        Registration Link
                      </label>
                      {editingEvent.registrationLink && editingEvent.registrationLink !== "#" && (
                        <button
                          type="button"
                          onClick={() => setEditingEvent({ ...editingEvent, registrationLink: "" })}
                          className="text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
                        >
                          Clear link
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={
                        editingEvent.registrationLink === "#"
                          ? ""
                          : editingEvent.registrationLink || ""
                      }
                      onChange={(e) =>
                        setEditingEvent({ ...editingEvent, registrationLink: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      placeholder="https://forms.gle/..."
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-[#091529]">Description</label>
                      <span className="text-[10px] font-bold text-[#43526B]">
                        {(editingEvent.description || "").length} chars
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={editingEvent.description}
                      onChange={(e) =>
                        setEditingEvent({ ...editingEvent, description: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#091529] mb-1">
                      Event Poster
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={eventFileRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadToBlob(f, "events", editingEvent.title);
                          if (url)
                            setEditingEvent((prev) => (prev ? { ...prev, image: url } : null));
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => eventFileRef.current?.click()}
                        disabled={uploading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[#091529]/30 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                      >
                        <FaUpload className="w-3 h-3" /> {uploading ? "Uploading..." : "Upload poster"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPickerModal({
                            folder: "events",
                            onSelect: (url) => {
                              setEditingEvent((prev) => (prev ? { ...prev, image: url } : null));
                              setPickerModal(null);
                            },
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[#1246B5] bg-[#E4ECFA] text-xs font-bold text-[#1246B5] cursor-pointer"
                      >
                        <FaImage className="w-3 h-3" /> Pick from Library
                      </button>
                      {editingEvent.image && (
                        <button
                          type="button"
                          onClick={() => setEditingEvent({ ...editingEvent, image: "" })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border-2 border-red-300 text-xs font-bold text-red-600 cursor-pointer"
                        >
                          <FaUnlink className="w-3 h-3" /> Remove
                        </button>
                      )}
                    </div>
                    {editingEvent.image && (
                      <div className="mt-2 h-32 w-full max-w-sm rounded-xl overflow-hidden border-2 border-[#091529]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={editingEvent.image} alt="" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-5">
                    <label className="flex items-center gap-2 text-xs font-bold text-[#091529] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingEvent.isPast}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, isPast: e.target.checked })
                        }
                      />
                      Past event
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold text-[#091529] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingEvent.isDraft)}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, isDraft: e.target.checked })
                        }
                      />
                      Save as draft
                    </label>
                  </div>

                  <div className="flex gap-2">
                    <button
                      disabled={!editingEvent.title.trim() || !editingEvent.date}
                      onClick={() => {
                        const prev = eventsDraft;
                        const exists = eventsDraft.some((e) => e.id === editingEvent.id);
                        const next = exists
                          ? eventsDraft.map((e) => (e.id === editingEvent.id ? editingEvent : e))
                          : [editingEvent, ...eventsDraft];
                        localStorage.removeItem("elite_draft_event");
                        const target = editingEvent;
                        setEditingEvent(null);
                        syncLegacyAssignment("events", target.id, target.image || null);
                        void optimisticSave(
                          "events",
                          next,
                          prev,
                          `${exists ? "Updated" : "Added"} event: ${target.title}`,
                          { applyLocal: setEventsDraft, allowUndo: true }
                        );
                      }}
                      className="crav-sticker-sm px-5 py-2 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                    >
                      Save Event
                    </button>
                  </div>
                </div>
              )}

              {selectedEventIds.length > 0 && (
                <div className="bg-[#091529] text-[#F2A900] border-2 border-[#091529] rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span>{selectedEventIds.length} selected</span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        const prev = eventsDraft;
                        const next = eventsDraft.map((e) =>
                          selectedEventIds.includes(e.id) ? { ...e, isDraft: false } : e
                        );
                        setSelectedEventIds([]);
                        void optimisticSave(
                          "events",
                          next,
                          prev,
                          `Published ${selectedEventIds.length} events`,
                          { applyLocal: setEventsDraft, allowUndo: true }
                        );
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#0E7C94] text-white cursor-pointer"
                    >
                      Publish
                    </button>
                    <button
                      onClick={() => {
                        const prev = eventsDraft;
                        const next = eventsDraft.map((e) =>
                          selectedEventIds.includes(e.id) ? { ...e, isPast: false } : e
                        );
                        setSelectedEventIds([]);
                        void optimisticSave(
                          "events",
                          next,
                          prev,
                          `Marked ${selectedEventIds.length} upcoming`,
                          { applyLocal: setEventsDraft, allowUndo: true }
                        );
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#1246B5] text-white cursor-pointer"
                    >
                      Mark Upcoming
                    </button>
                    <button
                      onClick={() => {
                        const prev = eventsDraft;
                        const next = eventsDraft.map((e) =>
                          selectedEventIds.includes(e.id) ? { ...e, isPast: true } : e
                        );
                        setSelectedEventIds([]);
                        void optimisticSave(
                          "events",
                          next,
                          prev,
                          `Marked ${selectedEventIds.length} past`,
                          { applyLocal: setEventsDraft, allowUndo: true }
                        );
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/15 text-white cursor-pointer"
                    >
                      Mark Past
                    </button>
                    <button
                      onClick={() => {
                        const prev = eventsDraft;
                        const next = eventsDraft.filter((e) => !selectedEventIds.includes(e.id));
                        setSelectedEventIds([]);
                        void optimisticSave(
                          "events",
                          next,
                          prev,
                          `Deleted ${selectedEventIds.length} events`,
                          { applyLocal: setEventsDraft, allowUndo: true }
                        );
                      }}
                      className="px-2.5 py-1 rounded-lg bg-red-600 text-white cursor-pointer"
                    >
                      Delete
                    </button>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const nextType = e.target.value;
                        if (!nextType) return;
                        const prev = eventsDraft;
                        const next = eventsDraft.map((ev) =>
                          selectedEventIds.includes(ev.id) ? { ...ev, type: nextType } : ev
                        );
                        setSelectedEventIds([]);
                        void optimisticSave("events", next, prev, `Set ${selectedEventIds.length} events to ${nextType}`, {
                          applyLocal: setEventsDraft,
                          allowUndo: true,
                        });
                      }}
                      className="px-2 py-1 rounded-lg bg-white/15 text-white text-xs cursor-pointer"
                    >
                      <option value="" className="text-[#091529]">Set type...</option>
                      {EVENT_TYPES.map((t) => (
                        <option key={t} value={t} className="text-[#091529]">{t}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => setSelectedEventIds([])}
                      className="px-2 text-white/70 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {eventsDraft.length > 0 && (
                <div className="bg-white border-2 border-[#091529] rounded-2xl px-4 py-3 space-y-1.5">
                  <div className="flex flex-wrap justify-between text-[11px] font-bold text-[#43526B]">
                    <span>Event Mix: {upcomingEventsCount} upcoming · {pastEventsCount} past · {draftEventsCount} drafts</span>
                    <span>Overall Seat Fill: {fillPct}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-[#E4ECFA] border border-[#091529]/15">
                    <div className="bg-[#1246B5] h-full" style={{ width: `${(upcomingEventsCount / eventsDraft.length) * 100}%` }} />
                    <div className="bg-[#0E7C94] h-full" style={{ width: `${(pastEventsCount / eventsDraft.length) * 100}%` }} />
                    <div className="bg-[#F2A900] h-full" style={{ width: `${(draftEventsCount / eventsDraft.length) * 100}%` }} />
                  </div>
                </div>
              )}

              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] overflow-hidden">
                <div className="p-4 border-b-2 border-[#091529]/10 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative flex-1 min-w-[180px]">
                      <FaSearch className="w-3.5 h-3.5 text-[#43526B] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={eventSearch}
                        onChange={(e) => setEventSearch(e.target.value)}
                        placeholder="Search events..."
                        className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-sm"
                      />
                    </div>
                    <select
                      value={eventSort}
                      onChange={(e) => setEventSort(e.target.value as EventSort)}
                      className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
                    >
                      <option value="custom">Custom order</option>
                      <option value="date_desc">Newest date</option>
                      <option value="date_asc">Oldest date</option>
                      <option value="registered_desc">Most registered</option>
                      <option value="title_asc">Title A–Z</option>
                    </select>
                    <div className="flex gap-1">
                      {(["all", "upcoming", "past", "draft", "missing_poster", "missing_link"] as const).map((f) => (
                        <button
                          key={f}
                          onClick={() => setEventFilter(f)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                            eventFilter === f
                              ? "bg-[#091529] text-[#F2A900]"
                              : "bg-[#E4ECFA] text-[#091529]"
                          }`}
                        >
                          {f === "missing_poster" ? "No Poster" : f === "missing_link" ? "No Link" : f}
                        </button>
                      ))}
                    </div>
                    <div className="flex border-2 border-[#091529]/20 rounded-lg overflow-hidden">
                      <button
                        onClick={() => setEventView("cards")}
                        className={`p-1.5 cursor-pointer ${
                          eventView === "cards"
                            ? "bg-[#1246B5] text-white"
                            : "bg-white text-[#091529]"
                        }`}
                        title="Card view"
                      >
                        <FaTh className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEventView("table")}
                        className={`p-1.5 cursor-pointer ${
                          eventView === "table"
                            ? "bg-[#1246B5] text-white"
                            : "bg-white text-[#091529]"
                        }`}
                        title="Table view"
                      >
                        <FaList className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#43526B] mr-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={allVisibleEventsSelected}
                          onChange={(e) =>
                            setSelectedEventIds(
                              e.target.checked ? visibleEvents.map((ev) => ev.id) : []
                            )
                          }
                        />
                        Select all
                      </label>
                      {["All", ...EVENT_TYPES].map((t) => (
                        <button
                          key={t}
                          onClick={() => setEventTypeFilter(t)}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                            eventTypeFilter === t
                              ? "bg-[#1246B5] text-white"
                              : "bg-[#F4F7FC] text-[#43526B] hover:bg-[#E4ECFA]"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    {hasEventFilters && (
                      <button
                        onClick={() => {
                          setEventSearch("");
                          setEventFilter("all");
                          setEventTypeFilter("All");
                          setEventSort("custom");
                        }}
                        className="text-[11px] font-bold text-[#1246B5] hover:underline cursor-pointer"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>

                {eventView === "table" ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#E4ECFA] text-[#091529] uppercase tracking-wider font-extrabold">
                        <tr>
                          <th className="p-3 w-8"></th>
                          <th className="p-3">Title</th>
                          <th className="p-3">Type</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Seats</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#091529]/10">
                        {visibleEvents.map((ev, visIdx) => (
                          <tr key={ev.id} className="hover:bg-[#F4F7FC]">
                            <td className="p-3">
                              <input
                                type="checkbox"
                                checked={selectedEventIds.includes(ev.id)}
                                onChange={(e) =>
                                  setSelectedEventIds((p) =>
                                    e.target.checked
                                      ? [...p, ev.id]
                                      : p.filter((id) => id !== ev.id)
                                  )
                                }
                              />
                            </td>
                            <td className="p-3 font-bold text-[#091529]">{ev.title}</td>
                            <td className="p-3 text-[#43526B]">{ev.type}</td>
                            <td className="p-3 text-[#43526B]">{ev.date}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full font-bold ${
                                  ev.isDraft
                                    ? "bg-[#F2A900] text-[#091529]"
                                    : ev.isPast
                                    ? "bg-[#E4ECFA] text-[#43526B]"
                                    : "bg-[#1246B5] text-white"
                                }`}
                              >
                                {ev.isDraft ? "Draft" : ev.isPast ? "Past" : "Live"}
                              </span>
                            </td>
                            <td className="p-3 font-bold">
                              {ev.registered}/{ev.spots ?? ev.capacity ?? 60}
                            </td>
                            <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                              {ev.registrationLink && ev.registrationLink !== "#" && (
                                <a
                                  href={ev.registrationLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2 py-1 rounded border border-[#1246B5]/40 text-[#1246B5] font-bold inline-block"
                                  title="Open registration form"
                                >
                                  Link
                                </a>
                              )}
                              <button
                                disabled={visIdx <= 0}
                                onClick={() => {
                                  if (eventSort !== "custom") {
                                    setEventSort("custom");
                                    pushToast("info", "Switched event sort to Custom order.");
                                  }
                                  const baseList = eventSort === "custom" ? visibleEvents : eventsDraft;
                                  const next = moveInVisibleList(eventsDraft, baseList, ev.id, -1);
                                  if (next === eventsDraft) return;
                                  void optimisticSave("events", next, eventsDraft, "Moved event up", { applyLocal: setEventsDraft });
                                }}
                                title="Move up"
                                className="px-1.5 py-1 rounded border border-[#091529]/25 disabled:opacity-30 cursor-pointer inline-flex items-center align-middle"
                              >
                                <FaArrowUp className="w-2.5 h-2.5" />
                              </button>
                              <button
                                disabled={visIdx >= visibleEvents.length - 1}
                                onClick={() => {
                                  if (eventSort !== "custom") {
                                    setEventSort("custom");
                                    pushToast("info", "Switched event sort to Custom order.");
                                  }
                                  const baseList = eventSort === "custom" ? visibleEvents : eventsDraft;
                                  const next = moveInVisibleList(eventsDraft, baseList, ev.id, 1);
                                  if (next === eventsDraft) return;
                                  void optimisticSave("events", next, eventsDraft, "Moved event down", { applyLocal: setEventsDraft });
                                }}
                                title="Move down"
                                className="px-1.5 py-1 rounded border border-[#091529]/25 disabled:opacity-30 cursor-pointer inline-flex items-center align-middle"
                              >
                                <FaArrowDown className="w-2.5 h-2.5" />
                              </button>
                              <button
                                onClick={() => setEditingEvent({ ...ev })}
                                className="px-2 py-1 rounded border border-[#091529]/25 font-bold cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = eventsDraft.filter((e) => e.id !== ev.id);
                                  syncLegacyAssignment("events", ev.id, null);
                                  void optimisticSave("events", next, prev, `Deleted "${ev.title}"`, {
                                    applyLocal: setEventsDraft,
                                    allowUndo: true,
                                  });
                                }}
                                className="px-2 py-1 rounded border border-red-300 text-red-600 font-bold cursor-pointer"
                              >
                                Del
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="divide-y divide-[#091529]/15">
                    {visibleEvents.map((ev, visIdx) => {
                      const realIdx = eventsDraft.findIndex((x) => x.id === ev.id);
                      const checked = selectedEventIds.includes(ev.id);
                      const cap = ev.spots ?? ev.capacity ?? 60;
                      const pct = cap > 0 ? Math.min(100, Math.round(((ev.registered || 0) / cap) * 100)) : 0;
                      const fillColor =
                        pct >= 96 ? "bg-red-500" : pct >= 70 ? "bg-[#F2A900]" : "bg-[#0E7C94]";
                      const isInlineEditing = inlineEditEventId === ev.id;
                      return (
                        <div
                          key={ev.id}
                          className={`p-4 flex flex-col sm:flex-row gap-4 items-start ${
                            checked ? "bg-[#E4ECFA]/50" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedEventIds((prev) =>
                                e.target.checked
                                  ? [...prev, ev.id]
                                  : prev.filter((id) => id !== ev.id)
                              )
                            }
                            className="mt-1 shrink-0 cursor-pointer"
                          />
                          <div className="w-full sm:w-28 h-20 rounded-xl overflow-hidden bg-[#E4ECFA] border-2 border-[#091529] shrink-0">
                            {ev.image ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={ev.image}
                                alt={ev.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[11px] font-bold text-[#43526B]">
                                No poster
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0 w-full">
                            <div className="flex flex-wrap items-center gap-2">
                              {isInlineEditing ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    const trimmed = inlineEventTitle.trim();
                                    setInlineEditEventId(null);
                                    if (!trimmed || trimmed === ev.title) return;
                                    const prev = eventsDraft;
                                    const next = eventsDraft.map((item) =>
                                      item.id === ev.id ? { ...item, title: trimmed } : item
                                    );
                                    void optimisticSave(
                                      "events",
                                      next,
                                      prev,
                                      `Renamed "${ev.title}"`,
                                      { applyLocal: setEventsDraft, allowUndo: true }
                                    );
                                  }}
                                  className="flex items-center gap-1.5 flex-1 min-w-[200px]"
                                >
                                  <input
                                    type="text"
                                    autoFocus
                                    value={inlineEventTitle}
                                    onChange={(e) => setInlineEventTitle(e.target.value)}
                                    className="flex-1 px-2 py-0.5 rounded-lg border-2 border-[#1246B5] text-sm font-bold"
                                  />
                                  <button
                                    type="submit"
                                    className="px-2 py-0.5 rounded-lg bg-[#1246B5] text-white text-xs font-bold cursor-pointer"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setInlineEditEventId(null)}
                                    className="px-2 py-0.5 rounded-lg bg-[#E4ECFA] text-xs font-bold cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </form>
                              ) : (
                                <h3
                                  onDoubleClick={() => {
                                    setInlineEditEventId(ev.id);
                                    setInlineEventTitle(ev.title);
                                  }}
                                  title="Double-click to quick-rename"
                                  className="text-sm font-extrabold text-[#091529] cursor-text"
                                >
                                  {ev.title}
                                </h3>
                              )}
                              <span
                                className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-[#091529] ${
                                  ev.isDraft
                                    ? "bg-[#F2A900] text-[#091529]"
                                    : ev.isPast
                                    ? "bg-[#E4ECFA] text-[#43526B]"
                                    : "bg-[#1246B5] text-white"
                                }`}
                              >
                                {ev.isDraft ? "Draft" : ev.isPast ? "Past" : "Upcoming"}
                              </span>
                              <span className="text-[11px] font-semibold text-[#43526B]">
                                {ev.type}
                              </span>
                              <span
                                className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                  pct >= 100
                                    ? "bg-red-100 text-red-700"
                                    : pct < 30 && !ev.isPast
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-[#E0F5F9] text-[#0E7C94]"
                                }`}
                              >
                                {pct >= 100 ? "FULL" : pct < 30 && !ev.isPast ? "LOW" : "OPEN"}
                              </span>
                              <button
                                onClick={() => {
                                  const next = pinnedEventIds.includes(ev.id)
                                    ? pinnedEventIds.filter((id) => id !== ev.id)
                                    : [ev.id, ...pinnedEventIds];
                                  setPinnedEventIds(next);
                                  try { localStorage.setItem("elite_pinned_events", JSON.stringify(next)); } catch {}
                                }}
                                title={pinnedEventIds.includes(ev.id) ? "Unpin event" : "Pin event to top"}
                                className="cursor-pointer"
                              >
                                {pinnedEventIds.includes(ev.id) ? (
                                  <FaStar className="w-3 h-3 text-[#F2A900]" />
                                ) : (
                                  <FaRegStar className="w-3 h-3 text-[#43526B]/40 hover:text-[#F2A900]" />
                                )}
                              </button>
                            </div>
                            <p className="text-xs text-[#43526B] mt-1">
                              {ev.date} · {ev.time} · {ev.venue || ev.location}
                            </p>

                            {/* Live Registration Counter + Fill Progress Bar */}
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FC] border border-[#091529]/25 px-1.5 py-0.5 text-[11px] font-bold">
                                <button
                                  onClick={() => {
                                    const prev = eventsDraft;
                                    const next = eventsDraft.map((e) =>
                                      e.id === ev.id
                                        ? { ...e, registered: Math.max(0, (e.registered || 0) - 1) }
                                        : e
                                    );
                                    void optimisticSave("events", next, prev, `Updated count: ${ev.title}`, {
                                      applyLocal: setEventsDraft,
                                    });
                                  }}
                                  className="p-1 hover:text-[#1246B5] cursor-pointer"
                                  title="Decrease registered"
                                >
                                  <FaMinus className="w-2.5 h-2.5" />
                                </button>
                                <span className="px-1">
                                  {ev.registered}/{cap}
                                </span>
                                <button
                                  onClick={() => {
                                    const prev = eventsDraft;
                                    const next = eventsDraft.map((e) =>
                                      e.id === ev.id
                                        ? { ...e, registered: (e.registered || 0) + 1 }
                                        : e
                                    );
                                    void optimisticSave("events", next, prev, `Updated count: ${ev.title}`, {
                                      applyLocal: setEventsDraft,
                                    });
                                  }}
                                  className="p-1 hover:text-[#1246B5] cursor-pointer"
                                  title="Increase registered"
                                >
                                  <FaPlus className="w-2.5 h-2.5" />
                                </button>
                              </span>
                              <div className="w-24 h-2 rounded-full bg-[#E4ECFA] overflow-hidden border border-[#091529]/15">
                                <div className={`h-full ${fillColor}`} style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-[10px] font-extrabold text-[#43526B]">
                                {pct}%
                              </span>
                              <button
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = eventsDraft.map((e) =>
                                    e.id === ev.id ? { ...e, registered: 0 } : e
                                  );
                                  void optimisticSave("events", next, prev, `Reset seats: ${ev.title}`, {
                                    applyLocal: setEventsDraft,
                                    allowUndo: true,
                                  });
                                }}
                                className="text-[10px] font-bold text-[#43526B] hover:text-[#091529] underline cursor-pointer"
                              >
                                Reset 0
                              </button>
                              <button
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = eventsDraft.map((e) =>
                                    e.id === ev.id ? { ...e, registered: cap } : e
                                  );
                                  void optimisticSave("events", next, prev, `Marked full: ${ev.title}`, {
                                    applyLocal: setEventsDraft,
                                    allowUndo: true,
                                  });
                                }}
                                className="text-[10px] font-bold text-[#1246B5] hover:underline cursor-pointer"
                              >
                                Full
                              </button>
                              {ev.registrationLink && ev.registrationLink !== "#" && (
                                <a
                                  href={ev.registrationLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1246B5] hover:underline"
                                >
                                  Form <FaExternalLinkAlt className="w-2.5 h-2.5" />
                                </a>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-1.5 mt-2.5">
                              <button
                                onClick={() => setEditingEvent({ ...ev })}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#091529]/30 text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer"
                              >
                                <FaEdit className="w-3 h-3" /> Edit
                              </button>
                              <button
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = eventsDraft.map((e) =>
                                    e.id === ev.id ? { ...e, isDraft: !e.isDraft } : e
                                  );
                                  void optimisticSave(
                                    "events",
                                    next,
                                    prev,
                                    ev.isDraft
                                      ? `Published "${ev.title}"`
                                      : `Moved "${ev.title}" to Draft`,
                                    { applyLocal: setEventsDraft, allowUndo: true }
                                  );
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#091529]/30 text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer"
                              >
                                {ev.isDraft ? (
                                  <FaEye className="w-3 h-3" />
                                ) : (
                                  <FaEyeSlash className="w-3 h-3" />
                                )}
                                {ev.isDraft ? "Publish" : "Draft"}
                              </button>
                              <button
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = eventsDraft.map((e) =>
                                    e.id === ev.id ? { ...e, isPast: !e.isPast } : e
                                  );
                                  void optimisticSave(
                                    "events",
                                    next,
                                    prev,
                                    ev.isPast
                                      ? `Moved "${ev.title}" to Upcoming`
                                      : `Marked "${ev.title}" Past`,
                                    { applyLocal: setEventsDraft, allowUndo: true }
                                  );
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#091529]/30 text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer"
                              >
                                {ev.isPast ? "Set Upcoming" : "Set Past"}
                              </button>
                              <button
                                onClick={() =>
                                  void copyText(
                                    buildPromoText(ev, infoDraft.instagramHandle),
                                    "WhatsApp promo copied!"
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#0E7C94]/40 bg-[#E0F5F9] text-xs font-bold text-[#0E7C94] cursor-pointer"
                                title="Copy WhatsApp / Instagram promo text"
                              >
                                <FaWhatsapp className="w-3 h-3" /> Promo
                              </button>
                              <button
                                onClick={() => {
                                  downloadFile(
                                    `${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`,
                                    buildIcsFile(ev),
                                    "text/calendar"
                                  );
                                  pushToast("ok", "Calendar .ics downloaded");
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#091529]/25 text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer"
                                title="Download .ics calendar invite"
                              >
                                <FaCalendarPlus className="w-3 h-3" /> .ics
                              </button>
                              <button
                                onClick={() =>
                                  setEditingEvent({
                                    ...ev,
                                    id: Date.now(),
                                    title: `${ev.title} (Copy)`,
                                    registered: 0,
                                    isPast: false,
                                    isDraft: true,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#091529]/25 text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer"
                              >
                                <FaClone className="w-3 h-3" /> Clone
                              </button>
                              <button
                                disabled={visIdx <= 0}
                                onClick={() => {
                                  if (eventSort !== "custom") {
                                    setEventSort("custom");
                                    pushToast("info", "Switched event sort to Custom order.");
                                  }
                                  const next = moveInVisibleList(eventsDraft, visibleEvents, ev.id, -1);
                                  if (next === eventsDraft) return;
                                  void optimisticSave(
                                    "events",
                                    next,
                                    eventsDraft,
                                    "Moved event up",
                                    { applyLocal: setEventsDraft }
                                  );
                                }}
                                title="Move up"
                                className="p-1.5 rounded-lg border border-[#091529]/25 disabled:opacity-30 cursor-pointer"
                              >
                                <FaArrowUp className="w-2.5 h-2.5" />
                              </button>
                              <button
                                disabled={visIdx >= visibleEvents.length - 1}
                                onClick={() => {
                                  if (eventSort !== "custom") {
                                    setEventSort("custom");
                                    pushToast("info", "Switched event sort to Custom order.");
                                  }
                                  const next = moveInVisibleList(eventsDraft, visibleEvents, ev.id, 1);
                                  if (next === eventsDraft) return;
                                  void optimisticSave(
                                    "events",
                                    next,
                                    eventsDraft,
                                    "Moved event down",
                                    { applyLocal: setEventsDraft }
                                  );
                                }}
                                title="Move down"
                                className="p-1.5 rounded-lg border border-[#091529]/25 disabled:opacity-30 cursor-pointer"
                              >
                                <FaArrowDown className="w-2.5 h-2.5" />
                              </button>
                              <button
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = eventsDraft.filter((e) => e.id !== ev.id);
                                  syncLegacyAssignment("events", ev.id, null);
                                  void optimisticSave("events", next, prev, `Deleted "${ev.title}"`, {
                                    applyLocal: setEventsDraft,
                                    allowUndo: true,
                                  });
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-300 bg-red-50 text-xs font-bold text-red-600 hover:bg-red-100 cursor-pointer"
                              >
                                <FaTrash className="w-3 h-3" /> Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {visibleEvents.length === 0 && (
                      <div className="p-8 text-center text-sm font-medium text-[#43526B]">
                        No events match your filter.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TEAM MEMBERS */}
          {tab === "team" && (
            <div className="space-y-5">
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none">
                    Team <span className="text-[#1246B5]">Roster</span>
                  </h2>
                  <p className="text-xs text-[#43526B] mt-1">
                    Instant edits, duplicate members, one-click Lead star toggle &amp; bulk CSV import.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setBulkImportOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                  >
                    <FaPaste className="w-3 h-3" /> Bulk paste
                  </button>
                  <button
                    onClick={() => {
                      if (
                        !window.confirm(
                          "Promote all Gen-2 members to Gen-1, and Gen-1 to Gen-0?"
                        )
                      )
                        return;
                      const prev = teamDraft;
                      const next = teamDraft.map((m) => ({
                        ...m,
                        generation: m.generation === 2 ? 1 : m.generation === 1 ? 0 : 0,
                      }));
                      void optimisticSave("teamMembers", next, prev, "Graduated team generations", {
                        applyLocal: setTeamDraft,
                        allowUndo: true,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                  >
                    <FaUserGraduate className="w-3 h-3" /> Graduate Gen
                  </button>
                  <button
                    onClick={handleExportTeamCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                  >
                    <FaFileCsv className="w-3 h-3" /> CSV
                  </button>
                  <button
                    onClick={() =>
                      setEditingMember({
                        id: Date.now(),
                        name: "",
                        role: "Core Member",
                        department: "Electronics & Computer Science Engineering",
                        year: "Third Year",
                        image: "",
                        bio: "",
                        gradient: "from-[#1246B5] to-[#2E6FF2]",
                        isLead: false,
                        generation: 2,
                      })
                    }
                    className="crav-sticker-sm inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> Add Member
                  </button>
                </div>
              </div>

              {editingMember && (
                <div className="bg-white border-2 border-[#1246B5] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl uppercase text-[#091529]">
                      {teamDraft.some((m) => m.id === editingMember.id)
                        ? "Edit Member"
                        : "Add Member"}
                    </h3>
                    <button
                      onClick={() => {
                        localStorage.removeItem("elite_draft_member");
                        setEditingMember(null);
                      }}
                      className="text-xs font-bold text-[#43526B] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">
                        Full name *
                      </label>
                      <input
                        type="text"
                        value={editingMember.name}
                        onChange={(e) =>
                          setEditingMember({ ...editingMember, name: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Role *</label>
                      <input
                        type="text"
                        list="role-suggestions"
                        value={editingMember.role}
                        onChange={(e) =>
                          setEditingMember({ ...editingMember, role: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                      <datalist id="role-suggestions">
                        {knownRoles.map((r) => (
                          <option key={r} value={r} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">
                        Generation
                      </label>
                      <select
                        value={editingMember.generation}
                        onChange={(e) =>
                          setEditingMember({
                            ...editingMember,
                            generation: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm bg-white"
                      >
                        <option value={2}>Gen-2 (Current)</option>
                        <option value={1}>Gen-1 (2025–26)</option>
                        <option value={0}>Gen-0 (Founders)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">
                        Year label
                      </label>
                      <input
                        type="text"
                        value={editingMember.year}
                        onChange={(e) =>
                          setEditingMember({ ...editingMember, year: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-[#091529]">Short bio</label>
                      <span className="text-[10px] font-bold text-[#43526B]">
                        {(editingMember.bio || "").length} chars
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      value={editingMember.bio}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, bio: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {BIO_TEMPLATES.map((tpl, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setEditingMember({ ...editingMember, bio: tpl })}
                          className="px-2 py-0.5 rounded-full bg-[#E4ECFA] text-[10px] font-bold text-[#1246B5] hover:bg-[#1246B5] hover:text-white cursor-pointer"
                        >
                          Template {i + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#E4ECFA] border-2 border-[#091529] flex items-center justify-center shrink-0">
                      {editingMember.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={editingMember.image}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-bold text-[#43526B]">None</span>
                      )}
                    </div>
                    <input
                      ref={memberFileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadToBlob(
                          f,
                          "team",
                          `${editingMember.name}-gen-${editingMember.generation}`
                        );
                        if (url)
                          setEditingMember((prev) => (prev ? { ...prev, image: url } : null));
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => memberFileRef.current?.click()}
                      disabled={uploading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                    >
                      <FaUpload className="w-3 h-3" /> {uploading ? "Uploading..." : "Upload photo"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPickerModal({
                          folder: "team",
                          onSelect: (url) => {
                            setEditingMember((prev) => (prev ? { ...prev, image: url } : null));
                            setPickerModal(null);
                          },
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[#1246B5] bg-[#E4ECFA] text-xs font-bold text-[#1246B5] cursor-pointer"
                    >
                      <FaImage className="w-3 h-3" /> Pick from Library
                    </button>
                    {editingMember.image && (
                      <button
                        type="button"
                        onClick={() => setEditingMember({ ...editingMember, image: "" })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border-2 border-red-300 text-xs font-bold text-red-600 cursor-pointer"
                      >
                        <FaUnlink className="w-3 h-3" /> Remove
                      </button>
                    )}
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingMember.isLead}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, isLead: e.target.checked })
                      }
                    />
                    Leadership role
                  </label>
                  <button
                    disabled={!editingMember.name.trim()}
                    onClick={() => {
                      const prev = teamDraft;
                      const exists = teamDraft.some((m) => m.id === editingMember.id);
                      const next = exists
                        ? teamDraft.map((m) => (m.id === editingMember.id ? editingMember : m))
                        : [editingMember, ...teamDraft];
                      const target = editingMember;
                      localStorage.removeItem("elite_draft_member");
                      setEditingMember(null);
                      syncLegacyAssignment("team", target.id, target.image || null);
                      void optimisticSave(
                        "teamMembers",
                        next,
                        prev,
                        `${exists ? "Updated" : "Added"} ${target.name}`,
                        { applyLocal: setTeamDraft, allowUndo: true }
                      );
                    }}
                    className="crav-sticker-sm px-5 py-2 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    Save Member
                  </button>
                </div>
              )}

              {selectedTeamIds.length > 0 && (
                <div className="bg-[#091529] text-[#F2A900] border-2 border-[#091529] rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span>{selectedTeamIds.length} selected</span>
                  <div className="flex flex-wrap gap-2">
                    {[2, 1, 0].map((g) => (
                      <button
                        key={g}
                        onClick={() => {
                          const prev = teamDraft;
                          const next = teamDraft.map((m) =>
                            selectedTeamIds.includes(m.id) ? { ...m, generation: g } : m
                          );
                          setSelectedTeamIds([]);
                          void optimisticSave(
                            "teamMembers",
                            next,
                            prev,
                            `Moved ${selectedTeamIds.length} to Gen-${g}`,
                            { applyLocal: setTeamDraft, allowUndo: true }
                          );
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/15 text-white cursor-pointer"
                      >
                        Gen-{g}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        const prev = teamDraft;
                        const next = teamDraft.map((m) =>
                          selectedTeamIds.includes(m.id) ? { ...m, isLead: true } : m
                        );
                        setSelectedTeamIds([]);
                        void optimisticSave("teamMembers", next, prev, "Promoted selected to Lead", {
                          applyLocal: setTeamDraft,
                          allowUndo: true,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#F2A900] text-[#091529] cursor-pointer"
                    >
                      Make Lead
                    </button>
                    <button
                      onClick={() => {
                        const prev = teamDraft;
                        const next = teamDraft.map((m) =>
                          selectedTeamIds.includes(m.id) ? { ...m, image: "" } : m
                        );
                        setSelectedTeamIds([]);
                        void optimisticSave("teamMembers", next, prev, "Cleared selected photos", {
                          applyLocal: setTeamDraft,
                          allowUndo: true,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/15 text-white cursor-pointer"
                    >
                      Clear photos
                    </button>
                    <button
                      onClick={() => {
                        const rows = teamDraft
                          .filter((m) => selectedTeamIds.includes(m.id))
                          .map((m) => [m.name, m.role, `Gen-${m.generation}`, m.year].map(toCsvCell).join(","));
                        downloadFile("selected-team.csv", ["Name,Role,Gen,Year", ...rows].join("\n"), "text/csv");
                        pushToast("ok", `Exported ${rows.length} selected members`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#0E7C94] text-white cursor-pointer"
                    >
                      CSV
                    </button>
                    <button
                      onClick={() => {
                        const prev = teamDraft;
                        const next = teamDraft.filter((m) => !selectedTeamIds.includes(m.id));
                        setSelectedTeamIds([]);
                        void optimisticSave(
                          "teamMembers",
                          next,
                          prev,
                          `Deleted ${selectedTeamIds.length} members`,
                          { applyLocal: setTeamDraft, allowUndo: true }
                        );
                      }}
                      className="px-2.5 py-1 rounded-lg bg-red-600 text-white cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}

              {teamDraft.length > 0 && (() => {
                const withPhoto = teamDraft.length - membersMissingPhoto;
                const photoPct = Math.round((withPhoto / teamDraft.length) * 100);
                return (
                  <div className="bg-white border-2 border-[#091529] rounded-2xl px-4 py-3 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold text-[#43526B]">
                      <span>Photo Coverage: {withPhoto}/{teamDraft.length} members</span>
                      <span className="text-[#0E7C94]">{photoPct}% complete</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full overflow-hidden bg-[#E4ECFA] border border-[#091529]/15">
                      <div className="bg-[#0E7C94] h-full" style={{ width: `${photoPct}%` }} />
                    </div>
                  </div>
                );
              })()}

              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] overflow-hidden">
                <div className="p-4 border-b-2 border-[#091529]/10 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative flex-1 min-w-[180px]">
                      <FaSearch className="w-3.5 h-3.5 text-[#43526B] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={teamSearch}
                        onChange={(e) => setTeamSearch(e.target.value)}
                        placeholder="Search members..."
                        className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-sm"
                      />
                    </div>
                    <select
                      value={teamYearFilter}
                      onChange={(e) => setTeamYearFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
                    >
                      <option value="All">All years</option>
                      {Array.from(new Set(teamDraft.map((m) => m.year).filter(Boolean))).map((yr) => (
                        <option key={yr} value={yr}>{yr}</option>
                      ))}
                    </select>
                    <select
                      value={teamSort}
                      onChange={(e) => setTeamSort(e.target.value as TeamSort)}
                      className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
                    >
                      <option value="custom">Custom order</option>
                      <option value="name_asc">Name A–Z</option>
                      <option value="role_asc">Role A–Z</option>
                      <option value="gen_desc">Newest Gen</option>
                      <option value="year_asc">Year A–Z</option>
                    </select>
                    <div className="flex flex-wrap gap-1">
                      {([2, 1, 0, "leads", "missing_photo", "all"] as const).map((g) => (
                        <button
                          key={String(g)}
                          onClick={() => setTeamGenFilter(g)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            teamGenFilter === g
                              ? "bg-[#091529] text-[#F2A900]"
                              : "bg-[#E4ECFA] text-[#091529]"
                          }`}
                        >
                          {g === "all"
                            ? `All (${teamDraft.length})`
                            : g === "leads"
                            ? `Leads (${teamDraft.filter((m) => m.isLead).length})`
                            : g === "missing_photo"
                            ? `No photo (${membersMissingPhoto})`
                            : `Gen-${g} (${teamDraft.filter((m) => m.generation === g).length})`}
                        </button>
                      ))}
                    </div>
                    <div className="flex border-2 border-[#091529]/20 rounded-lg overflow-hidden">
                      <button
                        onClick={() => setTeamView("cards")}
                        className={`p-1.5 cursor-pointer ${
                          teamView === "cards" ? "bg-[#1246B5] text-white" : "bg-white"
                        }`}
                      >
                        <FaTh className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setTeamView("table")}
                        className={`p-1.5 cursor-pointer ${
                          teamView === "table" ? "bg-[#1246B5] text-white" : "bg-white"
                        }`}
                      >
                        <FaList className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <label className="inline-flex items-center gap-1.5 text-[#43526B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allVisibleTeamSelected}
                        onChange={(e) =>
                          setSelectedTeamIds(
                            e.target.checked ? visibleTeam.map((m) => m.id) : []
                          )
                        }
                      />
                      Select all visible ({visibleTeam.length})
                    </label>
                    {hasTeamFilters && (
                      <button
                        onClick={() => {
                          setTeamSearch("");
                          setTeamGenFilter(2);
                          setTeamSort("custom");
                        }}
                        className="text-[#1246B5] hover:underline cursor-pointer"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>

                {teamView === "table" ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#E4ECFA] text-[#091529] uppercase font-extrabold">
                        <tr>
                          <th className="p-3 w-8"></th>
                          <th className="p-3">Member</th>
                          <th className="p-3">Role</th>
                          <th className="p-3">Gen</th>
                          <th className="p-3">Photo</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#091529]/10">
                        {visibleTeam.map((m, visIdx) => (
                          <tr key={m.id} className="hover:bg-[#F4F7FC]">
                            <td className="p-3">
                              <input
                                type="checkbox"
                                checked={selectedTeamIds.includes(m.id)}
                                onChange={(e) =>
                                  setSelectedTeamIds((p) =>
                                    e.target.checked
                                      ? [...p, m.id]
                                      : p.filter((id) => id !== m.id)
                                  )
                                }
                              />
                            </td>
                            <td className="p-3 font-bold text-[#091529]">{m.name}</td>
                            <td className="p-3 text-[#1246B5] font-semibold">{m.role}</td>
                            <td className="p-3">Gen-{m.generation}</td>
                            <td className="p-3">
                              {m.image ? (
                                <span className="text-[#0E7C94] font-bold">Yes</span>
                              ) : (
                                <span className="text-amber-600 font-bold">Missing</span>
                              )}
                            </td>
                            <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                              <button
                                disabled={visIdx <= 0}
                                onClick={() => {
                                  if (teamSort !== "custom") {
                                    setTeamSort("custom");
                                    pushToast("info", "Switched team sort to Custom order.");
                                  }
                                  const next = moveInVisibleList(teamDraft, visibleTeam, m.id, -1);
                                  if (next === teamDraft) return;
                                  void optimisticSave("teamMembers", next, teamDraft, "Reordered team", { applyLocal: setTeamDraft });
                                }}
                                title="Move up"
                                className="px-1.5 py-1 rounded border border-[#091529]/25 disabled:opacity-30 cursor-pointer inline-flex items-center align-middle"
                              >
                                <FaArrowUp className="w-2.5 h-2.5" />
                              </button>
                              <button
                                disabled={visIdx >= visibleTeam.length - 1}
                                onClick={() => {
                                  if (teamSort !== "custom") {
                                    setTeamSort("custom");
                                    pushToast("info", "Switched team sort to Custom order.");
                                  }
                                  const next = moveInVisibleList(teamDraft, visibleTeam, m.id, 1);
                                  if (next === teamDraft) return;
                                  void optimisticSave("teamMembers", next, teamDraft, "Reordered team", { applyLocal: setTeamDraft });
                                }}
                                title="Move down"
                                className="px-1.5 py-1 rounded border border-[#091529]/25 disabled:opacity-30 cursor-pointer inline-flex items-center align-middle"
                              >
                                <FaArrowDown className="w-2.5 h-2.5" />
                              </button>
                              <button
                                onClick={() => setEditingMember({ ...m })}
                                className="px-2 py-1 rounded border border-[#091529]/25 font-bold cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => {
                                  const prev = teamDraft;
                                  const next = teamDraft.filter((t) => t.id !== m.id);
                                  syncLegacyAssignment("team", m.id, null);
                                  void optimisticSave("teamMembers", next, prev, `Deleted "${m.name}"`, {
                                    applyLocal: setTeamDraft,
                                    allowUndo: true,
                                  });
                                }}
                                className="px-2 py-1 rounded border border-red-300 text-red-600 font-bold cursor-pointer"
                              >
                                Del
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                    {visibleTeam.map((m, visIdx) => {
                      const realIdx = teamDraft.findIndex((x) => x.id === m.id);
                      const checked = selectedTeamIds.includes(m.id);
                      return (
                        <div
                          key={m.id}
                          className={`border-2 rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                            checked
                              ? "border-[#1246B5] bg-[#E4ECFA]/50"
                              : "border-[#091529]/15 bg-[#F4F7FC]"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setSelectedTeamIds((prev) =>
                                  e.target.checked
                                    ? [...prev, m.id]
                                    : prev.filter((id) => id !== m.id)
                                )
                              }
                              className="mt-1 shrink-0 cursor-pointer"
                            />
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border-2 border-[#091529] shrink-0 flex items-center justify-center">
                              {m.image ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={m.image}
                                  alt={m.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="font-display text-lg text-[#1246B5]">
                                  {m.name
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((s) => s[0])
                                    .join("")}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <h3 className="text-sm font-extrabold text-[#091529] truncate">
                                  {m.name}
                                </h3>
                                <button
                                  onClick={() => {
                                    const prev = teamDraft;
                                    const next = teamDraft.map((t) =>
                                      t.id === m.id ? { ...t, isLead: !t.isLead } : t
                                    );
                                    void optimisticSave(
                                      "teamMembers",
                                      next,
                                      prev,
                                      m.isLead
                                        ? `Removed lead badge: ${m.name}`
                                        : `Marked Lead: ${m.name}`,
                                      { applyLocal: setTeamDraft, allowUndo: true }
                                    );
                                  }}
                                  title={m.isLead ? "Remove Lead badge" : "Mark as Lead"}
                                  className="shrink-0 cursor-pointer"
                                >
                                  {m.isLead ? (
                                    <FaStar className="w-3.5 h-3.5 text-[#F2A900]" />
                                  ) : (
                                    <FaRegStar className="w-3.5 h-3.5 text-[#43526B]/50 hover:text-[#F2A900]" />
                                  )}
                                </button>
                              </div>
                              <p className="text-xs font-bold text-[#1246B5] truncate">{m.role}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <select
                                  value={m.generation}
                                  onChange={(e) => {
                                    const nextGen = Number(e.target.value);
                                    const prev = teamDraft;
                                    const next = teamDraft.map((t) =>
                                      t.id === m.id ? { ...t, generation: nextGen } : t
                                    );
                                    void optimisticSave(
                                      "teamMembers",
                                      next,
                                      prev,
                                      `Moved ${m.name} to Gen-${nextGen}`,
                                      { applyLocal: setTeamDraft, allowUndo: true }
                                    );
                                  }}
                                  className="text-[10px] font-bold bg-white border border-[#091529]/20 rounded px-1 py-0.5 cursor-pointer"
                                >
                                  <option value={2}>Gen-2</option>
                                  <option value={1}>Gen-1</option>
                                  <option value={0}>Gen-0</option>
                                </select>
                                <span className="text-[11px] text-[#43526B] truncate">{m.year}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              onClick={() => setEditingMember({ ...m })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#091529]/25 text-xs font-bold cursor-pointer"
                            >
                              <FaEdit className="w-3 h-3" /> Edit
                            </button>
                            <button
                              onClick={() =>
                                setPickerModal({
                                  folder: "team",
                                  onSelect: (url) => {
                                    const prev = teamDraft;
                                    const next = teamDraft.map((t) =>
                                      t.id === m.id ? { ...t, image: url } : t
                                    );
                                    setPickerModal(null);
                                    syncLegacyAssignment("team", m.id, url);
                                    void optimisticSave(
                                      "teamMembers",
                                      next,
                                      prev,
                                      `Assigned photo to ${m.name}`,
                                      { applyLocal: setTeamDraft, allowUndo: true }
                                    );
                                  },
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E4ECFA] border border-[#1246B5] text-xs font-bold text-[#1246B5] cursor-pointer"
                            >
                              <FaImage className="w-3 h-3" /> Photo
                            </button>
                            <button
                              onClick={() =>
                                void copyText(`${m.name} — ${m.role} (${m.year}, Gen-${m.generation}). ${m.bio || ""}`, "Member intro copied!")
                              }
                              title="Copy member intro"
                              className="p-1.5 rounded-lg bg-white border border-[#091529]/25 cursor-pointer"
                            >
                              <FaCopy className="w-2.5 h-2.5" />
                            </button>
                            <button
                              onClick={() =>
                                setEditingMember({
                                  ...m,
                                  id: Date.now(),
                                  name: `${m.name} (Copy)`,
                                  image: "",
                                })
                              }
                              title="Duplicate member"
                              className="p-1.5 rounded-lg bg-white border border-[#091529]/25 cursor-pointer"
                            >
                              <FaClone className="w-2.5 h-2.5" />
                            </button>
                            <button
                              disabled={visIdx <= 0}
                              onClick={() => {
                                if (teamSort !== "custom") {
                                  setTeamSort("custom");
                                  pushToast("info", "Switched team sort to Custom order.");
                                }
                                const next = moveInVisibleList(teamDraft, visibleTeam, m.id, -1);
                                if (next === teamDraft) return;
                                void optimisticSave(
                                  "teamMembers",
                                  next,
                                  teamDraft,
                                  "Reordered team",
                                  { applyLocal: setTeamDraft }
                                );
                              }}
                              title="Move up"
                              className="p-1.5 rounded-lg bg-white border border-[#091529]/25 disabled:opacity-30 cursor-pointer"
                            >
                              <FaArrowUp className="w-2.5 h-2.5" />
                            </button>
                            <button
                              disabled={visIdx >= visibleTeam.length - 1}
                              onClick={() => {
                                if (teamSort !== "custom") {
                                  setTeamSort("custom");
                                  pushToast("info", "Switched team sort to Custom order.");
                                }
                                const next = moveInVisibleList(teamDraft, visibleTeam, m.id, 1);
                                if (next === teamDraft) return;
                                void optimisticSave(
                                  "teamMembers",
                                  next,
                                  teamDraft,
                                  "Reordered team",
                                  { applyLocal: setTeamDraft }
                                );
                              }}
                              title="Move down"
                              className="p-1.5 rounded-lg bg-white border border-[#091529]/25 disabled:opacity-30 cursor-pointer"
                            >
                              <FaArrowDown className="w-2.5 h-2.5" />
                            </button>
                            <button
                              onClick={() => {
                                const prev = teamDraft;
                                const next = teamDraft.filter((t) => t.id !== m.id);
                                syncLegacyAssignment("team", m.id, null);
                                void optimisticSave("teamMembers", next, prev, `Deleted "${m.name}"`, {
                                  applyLocal: setTeamDraft,
                                  allowUndo: true,
                                });
                              }}
                              className="p-1.5 rounded-lg bg-red-50 border border-red-300 text-red-600 cursor-pointer"
                            >
                              <FaTrash className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MEDIA LIBRARY */}
          {tab === "media" && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none">
                    Media <span className="text-[#1246B5]">Library</span>
                  </h2>
                  <p className="text-xs text-[#43526B] mt-1">
                    team/: {formatBytes(teamBytes)} · events/: {formatBytes(eventsBytes)} ·{" "}
                    <span className="font-bold text-[#0E7C94]">
                      Reclaimable unused: {formatBytes(unusedMediaStats.bytes)}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-24 h-2 rounded-full bg-[#E4ECFA] overflow-hidden border border-[#091529]/20" title="Storage usage (team vs events)">
                    <div
                      className="h-full bg-[#1246B5]"
                      style={{ width: `${eventsBytes + teamBytes > 0 ? (teamBytes / (eventsBytes + teamBytes)) * 100 : 50}%` }}
                    />
                  </div>
                  {(["team", "events"] as MediaFolder[]).map((folder) => (
                    <button
                      key={folder}
                      onClick={() => {
                        setMediaFolder(folder);
                        setSelectedMediaUrls([]);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase cursor-pointer border-2 ${
                        mediaFolder === folder
                          ? "bg-[#1246B5] text-white border-[#091529]"
                          : "bg-[#E4ECFA] text-[#091529] border-transparent"
                      }`}
                    >
                      {folder}/ ({allMedia[folder].length})
                    </button>
                  ))}
                  {unusedMediaStats.count > 0 && (
                    <button
                      onClick={() => {
                        const unused = allMedia[mediaFolder].filter((i) => (usageMap.get(i.url) || []).length === 0);
                        if (!window.confirm(`Delete ${unused.length} unused files in ${mediaFolder}/?`)) return;
                        void deleteBlobOptimistic(unused, mediaFolder);
                      }}
                      className="px-3 py-1.5 rounded-full bg-red-50 border-2 border-red-300 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      Clean {unusedMediaStats.count} unused
                    </button>
                  )}
                  <button
                    onClick={() => void loadAllMedia(adminKey)}
                    className="p-2 rounded-full border-2 border-[#091529]/25 hover:bg-[#E4ECFA] cursor-pointer"
                    title="Refresh"
                  >
                    <FaSyncAlt className={`w-3.5 h-3.5 ${mediaLoading ? "animate-spin" : ""}`} />
                  </button>
                </div>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={async (e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const files = Array.from(e.dataTransfer.files).filter((f) =>
                    f.type.startsWith("image/")
                  );
                  for (const file of files) await uploadToBlob(file, mediaFolder);
                }}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition-colors ${
                  dragActive
                    ? "border-[#1246B5] bg-[#E4ECFA]"
                    : "border-[#1246B5]/40 bg-[#F4F7FC]"
                }`}
              >
                <input
                  ref={mediaFileRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    for (const f of files) await uploadToBlob(f, mediaFolder);
                    e.target.value = "";
                  }}
                />
                <FaUpload className="w-5 h-5 text-[#1246B5] mx-auto mb-2" />
                <p className="text-sm font-bold text-[#091529]">
                  Drag &amp; drop into <code>{mediaFolder}/</code> or{" "}
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => mediaFileRef.current?.click()}
                    className="text-[#1246B5] underline cursor-pointer"
                  >
                    browse files
                  </button>
                </p>
                <label className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#43526B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compressImages}
                    onChange={(e) => setCompressImages(e.target.checked)}
                  />
                  Auto-compress large photos to WebP
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[180px]">
                  <FaSearch className="w-3.5 h-3.5 text-[#43526B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={mediaSearch}
                    onChange={(e) => setMediaSearch(e.target.value)}
                    placeholder="Search filenames..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-sm"
                  />
                </div>
                <select
                  value={mediaExtFilter}
                  onChange={(e) => setMediaExtFilter(e.target.value as MediaExtFilter)}
                  className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold uppercase"
                >
                  <option value="all">All types</option>
                  <option value="jpg">JPG</option>
                  <option value="png">PNG</option>
                  <option value="webp">WebP</option>
                  <option value="gif">GIF</option>
                </select>
                <select
                  value={mediaSort}
                  onChange={(e) => setMediaSort(e.target.value as MediaSort)}
                  className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
                >
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="largest">Largest</option>
                  <option value="smallest">Smallest</option>
                  <option value="name_asc">Name A–Z</option>
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showUnusedOnly}
                    onChange={(e) => setShowUnusedOnly(e.target.checked)}
                  />
                  Unused only
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allVisibleMediaSelected}
                    onChange={(e) =>
                      setSelectedMediaUrls(
                        e.target.checked ? activeFolderMedia.map((i) => i.url) : []
                      )
                    }
                  />
                  All
                </label>
                <button
                  onClick={() => {
                    const unused = allMedia[mediaFolder]
                      .filter((i) => (usageMap.get(i.url) || []).length === 0)
                      .map((i) => i.url);
                    setSelectedMediaUrls(unused);
                    pushToast("info", `Selected ${unused.length} unused file${unused.length === 1 ? "" : "s"}`);
                  }}
                  className="text-xs font-bold text-[#1246B5] hover:underline cursor-pointer"
                >
                  Select unused
                </button>
                {hasMediaFilters && (
                  <button
                    onClick={() => {
                      setMediaSearch("");
                      setMediaExtFilter("all");
                      setShowUnusedOnly(false);
                      setMediaSort("newest");
                    }}
                    className="text-xs font-bold text-[#43526B] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {selectedMediaUrls.length > 0 && (
                <div className="bg-[#091529] text-[#F2A900] rounded-2xl px-4 py-2 flex items-center justify-between text-xs font-bold">
                  <span>{selectedMediaUrls.length} selected</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const targets = allMedia[mediaFolder].filter((i) =>
                          selectedMediaUrls.includes(i.url)
                        );
                        void deleteBlobOptimistic(targets, mediaFolder);
                      }}
                      className="px-3 py-1 rounded-lg bg-red-600 text-white cursor-pointer"
                    >
                      Delete selected
                    </button>
                    <button
                      onClick={() => setSelectedMediaUrls([])}
                      className="text-white/70 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeFolderMedia.map((item) => {
                  const usedBy = usageMap.get(item.url) || [];
                  const checked = selectedMediaUrls.includes(item.url);
                  const filename = item.pathname.split("/").pop() || item.pathname;
                  return (
                    <div
                      key={item.url}
                      className={`border-2 rounded-2xl overflow-hidden flex flex-col justify-between ${
                        checked ? "border-[#1246B5]" : "border-[#091529]/20"
                      }`}
                    >
                      <div>
                        <div className="h-44 w-full bg-[#E4ECFA] relative group">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.url}
                            alt={item.pathname}
                            className="w-full h-full object-cover"
                          />
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedMediaUrls((p) =>
                                e.target.checked
                                  ? [...p, item.url]
                                  : p.filter((u) => u !== item.url)
                              )
                            }
                            className="absolute top-2.5 right-2.5 w-4 h-4 cursor-pointer"
                          />
                          <button
                            onClick={() => setLightboxItem(item)}
                            className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-[#091529]/75 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Zoom preview"
                          >
                            <FaExpand className="w-3 h-3" />
                          </button>
                          <span
                            className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              usedBy.length > 0
                                ? "bg-[#0E7C94] text-white"
                                : "bg-[#091529]/75 text-white"
                            }`}
                          >
                            {usedBy.length > 0 ? `In use (${usedBy.length})` : "Unused"}
                          </span>
                        </div>
                        <div className="p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#091529] truncate">{filename}</p>
                            <button
                              onClick={() => void copyText(filename, "Filename copied")}
                              className="text-[10px] font-bold text-[#43526B] hover:text-[#1246B5] shrink-0 cursor-pointer"
                              title="Copy filename"
                            >
                              Name
                            </button>
                          </div>
                          <p className="text-[11px] text-[#43526B]">
                            {formatBytes(item.size)} ·{" "}
                            {new Date(item.uploadedAt).toLocaleDateString()}
                          </p>
                          {usedBy.length > 0 && (
                            <p className="text-[11px] font-semibold text-[#0E7C94] truncate mt-0.5">
                              {usedBy.join(", ")}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="px-3 pb-3 flex gap-1.5">
                        <button
                          onClick={() =>
                            setAssignModal({
                              url: item.url,
                              pathname: item.pathname,
                              targetType: mediaFolder,
                              search: "",
                            })
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-[#1246B5] text-white text-xs font-bold cursor-pointer"
                        >
                          <FaLink className="w-3 h-3" /> Assign
                        </button>
                        <button
                          onClick={() => void copyText(item.url, "URL copied")}
                          className="px-2.5 py-1.5 rounded-xl border border-[#091529]/25 cursor-pointer"
                          title="Copy URL"
                        >
                          {copiedUrl === item.url ? (
                            <FaCheck className="w-3 h-3 text-[#0E7C94]" />
                          ) : (
                            <FaCopy className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          onClick={() => void deleteBlobOptimistic([item], mediaFolder)}
                          className="px-2.5 py-1.5 rounded-xl border border-red-300 text-red-600 cursor-pointer"
                          title="Delete file"
                        >
                          <FaTrash className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ANNOUNCEMENT BANNER & MAINTENANCE */}
          {tab === "banner" && (
            <div className="space-y-5">
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-3xl uppercase text-[#091529] leading-none">
                      Announcement <span className="text-[#1246B5]">Banner</span>
                    </h2>
                    <p className="text-xs text-[#43526B] mt-1">
                      Updating the message automatically re-shows it to visitors who dismissed the old one.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {bannerExpiry && (
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                          bannerExpiry.expired
                            ? "bg-red-100 text-red-700 border border-red-300"
                            : "bg-[#E0F5F9] text-[#0E7C94] border border-[#0E7C94]/30"
                        }`}
                      >
                        {bannerExpiry.label}
                      </span>
                    )}
                    <button
                      onClick={() => void copyText(bannerDraft.text || "", "Banner text copied!")}
                      className="px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                    >
                      Copy text
                    </button>
                    <button
                      onClick={() =>
                        void optimisticSave(
                          "announcement",
                          bannerDraft,
                          site.announcement,
                          "Announcement updated!",
                          { clearDirtyTab: "banner" }
                        )
                      }
                      className="crav-sticker-sm px-5 py-2 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                    >
                      Publish Banner
                    </button>
                  </div>
                </div>

                {/* Live Preview */}
                <div className="rounded-2xl overflow-hidden border-2 border-[#091529]">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#43526B] bg-[#F4F7FC] px-3 py-1 border-b border-[#091529]/15 flex items-center justify-between">
                    <span>Live preview</span>
                    {bannerDraft.pinned && (
                      <span className="text-red-600 font-black">Pinned (No close ×)</span>
                    )}
                  </p>
                  <div
                    className={`px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-center gap-2 ${
                      (BANNER_PREVIEW_CLASSES[bannerDraft.theme] || BANNER_PREVIEW_CLASSES.amber)
                    }`}
                  >
                    <BannerPreviewIcon className="w-3.5 h-3.5 shrink-0" />
                    {bannerDraft.badge && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border border-[#091529] shrink-0 ${
                          bannerDraft.badge === "URGENT"
                            ? "bg-red-600 text-white"
                            : bannerDraft.badge === "FACULTY"
                            ? "bg-[#091529] text-[#F2A900]"
                            : "bg-white text-[#091529]"
                        }`}
                      >
                        {bannerDraft.badge === "URGENT" && (
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        )}
                        {bannerDraft.badge}
                      </span>
                    )}
                    <span>{bannerDraft.text || "Your announcement text appears here"}</span>
                    {bannerDraft.link && (
                      <span className="underline">
                        {bannerDraft.linkLabel || "Learn more"}{" "}
                        <FaArrowRight className="inline w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B] mb-1.5">
                      Quick presets
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {BANNER_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setBannerDraft({
                              ...bannerDraft,
                              enabled: true,
                              text: preset.text,
                              linkLabel: preset.linkLabel,
                              link: preset.link,
                              theme: preset.theme,
                              icon: preset.icon,
                              badge:
                                preset.label === "Deadline Tonight"
                                  ? "URGENT"
                                  : preset.label === "Results Out"
                                  ? "RESULT"
                                  : preset.label === "Event Today"
                                  ? "EVENT"
                                  : "NEW",
                            });
                            markDirty("banner");
                          }}
                          className="px-3 py-1 rounded-full bg-[#F4F7FC] border border-[#091529]/25 text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const origin = typeof window !== "undefined" ? window.location.origin : "";
                      const fullLink = bannerDraft.link
                        ? /^https?:\/\//i.test(bannerDraft.link)
                          ? bannerDraft.link
                          : `${origin}${bannerDraft.link}`
                        : "";
                      const wa = [
                        bannerDraft.badge ? `[${bannerDraft.badge}]` : "📢",
                        `*The Elite Club — AIKTC ECS*`,
                        "",
                        bannerDraft.text || "Important club announcement!",
                        bannerDraft.audience && bannerDraft.audience !== "all"
                          ? `Audience: ${bannerDraft.audience.toUpperCase()}`
                          : "",
                        fullLink ? `Link: ${fullLink}` : "",
                      ]
                        .filter(Boolean)
                        .join("\n");
                      void copyText(wa, "WhatsApp broadcast copied!");
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E0F5F9] border-2 border-[#0E7C94] text-[#0E7C94] text-xs font-extrabold cursor-pointer"
                  >
                    <FaWhatsapp className="w-3.5 h-3.5" /> Copy WhatsApp Notice
                  </button>
                </div>

                <div className="flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 text-sm font-extrabold text-[#091529] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bannerDraft.enabled}
                      onChange={(e) => {
                        setBannerDraft({ ...bannerDraft, enabled: e.target.checked });
                        markDirty("banner");
                      }}
                    />
                    Show banner live
                  </label>
                  <label className="flex items-center gap-2 text-sm font-bold text-[#091529] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={Boolean(bannerDraft.pinned)}
                      checked={!bannerDraft.pinned && bannerDraft.dismissible !== false}
                      onChange={(e) => {
                        setBannerDraft({ ...bannerDraft, dismissible: e.target.checked });
                        markDirty("banner");
                      }}
                    />
                    Allow visitors to close (×)
                  </label>
                  <label
                    className={`flex items-center gap-2 text-sm font-bold ${
                      effectiveIsOwner ? "text-[#091529] cursor-pointer" : "text-[#43526B] opacity-70 cursor-not-allowed"
                    }`}
                    title={
                      effectiveIsOwner
                        ? "Owner right: keep banner locked open for all visitors"
                        : "Only the Owner (Admin) can pin critical notices"
                    }
                  >
                    <input
                      type="checkbox"
                      disabled={!effectiveIsOwner}
                      checked={Boolean(bannerDraft.pinned)}
                      onChange={(e) => {
                        setBannerDraft({
                          ...bannerDraft,
                          pinned: e.target.checked,
                          dismissible: e.target.checked ? false : bannerDraft.dismissible,
                        });
                        markDirty("banner");
                      }}
                    />
                    Pin critical notice (Owner only)
                  </label>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold">Announcement message</label>
                    <span
                      className={`text-[10px] font-bold ${
                        bannerDraft.text.length > 110 ? "text-amber-600" : "text-[#43526B]"
                      }`}
                    >
                      {bannerDraft.text.length}/110 ideal
                    </span>
                  </div>
                  <input
                    type="text"
                    value={bannerDraft.text}
                    onChange={(e) => {
                      setBannerDraft({ ...bannerDraft, text: e.target.value });
                      markDirty("banner");
                    }}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                    placeholder="Registrations close tonight at 8 PM!"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">Button label</label>
                    <input
                      type="text"
                      value={bannerDraft.linkLabel}
                      onChange={(e) => {
                        setBannerDraft({ ...bannerDraft, linkLabel: e.target.value });
                        markDirty("banner");
                      }}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Button URL</label>
                    <input
                      type="text"
                      value={bannerDraft.link}
                      onChange={(e) => {
                        setBannerDraft({ ...bannerDraft, link: e.target.value });
                        markDirty("banner");
                      }}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Schedule start date
                    </label>
                    <input
                      type="date"
                      value={bannerDraft.startsAt || ""}
                      onChange={(e) => {
                        setBannerDraft({ ...bannerDraft, startsAt: e.target.value });
                        markDirty("banner");
                      }}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Auto-expire date
                    </label>
                    <input
                      type="date"
                      value={bannerDraft.expiresAt || ""}
                      onChange={(e) => {
                        setBannerDraft({ ...bannerDraft, expiresAt: e.target.value });
                        markDirty("banner");
                      }}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Priority Badge</label>
                    <div className="flex flex-wrap gap-1.5">
                      {(["NEW", "URGENT", "EVENT", "FACULTY", "RESULT"] as const).map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => {
                            setBannerDraft({
                              ...bannerDraft,
                              badge: bannerDraft.badge === b ? undefined : b,
                            });
                            markDirty("banner");
                          }}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black border-2 cursor-pointer ${
                            bannerDraft.badge === b
                              ? b === "URGENT"
                                ? "bg-red-600 text-white border-[#091529]"
                                : "bg-[#091529] text-[#F2A900] border-[#091529]"
                              : "bg-[#F4F7FC] text-[#091529] border-[#091529]/20"
                          }`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Target Audience</label>
                    <select
                      value={bannerDraft.audience || "all"}
                      onChange={(e) => {
                        setBannerDraft({
                          ...bannerDraft,
                          audience: e.target.value as NonNullable<AnnouncementBanner["audience"]>,
                        });
                        markDirty("banner");
                      }}
                      className="w-full px-3 py-1.5 rounded-xl border-2 border-[#091529]/25 text-xs font-bold bg-white"
                    >
                      <option value="all">Everyone (Students + Faculty)</option>
                      <option value="students">ECS Students Only</option>
                      <option value="faculty">Faculty Members Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Color theme &amp; Icon</label>
                    <div className="flex flex-wrap gap-1.5">
                      {(["amber", "blue", "teal", "dark"] as AnnouncementBanner["theme"][]).map(
                        (t) => (
                          <button
                            key={t}
                            onClick={() => {
                              setBannerDraft({ ...bannerDraft, theme: t });
                              markDirty("banner");
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold capitalize border-2 cursor-pointer ${
                              bannerDraft.theme === t
                                ? "border-[#091529] scale-105"
                                : "border-transparent opacity-80"
                            } ${BANNER_PREVIEW_CLASSES[t]}`}
                          >
                            {t}
                          </button>
                        )
                      )}
                      {(
                        [
                          "bullhorn",
                          "bolt",
                          "calendar",
                          "star",
                          "rocket",
                        ] as NonNullable<AnnouncementBanner["icon"]>[]
                      ).map((ic) => {
                        const Ic = BANNER_ICONS[ic];
                        return (
                          <button
                            key={ic}
                            onClick={() => {
                              setBannerDraft({ ...bannerDraft, icon: ic });
                              markDirty("banner");
                            }}
                            className={`p-1.5 rounded-lg border-2 cursor-pointer ${
                              (bannerDraft.icon || "bullhorn") === ic
                                ? "bg-[#1246B5] text-white border-[#091529]"
                                : "bg-[#F4F7FC] border-[#091529]/20"
                            }`}
                          >
                            <Ic className="w-3 h-3" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Broadcast History Log */}
                {Array.isArray(site.announcement.history) && site.announcement.history.length > 0 && (
                  <div className="pt-4 border-t-2 border-[#091529]/10 space-y-2">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                      Broadcast History ({site.announcement.history.length})
                    </p>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {site.announcement.history.map((h) => (
                        <div
                          key={h.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F4F7FC] border border-[#091529]/15 text-xs"
                        >
                          <div className="min-w-0 flex-1 flex items-center gap-2">
                            {h.badge && (
                              <span className="px-1.5 py-0.5 rounded bg-[#091529] text-[#F2A900] text-[9px] font-black shrink-0">
                                {h.badge}
                              </span>
                            )}
                            <span className="font-semibold text-[#091529] truncate">{h.text}</span>
                            <span className="text-[10px] text-[#43526B] shrink-0">
                              {new Date(h.publishedAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setBannerDraft({
                                  ...bannerDraft,
                                  text: h.text,
                                  badge: h.badge,
                                  link: h.link || bannerDraft.link,
                                  linkLabel: h.linkLabel || bannerDraft.linkLabel,
                                  theme: h.theme || bannerDraft.theme,
                                });
                                markDirty("banner");
                              }}
                              className="px-2 py-1 rounded-lg bg-white border border-[#091529]/20 text-[10px] font-bold hover:bg-[#E4ECFA] cursor-pointer"
                            >
                              Reload
                            </button>
                            <button
                              type="button"
                              onClick={() => void copyText(h.text, "Copied past announcement!")}
                              className="px-2 py-1 rounded-lg bg-white border border-[#091529]/20 text-[10px] font-bold hover:bg-[#E4ECFA] cursor-pointer"
                            >
                              Copy
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
                      <FaTools className="w-4 h-4 text-[#F2A900]" />
                      Maintenance Notice
                    </h3>
                    <p className="text-xs text-[#43526B]">
                      Show a top notice bar to visitors during major site updates.
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      void optimisticSave(
                        "maintenance",
                        maintenanceDraft,
                        site.maintenance,
                        "Maintenance notice saved",
                        { clearDirtyTab: "banner" }
                      )
                    }
                    className="crav-sticker-sm px-4 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-extrabold uppercase cursor-pointer"
                  >
                    Save Notice
                  </button>
                </div>
                <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={maintenanceDraft.enabled}
                    onChange={(e) => {
                      setMaintenanceDraft({ ...maintenanceDraft, enabled: e.target.checked });
                      markDirty("banner");
                    }}
                  />
                  Enable maintenance notice on public site
                </label>
                <input
                  type="text"
                  value={maintenanceDraft.message}
                  onChange={(e) => {
                    setMaintenanceDraft({ ...maintenanceDraft, message: e.target.value });
                    markDirty("banner");
                  }}
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                />
              </div>
            </div>
          )}

          {/* FAQS */}
          {tab === "faqs" && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-3xl uppercase text-[#091529]">FAQs</h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      const md = faqsDraft
                        .map((f, i) => `${i + 1}. **${f.question}**\n${f.answer}`)
                        .join("\n\n");
                      void copyText(md, "FAQs copied as Markdown!");
                    }}
                    className="px-3 py-2 rounded-full border-2 border-[#091529]/25 text-xs font-bold cursor-pointer"
                  >
                    Copy MD
                  </button>
                  <button
                    onClick={() => {
                      setFaqsDraft([...faqsDraft].sort((a, b) => (a.question || "").localeCompare(b.question || "")));
                      markDirty("faqs");
                      pushToast("info", "FAQs sorted A–Z");
                    }}
                    className="px-3 py-2 rounded-full border-2 border-[#091529]/25 text-xs font-bold cursor-pointer"
                  >
                    Sort A–Z
                  </button>
                  <button
                    onClick={() => setFaqsCollapsed((c) => !c)}
                    className="px-3 py-2 rounded-full border-2 border-[#091529]/25 text-xs font-bold cursor-pointer"
                  >
                    {faqsCollapsed ? "Expand all" : "Collapse"}
                  </button>
                  <button
                    onClick={() => {
                      setFaqsDraft([...faqsDraft, { id: Date.now(), question: "", answer: "" }]);
                      markDirty("faqs");
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> Add
                  </button>
                  <button
                    onClick={() =>
                      void optimisticSave("faqs", faqsDraft, site.faqs, "FAQs saved", {
                        clearDirtyTab: "faqs",
                      })
                    }
                    className="crav-sticker-sm px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={faqSearch}
                onChange={(e) => setFaqSearch(e.target.value)}
                placeholder="Search FAQs..."
                className="w-full px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-sm"
              />
              <div className="space-y-3">
                {filteredFaqs.map((faq, visIdx) => {
                  const idx = faqsDraft.findIndex((f) => f.id === faq.id);
                  return (
                    <div
                      key={faq.id}
                      className="border-2 border-[#091529]/15 rounded-2xl p-3.5 bg-[#F4F7FC] space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) => {
                            const n = [...faqsDraft];
                            n[idx] = { ...faq, question: e.target.value };
                            setFaqsDraft(n);
                            markDirty("faqs");
                          }}
                          placeholder="Question"
                          className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-sm font-bold"
                        />
                        <button
                          disabled={visIdx <= 0}
                          onClick={() => {
                            setFaqsDraft(moveInVisibleList(faqsDraft, filteredFaqs, faq.id, -1));
                            markDirty("faqs");
                          }}
                          className="p-2 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"
                        >
                          <FaArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          disabled={visIdx >= filteredFaqs.length - 1}
                          onClick={() => {
                            setFaqsDraft(moveInVisibleList(faqsDraft, filteredFaqs, faq.id, 1));
                            markDirty("faqs");
                          }}
                          className="p-2 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"
                        >
                          <FaArrowDown className="w-3 h-3" />
                        </button>
                        {(!faq.question.trim() || !faq.answer.trim()) && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Empty
                          </span>
                        )}
                        <button
                          onClick={() => {
                            setFaqsDraft([
                              ...faqsDraft.slice(0, idx + 1),
                              { ...faq, id: Date.now() },
                              ...faqsDraft.slice(idx + 1),
                            ]);
                            markDirty("faqs");
                          }}
                          title="Duplicate FAQ"
                          className="p-2 rounded-lg bg-white border border-[#091529]/20 cursor-pointer"
                        >
                          <FaClone className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => {
                            setFaqsDraft(faqsDraft.filter((f) => f.id !== faq.id));
                            markDirty("faqs");
                          }}
                          className="p-2 rounded-lg bg-red-50 border border-red-300 text-red-600 cursor-pointer"
                        >
                          <FaTrash className="w-3 h-3" />
                        </button>
                      </div>
                      {!faqsCollapsed && (
                        <div className="space-y-1">
                          <div className="text-right text-[10px] font-bold text-[#43526B]">
                            {(faq.answer || "").length} chars
                          </div>
                          <textarea
                            rows={2}
                            value={faq.answer}
                          onChange={(e) => {
                            const n = [...faqsDraft];
                            n[idx] = { ...faq, answer: e.target.value };
                            setFaqsDraft(n);
                            markDirty("faqs");
                          }}
                          placeholder="Answer"
                          className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-sm"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PARTNERS */}
          {tab === "partners" && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-3xl uppercase text-[#091529]">Partners</h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleExportPartnersCsv}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                  >
                    <FaFileCsv className="w-3 h-3" /> CSV
                  </button>
                  <button
                    onClick={() => {
                      setSponsorsDraft([
                        ...sponsorsDraft,
                        { id: Date.now(), name: "", tier: "Recruiter", logo: "", website: "" },
                      ]);
                      markDirty("partners");
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> Add
                  </button>
                  <button
                    onClick={() =>
                      void optimisticSave("sponsors", sponsorsDraft, site.sponsors, "Partners saved", {
                        clearDirtyTab: "partners",
                      })
                    }
                    className="crav-sticker-sm px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={partnerSearch}
                  onChange={(e) => setPartnerSearch(e.target.value)}
                  placeholder="Search partners..."
                  className="px-3 py-1 rounded-full bg-[#F4F7FC] border border-[#091529]/25 text-xs"
                />
                {(["All", ...PARTNER_TIERS] as const).map((tier) => (
                  <button
                    key={tier}
                    onClick={() => setPartnerTierFilter(tier)}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      partnerTierFilter === tier
                        ? "bg-[#091529] text-[#F2A900]"
                        : "bg-[#E4ECFA] text-[#091529]"
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {filteredPartners.map((p, visIdx) => {
                  const idx = sponsorsDraft.findIndex((s) => s.id === p.id);
                  return (
                    <div
                      key={p.id}
                      className="border-2 border-[#091529]/15 bg-[#F4F7FC] rounded-2xl p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={p.name}
                          onChange={(e) => {
                            const n = [...sponsorsDraft];
                            n[idx] = { ...p, name: e.target.value };
                            setSponsorsDraft(n);
                            markDirty("partners");
                          }}
                          placeholder="Partner name"
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-sm font-bold"
                        />
                        <select
                          value={p.tier}
                          onChange={(e) => {
                            const n = [...sponsorsDraft];
                            n[idx] = { ...p, tier: e.target.value as Sponsor["tier"] };
                            setSponsorsDraft(n);
                            markDirty("partners");
                          }}
                          className="px-2 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-xs font-bold"
                        >
                          {PARTNER_TIERS.map((tier) => (
                            <option key={tier} value={tier}>
                              {tier}
                            </option>
                          ))}
                        </select>
                        <button
                          disabled={visIdx <= 0}
                          onClick={() => {
                            setSponsorsDraft(moveInVisibleList(sponsorsDraft, filteredPartners, p.id, -1));
                            markDirty("partners");
                          }}
                          className="p-1.5 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"
                        >
                          <FaArrowUp className="w-2.5 h-2.5" />
                        </button>
                        <button
                          disabled={visIdx >= filteredPartners.length - 1}
                          onClick={() => {
                            setSponsorsDraft(moveInVisibleList(sponsorsDraft, filteredPartners, p.id, 1));
                            markDirty("partners");
                          }}
                          className="p-1.5 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"
                        >
                          <FaArrowDown className="w-2.5 h-2.5" />
                        </button>
                        {p.website && (
                          <a
                            href={p.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-white border border-[#091529]/20 text-[#1246B5]"
                            title="Open partner site"
                          >
                            <FaExternalLinkAlt className="w-2.5 h-2.5" />
                          </a>
                        )}
                        <button
                          onClick={() => {
                            setSponsorsDraft([...sponsorsDraft, { ...p, id: Date.now(), name: `${p.name} (Copy)` }]);
                            markDirty("partners");
                          }}
                          className="p-1.5 rounded-lg bg-white border border-[#091529]/20 cursor-pointer"
                          title="Duplicate partner"
                        >
                          <FaClone className="w-2.5 h-2.5" />
                        </button>
                        <button
                          onClick={() => {
                            setSponsorsDraft(sponsorsDraft.filter((s) => s.id !== p.id));
                            markDirty("partners");
                          }}
                          className="p-2 rounded-lg bg-red-50 border border-red-300 text-red-600 cursor-pointer"
                        >
                          <FaTrash className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="url"
                          value={p.logo || ""}
                          onChange={(e) => {
                            const n = [...sponsorsDraft];
                            n[idx] = { ...p, logo: e.target.value };
                            setSponsorsDraft(n);
                            markDirty("partners");
                          }}
                          placeholder="Logo URL (optional)"
                          className="px-2.5 py-1 rounded-lg bg-white border border-[#091529]/20 text-xs"
                        />
                        <input
                          type="url"
                          value={p.website || ""}
                          onChange={(e) => {
                            const n = [...sponsorsDraft];
                            n[idx] = { ...p, website: e.target.value };
                            setSponsorsDraft(n);
                            markDirty("partners");
                          }}
                          placeholder="Website URL (optional)"
                          className="px-2.5 py-1 rounded-lg bg-white border border-[#091529]/20 text-xs"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TRACKS & STACK */}
          {tab === "tracks" && (
            <div className="space-y-5">
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-3xl uppercase text-[#091529]">
                    ECS Core Tracks
                  </h2>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setFeaturesDraft([
                          ...featuresDraft,
                          { title: "New Track", description: "", icon: "bolt" },
                        ]);
                        markDirty("tracks");
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
                    >
                      <FaPlus className="w-3 h-3" /> Add Track
                    </button>
                    <button
                      onClick={() =>
                        void optimisticSave("features", featuresDraft, site.features, "Tracks saved", {
                          clearDirtyTab: "tracks",
                        })
                      }
                      className="crav-sticker-sm px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {featuresDraft.map((feat, idx) => (
                    <div
                      key={idx}
                      className="border-2 border-[#091529]/15 bg-[#F4F7FC] rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={feat.title}
                          onChange={(e) => {
                            const n = [...featuresDraft];
                            n[idx] = { ...feat, title: e.target.value };
                            setFeaturesDraft(n);
                            markDirty("tracks");
                          }}
                          className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-sm font-bold"
                        />
                        <button
                          disabled={idx === 0}
                          onClick={() => {
                            setFeaturesDraft(moveItem(featuresDraft, idx, -1));
                            markDirty("tracks");
                          }}
                          className="p-1.5 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"
                        >
                          <FaArrowUp className="w-2.5 h-2.5" />
                        </button>
                        <button
                          disabled={idx === featuresDraft.length - 1}
                          onClick={() => {
                            setFeaturesDraft(moveItem(featuresDraft, idx, 1));
                            markDirty("tracks");
                          }}
                          className="p-1.5 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"
                        >
                          <FaArrowDown className="w-2.5 h-2.5" />
                        </button>
                        <button
                          onClick={() => {
                            setFeaturesDraft(featuresDraft.filter((_, i) => i !== idx));
                            markDirty("tracks");
                          }}
                          className="p-1.5 rounded-lg bg-red-50 border border-red-300 text-red-600 cursor-pointer"
                        >
                          <FaTrash className="w-3 h-3" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={feat.description}
                        onChange={(e) => {
                          const n = [...featuresDraft];
                          n[idx] = { ...feat, description: e.target.value };
                          setFeaturesDraft(n);
                          markDirty("tracks");
                        }}
                        className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-3xl uppercase text-[#091529]">
                    Tech Stack Marquee
                  </h2>
                  <button
                    onClick={() =>
                      void optimisticSave("techStack", stackDraft, site.techStack, "Tech stack saved", {
                        clearDirtyTab: "tracks",
                      })
                    }
                    className="crav-sticker-sm px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer"
                  >
                    Save
                  </button>
                </div>
                <div className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    value={newTech}
                    onChange={(e) => setNewTech(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newTech.trim()) {
                        e.preventDefault();
                        setStackDraft([...stackDraft, newTech.trim()]);
                        setNewTech("");
                        markDirty("tracks");
                      }
                    }}
                    placeholder="Add tool (e.g. STM32)"
                    className="flex-1 px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                  />
                  <button
                    onClick={() => {
                      if (!newTech.trim()) return;
                      setStackDraft([...stackDraft, newTech.trim()]);
                      setNewTech("");
                      markDirty("tracks");
                    }}
                    className="px-4 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-extrabold uppercase text-[#43526B] mr-1">
                    Quick add:
                  </span>
                  {TECH_PRESETS.filter((p) => !stackDraft.includes(p)).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setStackDraft([...stackDraft, preset]);
                        markDirty("tracks");
                      }}
                      className="px-2.5 py-0.5 rounded-full bg-white border border-[#091529]/25 text-[11px] font-bold text-[#1246B5] hover:bg-[#E4ECFA] cursor-pointer"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {stackDraft.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4ECFA] border border-[#091529]/25 text-xs font-bold"
                    >
                      {item}
                      <button
                        onClick={() => {
                          setStackDraft(stackDraft.filter((_, i) => i !== idx));
                          markDirty("tracks");
                        }}
                        className="text-[#43526B] hover:text-red-600 cursor-pointer"
                      >
                        <FaTimes className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CLUB INFO */}
          {tab === "info" && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-3xl uppercase text-[#091529]">
                  Club Info &amp; Contact
                </h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const card = [
                        "The Elite Club · Dept. of ECS, AIKTC",
                        `📍 ${infoDraft.address}`,
                        `📞 ${infoDraft.phone}`,
                        `📧 ${infoDraft.email}`,
                        `📸 ${infoDraft.instagramHandle} (${infoDraft.instagramUrl})`,
                      ].join("\n");
                      void copyText(card, "Contact card copied!");
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                  >
                    <FaCopy className="w-3 h-3" /> Copy card
                  </button>
                  <button
                    onClick={() => void copyText(infoDraft.address || "", "Address copied for Maps!")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                  >
                    Copy Address
                  </button>
                  <button
                    onClick={() =>
                      void optimisticSave("siteInfo", infoDraft, site.siteInfo, "Club info saved", {
                        clearDirtyTab: "info",
                      })
                    }
                    className="crav-sticker-sm px-5 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Instagram handle</label>
                  <input
                    type="text"
                    value={infoDraft.instagramHandle}
                    onChange={(e) => {
                      setInfoDraft({ ...infoDraft, instagramHandle: e.target.value });
                      markDirty("info");
                    }}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Instagram URL</label>
                  <input
                    type="url"
                    value={infoDraft.instagramUrl}
                    onChange={(e) => {
                      setInfoDraft({ ...infoDraft, instagramUrl: e.target.value });
                      markDirty("info");
                    }}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Phone</label>
                  <input
                    type="text"
                    value={infoDraft.phone}
                    onChange={(e) => {
                      setInfoDraft({ ...infoDraft, phone: e.target.value });
                      markDirty("info");
                    }}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Email {infoDraft.email?.includes("@") ? <span className="text-[#0E7C94]">✓</span> : <span className="text-red-600">(!)</span>}</label>
                  <input
                    type="email"
                    value={infoDraft.email}
                    onChange={(e) => {
                      setInfoDraft({ ...infoDraft, email: e.target.value });
                      markDirty("info");
                    }}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Campus address</label>
                <input
                  type="text"
                  value={infoDraft.address}
                  onChange={(e) => {
                    setInfoDraft({ ...infoDraft, address: e.target.value });
                    markDirty("info");
                  }}
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Footer tagline</label>
                <textarea
                  rows={2}
                  value={infoDraft.tagline}
                  onChange={(e) => {
                    setInfoDraft({ ...infoDraft, tagline: e.target.value });
                    markDirty("info");
                  }}
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                />
              </div>
            </div>
          )}

          {/* SITE PAGES EDITOR */}
          {tab === "pages" && canAccessTab("pages") && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none">
                    Site <span className="text-[#1246B5]">Pages &amp; Sections</span>
                  </h2>
                  <p className="text-xs text-[#43526B] mt-1">
                    Edit homepage hero text, primary CTA button, footer copyright &amp; toggle live sections.
                  </p>
                </div>
                <button
                  disabled={effectiveReadOnly}
                  onClick={() =>
                    void optimisticSave("sitePages", pagesDraft, site.sitePages, "Site pages saved!", {
                      clearDirtyTab: "pages",
                    })
                  }
                  className="crav-sticker-sm px-5 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase disabled:opacity-50 cursor-pointer"
                >
                  Save Pages
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Hero Headline</label>
                  <input
                    type="text"
                    value={pagesDraft.heroTitle}
                    onChange={(e) => {
                      setPagesDraft({ ...pagesDraft, heroTitle: e.target.value });
                      markDirty("pages");
                    }}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Footer Copyright</label>
                  <input
                    type="text"
                    value={pagesDraft.footerCopyright}
                    onChange={(e) => {
                      setPagesDraft({ ...pagesDraft, footerCopyright: e.target.value });
                      markDirty("pages");
                    }}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Primary CTA Label</label>
                  <input
                    type="text"
                    value={pagesDraft.heroPrimaryCta}
                    onChange={(e) => {
                      setPagesDraft({ ...pagesDraft, heroPrimaryCta: e.target.value });
                      markDirty("pages");
                    }}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Primary CTA Link</label>
                  <input
                    type="text"
                    value={pagesDraft.heroPrimaryLink}
                    onChange={(e) => {
                      setPagesDraft({ ...pagesDraft, heroPrimaryLink: e.target.value });
                      markDirty("pages");
                    }}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Hero Subheadline</label>
                <textarea
                  rows={2}
                  value={pagesDraft.heroSubtitle}
                  onChange={(e) => {
                    setPagesDraft({ ...pagesDraft, heroSubtitle: e.target.value });
                    markDirty("pages");
                  }}
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                />
              </div>

              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B] mb-2">
                  Live Section Visibility Toggles
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {([
                    { key: "showEvents" as const, label: "Events Section" },
                    { key: "showTracks" as const, label: "ECS Tracks" },
                    { key: "showTeam" as const, label: "Team Roster" },
                    { key: "showFaculty" as const, label: "Faculty Page" },
                    { key: "showMedia" as const, label: "Media Page" },
                    { key: "showPartners" as const, label: "Partners" },
                    { key: "showFaqs" as const, label: "FAQs" },
                    { key: "showTechStack" as const, label: "Tech Stack Marquee" },
                  ]).map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/15 text-xs font-bold cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={pagesDraft[item.key] !== false}
                        onChange={(e) => {
                          setPagesDraft({ ...pagesDraft, [item.key]: e.target.checked });
                          markDirty("pages");
                        }}
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* FACULTY DIRECTORY */}
          {tab === "faculty" && canAccessTab("faculty") && (
            <FacultyManager
              adminKey={adminKey}
              authUser={authUser || undefined}
              faculty={facultyDraft}
              readOnly={effectiveReadOnly}
              onSave={(next, prev, label, allowUndo = true) => {
                void optimisticSave("faculty", next, prev, label, {
                  allowUndo,
                  applyLocal: (d) => setFacultyDraft(d),
                });
              }}
              onToast={(type, text) => pushToast(type, text)}
            />
          )}

          {/* MEDIA TAB SHOWCASE */}
          {tab === "showcase" && canAccessTab("showcase") && (
            <MediaShowcaseManager
              adminKey={adminKey}
              authUser={authUser || undefined}
              posts={mediaGalleryDraft}
              readOnly={effectiveReadOnly}
              onSave={(next, prev, label, allowUndo = true) => {
                void optimisticSave("mediaGallery", next, prev, label, {
                  allowUndo,
                  applyLocal: (d) => setMediaGalleryDraft(d),
                });
              }}
              onToast={(type, text) => pushToast(type, text)}
            />
          )}

          {/* ISSUED CLUB PASSES */}
          {tab === "passes" && (
            <PassesManager
              adminKey={adminKey}
              authUser={authUser}
              isOwner={Boolean(authSession?.isOwner && !previewAsUser)}
              onToast={(type, msg) => pushToast(type, msg)}
            />
          )}

          {/* ROLES & ACCESS CONTROL (OWNER ONLY) */}
          {tab === "roles" && authSession?.isOwner && !previewAsUser && (
            <>
              <RolesManager
                adminKey={adminKey}
                users={roleUsers}
              activityLog={site.activityLog}
              onUsersChange={setRoleUsers}
              onPreviewRole={(user) => {
                setPreviewAsUser(user);
                setTab("overview");
              }}
              onCopyText={(text, label) => void copyText(text, label)}
              onToast={(type, text) => pushToast(type, text)}
              />
              <AttendancePanel
                adminKey={adminKey}
                onToast={(type, msg) => pushToast(type, msg)}
              />
            </>
          )}

          {/* BACKUP */}
          {tab === "backup" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                  <h2 className="font-display text-3xl uppercase text-[#091529]">Export</h2>
                  <div className="flex flex-col gap-2.5">
                    <button
                      onClick={handleExportBackup}
                      className="crav-sticker-sm w-full py-2.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer flex items-center justify-center gap-2"
                    >
                      <FaDownload /> Download Full JSON Backup
                    </button>
                    <button
                      onClick={() => {
                        const diag = {
                          exportedAt: new Date().toISOString(),
                          cms: { events: eventsDraft, teamMembers: teamDraft, faculty: site.faculty, mediaGallery: site.mediaGallery, faqs: faqsDraft, sponsors: sponsorsDraft, features: featuresDraft, techStack: stackDraft, siteInfo: infoDraft, sitePages: site.sitePages, announcement: bannerDraft, maintenance: maintenanceDraft },
                          workspace: {
                            tasks: localStorage.getItem("elite_ws_tasks"),
                            notes: localStorage.getItem("elite_ws_notes"),
                            scratchpad,
                            pinnedEventIds,
                            budget: localStorage.getItem("elite_2027_budget"),
                            checkins: localStorage.getItem("elite_2027_checkins"),
                            agenda: localStorage.getItem("elite_2027_agenda"),
                            bookmarks: localStorage.getItem("elite_2027_bookmarks"),
                          },
                        };
                        downloadFile(`elite-full-diagnostic-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(diag, null, 2), "application/json");
                        pushToast("ok", "Full Diagnostic JSON exported!");
                      }}
                      className="w-full py-2.5 rounded-full border-2 border-[#091529] bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase cursor-pointer flex items-center justify-center gap-2"
                    >
                      <FaDatabase /> Export Full Diagnostic JSON
                    </button>
                    <button
                      onClick={handleExportTeamCsv}
                      className="w-full py-2.5 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer flex items-center justify-center gap-2"
                    >
                      <FaFileCsv /> Export Team CSV
                    </button>
                    <button
                      onClick={handleExportEventsCsv}
                      className="w-full py-2.5 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer flex items-center justify-center gap-2"
                    >
                      <FaFileCsv /> Export Events CSV
                    </button>
                    <button
                      onClick={handleExportPartnersCsv}
                      className="w-full py-2.5 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer flex items-center justify-center gap-2"
                    >
                      <FaFileCsv /> Export Partners CSV
                    </button>
                    <button
                      onClick={handleExportLogCsv}
                      className="w-full py-2.5 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer flex items-center justify-center gap-2"
                    >
                      <FaHistory /> Export Activity Log CSV
                    </button>
                  </div>
                </div>
                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                  <h2 className="font-display text-3xl uppercase text-[#091529]">Restore</h2>
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleBackupFilePick(f);
                      e.target.value = "";
                    }}
                  />
                  <button
                    onClick={() => backupInputRef.current?.click()}
                    className="crav-sticker-sm w-full py-2.5 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase cursor-pointer flex items-center justify-center gap-2"
                  >
                    <FaFileImport /> Select JSON Backup
                  </button>
                  {importPreview && (
                    <div className="rounded-2xl bg-[#E0F5F9] border-2 border-[#091529] p-4 space-y-2 text-xs">
                      <p className="font-extrabold">{importPreview.fileName}</p>
                      <p>{importPreview.summary.join(", ")}</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => void handleConfirmImport()}
                          className="px-3 py-1.5 rounded-full bg-[#1246B5] text-white font-bold cursor-pointer"
                        >
                          Restore now
                        </button>
                        <button
                          onClick={() => setImportPreview(null)}
                          className="px-3 py-1.5 rounded-full bg-white border border-[#091529]/30 font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="pt-3 border-t border-[#091529]/10">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B] mb-2">
                      Section JSON Exports
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleExportSectionJson("events", eventsDraft)}
                        className="px-3 py-1 rounded-full bg-[#E4ECFA] text-[11px] font-bold cursor-pointer"
                      >
                        Events
                      </button>
                      <button
                        onClick={() => handleExportSectionJson("teamMembers", teamDraft)}
                        className="px-3 py-1 rounded-full bg-[#E4ECFA] text-[11px] font-bold cursor-pointer"
                      >
                        Team
                      </button>
                      <button
                        onClick={() => handleExportSectionJson("faqs", faqsDraft)}
                        className="px-3 py-1 rounded-full bg-[#E4ECFA] text-[11px] font-bold cursor-pointer"
                      >
                        FAQs
                      </button>
                      <button
                        onClick={() => handleExportSectionJson("sponsors", sponsorsDraft)}
                        className="px-3 py-1 rounded-full bg-[#E4ECFA] text-[11px] font-bold cursor-pointer"
                      >
                        Partners
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#43526B] font-medium flex items-center gap-2">
                  <FaBroom className="w-4 h-4 text-[#1246B5]" />
                  <span>Clear local editor draft caches (event &amp; member drafts saved in this browser).</span>
                </div>
                <button
                  onClick={() => {
                    localStorage.removeItem("elite_draft_event");
                    localStorage.removeItem("elite_draft_member");
                    pushToast("info", "Cleared local editor draft cache.");
                  }}
                  className="px-3.5 py-1.5 rounded-full border-2 border-[#091529]/25 text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer"
                >
                  Clear local drafts
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* FLOATING UNSAVED CHANGES BAR */}
      {isCurrentTabDirty && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-[#091529] text-[#F4F7FC] border-2 border-[#F2A900] rounded-full px-5 py-2.5 shadow-[4px_4px_0px_0px_#1246B5] flex items-center gap-4 text-xs font-bold">
          <span className="text-[#F2A900]">Unsaved changes</span>
          <button
            onClick={() => discardTab(tab)}
            className="underline hover:text-white cursor-pointer"
          >
            Discard
          </button>
          <button
            onClick={() => {
              if (tab === "faqs")
                void optimisticSave("faqs", faqsDraft, site.faqs, "FAQs saved", {
                  clearDirtyTab: "faqs",
                });
              if (tab === "partners")
                void optimisticSave("sponsors", sponsorsDraft, site.sponsors, "Partners saved", {
                  clearDirtyTab: "partners",
                });
              if (tab === "tracks") {
                void optimisticSave("features", featuresDraft, site.features, "Tracks saved", {
                  clearDirtyTab: "tracks",
                });
                void optimisticSave("techStack", stackDraft, site.techStack, "Stack saved", {
                  clearDirtyTab: "tracks",
                });
              }
              if (tab === "info")
                void optimisticSave("siteInfo", infoDraft, site.siteInfo, "Club info saved", {
                  clearDirtyTab: "info",
                });
              if (tab === "pages")
                void optimisticSave("sitePages", pagesDraft, site.sitePages, "Site pages saved", {
                  clearDirtyTab: "pages",
                });
              if (tab === "banner") {
                void optimisticSave(
                  "announcement",
                  bannerDraft,
                  site.announcement,
                  "Banner updated",
                  { clearDirtyTab: "banner" }
                );
                void optimisticSave(
                  "maintenance",
                  maintenanceDraft,
                  site.maintenance,
                  "Notice saved",
                  { clearDirtyTab: "banner" }
                );
              }
            }}
            className="px-3 py-1 rounded-full bg-[#F2A900] text-[#091529] font-extrabold cursor-pointer"
          >
            Save (⌘S)
          </button>
        </div>
      )}

      {/* TOAST STACK */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border-2 border-[#091529] shadow-[4px_4px_0px_0px_#091529] text-xs font-bold ${
              t.type === "err"
                ? "bg-red-50 text-red-800"
                : t.type === "info"
                ? "bg-[#E4ECFA] text-[#091529]"
                : "bg-[#E0F5F9] text-[#091529]"
            }`}
          >
            <span className="truncate">{t.text}</span>
            <div className="flex items-center gap-2 shrink-0">
              {t.onUndo && (
                <button
                  onClick={() => {
                    t.onUndo?.();
                    setToasts((prev) => prev.filter((x) => x.id !== t.id));
                  }}
                  className="px-2 py-0.5 rounded-full bg-[#091529] text-[#F2A900] font-extrabold cursor-pointer"
                >
                  {t.undoLabel || "Undo"}
                </button>
              )}
              <button
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="opacity-60 hover:opacity-100 cursor-pointer"
              >
                <FaTimes className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* BULK PASTE MEMBERS MODAL */}
      {bulkImportOpen && (
        <div className="fixed inset-0 z-50 bg-[#091529]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0px_0px_#091529] w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl uppercase text-[#091529]">Bulk Paste Members</h3>
              <button onClick={() => setBulkImportOpen(false)} className="cursor-pointer">
                <FaTimes />
              </button>
            </div>
            <p className="text-xs text-[#43526B]">
              Paste one member per line: <code>Name, Role, Year, Gen</code>
            </p>
            <textarea
              rows={6}
              value={bulkImportText}
              onChange={(e) => setBulkImportText(e.target.value)}
              placeholder={"Aarav Patil, Technical Lead, Third Year, 2\nSara Khan, Design Head, Second Year, 2"}
              className="w-full px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/25 text-xs font-mono"
            />
            <button
              onClick={handleBulkPasteMembers}
              className="crav-sticker-sm w-full py-2.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer"
            >
              Import Members
            </button>
          </div>
        </div>
      )}

      {/* ASSIGN MODAL */}
      {assignModal && (
        <div className="fixed inset-0 z-50 bg-[#091529]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0px_0px_#091529] w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b-2 border-[#091529]/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={assignModal.url}
                  alt=""
                  className="w-10 h-10 rounded-xl object-cover border-2 border-[#091529] shrink-0"
                />
                <h3 className="font-display text-2xl uppercase text-[#091529] truncate">
                  Assign Image
                </h3>
              </div>
              <button onClick={() => setAssignModal(null)} className="cursor-pointer">
                <FaTimes />
              </button>
            </div>
            <div className="p-4 border-b border-[#091529]/10 space-y-2.5">
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    setAssignModal({ ...assignModal, targetType: "team", search: "" })
                  }
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    assignModal.targetType === "team" ? "bg-[#1246B5] text-white" : "bg-[#E4ECFA]"
                  }`}
                >
                  Team ({teamDraft.length})
                </button>
                <button
                  onClick={() =>
                    setAssignModal({ ...assignModal, targetType: "events", search: "" })
                  }
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    assignModal.targetType === "events" ? "bg-[#1246B5] text-white" : "bg-[#E4ECFA]"
                  }`}
                >
                  Events ({eventsDraft.length})
                </button>
              </div>
              <input
                type="text"
                autoFocus
                value={assignModal.search}
                onChange={(e) => setAssignModal({ ...assignModal, search: e.target.value })}
                placeholder="Search..."
                className="w-full px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/25 text-sm"
              />
            </div>
            <div className="overflow-y-auto divide-y divide-[#091529]/10 flex-1">
              {assignModal.targetType === "team"
                ? teamDraft
                    .filter(
                      (m) =>
                        !assignModal.search.trim() ||
                        m.name.toLowerCase().includes(assignModal.search.toLowerCase()) ||
                        m.role.toLowerCase().includes(assignModal.search.toLowerCase())
                    )
                    .map((m) => (
                      <button
                        key={m.id}
                        onClick={() =>
                          handleAssignFromLibrary(assignModal.url, "team", m.id, m.name)
                        }
                        className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#E4ECFA] text-left cursor-pointer"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#091529]">{m.name}</p>
                          <p className="text-xs text-[#43526B]">
                            {m.role} · Gen-{m.generation}
                          </p>
                        </div>
                        <span className="text-xs font-extrabold text-[#1246B5] flex items-center gap-1">
                          <FaUserCheck className="w-3 h-3" /> Assign
                        </span>
                      </button>
                    ))
                : eventsDraft
                    .filter(
                      (e) =>
                        !assignModal.search.trim() ||
                        e.title.toLowerCase().includes(assignModal.search.toLowerCase())
                    )
                    .map((e) => (
                      <button
                        key={e.id}
                        onClick={() =>
                          handleAssignFromLibrary(assignModal.url, "events", e.id, e.title)
                        }
                        className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#E4ECFA] text-left cursor-pointer"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#091529]">{e.title}</p>
                          <p className="text-xs text-[#43526B]">
                            {e.date} · {e.type}
                          </p>
                        </div>
                        <span className="text-xs font-extrabold text-[#1246B5]">Assign</span>
                      </button>
                    ))}
            </div>
          </div>
        </div>
      )}

      {/* PICKER MODAL */}
      {pickerModal && (
        <div className="fixed inset-0 z-50 bg-[#091529]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0px_0px_#091529] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b-2 border-[#091529]/10 flex items-center justify-between gap-2">
              <h3 className="font-display text-2xl uppercase text-[#091529]">
                Pick from Library
              </h3>
              <div className="flex items-center gap-2">
                {(["team", "events"] as MediaFolder[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setPickerModal({ ...pickerModal, folder: f })}
                    className={`px-3 py-1 rounded-full text-xs font-bold capitalize cursor-pointer ${
                      pickerModal.folder === f ? "bg-[#1246B5] text-white" : "bg-[#E4ECFA]"
                    }`}
                  >
                    {f}/
                  </button>
                ))}
                <button onClick={() => setPickerModal(null)} className="cursor-pointer">
                  <FaTimes />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-y-auto flex-1 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {allMedia[pickerModal.folder].map((item) => (
                <button
                  key={item.url}
                  onClick={() => pickerModal.onSelect(item.url)}
                  className="border-2 border-[#091529]/20 rounded-2xl overflow-hidden hover:border-[#1246B5] text-left cursor-pointer"
                >
                  <div className="h-28 w-full bg-[#E4ECFA]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt="" className="w-full h-full object-cover" />
                  </div>
                  <p className="px-2 py-1.5 text-[11px] font-bold truncate">
                    {item.pathname.split("/").pop()}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX */}
      {lightboxItem && (
        <div
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-[#091529]/85 backdrop-blur-xs flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full bg-white rounded-3xl border-2 border-[#091529] overflow-hidden cursor-default"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxItem.url}
              alt={lightboxItem.pathname}
              className="max-h-[70vh] w-full object-contain bg-[#F4F7FC]"
            />
            <div className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-[#091529]">{lightboxItem.pathname}</p>
                <p className="text-[#43526B]">{formatBytes(lightboxItem.size)}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    void copyText(
                      lightboxItem.pathname.split("/").pop() || lightboxItem.pathname,
                      "Filename copied"
                    )
                  }
                  className="px-3 py-1.5 rounded-full bg-[#F4F7FC] border border-[#091529]/25 font-bold cursor-pointer"
                >
                  Copy Name
                </button>
                <button
                  onClick={() => void copyText(lightboxItem.url, "URL copied")}
                  className="px-3 py-1.5 rounded-full bg-[#1246B5] text-white font-bold cursor-pointer"
                >
                  Copy URL
                </button>
                <button
                  onClick={() => setLightboxItem(null)}
                  className="px-3 py-1.5 rounded-full bg-[#E4ECFA] font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMMAND PALETTE (Cmd/Ctrl + K) */}
      {quickJumpOpen && (
        <div
          onClick={() => setQuickJumpOpen(false)}
          className="fixed inset-0 z-50 bg-[#091529]/50 backdrop-blur-xs flex items-start justify-center pt-20 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0px_0px_#091529] w-full max-w-lg overflow-hidden"
          >
            <div className="p-3 border-b-2 border-[#091529]/10 flex items-center gap-2">
              <FaSearch className="w-4 h-4 text-[#1246B5] ml-1" />
              <input
                type="text"
                autoFocus
                value={quickJumpQuery}
                onChange={(e) => setQuickJumpQuery(e.target.value)}
                placeholder="Jump to section, event, member, or action..."
                className="flex-1 text-sm font-medium focus:outline-none"
              />
              <button
                onClick={() => setQuickJumpOpen(false)}
                className="text-xs font-bold text-[#43526B] px-2 cursor-pointer"
              >
                Esc
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-2">
              <div>
                <p className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#43526B]">
                  Quick Actions
                </p>
                <button
                  onClick={() => {
                    setTab("events");
                    setEditingEvent({
                      id: Date.now(),
                      title: "",
                      date: "",
                      time: "10:00 AM - 01:00 PM",
                      venue: "",
                      type: "Workshop",
                      description: "",
                      registrationLink: "",
                      image: "",
                      spots: 60,
                      registered: 0,
                      isPast: false,
                      isDraft: true,
                    });
                    setQuickJumpOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold cursor-pointer"
                >
                  + Create New Event
                </button>
                <button
                  onClick={() => {
                    setTab("team");
                    setEditingMember({
                      id: Date.now(),
                      name: "",
                      role: "Core Member",
                      department: "Electronics & Computer Science Engineering",
                      year: "Third Year",
                      image: "",
                      bio: "",
                      gradient: "from-[#1246B5] to-[#2E6FF2]",
                      isLead: false,
                      generation: 2,
                    });
                    setQuickJumpOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold cursor-pointer"
                >
                  + Add Team Member
                </button>
                <button
                  onClick={() => {
                    setTab("banner");
                    setQuickJumpOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold cursor-pointer"
                >
                  Manage Announcement Banner
                </button>
                <button
                  onClick={() => {
                    handleExportBackup();
                    setQuickJumpOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold cursor-pointer"
                >
                  Download JSON Backup
                </button>
              </div>
              {qjEvents.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Events
                  </p>
                  {qjEvents.map((ev) => (
                    <button
                      key={ev.id}
                      onClick={() => {
                        setTab("events");
                        setEditingEvent({ ...ev });
                        setQuickJumpOpen(false);
                        setQuickJumpQuery("");
                      }}
                      className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold flex justify-between cursor-pointer"
                    >
                      <span className="truncate">{ev.title}</span>
                      <span className="text-[#43526B]">{ev.date}</span>
                    </button>
                  ))}
                </div>
              )}
              {qjTeam.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Team
                  </p>
                  {qjTeam.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setTab("team");
                        setEditingMember({ ...m });
                        setQuickJumpOpen(false);
                        setQuickJumpQuery("");
                      }}
                      className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold flex justify-between cursor-pointer"
                    >
                      <span className="truncate">{m.name}</span>
                      <span className="text-[#1246B5]">{m.role}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* KEYBOARD SHORTCUTS CHEAT SHEET */}
      {shortcutsOpen && (
        <div
          onClick={() => setShortcutsOpen(false)}
          className="fixed inset-0 z-50 bg-[#091529]/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0px_0px_#091529] w-full max-w-sm p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl uppercase text-[#091529]">
                Shortcuts
              </h3>
              <button onClick={() => setShortcutsOpen(false)} className="cursor-pointer">
                <FaTimes />
              </button>
            </div>
            <div className="divide-y divide-[#091529]/10 text-xs">
              {[
                { key: "⌘K / Ctrl+K", desc: "Open Command Palette" },
                { key: "⌘S / Ctrl+S", desc: "Save current form tab" },
                { key: "⌘Z / Ctrl+Z", desc: "Undo last edit or delete" },
                { key: "?", desc: "Toggle shortcuts help" },
                { key: "Esc", desc: "Close active modal" },
              ].map((item) => (
                <div key={item.key} className="py-2.5 flex items-center justify-between">
                  <span className="text-[#43526B] font-semibold">{item.desc}</span>
                  <kbd className="px-2 py-0.5 rounded bg-[#E4ECFA] border border-[#091529]/20 font-bold text-[#091529]">
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
