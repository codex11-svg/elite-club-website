"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import DialogLayer from "@/components/ui/DialogLayer";
import "./admin.css";
import { Layers, Keyboard, Moon, Sun, ExternalLink } from "lucide-react";
import RegistrationChart from "./RegistrationChart";
import SetupPanel from "./SetupPanel";
import Link from "next/link";
import { isPastEvent, registrationUrl, validEventDate } from "@/lib/eventStatus";
import { useCampusDate } from "@/lib/useCampusDate";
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
import DiscoverManager from "./DiscoverManager";
import AttendancePanel from "./AttendancePanel";
import FacultyManager from "./FacultyManager";
import PassesManager from "./PassesManager";
import MediaShowcaseManager from "./MediaShowcaseManager";

type SectionTab =
  | "overview"
  | "events"
  | "team"
  | "faculty"
  | "discover"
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



function getExpiryStatus(
  expiresAt: string | undefined,
  nowMs: number | null
): { label: string; expired: boolean } | null {
  if (!expiresAt?.trim() || nowMs === null) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(expiresAt.trim())
    ? `${expiresAt.trim()}T23:59:59.999+05:30`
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


  const [keyInput, setKeyInput] = useState("");
  const [memberNameInput, setMemberNameInput] = useState("");
  const [loginMode, setLoginMode] = useState<"member" | "owner">("member");
  const [showPwd, setShowPwd] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, selectTab] = useState<SectionTab>("overview");
  const [collapsed, setSidebarCompact] = useState(false);
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const screen = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(screen.matches);
    update();
    screen.addEventListener("change", update);
    return () => screen.removeEventListener("change", update);
  }, []);
  const sidebarCompact = desktop && collapsed;
  const [darkAdmin, setDarkAdmin] = useState(false);
  const [pinnedEventIds, setPinnedEventIds] = useState<number[]>([]);
  const [teamYearFilter, setTeamYearFilter] = useState<string>("All");
  const [partnerSearch, setPartnerSearch] = useState("");
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "error">("idle");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Local editable drafts synced from live site context
  const campusToday = useCampusDate();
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
  const signedIn = Boolean(authSession);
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
  const [mediaError, setMediaError] = useState("");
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

  // Only the HttpOnly cookie authenticates requests.
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/session", { cache: "no-store", signal: controller.signal })
      .then(async res => {
        if (!res.ok) return;
        const { session } = await res.json();
        if (!controller.signal.aborted && session) {
          setAuthSession(session);
          const saved = sessionStorage.getItem("elite_active_" + session.id);
          if (session.isOwner && saved && ["overview","events","team","faculty","discover","passes","media","showcase","banner","faqs","partners","tracks","info","pages","roles","backup"].includes(saved)) selectTab(saved as SectionTab);
        }
      }).catch(() => {});
    const id = window.setTimeout(() => {
      try {
        sessionStorage.removeItem("elite_admin_key");
        sessionStorage.removeItem("elite_admin_user");
      } catch {}
      try {

        if (localStorage.getItem("elite_admin_dark") === "1") setDarkAdmin(true);
        const pins = localStorage.getItem("elite_pinned_events");
        if (pins) setPinnedEventIds(JSON.parse(pins) as number[]);
      } catch {
        // ignore
      }
      setNowMs(Date.now());
    }, 0);
    return () => { controller.abort(); window.clearTimeout(id); };
  }, []);

  // Auto-save recovery for event & member editors
  useEffect(() => {
    if (editingEvent && editingEvent.title.trim()) {
      try {
        sessionStorage.setItem("elite_draft_event", JSON.stringify(editingEvent));
      } catch {
        // ignore
      }
    }
  }, [editingEvent]);

  useEffect(() => {
    if (editingMember && editingMember.name.trim()) {
      try {
        sessionStorage.setItem("elite_draft_member", JSON.stringify(editingMember));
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

  const editVersion = useRef<Partial<Record<SectionTab, number>>>({});
  const markDirty = (sectionTab: SectionTab) => {
    editVersion.current[sectionTab] = (editVersion.current[sectionTab] ?? 0) + 1;
    setDirtyTabs((prev) => ({ ...prev, [sectionTab]: true }));
  };

  /**
   * Serialize section writes and confirm each change before closing its editor.
   */
  const saveQueue = useRef(Promise.resolve());
  const optimisticSave = useCallback(
    async <T,>(
      section: CmsSectionKey,
      nextData: T,
      prevData: T,
      label: string,
      opts?: OptimisticSaveOptions<T>
    ): Promise<boolean> => {
      if (!signedIn) return false;
      const dates = nextData as {startsAt?:string;expiresAt?:string};
      if (section === "announcement" && dates.startsAt && dates.expiresAt && dates.startsAt > dates.expiresAt) {
        pushToast("err", "The expiry date cannot be before the start date.");
        return false;
      }
      if (previewAsUser || authSession?.readOnly) {
        pushToast("info", "Editing is disabled in preview or read-only mode.");
        return false;
      }

      const editingTab = opts?.clearDirtyTab;
      const version = editingTab && editVersion.current[editingTab];
      const previous = saveQueue.current;
      let release!: () => void;
      saveQueue.current = new Promise<void>(resolve => { release = resolve; });
      await previous;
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

      try {
        const res = await fetch("/api/content", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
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
            setAuthSession(null);
            setRoleUsers([]);
            setPreviewAsUser(null);
            setAuthError(json.error || "Session expired. Please sign in again.");
          }

          setSyncState("error");
          pushToast("err", json.error || `Failed to save ${label}.`);
          return false;
        }
        opts?.applyLocal?.(nextData);
        if (editingTab && version === editVersion.current[editingTab]) {
          setDirtyTabs(prev => ({ ...prev, [editingTab]: false }));
        }
        lastUndoRef.current = null;
        pushToast("ok", label, undoFn ? { label: "Undo", fn: undoFn } : undefined);
        if (json?.content) {
          site.applyServerContent(json.content);
        }
        setSyncState("idle");
        return true;
      } catch {

        setSyncState("error");
        pushToast("err", "Save could not be confirmed. Check your connection and retry.");
        return false;
      } finally {
        release();
      }
    },
    [signedIn, pushToast, site, previewAsUser, authSession?.readOnly]
  );

  useEffect(() => {
    optimisticSaveRef.current = optimisticSave;
  }, [optimisticSave]);


  const loadAllMedia = useCallback(
    async (session: AuthSessionInfo) => {
      setMediaLoading(true);
      try {
        async function folderItems(category: MediaFolder) {
          if (!session.isOwner && !session.allowedSections.includes("media") &&
              !session.allowedSections.includes(category === "team" ? "teamMembers" : "events")) return [];
          const files = new Map<string, BlobItem>();
          let cursor = "";
          const seen = new Set<string>();
          do {
            if (seen.has(cursor)) throw new Error("Repeated page");
            seen.add(cursor);
            const params = new URLSearchParams({category, paging:"cursor", limit:"200", cursor});
            const result = await fetch("/api/media?" + params, {cache:"no-store"});
            if (!result.ok) throw new Error(String(result.status));
            const data = await result.json();
            for (const item of data.blobs) files.set(item.url, item);
            cursor = data.cursor;
          } while (cursor);
          return [...files.values()].sort((a,b) => Date.parse(b.uploadedAt) - Date.parse(a.uploadedAt));
        }
        const [events, team] = await Promise.all([folderItems("events"), folderItems("team")]);
        setMediaError("");
        setAllMedia({events,team});
      } catch (error) {
        setMediaError(error instanceof Error && error.message === "503"
          ? "Image storage is unavailable. Check the Blob connection before uploading."
          : "Could not load the media library. Check your connection and retry.");
      } finally {
        setMediaLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetch("/api/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "authCheck" }),
    })
      .then(async (res) => {
        if (cancelled) return;
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          sessionStorage.removeItem("elite_admin_key");
          sessionStorage.removeItem("elite_admin_user");
          setAuthSession(null);
          setRoleUsers([]);
          setPreviewAsUser(null);
          setAuthError(json.error || "Session expired. Please sign in again.");
          return;
        }
        if (json.session) setAuthSession(json.session as AuthSessionInfo);
        if (Array.isArray(json.adminUsers)) setRoleUsers(json.adminUsers as PublicAdminUser[]);
        if (!cancelled && json.session) void loadAllMedia(json.session);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [signedIn, loadAllMedia]);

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

  // Two tabs each contain independent documents. Keep edits until both writes succeed.
  async function saveGroup(group: "tracks" | "banner") {
    const version = editVersion.current[group];
    const writes = group === "tracks"
      ? [["features", featuresDraft, site.features, "Tracks saved"],
         ["techStack", stackDraft, site.techStack, "Tech stack saved"]] as const
      : [["announcement", bannerDraft, site.announcement, "Announcement updated"],
         ["maintenance", maintenanceDraft, site.maintenance, "Maintenance notice saved"]] as const;
    for (const [key, draft, saved, message] of writes) {
      if (JSON.stringify(draft) === JSON.stringify(saved)) continue;
      if (!await optimisticSave<unknown>(key, draft, saved, message)) return;
    }
    if (version === editVersion.current[group]) setDirtyTabs(prev => ({ ...prev, [group]: false }));
  }

  const saveButton = useRef<HTMLButtonElement>(null);
  // Global keyboard shortcuts
  useEffect(() => {
    if (!signedIn || site.editorStatus !== "ready") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      const targetTag = (e.target as HTMLElement)?.tagName;
      const isTyping =
        targetTag === "INPUT" || targetTag === "TEXTAREA" || targetTag === "SELECT";

      if (isMod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickJumpQuery("");
        setQuickJumpOpen((prev) => !prev);
      } else if (isMod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveButton.current?.click();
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
  }, [signedIn, site.editorStatus]);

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
    for (const [url, label] of [
      ...facultyDraft.map(person => [person.image, person.name]),
      ...mediaGalleryDraft.map(post => [post.image, post.title]),
      ...sponsorsDraft.map(partner => [partner.logo, partner.name]),
    ]) {
      if (url) map.set(url,[...(map.get(url) ?? []),label]);
    }
    return map;
  }, [teamDraft, eventsDraft, facultyDraft, mediaGalleryDraft, sponsorsDraft]);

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
          ? !isPastEvent(ev, campusToday) && !ev.isDraft
          : eventFilter === "past"
          ? isPastEvent(ev, campusToday) && !ev.isDraft
          : eventFilter === "missing_poster"
          ? !ev.image?.trim()
          : !isPastEvent(ev, campusToday) && !ev.clubRegistration && !registrationUrl(ev.registrationLink));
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
  }, [campusToday, eventsDraft, eventFilter, eventTypeFilter, eventSearch, eventSort, pinnedEventIds]);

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
    if (!signedIn) return null;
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

  const deleteFiles = async (items: BlobItem[], folder: MediaFolder) => {
    if (!signedIn || items.length === 0) return;
    if (items.some(item => usageMap.has(item.url))) {
      pushToast("err","Remove image references before deleting these files.");
      return;
    }
    if (!window.confirm(`Permanently delete ${items.length} unused file(s)?`)) return;
    setSyncState("syncing");
    const removed = new Set<string>();
    for (let offset = 0; offset < items.length; offset += 4) {
      await Promise.all(items.slice(offset,offset+4).map(async item => {
        const result = await fetch("/api/media", {
          method:"DELETE", headers:{"Content-Type":"application/json"},
          body:JSON.stringify({url:item.url}),
        }).catch(() => null);
        if (result?.ok) removed.add(item.url);
      }));
    }
    setAllMedia(prev => ({...prev,[folder]:prev[folder].filter(item => !removed.has(item.url))}));
    setSelectedMediaUrls(prev => prev.filter(url => !removed.has(url)));
    const failed = items.length - removed.size;
    setSyncState(failed ? "error" : "idle");
    pushToast(failed ? "err" : "ok", failed ? `Deleted ${removed.size}. Could not confirm ${failed}. Refresh before retrying.` : `Deleted ${removed.size} file(s).`);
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
      void optimisticSave("teamMembers", next, prev, `Assigned photo to ${targetName}`, {
        applyLocal: setTeamDraft,
        allowUndo: true,
      });
    } else {
      const prev = eventsDraft;
      const next = eventsDraft.map((ev) => (ev.id === targetId ? { ...ev, image: url } : ev));
      setAssignModal(null);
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
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: cleanKey, user: cleanName }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(json.error || "Incorrect login details.");
        setSigningIn(false);
        return;
      }
      setKeyInput("");
      window.location.replace("/admin");
    } catch {
      setAuthError("Network error while signing in. Please try again.");
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      for (const key of ["elite_admin_scratchpad", "elite_draft_event", "elite_draft_member"]) {
        sessionStorage.removeItem(key);
      }
      sessionStorage.removeItem("elite_active_" + authSession?.id);
      window.location.replace("/admin");
    } catch {
      pushToast("err", "Sign out failed. Check your connection and retry.");
    }
  };

  const copyText = async (text: string, label = "Copied!") => {
    if (!text.trim()) return pushToast("err", "There is no text to copy yet.");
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
      faculty: facultyDraft,
      mediaGallery: mediaGalleryDraft,
      faqs: faqsDraft,
      sponsors: sponsorsDraft,
      features: featuresDraft,
      techStack: stackDraft,
      siteInfo: infoDraft,
      sitePages: pagesDraft,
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
      ev.isDraft ? "Draft" : isPastEvent(ev, campusToday) ? "Past" : "Upcoming",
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
    if (!importPreview || !signedIn) return;
    if (Object.values(dirtyTabs).some(Boolean) || editingEvent || editingMember) {
      pushToast("err", "Save or discard open edits before restoring a backup.");
      return;
    }
    setSyncState("syncing");
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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
    const today = campusToday;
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

  // --- SIGN-IN SCREEN ---
  if (!signedIn) {
    return (
      <div className="ac-login">
        <div className="ac-welcome">
          <Link href="/"><Layers size={28}/> Elite Club</Link>
          <div className="ac-art" aria-hidden="true">
            <svg viewBox="0 0 480 320" fill="none">
              <defs><linearGradient id="panel" x2="1" y2="1"><stop stopColor="#92bdff"/><stop offset="1" stopColor="#3554fa"/></linearGradient></defs>
              {[82,41,0].map((y,i) => <g key={i} transform={`translate(0 ${y})`}>
                <path d="M60 112 240 16 420 112V127L240 224 60 127Z" fill="#233fbd" stroke="#a4c9ff" strokeWidth="2"/>
                <path d="M60 112 240 16 420 112 240 209Z" fill={i===2?"url(#panel)":"#23377c"} stroke="#a4c9ff" strokeWidth="2"/>
                <path d="M240 209V224" stroke="#a4c9ff" strokeWidth="2"/>
              </g>)}
              <path d="M147 111 247 58 330 102 305 116 250 87 236 95 281 119 258 131 213 107 198 115 253 144 228 157Z" fill="white"/>
              <g stroke="#70edda" strokeWidth="3"><path d="M54 34V70M36 52H72M406 230V268M387 249H425"/><circle cx="407" cy="46" r="7"/><circle cx="91" cy="255" r="6"/></g>
            </svg>
          </div>
          <div><small>AIKTC · ECS</small><h2>Website admin</h2><p>Manage content, events and memberships.</p></div>
        </div>
        <div className="ac-form">
          <div className="ac-login-title">
            <span>{loginMode === "member" ? <FaUserShield/> : <FaLock/>}</span>
            <h1>Welcome back</h1>
            <p>{loginMode === "member" ? "Use your assigned team account to sign in." : "Sign in with your administrator key."}</p>
          </div>
          {/* Segmented Mode Switcher */}
          <div className="ac-modes grid grid-cols-2 gap-1.5 p-1 mb-5 rounded-2xl bg-[#E4ECFA] border-2 border-[#091529]">
            <button
              aria-pressed={loginMode === "member"} type="button"
              onClick={() => {
                if (loginMode !== "member") {setShowPwd(false);setKeyInput("");}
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
              aria-pressed={loginMode === "owner"} type="button"
              onClick={() => {
                if (loginMode !== "owner") {setShowPwd(false);setKeyInput("");}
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
                <label htmlFor="login-username" className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-1.5">
                  Member Name or Email
                </label>
                <input id="login-username"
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
              <label htmlFor="login-current-password" className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-1.5">
                {loginMode === "member" ? "Assigned Password" : "Owner Admin Password"}
              </label>
              <div className="relative">
                <input id="login-current-password"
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
                  className="absolute right-0 top-1/2 -translate-y-1/2 grid size-11 place-items-center text-[#43526B] hover:text-[#091529] cursor-pointer"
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
            <p role="alert" className="mt-4 text-xs text-red-800 bg-red-50 border-2 border-red-600 rounded-xl px-3.5 py-2.5 font-semibold">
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
              Team sign-in page ↗
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Computed Metrics
  const upcomingEventsCount = eventsDraft.filter((e) => !isPastEvent(e, campusToday) && !e.isDraft).length;
  const draftEventsCount = eventsDraft.filter((e) => e.isDraft).length;
  const pastEventsCount = eventsDraft.filter((e) => isPastEvent(e, campusToday) && !e.isDraft).length;
  const membersMissingPhoto = teamDraft.filter((m) => !m.image?.trim()).length;
  const eventsMissingPoster = eventsDraft.filter((e) => !e.image?.trim()).length;
  const eventsMissingLink = eventsDraft.filter(
    (e) => !isPastEvent(e, campusToday) && !e.clubRegistration && !registrationUrl(e.registrationLink)
  ).length;
  const totalSpots = eventsDraft.filter(event => !event.isDraft).reduce((acc, e) => acc + (e.spots ?? e.capacity ?? 0), 0);
  const totalRegistered = eventsDraft.filter(event => !event.isDraft).reduce((acc, e) => acc + (e.registered || 0), 0);
  const fillPct = totalSpots > 0 ? Math.min(100, Math.round((totalRegistered / totalSpots) * 100)) : 0;
  const eventsBytes = allMedia.events.reduce((a, b) => a + b.size, 0);
  const teamBytes = allMedia.team.reduce((a, b) => a + b.size, 0);
  const totalMediaCount = allMedia.events.length + allMedia.team.length;
  const bannerExpiry = getExpiryStatus(bannerDraft.expiresAt, nowMs);

  if (site.editorStatus !== "ready") {
    return <div className="mx-auto mt-20 max-w-md rounded-2xl border-2 border-[#091529] bg-white p-6">
      <h1 className="font-display text-3xl">Elite Admin</h1>
      {site.editorStatus === "failed" ? <>
        <p role="alert" className="my-4">Could not load your editor data. Editing is paused to protect saved drafts.</p>
        <button className="club-button primary" onClick={() => window.location.reload()}>Retry</button>
        <button className="ml-4 underline" onClick={handleSignOut}>Sign out</button>
      </> : <p role="status">Loading editor data…</p>}
    </div>;
  }

  const navItems: {
    id: SectionTab;
    label: string;
    icon: typeof FaThLarge;
    dirty?: boolean;
  }[] = [
    { id: "overview", label: "Overview", icon: FaThLarge },
    { id: "events", label: "Events", icon: FaCalendarAlt },
    { id: "team", label: "Team", icon: FaUsers },
    { id: "faculty", label: "Faculty", icon: FaChalkboardTeacher },
    { id: "discover", label: "Student hub", icon: FaLayerGroup },
    { id: "passes", label: "Passes", icon: FaIdBadge },
    { id: "media", label: "Image library", icon: FaImage },
    { id: "showcase", label: "Public gallery", icon: FaPhotoVideo },
    { id: "banner", label: "Banner", icon: FaBullhorn, dirty: dirtyTabs.banner },
    { id: "faqs", label: "FAQs", icon: FaQuestionCircle, dirty: dirtyTabs.faqs },
    { id: "partners", label: "Partners", icon: FaBuilding, dirty: dirtyTabs.partners },
    { id: "tracks", label: "Tracks", icon: FaLayerGroup, dirty: dirtyTabs.tracks },
    { id: "info", label: "Club Info", icon: FaInfoCircle, dirty: dirtyTabs.info },
    { id: "pages", label: "Site Pages", icon: FaGlobe, dirty: dirtyTabs.pages },
    { id: "roles", label: "Roles", icon: FaUserShield },
    { id: "backup", label: "Backup & setup", icon: FaDatabase },
  ];

  const effectiveIsOwner = previewAsUser ? false : authSession ? authSession.isOwner : false;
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
  const exportAllowed = effectiveIsOwner || Boolean(previewAsUser ? previewAsUser.canExport : authSession?.canExport);
  const effectiveReadOnly = Boolean(previewAsUser || authSession?.readOnly);
  const effectiveRoleLabel = previewAsUser
    ? previewAsUser.roleLabel
    : authSession?.roleLabel || "Owner";
  const effectiveUserName = previewAsUser
    ? previewAsUser.name
    : authSession?.name || "Super Admin";

  const canAccessTab = (t: SectionTab): boolean => {
    if (effectiveIsOwner) return true;
    if (t === "overview") return true;
    if (t === "roles" || t === "discover" || t === "passes" || t === "backup") return false;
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

  function setTab(next: SectionTab) {
    if (!canAccessTab(next)) {
      pushToast("info", "This section is unavailable for your role.");
      return false;
    }
    selectTab(next);
    if (!previewAsUser) {
      try {sessionStorage.setItem("elite_active_" + authSession?.id, next);} catch {}
    }
    setQuickJumpOpen(false);
    setQuickJumpQuery("");
    window.scrollTo({top: 0, behavior: "instant"});
    return true;
  }

  const canDeleteMedia = !effectiveReadOnly && (effectiveIsOwner || !!authSession?.canDelete);
  const canAssignTeam = !effectiveReadOnly && canAccessTab("team");
  const canAssignEvent = !effectiveReadOnly && canAccessTab("events");
  const visibleNavItems = navItems.filter((item) => canAccessTab(item.id));

  const destinations: {label: string; sections: SectionTab[]}[] = [
    {label:"Overview", sections:["overview"]},
    {label:"Events", sections:["events"]},
    {label:"People", sections:["team", "faculty", "passes"]},
    {label:"Student hub", sections:["discover"]},
    {label:"Media", sections:["showcase", "media"]},
    {label:"Website", sections:["pages", "banner", "faqs"]},
    {label:"Club", sections:["info", "tracks", "partners"]},
    {label:"Admin", sections:["roles", "backup"]},
  ];
  const navigation = destinations.flatMap(({label, sections}) => {
    const items = sections.flatMap(id => visibleNavItems.filter(item => item.id === id));
    if (!items.length) return [];
    const current = items.find(item => item.id === tab);
    return [{...items[0], label:items.length === 1 ? items[0].label : label,
      items, current, dirty:items.some(item => item.dirty)}];
  });
  const activeGroup = navigation.find(group => group.current);

  function startEvent() {
    if (!setTab("events")) return;
    const savedDraft = (() => {
      try {
        const raw = sessionStorage.getItem("elite_draft_event");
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
  }

  function startMember() {
    if (!setTab("team")) return;
    try {
      const draft = JSON.parse(sessionStorage.getItem("elite_draft_member") || "null");
      if (Number.isSafeInteger(draft?.id) && typeof draft.name === "string" &&
          draft.name.trim() && !teamDraft.some(member => member.id === draft.id) &&
          window.confirm("Resume your unsaved new member profile?")) {
        setEditingMember(draft);
        return;
      }
    } catch {
      // Storage may be unavailable.
    }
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
  }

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
  const matchingSections = visibleNavItems.filter(item => [item.label, destinations.find(group => group.sections.includes(item.id))?.label,
    item.id === "media" ? "uploads files" : item.id === "showcase" ? "media tab photos" :
    item.id === "backup" ? "restore setup deployment" : item.id === "banner" ? "announcement maintenance" :
    item.id === "discover" ? "projects resources opportunities achievements" : ""].join(" ").toLowerCase().includes(qjQuery));
  const qjEvents = (canAccessTab("events") ? eventsDraft : [])
    .filter((e) => !qjQuery || e.title.toLowerCase().includes(qjQuery))
    .slice(0, 5);
  const qjTeam = (canAccessTab("team") ? teamDraft : [])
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
    Boolean(teamSearch.trim()) || teamYearFilter !== "All" || teamGenFilter !== 2 || teamSort !== "custom";
  const hasMediaFilters =
    Boolean(mediaSearch.trim()) ||
    mediaExtFilter !== "all" ||
    showUnusedOnly ||
    mediaSort !== "newest";

  return (
    <div className={`ac-root ${darkAdmin ? "ac-dark" : ""} ${sidebarCompact ? "ac-small" : ""}`}>
      <div className="ac-layout">
        <aside className="ac-side">
          <div className="ac-brand">
            <Link href="/" title="Elite Club home" aria-label="Elite Club home"><Layers size={23}/></Link>
            {!sidebarCompact && <h1>Elite Club <small>Administration</small></h1>}
            <button className="ac-collapse" aria-label={sidebarCompact ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCompact ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setSidebarCompact(value => !value)}>
              {sidebarCompact ? <FaChevronRight/> : <FaChevronLeft/>}
            </button>
            <button className="ac-phone" onClick={handleSignOut}><FaSignOutAlt/> Sign out</button>
          </div>
          <select className="ac-picker" aria-label="Admin section" value={tab}
            onChange={event => setTab(event.target.value as SectionTab)}>
            {navigation.map(group => <optgroup key={group.id} label={group.label}>
              {group.items.map(item => <option key={item.id} value={item.id}>
                {item.label}{item.dirty ? " •" : ""}
              </option>)}
            </optgroup>)}
          </select>
          <nav aria-label="Admin sections">
            {navigation.map(group => {
              const Icon = group.icon;
              return <div key={group.id}>
                <button title={group.label} aria-label={group.label} aria-current={group.current ? "page" : undefined}
                  onClick={() => setTab(group.current?.id ?? group.id)}>
                  <Icon/>{!sidebarCompact && group.label}
                  {group.dirty && <i aria-label="Unsaved changes"/>}
                </button>
              </div>;
            })}
          </nav>
          <div className="ac-account">
            <span>{effectiveUserName.charAt(0).toUpperCase()}</span>
            {!sidebarCompact && <div><strong>{effectiveUserName}</strong><small>{effectiveRoleLabel}</small></div>}
            <button aria-label="Sign out" title="Sign out" onClick={handleSignOut}><FaSignOutAlt/></button>
          </div>
        </aside>
        <section className="ac-main">
          <header className="ac-top">
            <button className="ac-search" aria-label="Search sections, events, members ⌘ K" onClick={() => {setQuickJumpQuery("");setQuickJumpOpen(true);}}>
              <FaSearch/><span>Search sections, events, members</span><kbd>⌘ K</kbd>
            </button>
            <span role="status" className={"ac-sync " + syncState}>
              {syncState === "syncing" ? "Saving…" : syncState === "error" ? "Save failed" :
                Object.values(dirtyTabs).some(Boolean) ? "Unsaved changes" : "All saved"}
            </span>
            <button title="Keyboard shortcuts" aria-label="Keyboard shortcuts" onClick={() => setShortcutsOpen(true)}><Keyboard size={18}/></button>
            <button title="Toggle dark canvas" aria-label="Toggle dark canvas" aria-pressed={darkAdmin} onClick={() => {
              setDarkAdmin(!darkAdmin);
              try {localStorage.setItem("elite_admin_dark", darkAdmin ? "0" : "1");} catch {}
            }}>{darkAdmin ? <Sun size={18}/> : <Moon size={18}/>}</button>
            <details className="ac-links"><summary aria-label="View site"><ExternalLink size={15}/> <span>View site</span></summary>
              <div>{["Home","Events","Team","Faculty","Media","Contact"].map(label =>
                <a key={label} href={label === "Home" ? "/" : "/" + label.toLowerCase()} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}</div>
            </details>
          </header>
          {activeGroup && activeGroup.items.length > 1 && (
            <nav className="ac-sections" aria-label={activeGroup.label + " sections"}>
              {activeGroup.items.map(item => <button key={item.id} aria-label={item.label}
                aria-current={tab === item.id ? "page" : undefined} onClick={() => setTab(item.id)}>
                {item.label}{item.dirty && <span aria-label="Unsaved changes"> •</span>}
              </button>)}
            </nav>
          )}
          {/* PREVIEW AS ROLE BANNER */}
          {previewAsUser && (
            <div className="bg-[#F2A900] text-[#091529] border-2 border-[#091529] rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
              <span>
                Previewing as {previewAsUser.name} ({previewAsUser.roleLabel}) — read-only preview
              </span>
              <button
                onClick={() => { setPreviewAsUser(null); setTab("overview"); }}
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
                {(previewAsUser?.expiresAt ?? authSession?.expiresAt) && (
                  <span>Access expires {previewAsUser?.expiresAt ?? authSession?.expiresAt}</span>
                )}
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
          <fieldset disabled={Boolean(previewAsUser)} className="min-w-0">
          {tab === "overview" && (
            <div className="space-y-5">
              <div className="ac-heading">
                <div><h2>Overview</h2><p>{new Date(campusToday+"T12:00:00").toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</p></div>
                <div className="flex flex-wrap gap-2">

                  <button
                    hidden={!canAccessTab("events") || effectiveReadOnly}
                    onClick={startEvent}
                    className="crav-sticker-sm inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> New Event
                  </button>
                </div>
              </div>

              <div className="ac-stats">
                {[
                  { label: "Upcoming", value: upcomingEventsCount, hint: `${draftEventsCount} drafts`, go: "events" as SectionTab },
                  { label: "Past Events", value: pastEventsCount, hint: "Archived", go: "events" as SectionTab },
                  { label: "Spots Filled", value: `${fillPct}%`, hint: `${totalRegistered}/${totalSpots}`, go: "events" as SectionTab },
                  { label: "Team", value: teamDraft.length, hint: `${teamDraft.filter((m) => m.isLead).length} leads`, go: "team" as SectionTab },
                  { label: "Media", value: mediaError ? "—" : totalMediaCount, hint: mediaError ? "Unavailable" : formatBytes(eventsBytes + teamBytes), go: "media" as SectionTab },
                  { label: "Banner", value: bannerDraft.enabled ? "LIVE" : "OFF", hint: maintenanceDraft.enabled ? "Maint ON" : "Site open", go: "banner" as SectionTab },
                ].filter(card => canAccessTab(card.go)).map((card) => (
                  <button
                    key={card.label}
                    onClick={() => {
                      if (card.go === "events") {
                        setEventSearch("");
                        setEventTypeFilter("All");
                        setEventFilter(card.label === "Upcoming" ? "upcoming" : card.label === "Past Events" ? "past" : "all");
                      }
                      if (card.go === "team") {
                        setTeamGenFilter("all");
                        setTeamYearFilter("All");
                        setTeamSearch("");
                      }
                      setTab(card.go);
                    }}
                    className="text-left bg-white border-2 border-[#091529] rounded-2xl shadow-[4px_4px_0px_0px_#091529] p-4 hover:-translate-y-0.5 transition-transform cursor-pointer"
                  >
                    <span className="ac-stat-icon">{card.go === "team" ? <FaUsers/> : card.go === "media" ? <FaImage/> : card.go === "banner" ? <FaBullhorn/> : card.label === "Spots Filled" ? <FaIdBadge/> : card.label === "Upcoming" ? <FaCalendarAlt/> : <FaHistory/>}</span>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#43526B]">{card.label}</p>
                    <p className="font-display text-3xl text-[#091529] leading-none mt-1">{card.value}</p>
                    <p className="text-[11px] text-[#1246B5] font-bold mt-1">{card.hint}</p>
                  </button>
                ))}
              </div>

              <div className="ac-insights">
                {canAccessTab("events") && <RegistrationChart events={eventsDraft} today={campusToday} open={event => {
                  setTab("events"); setEventFilter("all"); setEventTypeFilter("All"); setEventSearch(event.title);
                }}/>}
                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
                      <FaExclamationTriangle className="w-4 h-4 text-[#F2A900]" />
                      Needs attention
                    </h3>

                  </div>
                  <div className="space-y-2">
                    <button hidden={!canAccessTab("team")}
                      onClick={() => {
                        setTeamSearch("");
                        setTeamYearFilter("All");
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
                    <button hidden={!canAccessTab("events")}
                      onClick={() => {
                        setEventSearch("");
                        setEventTypeFilter("All");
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
                    <button hidden={!canAccessTab("events")}
                      onClick={() => {
                        setEventSearch("");
                        setEventTypeFilter("All");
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
                    <button hidden={!canAccessTab("media")}
                      onClick={() => {
                        setMediaSearch("");
                        setMediaExtFilter("all");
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

              </div>
              <div className="ac-insights">
                {effectiveIsOwner && <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
                      <FaHistory className="w-4 h-4 text-[#1246B5]" />
                      Recent activity
                    </h3>
                    <div className="flex items-center gap-2">
                      {site.activityLog.length > 0 && (
                        <>
                          <button
                            hidden={!exportAllowed} onClick={handleExportLogCsv}
                            className="text-[11px] font-bold text-[#1246B5] hover:underline cursor-pointer"
                          >
                            CSV
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    aria-label="Filter activity history" placeholder="Filter history…"
                    className="w-full px-3 py-1.5 rounded-xl bg-[#F4F7FC] border border-[#091529]/25 text-xs"
                  />
                  {filteredLog.length === 0 ? (
                    <p className="text-xs text-[#43526B] py-4">{logSearch ? "No matching activity." : "Saved updates will appear here."}</p>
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
                </div>}
            </div>
            </div>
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
                    {upcomingEventsCount} upcoming · {draftEventsCount} drafts · {pastEventsCount} past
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
                    hidden={!exportAllowed} onClick={handleExportEventsCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold text-[#091529] hover:bg-[#E4ECFA] cursor-pointer"
                  >
                    <FaFileCsv className="w-3 h-3" /> CSV
                  </button>
                  <button
                    onClick={startEvent}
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
                        sessionStorage.removeItem("elite_draft_event");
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
                      <input aria-label="Title *"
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
                      <select aria-label="Type"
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
                      <input aria-label="Date *"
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
                      <input aria-label="Time"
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
                      <input aria-label="Venue"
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
                        <input aria-label="Spots"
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
                        <input aria-label="Registered"
                          type="number"
                          disabled={editingEvent.clubRegistration}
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
                    <label className="flex gap-2 items-center my-2 text-sm font-bold">
                      <input type="checkbox" checked={!!editingEvent.clubRegistration}
                        onChange={e => setEditingEvent({ ...editingEvent, spots: editingEvent.spots ?? editingEvent.capacity ?? 60, clubRegistration: e.target.checked })} />
                      Club registration with QR attendance
                    </label>
                    <input
                      type="url"
                      disabled={editingEvent.clubRegistration}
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
                    <textarea aria-label="Event description"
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
                      disabled={syncState === "syncing" || !editingEvent.title.trim() || !editingEvent.date}
                      onClick={() => {
                        const link = editingEvent.registrationLink?.trim();
                        if (editingEvent.clubRegistration && !(Number.isInteger(editingEvent.spots) && Number(editingEvent.spots) > 0)) {
                          pushToast("err", "Enter a positive number of spots for club registration.");
                          return;
                        }
                        if (!editingEvent.clubRegistration && link && link !== "#" && !registrationUrl(link)) {
                          pushToast("err", "Enter a valid HTTP or HTTPS registration link, or leave it blank.");
                          return;
                        }
                        const prev = eventsDraft;
                        const exists = eventsDraft.some((e) => e.id === editingEvent.id);
                        const next = exists
                          ? eventsDraft.map((e) => (e.id === editingEvent.id ? editingEvent : e))
                          : [editingEvent, ...eventsDraft];
                        const target = editingEvent;
                        void optimisticSave(
                          "events",
                          next,
                          prev,
                          `${exists ? "Updated" : "Added"} event: ${target.title}`,
                          { applyLocal: setEventsDraft, allowUndo: true }
                        ).then(saved => {
                          if (!saved) return;
                          setEditingEvent(current => current === target ? null : current);
                          if (sessionStorage.getItem("elite_draft_event") === JSON.stringify(target)) sessionStorage.removeItem("elite_draft_event");
                        });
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
                        if (eventsDraft.some(e => selectedEventIds.includes(e.id) && (!validEventDate(e.date) || e.date < campusToday))) {
                          pushToast("err", "Set a current or future date for each selected event first.");
                          return;
                        }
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
                    <select aria-label="Change selected event types"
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
                    <select aria-label="Sort events"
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
                    <div className="flex flex-wrap gap-1">
                      {(["all", "upcoming", "past", "draft", "missing_poster", "missing_link"] as const).map((f) => (
                        <button
                          key={f}
                          aria-pressed={eventFilter === f} onClick={() => setEventFilter(f)}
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
                              <input aria-label={`Select ${ev.title}`}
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
                                    : isPastEvent(ev, campusToday)
                                    ? "bg-[#E4ECFA] text-[#43526B]"
                                    : "bg-[#1246B5] text-white"
                                }`}
                              >
                                {ev.isDraft ? "Draft" : isPastEvent(ev, campusToday) ? "Past" : "Live"}
                              </span>
                            </td>
                            <td className="p-3 font-bold">
                              {ev.registered}/{ev.spots ?? ev.capacity ?? 60}
                            </td>
                            <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                              {(ev.clubRegistration || registrationUrl(ev.registrationLink)) && (
                                <a
                                  href={ev.clubRegistration ? "/join?dashboard=1#build-my-pass" : registrationUrl(ev.registrationLink) || undefined}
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
                                onClick={() => { setEditingEvent({ ...ev }); window.scrollTo({top:0}); }}
                                className="px-2 py-1 rounded border border-[#091529]/25 font-bold cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = eventsDraft.filter((e) => e.id !== ev.id);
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
                          <input aria-label={`Select ${ev.title}`}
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
                                  <input aria-label="Event title"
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
                                <h3><button type="button"
                                  onClick={() => {
                                    setInlineEditEventId(ev.id);
                                    setInlineEventTitle(ev.title);
                                  }}
                                  title="Quick rename" aria-label={`Quick rename ${ev.title}`}
                                  className="text-left text-sm font-extrabold text-[#091529] hover:underline"
                                >
                                  {ev.title}
                                </button></h3>
                              )}
                              <span
                                className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-[#091529] ${
                                  ev.isDraft
                                    ? "bg-[#F2A900] text-[#091529]"
                                    : isPastEvent(ev, campusToday)
                                    ? "bg-[#E4ECFA] text-[#43526B]"
                                    : "bg-[#1246B5] text-white"
                                }`}
                              >
                                {ev.isDraft ? "Draft" : isPastEvent(ev, campusToday) ? "Past" : "Upcoming"}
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
                                {isPastEvent(ev, campusToday) ? "CLOSED" : pct >= 100 ? "FULL" : pct < 30 && !ev.isPast ? "LOW" : "OPEN"}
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
                                <button hidden={ev.clubRegistration || effectiveReadOnly}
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
                                <button hidden={ev.clubRegistration || effectiveReadOnly}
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
                              <button hidden={ev.clubRegistration || effectiveReadOnly}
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
                              <button hidden={ev.clubRegistration || effectiveReadOnly}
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
                              {(ev.clubRegistration || registrationUrl(ev.registrationLink)) && (
                                <a
                                  href={ev.clubRegistration ? "/join?dashboard=1#build-my-pass" : registrationUrl(ev.registrationLink) || undefined}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1246B5] hover:underline"
                                >
                                  Form <FaExternalLinkAlt className="w-2.5 h-2.5" />
                                </a>
                              )}
                            </div>

                            <div className="ac-actions flex flex-wrap gap-1.5 mt-2.5">
                              <button
                                onClick={() => { setEditingEvent({ ...ev }); window.scrollTo({top:0}); }}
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
                                  if (ev.date < campusToday || !validEventDate(ev.date)) {
                                    setEditingEvent({...ev,isPast:false});
                                    window.scrollTo({top:0});
                                    pushToast("info","Choose a new date and save to make this event upcoming.");
                                    return;
                                  }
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
                                {ev.date < campusToday ? "Reschedule" : ev.isPast ? "Set Upcoming" : "Set Past"}
                              </button>
                              <details className="ac-more">
                              <summary aria-label={`More actions for ${ev.title }`}>More</summary>
                              <div>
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
                                <FaClone className="w-3 h-3" /> Duplicate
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
                                <FaArrowUp className="w-2.5 h-2.5" /> Move up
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
                                <FaArrowDown className="w-2.5 h-2.5" /> Move down
                              </button>
                              <button
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = eventsDraft.filter((e) => e.id !== ev.id);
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
                            </details>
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
                    {teamDraft.length} members · {teamDraft.filter(member => member.isLead).length} leads
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setBulkImportOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                  >
                    <FaPaste className="w-3 h-3" /> Import roster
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
                    <FaUserGraduate className="w-3 h-3" /> Advance generation
                  </button>
                  <button
                    hidden={!exportAllowed} onClick={handleExportTeamCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer"
                  >
                    <FaFileCsv className="w-3 h-3" /> CSV
                  </button>
                  <button
                    onClick={startMember}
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
                        sessionStorage.removeItem("elite_draft_member");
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
                      <input aria-label="Member name"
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
                      <input aria-label="Role"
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
                      <select aria-label="Generation"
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
                      <input aria-label="Year"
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
                    <textarea aria-label="Biography"
                      rows={2}
                      value={editingMember.bio}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, bio: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                    />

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
                    disabled={syncState === "syncing" || !editingMember.name.trim()}
                    onClick={() => {
                      const prev = teamDraft;
                      const exists = teamDraft.some((m) => m.id === editingMember.id);
                      const next = exists
                        ? teamDraft.map((m) => (m.id === editingMember.id ? editingMember : m))
                        : [editingMember, ...teamDraft];
                      const target = editingMember;
                      void optimisticSave(
                        "teamMembers",
                        next,
                        prev,
                        `${exists ? "Updated" : "Added"} ${target.name}`,
                        { applyLocal: setTeamDraft, allowUndo: true }
                      ).then(saved => {
                          if (!saved) return;
                          setEditingMember(current => current === target ? null : current);
                          if (sessionStorage.getItem("elite_draft_member") === JSON.stringify(target)) sessionStorage.removeItem("elite_draft_member");
                        });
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
                    <button hidden={!exportAllowed}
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
                    <select aria-label="Filter by year"
                      value={teamYearFilter}
                      onChange={(e) => setTeamYearFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
                    >
                      <option value="All">All years</option>
                      {Array.from(new Set(teamDraft.map((m) => m.year).filter(Boolean))).map((yr) => (
                        <option key={yr} value={yr}>{yr}</option>
                      ))}
                    </select>
                    <select aria-label="Sort team"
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
                      <button aria-label="Team card view"
                        onClick={() => setTeamView("cards")}
                        className={`p-1.5 cursor-pointer ${
                          teamView === "cards" ? "bg-[#1246B5] text-white" : "bg-white"
                        }`}
                      >
                        <FaTh className="w-3.5 h-3.5" />
                      </button>
                      <button aria-label="Team table view"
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
                          setTeamYearFilter("All");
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
                              <input aria-label={`Select ${m.name}`}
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
                                onClick={() => { setEditingMember({ ...m }); window.scrollTo({top:0}); }}
                                className="px-2 py-1 rounded border border-[#091529]/25 font-bold cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => {
                                  const prev = teamDraft;
                                  const next = teamDraft.filter((t) => t.id !== m.id);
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
                            <input aria-label={`Select ${m.name}`}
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
                                <select aria-label={`Generation for ${m.name}`}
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
                          <div className="ac-actions flex flex-wrap gap-1.5">
                            <button
                              onClick={() => { setEditingMember({ ...m }); window.scrollTo({top:0}); }}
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
                            <details className="ac-more">
                              <summary aria-label={`More actions for ${m.name }`}>More</summary>
                              <div>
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
                              <FaArrowUp className="w-2.5 h-2.5" /> Move up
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
                              <FaArrowDown className="w-2.5 h-2.5" /> Move down
                            </button>
                            <button aria-label={`Delete ${m.name}`}
                              onClick={() => {
                                const prev = teamDraft;
                                const next = teamDraft.filter((t) => t.id !== m.id);
                                void optimisticSave("teamMembers", next, prev, `Deleted "${m.name}"`, {
                                  applyLocal: setTeamDraft,
                                  allowUndo: true,
                                });
                              }}
                              className="p-1.5 rounded-lg bg-red-50 border border-red-300 text-red-600 cursor-pointer"
                            >
                              <FaTrash className="w-3 h-3" /> Delete
                            </button>
                              </div>
                            </details>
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
              {mediaError && <p role="alert" className="rounded-xl bg-amber-100 p-3 text-sm font-bold">{mediaError}</p>}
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
                  {canDeleteMedia && unusedMediaStats.count > 0 && (
                    <button
                      onClick={() => {
                        const unused = allMedia[mediaFolder].filter((i) => (usageMap.get(i.url) || []).length === 0);
                        void deleteFiles(unused, mediaFolder);
                      }}
                      className="px-3 py-1.5 rounded-full bg-red-50 border-2 border-red-300 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      Clean {unusedMediaStats.count} unused
                    </button>
                  )}
                  <button
                    onClick={() => authSession && void loadAllMedia(authSession)}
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
                <select aria-label="Filter by file type"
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
                <select aria-label="Sort media"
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
                    <button hidden={!canDeleteMedia}
                      onClick={() => {
                        const targets = allMedia[mediaFolder].filter((i) =>
                          selectedMediaUrls.includes(i.url)
                        );
                        void deleteFiles(targets, mediaFolder);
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
                          <input aria-label={`Select ${item.pathname}`}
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
                        <button hidden={!canAssignTeam && !canAssignEvent}
                          onClick={() =>
                            setAssignModal({
                              url: item.url,
                              pathname: item.pathname,
                              targetType: !canAssignTeam ? "events" : !canAssignEvent ? "team" : mediaFolder,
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
                        <button hidden={!canDeleteMedia}
                          onClick={() => void deleteFiles([item], mediaFolder)}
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
                      onClick={() =>
                        void optimisticSave(
                          "announcement",
                          bannerDraft,
                          site.announcement,
                          "Announcement updated!",
                          { clearDirtyTab: JSON.stringify(maintenanceDraft) === JSON.stringify(site.maintenance) ? "banner" : undefined }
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
                    <input aria-label="Link label"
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
                    <input aria-label="Link URL"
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
                    <input aria-label="Starts at"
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
                    <input aria-label="Expires at"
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
                    <label className="block text-xs font-bold mb-1.5">Audience label · visible to everyone</label>
                    <select aria-label="Audience"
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
                      <option value="students">For ECS students</option>
                      <option value="faculty">For faculty members</option>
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
                                : "border-transparent"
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
                          <button aria-label={`Use ${ic} icon`}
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
                        { clearDirtyTab: JSON.stringify(bannerDraft) === JSON.stringify(site.announcement) ? "banner" : undefined }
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
                <input aria-label="Maintenance message"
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
                        <button aria-label={`Move up ${faq.question}`}
                          disabled={visIdx <= 0}
                          onClick={() => {
                            setFaqsDraft(moveInVisibleList(faqsDraft, filteredFaqs, faq.id, -1));
                            markDirty("faqs");
                          }}
                          className="p-2 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"
                        >
                          <FaArrowUp className="w-3 h-3" />
                        </button>
                        <button aria-label={`Move down ${faq.question}`}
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
                        <button aria-label={`Delete ${faq.question}`}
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
                        <select aria-label={`Tier for ${p.name}`}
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
                        <button aria-label={`Move up ${p.name}`}
                          disabled={visIdx <= 0}
                          onClick={() => {
                            setSponsorsDraft(moveInVisibleList(sponsorsDraft, filteredPartners, p.id, -1));
                            markDirty("partners");
                          }}
                          className="p-1.5 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"
                        >
                          <FaArrowUp className="w-2.5 h-2.5" />
                        </button>
                        <button aria-label={`Move down ${p.name}`}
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
                        <button aria-label={`Delete ${p.name}`}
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
                          clearDirtyTab: JSON.stringify(stackDraft) === JSON.stringify(site.techStack) ? "tracks" : undefined,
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
                        <input aria-label="Track name"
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
                        <button aria-label={`Move up ${feat.title}`}
                          disabled={idx === 0}
                          onClick={() => {
                            setFeaturesDraft(moveItem(featuresDraft, idx, -1));
                            markDirty("tracks");
                          }}
                          className="p-1.5 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"
                        >
                          <FaArrowUp className="w-2.5 h-2.5" />
                        </button>
                        <button aria-label={`Move down ${feat.title}`}
                          disabled={idx === featuresDraft.length - 1}
                          onClick={() => {
                            setFeaturesDraft(moveItem(featuresDraft, idx, 1));
                            markDirty("tracks");
                          }}
                          className="p-1.5 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"
                        >
                          <FaArrowDown className="w-2.5 h-2.5" />
                        </button>
                        <button aria-label={`Delete ${feat.title}`}
                          onClick={() => {
                            setFeaturesDraft(featuresDraft.filter((_, i) => i !== idx));
                            markDirty("tracks");
                          }}
                          className="p-1.5 rounded-lg bg-red-50 border border-red-300 text-red-600 cursor-pointer"
                        >
                          <FaTrash className="w-3 h-3" />
                        </button>
                      </div>
                      <textarea aria-label="Track description"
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
                        clearDirtyTab: JSON.stringify(featuresDraft) === JSON.stringify(site.features) ? "tracks" : undefined,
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
                      <button aria-label={`Remove ${item}`}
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
                  <input aria-label="Instagram handle"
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
                  <input aria-label="Instagram URL"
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
                  <input aria-label="Phone"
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
                  <input aria-label="Email"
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
                <input aria-label="Campus address"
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
                <textarea aria-label="Footer tagline"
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
                  <input aria-label="Hero Headline"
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
                  <input aria-label="Footer Copyright"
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
                  <input aria-label="Primary CTA Label"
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
                  <input aria-label="Primary CTA Link"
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
                <textarea aria-label="Hero Subheadline"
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
              faculty={facultyDraft}
              readOnly={effectiveReadOnly}
              onSave={(next, prev, label, allowUndo = true) => {
                return optimisticSave("faculty", next, prev, label, {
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
              posts={mediaGalleryDraft}
              readOnly={effectiveReadOnly}
              onSave={(next, prev, label, allowUndo = true) => {
                return optimisticSave("mediaGallery", next, prev, label, {
                  allowUndo,
                  applyLocal: (d) => setMediaGalleryDraft(d),
                });
              }}
              onToast={(type, text) => pushToast(type, text)}
            />
          )}

          {tab === "discover" && effectiveIsOwner && <DiscoverManager />}

          {/* ISSUED CLUB PASSES */}
          {tab === "passes" && effectiveIsOwner && (
            <PassesManager
              isOwner={Boolean(authSession?.isOwner && !previewAsUser)}
              onToast={pushToast}
            />
          )}

          {/* ROLES & ACCESS CONTROL (OWNER ONLY) */}
          {tab === "roles" && authSession?.isOwner && !previewAsUser && (
            <>
              <RolesManager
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
                onToast={pushToast}
              />
            </>
          )}

          {/* BACKUP */}
          {tab === "backup" && (
            <div className="space-y-5">
              {effectiveIsOwner && <SetupPanel />}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                  <h2 className="font-display text-3xl uppercase text-[#091529]">Export</h2>
                  <div className="flex flex-col gap-2.5">
                    <button
                      onClick={handleExportBackup}
                      className="crav-sticker-sm w-full py-2.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer flex items-center justify-center gap-2"
                    >
                      <FaDownload /> Download site content JSON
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

                </div>
              </div>
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#43526B] font-medium flex items-center gap-2">
                  <FaBroom className="w-4 h-4 text-[#1246B5]" />
                  <span>Clear local editor draft caches (event &amp; member drafts saved in this browser).</span>
                </div>
                <button
                  onClick={() => {
                    sessionStorage.removeItem("elite_draft_event");
                    sessionStorage.removeItem("elite_draft_member");
                    pushToast("info", "Cleared local editor draft cache.");
                  }}
                  className="px-3.5 py-1.5 rounded-full border-2 border-[#091529]/25 text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer"
                >
                  Clear local drafts
                </button>
              </div>
            </div>
          )}
          </fieldset>
        </section>
      </div>

      {/* FLOATING UNSAVED CHANGES BAR */}
      {isCurrentTabDirty && !effectiveReadOnly && (
        <div className="fixed w-[min(94vw,25rem)] justify-between bottom-5 left-1/2 -translate-x-1/2 z-40 bg-[#091529] text-[#F4F7FC] border-2 border-[#F2A900] rounded-full px-5 py-2.5 shadow-[4px_4px_0px_0px_#1246B5] flex items-center gap-4 text-xs font-bold">
          <span className="text-[#F2A900]">Unsaved changes</span>
          <button
            onClick={() => discardTab(tab)}
            className="underline hover:text-white cursor-pointer"
          >
            Discard
          </button>
          <button ref={saveButton} disabled={syncState === "syncing"}
            onClick={() => {
              if (tab === "faqs")
                void optimisticSave("faqs", faqsDraft, site.faqs, "FAQs saved", {
                  clearDirtyTab: "faqs",
                });
              if (tab === "partners")
                void optimisticSave("sponsors", sponsorsDraft, site.sponsors, "Partners saved", {
                  clearDirtyTab: "partners",
                });
              if (tab === "tracks") void saveGroup("tracks");
              if (tab === "info")
                void optimisticSave("siteInfo", infoDraft, site.siteInfo, "Club info saved", {
                  clearDirtyTab: "info",
                });
              if (tab === "pages")
                void optimisticSave("sitePages", pagesDraft, site.sitePages, "Site pages saved", {
                  clearDirtyTab: "pages",
                });
              if (tab === "banner") void saveGroup("banner");
            }}
            className="px-3 py-1 rounded-full bg-[#F2A900] text-[#091529] font-extrabold cursor-pointer"
          >
            Save (⌘S)
          </button>
        </div>
      )}

      {/* TOAST STACK */}
      <div aria-live="polite" className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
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
                aria-label="Dismiss notification" className="opacity-60 hover:opacity-100 cursor-pointer"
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
                <button hidden={!canAssignTeam}
                  onClick={() =>
                    setAssignModal({ ...assignModal, targetType: "team", search: "" })
                  }
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    assignModal.targetType === "team" ? "bg-[#1246B5] text-white" : "bg-[#E4ECFA]"
                  }`}
                >
                  Team ({teamDraft.length})
                </button>
                <button hidden={!canAssignEvent}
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
        <DialogLayer label="Quick jump"
          close={() => setQuickJumpOpen(false)}
          className="fixed inset-0 z-50 bg-[#091529]/50 backdrop-blur-xs flex justify-center p-4"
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
                aria-label="Search admin sections, events and members"
                onKeyDown={event => {
                  if (event.key === "Enter" && matchingSections.length === 1) setTab(matchingSections[0].id);
                }}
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
            <div className="max-h-[min(60dvh,28rem)] overflow-y-auto p-2 space-y-2">
              {matchingSections.length > 0 && <div className="grid grid-cols-2 gap-1">
                {matchingSections.map(item => <button key={item.id} onClick={() => setTab(item.id)}
                  className="text-left p-2 text-sm font-semibold rounded-lg hover:bg-[#E4ECFA]">{item.label}</button>)}
              </div>}
              {qjQuery && !matchingSections.length && !qjEvents.length && !qjTeam.length &&
                <p role="status" className="text-sm p-3">No matching section, event or member.</p>}
              {!qjQuery && <div>
                <p className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#43526B]">
                  Quick Actions
                </p>
                {canAccessTab("events") && !effectiveReadOnly && <button
                  onClick={startEvent}
                  className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold cursor-pointer"
                >
                  + Create New Event
                </button>}
                {canAccessTab("team") && !effectiveReadOnly && <button
                  onClick={startMember}
                  className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold cursor-pointer"
                >
                  + Add Team Member
                </button>}
              </div>}
              {qjQuery && qjEvents.length > 0 && (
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
              {qjQuery && qjTeam.length > 0 && (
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
        </DialogLayer>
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
    </div>
  );
}
