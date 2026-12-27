"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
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
} from "react-icons/fa";
import type { Event, TeamMember, FAQ, Sponsor } from "@/types";
import {
  useSiteContent,
  type FeatureItem,
  type SiteInfo,
  type AnnouncementBanner,
  type MaintenanceConfig,
} from "@/lib/SiteContentContext";

type SectionTab =
  | "overview"
  | "events"
  | "team"
  | "media"
  | "banner"
  | "faqs"
  | "partners"
  | "tracks"
  | "info"
  | "backup";

type MediaFolder = "events" | "team";
type EventSort = "custom" | "date_desc" | "date_asc" | "registered_desc" | "title_asc";
type TeamSort = "custom" | "name_asc" | "role_asc" | "gen_desc";
type MediaSort = "newest" | "oldest" | "largest" | "smallest" | "name_asc";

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

const EVENT_TYPES = ["Workshop", "Hackathon", "Bootcamp", "Seminar", "Competition"];
const PARTNER_TIERS: Sponsor["tier"][] = [
  "Placement Partner",
  "Recruiter",
  "Training Partner",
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
  const datePart = /^\d{8}$/.test(rawDate) ? rawDate : new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const escapeIcs = (s: string) => s.replace(/[\n\r]+/g, " ").replace(/([,;\\])/g, "\\$1");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Elite Club AIKTC//Event Calendar//EN",
    "BEGIN:VEVENT",
    `UID:${ev.id}@elite.aiktc.ac.in`,
    `DTSTART;VALUE=DATE:${datePart}`,
    `SUMMARY:${escapeIcs(ev.title)}`,
    `DESCRIPTION:${escapeIcs(ev.description || "")}${ev.registrationLink && ev.registrationLink !== "#" ? ` Register: ${ev.registrationLink}` : ""}`,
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

async function compressImageIfNeeded(
  file: File
): Promise<{ file: File; savedText: string | null }> {
  if (file.type === "image/gif" || !file.type.startsWith("image/") || file.size < 180 * 1024) {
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
  const [keyInput, setKeyInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<SectionTab>("overview");
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "error">("idle");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Local editable drafts synced from live site context
  const [eventsDraft, setEventsDraft] = useState<Event[]>(site.events);
  const [teamDraft, setTeamDraft] = useState<TeamMember[]>(site.teamMembers);
  const [faqsDraft, setFaqsDraft] = useState<FAQ[]>(site.faqs);
  const [sponsorsDraft, setSponsorsDraft] = useState<Sponsor[]>(site.sponsors);
  const [featuresDraft, setFeaturesDraft] = useState<FeatureItem[]>(site.features);
  const [stackDraft, setStackDraft] = useState<string[]>(site.techStack);
  const [infoDraft, setInfoDraft] = useState<SiteInfo>(site.siteInfo);
  const [bannerDraft, setBannerDraft] = useState<AnnouncementBanner>(site.announcement);
  const [maintenanceDraft, setMaintenanceDraft] = useState<MaintenanceConfig>(site.maintenance);

  const [dirtyTabs, setDirtyTabs] = useState<Partial<Record<SectionTab, boolean>>>({});
  const dirtyRef = useRef(dirtyTabs);
  dirtyRef.current = dirtyTabs;

  // Only sync from context into tabs that are NOT currently being edited (prevents clobbering user input)
  useEffect(() => {
    if (!dirtyRef.current.events) setEventsDraft(site.events);
    if (!dirtyRef.current.team) setTeamDraft(site.teamMembers);
    if (!dirtyRef.current.faqs) setFaqsDraft(site.faqs);
    if (!dirtyRef.current.partners) setSponsorsDraft(site.sponsors);
    if (!dirtyRef.current.tracks) {
      setFeaturesDraft(site.features);
      setStackDraft(site.techStack);
    }
    if (!dirtyRef.current.info) setInfoDraft(site.siteInfo);
    if (!dirtyRef.current.banner) {
      setBannerDraft(site.announcement);
      setMaintenanceDraft(site.maintenance);
    }
  }, [
    site.events,
    site.teamMembers,
    site.faqs,
    site.sponsors,
    site.features,
    site.techStack,
    site.siteInfo,
    site.announcement,
    site.maintenance,
  ]);

  // View & Sort states
  const [eventSearch, setEventSearch] = useState("");
  const [eventFilter, setEventFilter] = useState<"all" | "upcoming" | "past" | "draft">("all");
  const [eventSort, setEventSort] = useState<EventSort>("custom");
  const [eventView, setEventView] = useState<"cards" | "table">("cards");
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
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

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<{
    fileName: string;
    data: Record<string, unknown>;
    summary: string[];
  } | null>(null);

  // Last undo action ref (for Ctrl/Cmd + Z)
  const lastUndoRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("elite_admin_key");
    if (saved) setAdminKey(saved);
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
      setToasts((prev) => [{ id, type, text, undoLabel: undo?.label, onUndo: undo?.fn }, ...prev].slice(0, 4));
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, undo ? 6500 : 3200);
    },
    []
  );

  const markDirty = (sectionTab: SectionTab) => {
    setDirtyTabs((prev) => ({ ...prev, [sectionTab]: true }));
  };

  /**
   * FAST OPTIMISTIC SAVE:
   * Updates React context + local UI in 0ms, sends POST /api/content in background,
   * applies server's returned content directly (NO extra refreshContent roundtrip!).
   */
  const optimisticSave = useCallback(
    async <T,>(
      section:
        | "events"
        | "teamMembers"
        | "faqs"
        | "sponsors"
        | "features"
        | "techStack"
        | "siteInfo"
        | "announcement"
        | "maintenance",
      nextData: T,
      prevData: T,
      label: string,
      opts?: {
        logNote?: string;
        clearDirtyTab?: SectionTab;
        applyLocal?: (d: T) => void;
        allowUndo?: boolean;
      }
    ): Promise<boolean> => {
      if (!adminKey) return false;

      // 1. Instant 0ms UI update
      opts?.applyLocal?.(nextData);
      site.patchSection(section, nextData as never);
      if (opts?.clearDirtyTab) {
        setDirtyTabs((prev) => ({ ...prev, [opts.clearDirtyTab!]: false }));
      }
      setSyncState("syncing");

      const undoFn = opts?.allowUndo
        ? () => {
            void optimisticSave(section, prevData, nextData, `Restored ${label}`, {
              logNote: `Undo: restored ${label}`,
              applyLocal: opts?.applyLocal,
              allowUndo: false,
            });
          }
        : undefined;

      pushToast("ok", label, undoFn ? { label: "Undo", fn: undoFn } : undefined);

      // 2. Background persistence to Vercel Blob
      try {
        const res = await fetch("/api/content", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": adminKey,
          },
          body: JSON.stringify({ section, data: nextData, logNote: opts?.logNote || label }),
        });
        const json = await res.json();
        if (!res.ok) {
          if (res.status === 401) {
            sessionStorage.removeItem("elite_admin_key");
            setAdminKey("");
            setAuthError("Incorrect password.");
          }
          // Roll back on failure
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
    [adminKey, pushToast, site]
  );

  // Fire-and-forget legacy assignment sync so stale assignments.json never overrides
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
          fetch("/api/media?category=events", { headers: { "x-admin-key": key } }),
          fetch("/api/media?category=team", { headers: { "x-admin-key": key } }),
        ]);
        const evJson = evRes.ok ? await evRes.json() : { blobs: [] };
        const tmJson = tmRes.ok ? await tmRes.json() : { blobs: [] };
        if (evRes.status === 401 || tmRes.status === 401) {
          sessionStorage.removeItem("elite_admin_key");
          setAdminKey("");
          setAuthError("Incorrect password.");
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
    [pushToast]
  );

  useEffect(() => {
    if (adminKey) void loadAllMedia(adminKey);
  }, [adminKey, loadAllMedia]);

  // Discard unsaved edits for active tab
  const discardTab = (targetTab: SectionTab) => {
    if (targetTab === "faqs") setFaqsDraft(site.faqs);
    if (targetTab === "partners") setSponsorsDraft(site.sponsors);
    if (targetTab === "tracks") {
      setFeaturesDraft(site.features);
      setStackDraft(site.techStack);
    }
    if (targetTab === "info") setInfoDraft(site.siteInfo);
    if (targetTab === "banner") {
      setBannerDraft(site.announcement);
      setMaintenanceDraft(site.maintenance);
    }
    setDirtyTabs((prev) => ({ ...prev, [targetTab]: false }));
    pushToast("info", "Unsaved edits discarded.");
  };

  // Global keyboard shortcuts: Cmd/Ctrl + K, Cmd/Ctrl + S, Cmd/Ctrl + Z, Esc
  useEffect(() => {
    if (!adminKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      const targetTag = (e.target as HTMLElement)?.tagName;
      const isTyping = targetTag === "INPUT" || targetTag === "TEXTAREA" || targetTag === "SELECT";

      if (isMod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      } else if (isMod && e.key.toLowerCase() === "s") {
        if (tab === "faqs") {
          e.preventDefault();
          void optimisticSave("faqs", faqsDraft, site.faqs, "FAQs saved", { clearDirtyTab: "faqs" });
        } else if (tab === "partners") {
          e.preventDefault();
          void optimisticSave("sponsors", sponsorsDraft, site.sponsors, "Partners saved", { clearDirtyTab: "partners" });
        } else if (tab === "tracks") {
          e.preventDefault();
          void optimisticSave("features", featuresDraft, site.features, "Tracks saved", { clearDirtyTab: "tracks" });
          void optimisticSave("techStack", stackDraft, site.techStack, "Tech stack saved", { clearDirtyTab: "tracks" });
        } else if (tab === "info") {
          e.preventDefault();
          void optimisticSave("siteInfo", infoDraft, site.siteInfo, "Club info saved", { clearDirtyTab: "info" });
        } else if (tab === "banner") {
          e.preventDefault();
          void optimisticSave("announcement", bannerDraft, site.announcement, "Announcement updated", { clearDirtyTab: "banner" });
        }
      } else if (isMod && e.key.toLowerCase() === "z" && !isTyping && lastUndoRef.current) {
        e.preventDefault();
        const fn = lastUndoRef.current;
        lastUndoRef.current = null;
        fn();
      } else if (e.key === "Escape") {
        setQuickJumpOpen(false);
        setAssignModal(null);
        setPickerModal(null);
        setLightboxItem(null);
        setBulkImportOpen(false);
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
    bannerDraft,
    site.faqs,
    site.sponsors,
    site.features,
    site.techStack,
    site.siteInfo,
    site.announcement,
    optimisticSave,
  ]);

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
        headers: { "x-admin-key": adminKey },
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

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    sessionStorage.setItem("elite_admin_key", trimmed);
    setAdminKey(trimmed);
    setKeyInput("");
    setAuthError(null);
  };

  const handleSignOut = () => {
    sessionStorage.removeItem("elite_admin_key");
    setAdminKey("");
    setAuthError(null);
  };

  const copyText = async (text: string, label = "Copied!") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUrl(text);
      pushToast("ok", label);
      setTimeout(() => setCopiedUrl(null), 1500);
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

  // Exports
  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      events: eventsDraft,
      teamMembers: teamDraft,
      faqs: faqsDraft,
      sponsors: sponsorsDraft,
      features: featuresDraft,
      techStack: stackDraft,
      siteInfo: infoDraft,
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
    const headers = ["Title", "Type", "Status", "Date", "Time", "Venue", "Registered", "Spots", "Registration Link"];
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

  const handleBackupFilePick = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const summary: string[] = [];
      if (Array.isArray(parsed.events)) summary.push(`${parsed.events.length} events`);
      if (Array.isArray(parsed.teamMembers)) summary.push(`${parsed.teamMembers.length} team members`);
      if (Array.isArray(parsed.faqs)) summary.push(`${parsed.faqs.length} FAQs`);
      if (Array.isArray(parsed.sponsors)) summary.push(`${parsed.sponsors.length} partners`);
      if (Array.isArray(parsed.features)) summary.push(`${parsed.features.length} tracks`);
      if (Array.isArray(parsed.techStack)) summary.push(`${parsed.techStack.length} tech pills`);
      if (parsed.siteInfo && typeof parsed.siteInfo === "object") summary.push("Club Info");
      if (parsed.announcement && typeof parsed.announcement === "object") summary.push("Announcement Banner");
      if (parsed.maintenance && typeof parsed.maintenance === "object") summary.push("Maintenance Mode");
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

  // Bulk Paste Member Importer ("Name, Role, Year, Gen")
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

  // Auto-archive past-dated events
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
    void optimisticSave("events", next, prev, `Archived ${count} past event${count > 1 ? "s" : ""}`, {
      applyLocal: setEventsDraft,
      allowUndo: true,
    });
  };

  // Clear Activity Log
  const handleClearLog = async () => {
    if (!adminKey || !window.confirm("Clear all activity log history?")) return;
    site.patchSection("activityLog", []);
    try {
      await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({ action: "clearLog" }),
      });
      pushToast("ok", "Activity log cleared.");
    } catch {
      pushToast("err", "Failed to clear log.");
    }
  };

  // --- SIGN-IN SCREEN ---
  if (!adminKey) {
    return (
      <main className="min-h-screen bg-[#F4F7FC] crav-grain pt-32 pb-20 px-4">
        <div className="max-w-sm mx-auto bg-white border-2 border-[#091529] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-2xl bg-[#1246B5] text-[#F2A900] border-2 border-[#091529] shadow-[3px_3px_0px_0px_#091529] flex items-center justify-center">
              <FaLock className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-display text-3xl uppercase text-[#091529] leading-none tracking-wide">
                Elite Club <span className="text-[#1246B5]">Admin</span>
              </h1>
              <p className="text-xs text-[#43526B] font-medium">Manage your entire website live</p>
            </div>
          </div>

          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="Type password"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-medium text-[#091529] placeholder-[#43526B] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
                required
              />
            </div>
            <button
              type="submit"
              className="crav-sticker-sm w-full py-2.5 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider hover:bg-[#0B2F80] cursor-pointer"
            >
              Sign in
            </button>
          </form>

          {authError && (
            <p className="mt-4 text-xs text-red-800 bg-red-50 border-2 border-red-600 rounded-xl px-3 py-2 font-semibold">
              {authError}
            </p>
          )}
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

  const navItems: {
    id: SectionTab;
    label: string;
    count?: number;
    icon: typeof FaThLarge;
    dirty?: boolean;
  }[] = [
    { id: "overview", label: "Overview", icon: FaThLarge },
    { id: "events", label: "Events", count: eventsDraft.length, icon: FaCalendarAlt },
    { id: "team", label: "Team", count: teamDraft.length, icon: FaUsers },
    { id: "media", label: "Media", count: totalMediaCount, icon: FaImage },
    { id: "banner", label: "Banner", icon: FaBullhorn, dirty: dirtyTabs.banner },
    { id: "faqs", label: "FAQs", count: faqsDraft.length, icon: FaQuestionCircle, dirty: dirtyTabs.faqs },
    { id: "partners", label: "Partners", count: sponsorsDraft.length, icon: FaBuilding, dirty: dirtyTabs.partners },
    { id: "tracks", label: "Tracks", count: featuresDraft.length, icon: FaLayerGroup, dirty: dirtyTabs.tracks },
    { id: "info", label: "Club Info", icon: FaInfoCircle, dirty: dirtyTabs.info },
    { id: "backup", label: "Backup", icon: FaDatabase },
  ];

  // Filtered + sorted Events
  const visibleEvents = useMemo(() => {
    const filtered = eventsDraft.filter((ev) => {
      const matchFilter =
        eventFilter === "all" ||
        (eventFilter === "draft"
          ? Boolean(ev.isDraft)
          : eventFilter === "upcoming"
          ? !ev.isPast && !ev.isDraft
          : ev.isPast && !ev.isDraft);
      const q = eventSearch.trim().toLowerCase();
      const matchQuery =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.type.toLowerCase().includes(q) ||
        (ev.venue || "").toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });

    if (eventSort === "custom") return filtered;
    const copy = [...filtered];
    if (eventSort === "date_desc") copy.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    if (eventSort === "date_asc") copy.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    if (eventSort === "registered_desc") copy.sort((a, b) => (b.registered || 0) - (a.registered || 0));
    if (eventSort === "title_asc") copy.sort((a, b) => a.title.localeCompare(b.title));
    return copy;
  }, [eventsDraft, eventFilter, eventSearch, eventSort]);

  // Filtered + sorted Team
  const visibleTeam = useMemo(() => {
    const filtered = teamDraft.filter((m) => {
      const matchGen =
        teamGenFilter === "all" ||
        (teamGenFilter === "missing_photo"
          ? !m.image?.trim()
          : teamGenFilter === "leads"
          ? Boolean(m.isLead)
          : m.generation === teamGenFilter);
      const q = teamSearch.trim().toLowerCase();
      const matchQuery =
        !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q);
      return matchGen && matchQuery;
    });

    if (teamSort === "custom") return filtered;
    const copy = [...filtered];
    if (teamSort === "name_asc") copy.sort((a, b) => a.name.localeCompare(b.name));
    if (teamSort === "role_asc") copy.sort((a, b) => a.role.localeCompare(b.role));
    if (teamSort === "gen_desc") copy.sort((a, b) => b.generation - a.generation);
    return copy;
  }, [teamDraft, teamGenFilter, teamSearch, teamSort]);

  // Filtered + sorted Media
  const activeFolderMedia = useMemo(() => {
    const listItems = allMedia[mediaFolder].filter((item) => {
      const q = mediaSearch.trim().toLowerCase();
      const matchQuery = !q || item.pathname.toLowerCase().includes(q);
      const usedBy = usageMap.get(item.url) || [];
      const matchUnused = !showUnusedOnly || usedBy.length === 0;
      return matchQuery && matchUnused;
    });
    const copy = [...listItems];
    if (mediaSort === "newest") copy.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    if (mediaSort === "oldest") copy.sort((a, b) => new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime());
    if (mediaSort === "largest") copy.sort((a, b) => b.size - a.size);
    if (mediaSort === "smallest") copy.sort((a, b) => a.size - b.size);
    if (mediaSort === "name_asc") copy.sort((a, b) => a.pathname.localeCompare(b.pathname));
    return copy;
  }, [allMedia, mediaFolder, mediaSearch, mediaSort, showUnusedOnly, usageMap]);

  const filteredFaqs = faqsDraft.filter((f) => {
    const q = faqSearch.trim().toLowerCase();
    return !q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
  });

  const filteredPartners = sponsorsDraft.filter(
    (s) => partnerTierFilter === "All" || s.tier === partnerTierFilter
  );

  const filteredLog = site.activityLog.filter((entry) => {
    const q = logSearch.trim().toLowerCase();
    return !q || entry.action.toLowerCase().includes(q) || entry.section.toLowerCase().includes(q);
  });

  const qjQuery = quickJumpQuery.trim().toLowerCase();
  const qjEvents = eventsDraft.filter((e) => !qjQuery || e.title.toLowerCase().includes(qjQuery)).slice(0, 5);
  const qjTeam = teamDraft.filter((m) => !qjQuery || m.name.toLowerCase().includes(qjQuery) || m.role.toLowerCase().includes(qjQuery)).slice(0, 5);
  const BannerPreviewIcon = BANNER_ICONS[bannerDraft.icon || "bullhorn"] || FaBullhorn;

  const isCurrentTabDirty = Boolean(dirtyTabs[tab]);

  return (
    <main className="min-h-screen bg-[#F4F7FC] crav-grain pt-24 pb-28 px-4">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-3 lg:sticky lg:top-24">
          <div className="px-3 py-2 mb-2 border-b-2 border-[#091529]/10 flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-2xl uppercase text-[#091529] leading-none tracking-wide">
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
                  {syncState === "syncing" ? "Syncing..." : syncState === "error" ? "Sync error" : "All saved"}
                </span>
              </p>
            </div>
            <button
              onClick={() => setQuickJumpOpen(true)}
              title="Quick jump (Ctrl+K)"
              className="px-2 py-1 rounded-lg border-2 border-[#091529]/20 bg-[#F4F7FC] text-[10px] font-extrabold text-[#091529] hover:border-[#1246B5] cursor-pointer"
            >
              ⌘K
            </button>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? "bg-[#1246B5] text-[#F4F7FC] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529]"
                      : "text-[#091529] border-2 border-transparent hover:bg-[#E4ECFA]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {item.label}
                    {item.dirty && <span className="w-2 h-2 rounded-full bg-[#F2A900]" />}
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                        active ? "bg-[#F2A900] text-[#091529] font-extrabold" : "bg-[#E4ECFA] text-[#1D2F4F] font-bold"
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
              <a href="/contact" target="_blank" rel="noopener noreferrer" className="hover:text-[#1246B5] underline">
                Contact
              </a>
            </div>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider text-[#43526B] hover:bg-[#E4ECFA] cursor-pointer"
            >
              <FaSignOutAlt className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <section className="flex-1 min-w-0 w-full space-y-5">
          {/* OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-5">
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-4xl uppercase text-[#091529] leading-none tracking-wide">
                    Club <span className="text-[#1246B5]">Control Center</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#43526B] mt-1 font-medium">
                    Instant optimistic saves · <kbd className="px-1.5 py-0.5 rounded bg-[#E4ECFA] border border-[#091529]/20 text-[11px] font-bold">⌘K</kbd> command palette · <kbd className="px-1.5 py-0.5 rounded bg-[#E4ECFA] border border-[#091529]/20 text-[11px] font-bold">⌘Z</kbd> undo deletes · <kbd className="px-1.5 py-0.5 rounded bg-[#E4ECFA] border border-[#091529]/20 text-[11px] font-bold">⌘S</kbd> save forms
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
                {/* Health Checks */}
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
                      <span className={`px-2 py-0.5 rounded-full ${membersMissingPhoto > 0 ? "bg-[#F2A900] text-[#091529]" : "bg-[#E0F5F9] text-[#0E7C94]"}`}>
                        {membersMissingPhoto}
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        setEventFilter("all");
                        setTab("events");
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F4F7FC] hover:bg-[#E4ECFA] border-2 border-[#091529]/15 text-xs font-bold cursor-pointer"
                    >
                      <span>Events missing posters</span>
                      <span className={`px-2 py-0.5 rounded-full ${eventsMissingPoster > 0 ? "bg-[#F2A900] text-[#091529]" : "bg-[#E0F5F9] text-[#0E7C94]"}`}>
                        {eventsMissingPoster}
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        setEventFilter("upcoming");
                        setTab("events");
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F4F7FC] hover:bg-[#E4ECFA] border-2 border-[#091529]/15 text-xs font-bold cursor-pointer"
                    >
                      <span>Upcoming events missing form link</span>
                      <span className={`px-2 py-0.5 rounded-full ${eventsMissingLink > 0 ? "bg-[#F2A900] text-[#091529]" : "bg-[#E0F5F9] text-[#0E7C94]"}`}>
                        {eventsMissingLink}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Activity Log */}
                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
                      <FaHistory className="w-4 h-4 text-[#1246B5]" />
                      Activity Log
                    </h3>
                    {site.activityLog.length > 0 && (
                      <button
                        onClick={() => void handleClearLog()}
                        className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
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
                      {filteredLog.slice(0, 15).map((entry) => (
                        <div key={entry.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                          <span className="text-[#091529] font-semibold truncate">{entry.action}</span>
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
                    Instant delete with Undo, live headcount +/−, .ics invites &amp; WhatsApp promo copy.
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
                      if (savedDraft && !eventsDraft.some((e) => e.id === savedDraft.id) && window.confirm(`Resume unsaved draft "${savedDraft.title}"?`)) {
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
                      {eventsDraft.some((e) => e.id === editingEvent.id) ? "Edit Event" : "New Event"}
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
                        onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Type</label>
                      <select
                        value={editingEvent.type}
                        onChange={(e) => setEditingEvent({ ...editingEvent, type: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm bg-white"
                      >
                        {EVENT_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Date *</label>
                      <input
                        type="date"
                        value={editingEvent.date}
                        onChange={(e) => setEditingEvent({ ...editingEvent, date: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Time</label>
                      <input
                        type="text"
                        value={editingEvent.time}
                        onChange={(e) => setEditingEvent({ ...editingEvent, time: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Venue *</label>
                      <input
                        type="text"
                        value={editingEvent.venue || ""}
                        onChange={(e) => setEditingEvent({ ...editingEvent, venue: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold text-[#091529] mb-1">Spots</label>
                        <input
                          type="number"
                          value={editingEvent.spots ?? 60}
                          onChange={(e) => setEditingEvent({ ...editingEvent, spots: Number(e.target.value) })}
                          className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#091529] mb-1">Registered</label>
                        <input
                          type="number"
                          value={editingEvent.registered}
                          onChange={(e) => setEditingEvent({ ...editingEvent, registered: Number(e.target.value) })}
                          className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#091529] mb-1">Registration Link</label>
                    <input
                      type="url"
                      value={editingEvent.registrationLink === "#" ? "" : editingEvent.registrationLink || ""}
                      onChange={(e) => setEditingEvent({ ...editingEvent, registrationLink: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                      placeholder="https://forms.gle/..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#091529] mb-1">Description</label>
                    <textarea
                      rows={3}
                      value={editingEvent.description}
                      onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#091529] mb-1">Event Poster</label>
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
                          if (url) setEditingEvent((prev) => (prev ? { ...prev, image: url } : null));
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
                        onChange={(e) => setEditingEvent({ ...editingEvent, isPast: e.target.checked })}
                      />
                      Past event
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold text-[#091529] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingEvent.isDraft)}
                        onChange={(e) => setEditingEvent({ ...editingEvent, isDraft: e.target.checked })}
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
                        void optimisticSave("events", next, prev, `Published ${selectedEventIds.length} events`, {
                          applyLocal: setEventsDraft,
                          allowUndo: true,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#0E7C94] text-white cursor-pointer"
                    >
                      Publish
                    </button>
                    <button
                      onClick={() => {
                        const prev = eventsDraft;
                        const next = eventsDraft.map((e) =>
                          selectedEventIds.includes(e.id) ? { ...e, isPast: true } : e
                        );
                        setSelectedEventIds([]);
                        void optimisticSave("events", next, prev, `Marked ${selectedEventIds.length} past`, {
                          applyLocal: setEventsDraft,
                          allowUndo: true,
                        });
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
                        void optimisticSave("events", next, prev, `Deleted ${selectedEventIds.length} events`, {
                          applyLocal: setEventsDraft,
                          allowUndo: true,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-red-600 text-white cursor-pointer"
                    >
                      Delete
                    </button>
                    <button onClick={() => setSelectedEventIds([])} className="px-2 text-white/70 cursor-pointer">
                      Clear
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] overflow-hidden">
                <div className="p-4 border-b-2 border-[#091529]/10 flex flex-wrap items-center gap-2.5">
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
                    {(["all", "upcoming", "past", "draft"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setEventFilter(f)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                          eventFilter === f ? "bg-[#091529] text-[#F2A900]" : "bg-[#E4ECFA] text-[#091529]"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <div className="flex border-2 border-[#091529]/20 rounded-lg overflow-hidden">
                    <button
                      onClick={() => setEventView("cards")}
                      className={`p-1.5 cursor-pointer ${eventView === "cards" ? "bg-[#1246B5] text-white" : "bg-white text-[#091529]"}`}
                      title="Card view"
                    >
                      <FaTh className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setEventView("table")}
                      className={`p-1.5 cursor-pointer ${eventView === "table" ? "bg-[#1246B5] text-white" : "bg-white text-[#091529]"}`}
                      title="Table view"
                    >
                      <FaList className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {eventView === "table" ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#E4ECFA] text-[#091529] uppercase tracking-wider font-extrabold">
                        <tr>
                          <th className="p-3 w-8"></th>
                          <th className="p-3">Title</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Seats</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#091529]/10">
                        {visibleEvents.map((ev) => (
                          <tr key={ev.id} className="hover:bg-[#F4F7FC]">
                            <td className="p-3">
                              <input
                                type="checkbox"
                                checked={selectedEventIds.includes(ev.id)}
                                onChange={(e) =>
                                  setSelectedEventIds((p) =>
                                    e.target.checked ? [...p, ev.id] : p.filter((id) => id !== ev.id)
                                  )
                                }
                              />
                            </td>
                            <td className="p-3 font-bold text-[#091529]">{ev.title}</td>
                            <td className="p-3 text-[#43526B]">{ev.date}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full font-bold ${ev.isDraft ? "bg-[#F2A900] text-[#091529]" : ev.isPast ? "bg-[#E4ECFA] text-[#43526B]" : "bg-[#1246B5] text-white"}`}>
                                {ev.isDraft ? "Draft" : ev.isPast ? "Past" : "Live"}
                              </span>
                            </td>
                            <td className="p-3 font-bold">{ev.registered}/{ev.spots ?? ev.capacity ?? 60}</td>
                            <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                              <button onClick={() => setEditingEvent({ ...ev })} className="px-2 py-1 rounded border border-[#091529]/25 font-bold cursor-pointer">Edit</button>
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
                    {visibleEvents.map((ev) => {
                      const realIdx = eventsDraft.findIndex((x) => x.id === ev.id);
                      const checked = selectedEventIds.includes(ev.id);
                      const cap = ev.spots ?? ev.capacity ?? 60;
                      return (
                        <div key={ev.id} className={`p-4 flex flex-col sm:flex-row gap-4 items-start ${checked ? "bg-[#E4ECFA]/50" : ""}`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedEventIds((prev) =>
                                e.target.checked ? [...prev, ev.id] : prev.filter((id) => id !== ev.id)
                              )
                            }
                            className="mt-1 shrink-0 cursor-pointer"
                          />
                          <div className="w-full sm:w-28 h-20 rounded-xl overflow-hidden bg-[#E4ECFA] border-2 border-[#091529] shrink-0">
                            {ev.image ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[11px] font-bold text-[#43526B]">No poster</div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-extrabold text-[#091529]">{ev.title}</h3>
                              <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-[#091529] ${ev.isDraft ? "bg-[#F2A900] text-[#091529]" : ev.isPast ? "bg-[#E4ECFA] text-[#43526B]" : "bg-[#1246B5] text-white"}`}>
                                {ev.isDraft ? "Draft" : ev.isPast ? "Past" : "Upcoming"}
                              </span>
                              <span className="text-[11px] font-semibold text-[#43526B]">{ev.type}</span>
                            </div>
                            <p className="text-xs text-[#43526B] mt-1">
                              {ev.date} · {ev.time} · {ev.venue || ev.location}
                            </p>

                            {/* Live Registration Counter +/- */}
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FC] border border-[#091529]/25 px-1.5 py-0.5 text-[11px] font-bold">
                                <button
                                  onClick={() => {
                                    const prev = eventsDraft;
                                    const next = eventsDraft.map((e) =>
                                      e.id === ev.id ? { ...e, registered: Math.max(0, (e.registered || 0) - 1) } : e
                                    );
                                    void optimisticSave("events", next, prev, `Updated count: ${ev.title}`, { applyLocal: setEventsDraft });
                                  }}
                                  className="p-1 hover:text-[#1246B5] cursor-pointer"
                                  title="Decrease registered"
                                >
                                  <FaMinus className="w-2.5 h-2.5" />
                                </button>
                                <span className="px-1">{ev.registered}/{cap}</span>
                                <button
                                  onClick={() => {
                                    const prev = eventsDraft;
                                    const next = eventsDraft.map((e) =>
                                      e.id === ev.id ? { ...e, registered: (e.registered || 0) + 1 } : e
                                    );
                                    void optimisticSave("events", next, prev, `Updated count: ${ev.title}`, { applyLocal: setEventsDraft });
                                  }}
                                  className="p-1 hover:text-[#1246B5] cursor-pointer"
                                  title="Increase registered"
                                >
                                  <FaPlus className="w-2.5 h-2.5" />
                                </button>
                              </span>
                              {ev.registrationLink && ev.registrationLink !== "#" && (
                                <a href={ev.registrationLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1246B5] hover:underline">
                                  Form <FaExternalLinkAlt className="w-2.5 h-2.5" />
                                </a>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-1.5 mt-2.5">
                              <button onClick={() => setEditingEvent({ ...ev })} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#091529]/30 text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer">
                                <FaEdit className="w-3 h-3" /> Edit
                              </button>
                              <button
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = eventsDraft.map((e) => (e.id === ev.id ? { ...e, isDraft: !e.isDraft } : e));
                                  void optimisticSave("events", next, prev, ev.isDraft ? `Published "${ev.title}"` : `Moved "${ev.title}" to Draft`, {
                                    applyLocal: setEventsDraft,
                                    allowUndo: true,
                                  });
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#091529]/30 text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer"
                              >
                                {ev.isDraft ? <FaEye className="w-3 h-3" /> : <FaEyeSlash className="w-3 h-3" />}
                                {ev.isDraft ? "Publish" : "Draft"}
                              </button>
                              <button
                                onClick={() => void copyText(buildPromoText(ev, infoDraft.instagramHandle), "WhatsApp promo copied!")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#0E7C94]/40 bg-[#E0F5F9] text-xs font-bold text-[#0E7C94] cursor-pointer"
                                title="Copy WhatsApp / Instagram promo text"
                              >
                                <FaWhatsapp className="w-3 h-3" /> Promo
                              </button>
                              <button
                                onClick={() => {
                                  downloadFile(`${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`, buildIcsFile(ev), "text/calendar");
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
                                disabled={realIdx <= 0}
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = moveItem(eventsDraft, realIdx, -1);
                                  void optimisticSave("events", next, prev, "Moved event up", { applyLocal: setEventsDraft });
                                }}
                                className="p-1.5 rounded-lg border border-[#091529]/25 disabled:opacity-30 cursor-pointer"
                              >
                                <FaArrowUp className="w-2.5 h-2.5" />
                              </button>
                              <button
                                disabled={realIdx === eventsDraft.length - 1}
                                onClick={() => {
                                  const prev = eventsDraft;
                                  const next = moveItem(eventsDraft, realIdx, 1);
                                  void optimisticSave("events", next, prev, "Moved event down", { applyLocal: setEventsDraft });
                                }}
                                className="p-1.5 rounded-lg border border-[#091529]/25 disabled:opacity-30 cursor-pointer"
                              >
                                <FaArrowDown className="w-2.5 h-2.5" />
                              </button>
                              <button
                                onClick={() => {
                                  // INSTANT 0ms DELETE with Undo toast!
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
                      <div className="p-8 text-center text-sm font-medium text-[#43526B]">No events match your filter.</div>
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
                    Instant edits, bulk CSV paste import, generation promotion &amp; direct photo assignment.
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
                      if (!window.confirm("Promote all Gen-2 members to Gen-1, and Gen-1 to Gen-0?")) return;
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
                      {teamDraft.some((m) => m.id === editingMember.id) ? "Edit Member" : "Add Member"}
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
                      <label className="block text-xs font-bold text-[#091529] mb-1">Full name *</label>
                      <input type="text" value={editingMember.name} onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Role *</label>
                      <input type="text" value={editingMember.role} onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value })} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Generation</label>
                      <select value={editingMember.generation} onChange={(e) => setEditingMember({ ...editingMember, generation: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm bg-white">
                        <option value={2}>Gen-2 (Current)</option>
                        <option value={1}>Gen-1 (2025–26)</option>
                        <option value={0}>Gen-0 (Founders)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#091529] mb-1">Year label</label>
                      <input type="text" value={editingMember.year} onChange={(e) => setEditingMember({ ...editingMember, year: e.target.value })} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#091529] mb-1">Short bio</label>
                    <textarea rows={2} value={editingMember.bio} onChange={(e) => setEditingMember({ ...editingMember, bio: e.target.value })} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#E4ECFA] border-2 border-[#091529] flex items-center justify-center shrink-0">
                      {editingMember.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={editingMember.image} alt="" className="w-full h-full object-cover" />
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
                        const url = await uploadToBlob(f, "team", `${editingMember.name}-gen-${editingMember.generation}`);
                        if (url) setEditingMember((prev) => (prev ? { ...prev, image: url } : null));
                      }}
                    />
                    <button type="button" onClick={() => memberFileRef.current?.click()} disabled={uploading} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer">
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
                      <button type="button" onClick={() => setEditingMember({ ...editingMember, image: "" })} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border-2 border-red-300 text-xs font-bold text-red-600 cursor-pointer">
                        <FaUnlink className="w-3 h-3" /> Remove
                      </button>
                    )}
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input type="checkbox" checked={editingMember.isLead} onChange={(e) => setEditingMember({ ...editingMember, isLead: e.target.checked })} />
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
                      void optimisticSave("teamMembers", next, prev, `${exists ? "Updated" : "Added"} ${target.name}`, {
                        applyLocal: setTeamDraft,
                        allowUndo: true,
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
                          void optimisticSave("teamMembers", next, prev, `Moved ${selectedTeamIds.length} to Gen-${g}`, {
                            applyLocal: setTeamDraft,
                            allowUndo: true,
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/15 text-white cursor-pointer"
                      >
                        Gen-{g}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        const prev = teamDraft;
                        const next = teamDraft.filter((m) => !selectedTeamIds.includes(m.id));
                        setSelectedTeamIds([]);
                        void optimisticSave("teamMembers", next, prev, `Deleted ${selectedTeamIds.length} members`, {
                          applyLocal: setTeamDraft,
                          allowUndo: true,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-red-600 text-white cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] overflow-hidden">
                <div className="p-4 border-b-2 border-[#091529]/10 flex flex-wrap items-center gap-2.5">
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
                    value={teamSort}
                    onChange={(e) => setTeamSort(e.target.value as TeamSort)}
                    className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold"
                  >
                    <option value="custom">Custom order</option>
                    <option value="name_asc">Name A–Z</option>
                    <option value="role_asc">Role A–Z</option>
                    <option value="gen_desc">Newest Gen</option>
                  </select>
                  <div className="flex flex-wrap gap-1">
                    {([2, 1, 0, "leads", "missing_photo", "all"] as const).map((g) => (
                      <button
                        key={String(g)}
                        onClick={() => setTeamGenFilter(g)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          teamGenFilter === g ? "bg-[#091529] text-[#F2A900]" : "bg-[#E4ECFA] text-[#091529]"
                        }`}
                      >
                        {g === "all" ? "All" : g === "leads" ? "Leads" : g === "missing_photo" ? `No photo (${membersMissingPhoto})` : `Gen-${g}`}
                      </button>
                    ))}
                  </div>
                  <div className="flex border-2 border-[#091529]/20 rounded-lg overflow-hidden">
                    <button onClick={() => setTeamView("cards")} className={`p-1.5 cursor-pointer ${teamView === "cards" ? "bg-[#1246B5] text-white" : "bg-white"}`}><FaTh className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setTeamView("table")} className={`p-1.5 cursor-pointer ${teamView === "table" ? "bg-[#1246B5] text-white" : "bg-white"}`}><FaList className="w-3.5 h-3.5" /></button>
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
                        {visibleTeam.map((m) => (
                          <tr key={m.id} className="hover:bg-[#F4F7FC]">
                            <td className="p-3">
                              <input type="checkbox" checked={selectedTeamIds.includes(m.id)} onChange={(e) => setSelectedTeamIds((p) => (e.target.checked ? [...p, m.id] : p.filter((id) => id !== m.id)))} />
                            </td>
                            <td className="p-3 font-bold text-[#091529]">{m.name}</td>
                            <td className="p-3 text-[#1246B5] font-semibold">{m.role}</td>
                            <td className="p-3">Gen-{m.generation}</td>
                            <td className="p-3">{m.image ? <span className="text-[#0E7C94] font-bold">Yes</span> : <span className="text-amber-600 font-bold">Missing</span>}</td>
                            <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                              <button onClick={() => setEditingMember({ ...m })} className="px-2 py-1 rounded border border-[#091529]/25 font-bold cursor-pointer">Edit</button>
                              <button
                                onClick={() => {
                                  const prev = teamDraft;
                                  const next = teamDraft.filter((t) => t.id !== m.id);
                                  void optimisticSave("teamMembers", next, prev, `Deleted "${m.name}"`, { applyLocal: setTeamDraft, allowUndo: true });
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
                    {visibleTeam.map((m) => {
                      const realIdx = teamDraft.findIndex((x) => x.id === m.id);
                      const checked = selectedTeamIds.includes(m.id);
                      return (
                        <div key={m.id} className={`border-2 rounded-2xl p-4 flex flex-col justify-between gap-3 ${checked ? "border-[#1246B5] bg-[#E4ECFA]/50" : "border-[#091529]/15 bg-[#F4F7FC]"}`}>
                          <div className="flex items-start gap-3">
                            <input type="checkbox" checked={checked} onChange={(e) => setSelectedTeamIds((prev) => (e.target.checked ? [...prev, m.id] : prev.filter((id) => id !== m.id)))} className="mt-1 shrink-0 cursor-pointer" />
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border-2 border-[#091529] shrink-0 flex items-center justify-center">
                              {m.image ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img src={m.image} alt={m.name} className="w-full h-full object-cover" />
                              ) : (
                                <span className="font-display text-lg text-[#1246B5]">{m.name.split(/\s+/).slice(0, 2).map((s) => s[0]).join("")}</span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1">
                                <h3 className="text-sm font-extrabold text-[#091529] truncate">{m.name}</h3>
                                {m.isLead && <FaStar className="w-3 h-3 text-[#F2A900] shrink-0" />}
                              </div>
                              <p className="text-xs font-bold text-[#1246B5] truncate">{m.role}</p>
                              <p className="text-[11px] text-[#43526B]">Gen-{m.generation} · {m.year}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button onClick={() => setEditingMember({ ...m })} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#091529]/25 text-xs font-bold cursor-pointer">
                              <FaEdit className="w-3 h-3" /> Edit
                            </button>
                            <button
                              onClick={() =>
                                setPickerModal({
                                  folder: "team",
                                  onSelect: (url) => {
                                    const prev = teamDraft;
                                    const next = teamDraft.map((t) => (t.id === m.id ? { ...t, image: url } : t));
                                    setPickerModal(null);
                                    syncLegacyAssignment("team", m.id, url);
                                    void optimisticSave("teamMembers", next, prev, `Assigned photo to ${m.name}`, { applyLocal: setTeamDraft, allowUndo: true });
                                  },
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E4ECFA] border border-[#1246B5] text-xs font-bold text-[#1246B5] cursor-pointer"
                            >
                              <FaImage className="w-3 h-3" /> Photo
                            </button>
                            <button
                              disabled={realIdx <= 0}
                              onClick={() => void optimisticSave("teamMembers", moveItem(teamDraft, realIdx, -1), teamDraft, "Reordered team", { applyLocal: setTeamDraft })}
                              className="p-1.5 rounded-lg bg-white border border-[#091529]/25 disabled:opacity-30 cursor-pointer"
                            >
                              <FaArrowUp className="w-2.5 h-2.5" />
                            </button>
                            <button
                              disabled={realIdx === teamDraft.length - 1}
                              onClick={() => void optimisticSave("teamMembers", moveItem(teamDraft, realIdx, 1), teamDraft, "Reordered team", { applyLocal: setTeamDraft })}
                              className="p-1.5 rounded-lg bg-white border border-[#091529]/25 disabled:opacity-30 cursor-pointer"
                            >
                              <FaArrowDown className="w-2.5 h-2.5" />
                            </button>
                            <button
                              onClick={() => {
                                const prev = teamDraft;
                                const next = teamDraft.filter((t) => t.id !== m.id);
                                syncLegacyAssignment("team", m.id, null);
                                void optimisticSave("teamMembers", next, prev, `Deleted "${m.name}"`, { applyLocal: setTeamDraft, allowUndo: true });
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
                    team/: {formatBytes(teamBytes)} · events/: {formatBytes(eventsBytes)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(["team", "events"] as MediaFolder[]).map((folder) => (
                    <button
                      key={folder}
                      onClick={() => {
                        setMediaFolder(folder);
                        setSelectedMediaUrls([]);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase cursor-pointer border-2 ${
                        mediaFolder === folder ? "bg-[#1246B5] text-white border-[#091529]" : "bg-[#E4ECFA] text-[#091529] border-transparent"
                      }`}
                    >
                      {folder}/ ({allMedia[folder].length})
                    </button>
                  ))}
                  <button onClick={() => void loadAllMedia(adminKey)} className="p-2 rounded-full border-2 border-[#091529]/25 hover:bg-[#E4ECFA] cursor-pointer" title="Refresh">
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
                  const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
                  for (const file of files) await uploadToBlob(file, mediaFolder);
                }}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition-colors ${
                  dragActive ? "border-[#1246B5] bg-[#E4ECFA]" : "border-[#1246B5]/40 bg-[#F4F7FC]"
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
                  <button type="button" disabled={uploading} onClick={() => mediaFileRef.current?.click()} className="text-[#1246B5] underline cursor-pointer">
                    browse files
                  </button>
                </p>
                <label className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#43526B] cursor-pointer">
                  <input type="checkbox" checked={compressImages} onChange={(e) => setCompressImages(e.target.checked)} />
                  Auto-compress large photos to WebP
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[180px]">
                  <FaSearch className="w-3.5 h-3.5 text-[#43526B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input type="text" value={mediaSearch} onChange={(e) => setMediaSearch(e.target.value)} placeholder="Search filenames..." className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-sm" />
                </div>
                <select value={mediaSort} onChange={(e) => setMediaSort(e.target.value as MediaSort)} className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-bold">
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="largest">Largest</option>
                  <option value="smallest">Smallest</option>
                  <option value="name_asc">Name A–Z</option>
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={showUnusedOnly} onChange={(e) => setShowUnusedOnly(e.target.checked)} />
                  Unused only
                </label>
                <button
                  onClick={() => {
                    const unused = allMedia[mediaFolder].filter((i) => (usageMap.get(i.url) || []).length === 0).map((i) => i.url);
                    setSelectedMediaUrls(unused);
                  }}
                  className="text-xs font-bold text-[#1246B5] hover:underline cursor-pointer"
                >
                  Select unused
                </button>
              </div>

              {selectedMediaUrls.length > 0 && (
                <div className="bg-[#091529] text-[#F2A900] rounded-2xl px-4 py-2 flex items-center justify-between text-xs font-bold">
                  <span>{selectedMediaUrls.length} selected</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const targets = allMedia[mediaFolder].filter((i) => selectedMediaUrls.includes(i.url));
                        void deleteBlobOptimistic(targets, mediaFolder);
                      }}
                      className="px-3 py-1 rounded-lg bg-red-600 text-white cursor-pointer"
                    >
                      Delete selected
                    </button>
                    <button onClick={() => setSelectedMediaUrls([])} className="text-white/70 cursor-pointer">Clear</button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeFolderMedia.map((item) => {
                  const usedBy = usageMap.get(item.url) || [];
                  const checked = selectedMediaUrls.includes(item.url);
                  return (
                    <div key={item.url} className={`border-2 rounded-2xl overflow-hidden flex flex-col justify-between ${checked ? "border-[#1246B5]" : "border-[#091529]/20"}`}>
                      <div>
                        <div className="h-44 w-full bg-[#E4ECFA] relative group">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={item.url} alt={item.pathname} className="w-full h-full object-cover" />
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => setSelectedMediaUrls((p) => (e.target.checked ? [...p, item.url] : p.filter((u) => u !== item.url)))}
                            className="absolute top-2.5 right-2.5 w-4 h-4 cursor-pointer"
                          />
                          <button
                            onClick={() => setLightboxItem(item)}
                            className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-[#091529]/75 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Zoom preview"
                          >
                            <FaExpand className="w-3 h-3" />
                          </button>
                          <span className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${usedBy.length > 0 ? "bg-[#0E7C94] text-white" : "bg-[#091529]/75 text-white"}`}>
                            {usedBy.length > 0 ? `In use (${usedBy.length})` : "Unused"}
                          </span>
                        </div>
                        <div className="p-3">
                          <p className="text-xs font-bold text-[#091529] truncate">{item.pathname.split("/").pop()}</p>
                          <p className="text-[11px] text-[#43526B]">{formatBytes(item.size)} · {new Date(item.uploadedAt).toLocaleDateString()}</p>
                          {usedBy.length > 0 && <p className="text-[11px] font-semibold text-[#0E7C94] truncate mt-0.5">{usedBy.join(", ")}</p>}
                        </div>
                      </div>
                      <div className="px-3 pb-3 flex gap-1.5">
                        <button
                          onClick={() => setAssignModal({ url: item.url, pathname: item.pathname, targetType: mediaFolder, search: "" })}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-[#1246B5] text-white text-xs font-bold cursor-pointer"
                        >
                          <FaLink className="w-3 h-3" /> Assign
                        </button>
                        <button onClick={() => void copyText(item.url, "URL copied")} className="px-2.5 py-1.5 rounded-xl border border-[#091529]/25 cursor-pointer">
                          {copiedUrl === item.url ? <FaCheck className="w-3 h-3 text-[#0E7C94]" /> : <FaCopy className="w-3 h-3" />}
                        </button>
                        <button onClick={() => void deleteBlobOptimistic([item], mediaFolder)} className="px-2.5 py-1.5 rounded-xl border border-red-300 text-red-600 cursor-pointer">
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
                  <button
                    onClick={() =>
                      void optimisticSave("announcement", bannerDraft, site.announcement, "Announcement updated!", {
                        clearDirtyTab: "banner",
                      })
                    }
                    className="crav-sticker-sm px-5 py-2 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    Publish Banner
                  </button>
                </div>

                {/* Live Preview */}
                <div className="rounded-2xl overflow-hidden border-2 border-[#091529]">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#43526B] bg-[#F4F7FC] px-3 py-1 border-b border-[#091529]/15">Live preview</p>
                  <div className={`px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 ${BANNER_PREVIEW_CLASSES[bannerDraft.theme]}`}>
                    <BannerPreviewIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{bannerDraft.text || "Your announcement text appears here"}</span>
                    {bannerDraft.link && <span className="underline">{bannerDraft.linkLabel || "Learn more"} <FaArrowRight className="inline w-2.5 h-2.5" /></span>}
                  </div>
                </div>

                <div className="flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 text-sm font-extrabold text-[#091529] cursor-pointer">
                    <input type="checkbox" checked={bannerDraft.enabled} onChange={(e) => { setBannerDraft({ ...bannerDraft, enabled: e.target.checked }); markDirty("banner"); }} />
                    Show banner live
                  </label>
                  <label className="flex items-center gap-2 text-sm font-bold text-[#091529] cursor-pointer">
                    <input type="checkbox" checked={bannerDraft.dismissible !== false} onChange={(e) => { setBannerDraft({ ...bannerDraft, dismissible: e.target.checked }); markDirty("banner"); }} />
                    Allow visitors to close (×)
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Announcement message</label>
                  <input type="text" value={bannerDraft.text} onChange={(e) => { setBannerDraft({ ...bannerDraft, text: e.target.value }); markDirty("banner"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" placeholder="Registrations close tonight at 8 PM!" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">Button label</label>
                    <input type="text" value={bannerDraft.linkLabel} onChange={(e) => { setBannerDraft({ ...bannerDraft, linkLabel: e.target.value }); markDirty("banner"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Button URL</label>
                    <input type="text" value={bannerDraft.link} onChange={(e) => { setBannerDraft({ ...bannerDraft, link: e.target.value }); markDirty("banner"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Auto-expire date (optional)</label>
                    <input type="date" value={bannerDraft.expiresAt || ""} onChange={(e) => { setBannerDraft({ ...bannerDraft, expiresAt: e.target.value }); markDirty("banner"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Color theme</label>
                    <div className="flex flex-wrap gap-2">
                      {(["amber", "blue", "teal", "dark"] as AnnouncementBanner["theme"][]).map((t) => (
                        <button key={t} onClick={() => { setBannerDraft({ ...bannerDraft, theme: t }); markDirty("banner"); }} className={`px-4 py-1.5 rounded-xl text-xs font-extrabold capitalize border-2 cursor-pointer ${bannerDraft.theme === t ? "border-[#091529] scale-105" : "border-transparent opacity-80"} ${BANNER_PREVIEW_CLASSES[t]}`}>
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Icon</label>
                    <div className="flex flex-wrap gap-2">
                      {(["bullhorn", "bolt", "calendar", "star", "rocket"] as NonNullable<AnnouncementBanner["icon"]>[]).map((ic) => {
                        const Ic = BANNER_ICONS[ic];
                        return (
                          <button key={ic} onClick={() => { setBannerDraft({ ...bannerDraft, icon: ic }); markDirty("banner"); }} className={`p-2.5 rounded-xl border-2 cursor-pointer ${(bannerDraft.icon || "bullhorn") === ic ? "bg-[#1246B5] text-white border-[#091529]" : "bg-[#F4F7FC] border-[#091529]/20"}`}>
                            <Ic className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Maintenance Mode Bar */}
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl uppercase text-[#091529] flex items-center gap-2">
                      <FaTools className="w-4 h-4 text-[#F2A900]" />
                      Maintenance Notice
                    </h3>
                    <p className="text-xs text-[#43526B]">Show a top notice bar to visitors during major site updates.</p>
                  </div>
                  <button
                    onClick={() =>
                      void optimisticSave("maintenance", maintenanceDraft, site.maintenance, "Maintenance notice saved", {
                        clearDirtyTab: "banner",
                      })
                    }
                    className="crav-sticker-sm px-4 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-extrabold uppercase cursor-pointer"
                  >
                    Save Notice
                  </button>
                </div>
                <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
                  <input type="checkbox" checked={maintenanceDraft.enabled} onChange={(e) => { setMaintenanceDraft({ ...maintenanceDraft, enabled: e.target.checked }); markDirty("banner"); }} />
                  Enable maintenance notice on public site
                </label>
                <input type="text" value={maintenanceDraft.message} onChange={(e) => { setMaintenanceDraft({ ...maintenanceDraft, message: e.target.value }); markDirty("banner"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
              </div>
            </div>
          )}

          {/* FAQS */}
          {tab === "faqs" && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-3xl uppercase text-[#091529]">FAQs</h2>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setFaqsCollapsed((c) => !c)} className="px-3 py-2 rounded-full border-2 border-[#091529]/25 text-xs font-bold cursor-pointer">
                    {faqsCollapsed ? "Expand all" : "Collapse"}
                  </button>
                  <button onClick={() => { setFaqsDraft([...faqsDraft, { id: Date.now(), question: "", answer: "" }]); markDirty("faqs"); }} className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer">
                    <FaPlus className="w-3 h-3" /> Add
                  </button>
                  <button onClick={() => void optimisticSave("faqs", faqsDraft, site.faqs, "FAQs saved", { clearDirtyTab: "faqs" })} className="crav-sticker-sm px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer">
                    Save
                  </button>
                </div>
              </div>
              <input type="text" value={faqSearch} onChange={(e) => setFaqSearch(e.target.value)} placeholder="Search FAQs..." className="w-full px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-sm" />
              <div className="space-y-3">
                {filteredFaqs.map((faq) => {
                  const idx = faqsDraft.findIndex((f) => f.id === faq.id);
                  return (
                    <div key={faq.id} className="border-2 border-[#091529]/15 rounded-2xl p-3.5 bg-[#F4F7FC] space-y-2">
                      <div className="flex items-center gap-2">
                        <input type="text" value={faq.question} onChange={(e) => { const n = [...faqsDraft]; n[idx] = { ...faq, question: e.target.value }; setFaqsDraft(n); markDirty("faqs"); }} placeholder="Question" className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-sm font-bold" />
                        <button disabled={idx === 0} onClick={() => { setFaqsDraft(moveItem(faqsDraft, idx, -1)); markDirty("faqs"); }} className="p-2 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"><FaArrowUp className="w-3 h-3" /></button>
                        <button disabled={idx === faqsDraft.length - 1} onClick={() => { setFaqsDraft(moveItem(faqsDraft, idx, 1)); markDirty("faqs"); }} className="p-2 rounded-lg bg-white border border-[#091529]/20 disabled:opacity-30 cursor-pointer"><FaArrowDown className="w-3 h-3" /></button>
                        <button onClick={() => { setFaqsDraft(faqsDraft.filter((f) => f.id !== faq.id)); markDirty("faqs"); }} className="p-2 rounded-lg bg-red-50 border border-red-300 text-red-600 cursor-pointer"><FaTrash className="w-3 h-3" /></button>
                      </div>
                      {!faqsCollapsed && (
                        <textarea rows={2} value={faq.answer} onChange={(e) => { const n = [...faqsDraft]; n[idx] = { ...faq, answer: e.target.value }; setFaqsDraft(n); markDirty("faqs"); }} placeholder="Answer" className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-sm" />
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
                <div className="flex gap-2">
                  <button onClick={() => { setSponsorsDraft([...sponsorsDraft, { id: Date.now(), name: "", tier: "Recruiter", logo: "" }]); markDirty("partners"); }} className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer">
                    <FaPlus className="w-3 h-3" /> Add
                  </button>
                  <button onClick={() => void optimisticSave("sponsors", sponsorsDraft, site.sponsors, "Partners saved", { clearDirtyTab: "partners" })} className="crav-sticker-sm px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer">
                    Save
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["All", ...PARTNER_TIERS] as const).map((tier) => (
                  <button key={tier} onClick={() => setPartnerTierFilter(tier)} className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${partnerTierFilter === tier ? "bg-[#091529] text-[#F2A900]" : "bg-[#E4ECFA] text-[#091529]"}`}>
                    {tier}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredPartners.map((p) => {
                  const idx = sponsorsDraft.findIndex((s) => s.id === p.id);
                  return (
                    <div key={p.id} className="border-2 border-[#091529]/15 bg-[#F4F7FC] rounded-2xl p-3 flex items-center gap-2">
                      <input type="text" value={p.name} onChange={(e) => { const n = [...sponsorsDraft]; n[idx] = { ...p, name: e.target.value }; setSponsorsDraft(n); markDirty("partners"); }} className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-sm font-bold" />
                      <select value={p.tier} onChange={(e) => { const n = [...sponsorsDraft]; n[idx] = { ...p, tier: e.target.value as Sponsor["tier"] }; setSponsorsDraft(n); markDirty("partners"); }} className="px-2 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-xs font-bold">
                        {PARTNER_TIERS.map((tier) => (<option key={tier} value={tier}>{tier}</option>))}
                      </select>
                      <button onClick={() => { setSponsorsDraft(sponsorsDraft.filter((s) => s.id !== p.id)); markDirty("partners"); }} className="p-2 rounded-lg bg-red-50 border border-red-300 text-red-600 cursor-pointer"><FaTrash className="w-3 h-3" /></button>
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
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-3xl uppercase text-[#091529]">ECS Core Tracks</h2>
                  <button onClick={() => void optimisticSave("features", featuresDraft, site.features, "Tracks saved", { clearDirtyTab: "tracks" })} className="crav-sticker-sm px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer">Save</button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {featuresDraft.map((feat, idx) => (
                    <div key={idx} className="border-2 border-[#091529]/15 bg-[#F4F7FC] rounded-2xl p-4 space-y-2">
                      <input type="text" value={feat.title} onChange={(e) => { const n = [...featuresDraft]; n[idx] = { ...feat, title: e.target.value }; setFeaturesDraft(n); markDirty("tracks"); }} className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-sm font-bold" />
                      <textarea rows={2} value={feat.description} onChange={(e) => { const n = [...featuresDraft]; n[idx] = { ...feat, description: e.target.value }; setFeaturesDraft(n); markDirty("tracks"); }} className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#091529]/25 text-xs" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-3xl uppercase text-[#091529]">Tech Stack Marquee</h2>
                  <button onClick={() => void optimisticSave("techStack", stackDraft, site.techStack, "Tech stack saved", { clearDirtyTab: "tracks" })} className="crav-sticker-sm px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer">Save</button>
                </div>
                <div className="flex gap-2 max-w-md">
                  <input type="text" value={newTech} onChange={(e) => setNewTech(e.target.value)} placeholder="Add tool (e.g. STM32)" className="flex-1 px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                  <button onClick={() => { if (!newTech.trim()) return; setStackDraft([...stackDraft, newTech.trim()]); setNewTech(""); markDirty("tracks"); }} className="px-4 py-2 rounded-full bg-[#091529] text-[#F2A900] text-xs font-bold cursor-pointer">Add</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {stackDraft.map((item, idx) => (
                    <span key={`${item}-${idx}`} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4ECFA] border border-[#091529]/25 text-xs font-bold">
                      {item}
                      <button onClick={() => { setStackDraft(stackDraft.filter((_, i) => i !== idx)); markDirty("tracks"); }} className="text-[#43526B] hover:text-red-600 cursor-pointer"><FaTimes className="w-2.5 h-2.5" /></button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CLUB INFO */}
          {tab === "info" && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-3xl uppercase text-[#091529]">Club Info &amp; Contact</h2>
                <button onClick={() => void optimisticSave("siteInfo", infoDraft, site.siteInfo, "Club info saved", { clearDirtyTab: "info" })} className="crav-sticker-sm px-5 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer">Save</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Instagram handle</label>
                  <input type="text" value={infoDraft.instagramHandle} onChange={(e) => { setInfoDraft({ ...infoDraft, instagramHandle: e.target.value }); markDirty("info"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Instagram URL</label>
                  <input type="url" value={infoDraft.instagramUrl} onChange={(e) => { setInfoDraft({ ...infoDraft, instagramUrl: e.target.value }); markDirty("info"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Phone</label>
                  <input type="text" value={infoDraft.phone} onChange={(e) => { setInfoDraft({ ...infoDraft, phone: e.target.value }); markDirty("info"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Email</label>
                  <input type="email" value={infoDraft.email} onChange={(e) => { setInfoDraft({ ...infoDraft, email: e.target.value }); markDirty("info"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Campus address</label>
                <input type="text" value={infoDraft.address} onChange={(e) => { setInfoDraft({ ...infoDraft, address: e.target.value }); markDirty("info"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Footer tagline</label>
                <textarea rows={2} value={infoDraft.tagline} onChange={(e) => { setInfoDraft({ ...infoDraft, tagline: e.target.value }); markDirty("info"); }} className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-sm" />
              </div>
            </div>
          )}

          {/* BACKUP */}
          {tab === "backup" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                <h2 className="font-display text-3xl uppercase text-[#091529]">Export</h2>
                <div className="flex flex-col gap-2.5">
                  <button onClick={handleExportBackup} className="crav-sticker-sm w-full py-2.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer flex items-center justify-center gap-2"><FaDownload /> Download JSON Backup</button>
                  <button onClick={handleExportTeamCsv} className="w-full py-2.5 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer flex items-center justify-center gap-2"><FaFileCsv /> Export Team CSV</button>
                  <button onClick={handleExportEventsCsv} className="w-full py-2.5 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-xs font-bold cursor-pointer flex items-center justify-center gap-2"><FaFileCsv /> Export Events CSV</button>
                </div>
              </div>
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                <h2 className="font-display text-3xl uppercase text-[#091529]">Restore</h2>
                <input ref={backupInputRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleBackupFilePick(f); e.target.value = ""; }} />
                <button onClick={() => backupInputRef.current?.click()} className="crav-sticker-sm w-full py-2.5 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase cursor-pointer flex items-center justify-center gap-2">
                  <FaFileImport /> Select JSON Backup
                </button>
                {importPreview && (
                  <div className="rounded-2xl bg-[#E0F5F9] border-2 border-[#091529] p-4 space-y-2 text-xs">
                    <p className="font-extrabold">{importPreview.fileName}</p>
                    <p>{importPreview.summary.join(", ")}</p>
                    <div className="flex gap-2">
                      <button onClick={() => void handleConfirmImport()} className="px-3 py-1.5 rounded-full bg-[#1246B5] text-white font-bold cursor-pointer">Restore now</button>
                      <button onClick={() => setImportPreview(null)} className="px-3 py-1.5 rounded-full bg-white border border-[#091529]/30 font-bold cursor-pointer">Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* FLOATING UNSAVED CHANGES BAR */}
      {isCurrentTabDirty && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-[#091529] text-[#F4F7FC] border-2 border-[#F2A900] rounded-full px-5 py-2.5 shadow-[4px_4px_0px_0px_#1246B5] flex items-center gap-4 text-xs font-bold">
          <span className="text-[#F2A900]">Unsaved changes</span>
          <button onClick={() => discardTab(tab)} className="underline hover:text-white cursor-pointer">Discard</button>
          <button
            onClick={() => {
              if (tab === "faqs") void optimisticSave("faqs", faqsDraft, site.faqs, "FAQs saved", { clearDirtyTab: "faqs" });
              if (tab === "partners") void optimisticSave("sponsors", sponsorsDraft, site.sponsors, "Partners saved", { clearDirtyTab: "partners" });
              if (tab === "tracks") {
                void optimisticSave("features", featuresDraft, site.features, "Tracks saved", { clearDirtyTab: "tracks" });
                void optimisticSave("techStack", stackDraft, site.techStack, "Stack saved", { clearDirtyTab: "tracks" });
              }
              if (tab === "info") void optimisticSave("siteInfo", infoDraft, site.siteInfo, "Club info saved", { clearDirtyTab: "info" });
              if (tab === "banner") {
                void optimisticSave("announcement", bannerDraft, site.announcement, "Banner updated", { clearDirtyTab: "banner" });
                void optimisticSave("maintenance", maintenanceDraft, site.maintenance, "Notice saved", { clearDirtyTab: "banner" });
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
              t.type === "err" ? "bg-red-50 text-red-800" : t.type === "info" ? "bg-[#E4ECFA] text-[#091529]" : "bg-[#E0F5F9] text-[#091529]"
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
              <button onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))} className="opacity-60 hover:opacity-100 cursor-pointer">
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
              <button onClick={() => setBulkImportOpen(false)} className="cursor-pointer"><FaTimes /></button>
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
            <button onClick={handleBulkPasteMembers} className="crav-sticker-sm w-full py-2.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase cursor-pointer">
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
                <img src={assignModal.url} alt="" className="w-10 h-10 rounded-xl object-cover border-2 border-[#091529] shrink-0" />
                <h3 className="font-display text-2xl uppercase text-[#091529] truncate">Assign Image</h3>
              </div>
              <button onClick={() => setAssignModal(null)} className="cursor-pointer"><FaTimes /></button>
            </div>
            <div className="p-4 border-b border-[#091529]/10 space-y-2.5">
              <div className="flex gap-2">
                <button onClick={() => setAssignModal({ ...assignModal, targetType: "team", search: "" })} className={`flex-1 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${assignModal.targetType === "team" ? "bg-[#1246B5] text-white" : "bg-[#E4ECFA]"}`}>Team ({teamDraft.length})</button>
                <button onClick={() => setAssignModal({ ...assignModal, targetType: "events", search: "" })} className={`flex-1 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${assignModal.targetType === "events" ? "bg-[#1246B5] text-white" : "bg-[#E4ECFA]"}`}>Events ({eventsDraft.length})</button>
              </div>
              <input type="text" autoFocus value={assignModal.search} onChange={(e) => setAssignModal({ ...assignModal, search: e.target.value })} placeholder="Search..." className="w-full px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/25 text-sm" />
            </div>
            <div className="overflow-y-auto divide-y divide-[#091529]/10 flex-1">
              {assignModal.targetType === "team"
                ? teamDraft.filter((m) => !assignModal.search.trim() || m.name.toLowerCase().includes(assignModal.search.toLowerCase()) || m.role.toLowerCase().includes(assignModal.search.toLowerCase())).map((m) => (
                    <button key={m.id} onClick={() => handleAssignFromLibrary(assignModal.url, "team", m.id, m.name)} className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#E4ECFA] text-left cursor-pointer">
                      <div>
                        <p className="text-sm font-bold text-[#091529]">{m.name}</p>
                        <p className="text-xs text-[#43526B]">{m.role} · Gen-{m.generation}</p>
                      </div>
                      <span className="text-xs font-extrabold text-[#1246B5] flex items-center gap-1"><FaUserCheck className="w-3 h-3" /> Assign</span>
                    </button>
                  ))
                : eventsDraft.filter((e) => !assignModal.search.trim() || e.title.toLowerCase().includes(assignModal.search.toLowerCase())).map((e) => (
                    <button key={e.id} onClick={() => handleAssignFromLibrary(assignModal.url, "events", e.id, e.title)} className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#E4ECFA] text-left cursor-pointer">
                      <div>
                        <p className="text-sm font-bold text-[#091529]">{e.title}</p>
                        <p className="text-xs text-[#43526B]">{e.date} · {e.type}</p>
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
              <h3 className="font-display text-2xl uppercase text-[#091529]">Pick from Library</h3>
              <div className="flex items-center gap-2">
                {(["team", "events"] as MediaFolder[]).map((f) => (
                  <button key={f} onClick={() => setPickerModal({ ...pickerModal, folder: f })} className={`px-3 py-1 rounded-full text-xs font-bold capitalize cursor-pointer ${pickerModal.folder === f ? "bg-[#1246B5] text-white" : "bg-[#E4ECFA]"}`}>{f}/</button>
                ))}
                <button onClick={() => setPickerModal(null)} className="cursor-pointer"><FaTimes /></button>
              </div>
            </div>
            <div className="p-4 overflow-y-auto flex-1 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {allMedia[pickerModal.folder].map((item) => (
                <button key={item.url} onClick={() => pickerModal.onSelect(item.url)} className="border-2 border-[#091529]/20 rounded-2xl overflow-hidden hover:border-[#1246B5] text-left cursor-pointer">
                  <div className="h-28 w-full bg-[#E4ECFA]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt="" className="w-full h-full object-cover" />
                  </div>
                  <p className="px-2 py-1.5 text-[11px] font-bold truncate">{item.pathname.split("/").pop()}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX */}
      {lightboxItem && (
        <div onClick={() => setLightboxItem(null)} className="fixed inset-0 z-50 bg-[#091529]/85 backdrop-blur-xs flex items-center justify-center p-4 cursor-pointer">
          <div onClick={(e) => e.stopPropagation()} className="max-w-3xl w-full bg-white rounded-3xl border-2 border-[#091529] overflow-hidden cursor-default">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightboxItem.url} alt={lightboxItem.pathname} className="max-h-[70vh] w-full object-contain bg-[#F4F7FC]" />
            <div className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-[#091529]">{lightboxItem.pathname}</p>
                <p className="text-[#43526B]">{formatBytes(lightboxItem.size)}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => void copyText(lightboxItem.url, "URL copied")} className="px-3 py-1.5 rounded-full bg-[#1246B5] text-white font-bold cursor-pointer">Copy URL</button>
                <button onClick={() => setLightboxItem(null)} className="px-3 py-1.5 rounded-full bg-[#E4ECFA] font-bold cursor-pointer">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMMAND PALETTE (Cmd/Ctrl + K) */}
      {quickJumpOpen && (
        <div onClick={() => setQuickJumpOpen(false)} className="fixed inset-0 z-50 bg-[#091529]/50 backdrop-blur-xs flex items-start justify-center pt-20 p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0px_0px_#091529] w-full max-w-lg overflow-hidden">
            <div className="p-3 border-b-2 border-[#091529]/10 flex items-center gap-2">
              <FaSearch className="w-4 h-4 text-[#1246B5] ml-1" />
              <input type="text" autoFocus value={quickJumpQuery} onChange={(e) => setQuickJumpQuery(e.target.value)} placeholder="Jump to section, event, member, or action..." className="flex-1 text-sm font-medium focus:outline-none" />
              <button onClick={() => setQuickJumpOpen(false)} className="text-xs font-bold text-[#43526B] px-2 cursor-pointer">Esc</button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-2">
              <div>
                <p className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#43526B]">Quick Actions</p>
                <button onClick={() => { setTab("events"); setEditingEvent({ id: Date.now(), title: "", date: "", time: "10:00 AM - 01:00 PM", venue: "", type: "Workshop", description: "", registrationLink: "", image: "", spots: 60, registered: 0, isPast: false, isDraft: true }); setQuickJumpOpen(false); }} className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold cursor-pointer">+ Create New Event</button>
                <button onClick={() => { setTab("banner"); setQuickJumpOpen(false); }} className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold cursor-pointer">Manage Announcement Banner</button>
                <button onClick={() => { handleExportBackup(); setQuickJumpOpen(false); }} className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold cursor-pointer">Download JSON Backup</button>
              </div>
              {qjEvents.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#43526B]">Events</p>
                  {qjEvents.map((ev) => (
                    <button key={ev.id} onClick={() => { setTab("events"); setEditingEvent({ ...ev }); setQuickJumpOpen(false); setQuickJumpQuery(""); }} className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold flex justify-between cursor-pointer">
                      <span className="truncate">{ev.title}</span><span className="text-[#43526B]">{ev.date}</span>
                    </button>
                  ))}
                </div>
              )}
              {qjTeam.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#43526B]">Team</p>
                  {qjTeam.map((m) => (
                    <button key={m.id} onClick={() => { setTab("team"); setEditingMember({ ...m }); setQuickJumpOpen(false); setQuickJumpQuery(""); }} className="w-full px-3 py-2 rounded-xl hover:bg-[#E4ECFA] text-left text-xs font-bold flex justify-between cursor-pointer">
                      <span className="truncate">{m.name}</span><span className="text-[#1246B5]">{m.role}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
