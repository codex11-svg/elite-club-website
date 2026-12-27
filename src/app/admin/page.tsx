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
} from "react-icons/fa";
import type { Event, TeamMember, FAQ, Sponsor } from "@/types";
import {
  useSiteContent,
  type FeatureItem,
  type SiteInfo,
  type AnnouncementBanner,
} from "@/lib/SiteContentContext";

type SectionTab =
  | "overview"
  | "events"
  | "team"
  | "banner"
  | "faqs"
  | "partners"
  | "tracks"
  | "info"
  | "media"
  | "backup";

type MediaFolder = "events" | "team";

interface BlobItem {
  url: string;
  pathname: string;
  size: number;
  uploadedAt: string;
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
  teal: "bg-[#0E7C94] text-white",
  dark: "bg-[#091529] text-[#F2A900]",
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

/**
 * Client-side image compression to WebP (max 1400px longest side) before uploading to Blob.
 * Falls back to original file if browser canvas encoding fails or GIF (to preserve animation).
 */
async function compressImageIfNeeded(
  file: File
): Promise<{ file: File; savedText: string | null }> {
  if (file.type === "image/gif" || !file.type.startsWith("image/")) {
    return { file, savedText: null };
  }
  // Skip tiny files already under 180 KB
  if (file.size < 180 * 1024) {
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
  const [tab, setTab] = useState<SectionTab>("overview");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Local editable drafts synced from live site context
  const [eventsDraft, setEventsDraft] = useState<Event[]>(site.events);
  const [teamDraft, setTeamDraft] = useState<TeamMember[]>(site.teamMembers);
  const [faqsDraft, setFaqsDraft] = useState<FAQ[]>(site.faqs);
  const [sponsorsDraft, setSponsorsDraft] = useState<Sponsor[]>(site.sponsors);
  const [featuresDraft, setFeaturesDraft] = useState<FeatureItem[]>(site.features);
  const [stackDraft, setStackDraft] = useState<string[]>(site.techStack);
  const [infoDraft, setInfoDraft] = useState<SiteInfo>(site.siteInfo);
  const [bannerDraft, setBannerDraft] = useState<AnnouncementBanner>(site.announcement);

  // Track unsaved changes for form-based sections
  const [dirtyTabs, setDirtyTabs] = useState<Partial<Record<SectionTab, boolean>>>({});

  useEffect(() => {
    setEventsDraft(site.events);
    setTeamDraft(site.teamMembers);
    setFaqsDraft(site.faqs);
    setSponsorsDraft(site.sponsors);
    setFeaturesDraft(site.features);
    setStackDraft(site.techStack);
    setInfoDraft(site.siteInfo);
    setBannerDraft(site.announcement);
    setDirtyTabs({});
  }, [
    site.events,
    site.teamMembers,
    site.faqs,
    site.sponsors,
    site.features,
    site.techStack,
    site.siteInfo,
    site.announcement,
  ]);

  // Event editor state
  const [eventSearch, setEventSearch] = useState("");
  const [eventFilter, setEventFilter] = useState<"all" | "upcoming" | "past" | "draft">("all");
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [selectedEventIds, setSelectedEventIds] = useState<number[]>([]);
  const eventFileRef = useRef<HTMLInputElement | null>(null);

  // Team editor state
  const [teamGenFilter, setTeamGenFilter] = useState<number | "all" | "missing_photo">(2);
  const [teamSearch, setTeamSearch] = useState("");
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [selectedTeamIds, setSelectedTeamIds] = useState<number[]>([]);
  const memberFileRef = useRef<HTMLInputElement | null>(null);

  // Tech stack input
  const [newTech, setNewTech] = useState("");

  // Media library state (loaded eagerly when signed in for usage checker + pickers)
  const [mediaFolder, setMediaFolder] = useState<MediaFolder>("team");
  const [allMedia, setAllMedia] = useState<{ events: BlobItem[]; team: BlobItem[] }>({
    events: [],
    team: [],
  });
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaSearch, setMediaSearch] = useState("");
  const [showUnusedOnly, setShowUnusedOnly] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [compressImages, setCompressImages] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const mediaFileRef = useRef<HTMLInputElement | null>(null);

  // Assign-from-Library modal state (for Media Library -> Member / Event)
  const [assignModal, setAssignModal] = useState<{
    url: string;
    pathname: string;
    targetType: "team" | "events";
    search: string;
  } | null>(null);

  // Pick-from-Library modal state (for Member Editor / Event Editor -> existing Blob photo)
  const [pickerModal, setPickerModal] = useState<{
    folder: MediaFolder;
    onSelect: (url: string) => void;
  } | null>(null);

  // Global Quick Jump Search (Cmd/Ctrl + K)
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [quickJumpQuery, setQuickJumpQuery] = useState("");

  // Backup Import preview state
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<{
    fileName: string;
    data: Record<string, unknown>;
    summary: string[];
  } | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("elite_admin_key");
    if (saved) setAdminKey(saved);
  }, []);

  const showNotice = useCallback((type: "ok" | "err", text: string) => {
    setNotice({ type, text });
  }, []);

  const markDirty = (sectionTab: SectionTab) => {
    setDirtyTabs((prev) => ({ ...prev, [sectionTab]: true }));
  };

  const saveSection = useCallback(
    async (section: string, data: unknown, label: string, logNote?: string) => {
      if (!adminKey) return false;
      setSaving(true);
      setNotice(null);
      try {
        const res = await fetch("/api/content", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": adminKey,
          },
          body: JSON.stringify({ section, data, logNote }),
        });
        const json = await res.json();
        if (!res.ok) {
          if (res.status === 401) {
            sessionStorage.removeItem("elite_admin_key");
            setAdminKey("");
          }
          showNotice("err", json.error || `Could not save ${label}.`);
          return false;
        }
        await site.refreshContent();
        showNotice("ok", `${label} saved live to the website.`);
        return true;
      } catch {
        showNotice("err", "Network error while saving.");
        return false;
      } finally {
        setSaving(false);
      }
    },
    [adminKey, showNotice, site]
  );

  // Sync legacy /api/media/assignments when assigning/clearing a photo so stale data never overrides
  const syncLegacyAssignment = async (
    category: MediaFolder,
    targetId: number,
    url: string | null
  ) => {
    if (!adminKey) return;
    try {
      if (url) {
        await fetch("/api/media/assignments", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": adminKey,
          },
          body: JSON.stringify({ category, targetId, url }),
        });
      } else {
        await fetch("/api/media/assignments", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": adminKey,
          },
          body: JSON.stringify({ category, targetId }),
        });
      }
    } catch {
      // Non-fatal; site-content.json is primary source of truth
    }
  };

  const resetSection = async (section: string, label: string) => {
    if (!adminKey) return;
    if (!window.confirm(`Reset ${label} back to the built-in defaults from data.ts?`)) return;
    setSaving(true);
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
        showNotice("err", json.error || `Could not reset ${label}.`);
        return;
      }
      await site.refreshContent();
      showNotice("ok", `${label} reset to defaults.`);
    } catch {
      showNotice("err", "Network error resetting section.");
    } finally {
      setSaving(false);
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
          showNotice("err", "Incorrect password.");
          return;
        }
        setAllMedia({
          events: Array.isArray(evJson.blobs) ? evJson.blobs : [],
          team: Array.isArray(tmJson.blobs) ? tmJson.blobs : [],
        });
      } catch {
        showNotice("err", "Network error loading media library.");
      } finally {
        setMediaLoading(false);
      }
    },
    [showNotice]
  );

  useEffect(() => {
    if (adminKey) {
      void loadAllMedia(adminKey);
    }
  }, [adminKey, loadAllMedia]);

  // Keyboard shortcuts: Cmd/Ctrl + K for quick jump, Cmd/Ctrl + S to save active form tab
  useEffect(() => {
    if (!adminKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      if (isMod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      } else if (isMod && e.key.toLowerCase() === "s") {
        if (tab === "faqs") {
          e.preventDefault();
          void saveSection("faqs", faqsDraft, "FAQs");
        } else if (tab === "partners") {
          e.preventDefault();
          void saveSection("sponsors", sponsorsDraft, "Partners");
        } else if (tab === "tracks") {
          e.preventDefault();
          void saveSection("features", featuresDraft, "ECS Tracks");
          void saveSection("techStack", stackDraft, "Tech Stack");
        } else if (tab === "info") {
          e.preventDefault();
          void saveSection("siteInfo", infoDraft, "Club Info");
        } else if (tab === "banner") {
          e.preventDefault();
          void saveSection("announcement", bannerDraft, "Announcement Banner");
        }
      } else if (e.key === "Escape") {
        setQuickJumpOpen(false);
        setAssignModal(null);
        setPickerModal(null);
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
    saveSection,
  ]);

  const uploadToBlob = async (
    rawFile: File,
    category: MediaFolder,
    label?: string
  ): Promise<string | null> => {
    if (!adminKey) return null;
    setUploading(true);
    setNotice(null);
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
        showNotice("err", json.error || "Upload failed.");
        return null;
      }
      await loadAllMedia(adminKey);
      showNotice(
        "ok",
        savedText
          ? `Uploaded to ${category}/ (compressed ${savedText}).`
          : `Uploaded to ${category}/.`
      );
      return json.url as string;
    } catch {
      showNotice("err", "Network error uploading image.");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const deleteBlob = async (item: BlobItem, folder: MediaFolder) => {
    if (!adminKey) return;
    const used = usageMap.get(item.url) || [];
    const warn =
      used.length > 0
        ? `This image is currently used by: ${used.join(", ")}.\n\nPermanently delete ${item.pathname}?`
        : `Permanently delete ${item.pathname} from Vercel Blob?`;
    if (!window.confirm(warn)) return;
    try {
      const res = await fetch("/api/media", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({ url: item.url }),
      });
      if (!res.ok) {
        const json = await res.json();
        showNotice("err", json.error || "Could not delete image.");
        return;
      }
      setAllMedia((prev) => ({
        ...prev,
        [folder]: prev[folder].filter((i) => i.url !== item.url),
      }));
      showNotice("ok", "Image deleted from Vercel Blob.");
    } catch {
      showNotice("err", "Network error deleting image.");
    }
  };

  // Build Media Usage Map ("url" -> ["Member: Aarav", "Event: Workshop"])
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

  // Assign uploaded image from Media Library directly to a Team Member or Event
  const handleAssignFromLibrary = async (
    url: string,
    targetType: "team" | "events",
    targetId: number,
    targetName: string
  ) => {
    if (targetType === "team") {
      const next = teamDraft.map((m) => (m.id === targetId ? { ...m, image: url } : m));
      setTeamDraft(next);
      const ok = await saveSection(
        "teamMembers",
        next,
        "Team Members",
        `Assigned photo to ${targetName}`
      );
      if (ok) {
        await syncLegacyAssignment("team", targetId, url);
        setAssignModal(null);
      }
    } else {
      const next = eventsDraft.map((ev) => (ev.id === targetId ? { ...ev, image: url } : ev));
      setEventsDraft(next);
      const ok = await saveSection(
        "events",
        next,
        "Events",
        `Assigned poster to ${targetName}`
      );
      if (ok) {
        await syncLegacyAssignment("events", targetId, url);
        setAssignModal(null);
      }
    }
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    sessionStorage.setItem("elite_admin_key", trimmed);
    setAdminKey(trimmed);
    setKeyInput("");
    setNotice(null);
  };

  const handleSignOut = () => {
    sessionStorage.removeItem("elite_admin_key");
    setAdminKey("");
    setNotice(null);
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUrl(text);
      setTimeout(() => setCopiedUrl(null), 1500);
    } catch {
      // ignore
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
    };
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadFile(
      `elite-club-backup-${dateStr}.json`,
      JSON.stringify(payload, null, 2),
      "application/json"
    );
    showNotice("ok", `Exported elite-club-backup-${dateStr}.json`);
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
    showNotice("ok", "Exported team roster CSV.");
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
    showNotice("ok", "Exported events CSV.");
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

      if (summary.length === 0) {
        showNotice("err", "This JSON file does not contain any valid Elite Club CMS sections.");
        return;
      }
      setImportPreview({ fileName: file.name, data: parsed, summary });
    } catch {
      showNotice("err", "Could not read JSON file. Please pick a valid backup.");
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview || !adminKey) return;
    setSaving(true);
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
        showNotice("err", json.error || "Import failed.");
        return;
      }
      await site.refreshContent();
      setImportPreview(null);
      showNotice("ok", `Backup restored (${json.importedCount} sections updated).`);
    } catch {
      showNotice("err", "Network error restoring backup.");
    } finally {
      setSaving(false);
    }
  };

  // --- Sign-In Screen ---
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
              <p className="text-xs text-[#43526B]">Full-site live content manager</p>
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

          {notice?.type === "err" && (
            <p className="mt-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {notice.text}
            </p>
          )}
        </div>
      </main>
    );
  }

  // Computed Analytics & Health Checks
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
  const totalMediaBytes = [...allMedia.events, ...allMedia.team].reduce(
    (acc, b) => acc + b.size,
    0
  );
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
    { id: "team", label: "Team Members", count: teamDraft.length, icon: FaUsers },
    { id: "media", label: "Media Library", count: totalMediaCount, icon: FaImage },
    { id: "banner", label: "Announcement", icon: FaBullhorn, dirty: dirtyTabs.banner },
    { id: "faqs", label: "FAQs", count: faqsDraft.length, icon: FaQuestionCircle, dirty: dirtyTabs.faqs },
    { id: "partners", label: "Partners", count: sponsorsDraft.length, icon: FaBuilding, dirty: dirtyTabs.partners },
    { id: "tracks", label: "Tracks & Stack", count: featuresDraft.length, icon: FaLayerGroup, dirty: dirtyTabs.tracks },
    { id: "info", label: "Club Info", icon: FaInfoCircle, dirty: dirtyTabs.info },
    { id: "backup", label: "Backup & Export", icon: FaDatabase },
  ];

  // Filtered events
  const visibleEvents = eventsDraft.filter((ev) => {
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

  // Filtered team
  const visibleTeam = teamDraft.filter((m) => {
    const matchGen =
      teamGenFilter === "all" ||
      (teamGenFilter === "missing_photo"
        ? !m.image?.trim()
        : m.generation === teamGenFilter);
    const q = teamSearch.trim().toLowerCase();
    const matchQuery =
      !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q);
    return matchGen && matchQuery;
  });

  // Filtered media
  const activeFolderMedia = allMedia[mediaFolder].filter((item) => {
    const q = mediaSearch.trim().toLowerCase();
    const matchQuery = !q || item.pathname.toLowerCase().includes(q);
    const usedBy = usageMap.get(item.url) || [];
    const matchUnused = !showUnusedOnly || usedBy.length === 0;
    return matchQuery && matchUnused;
  });

  // Quick Jump results
  const qjQuery = quickJumpQuery.trim().toLowerCase();
  const qjEvents = eventsDraft.filter((e) => !qjQuery || e.title.toLowerCase().includes(qjQuery)).slice(0, 5);
  const qjTeam = teamDraft.filter((m) => !qjQuery || m.name.toLowerCase().includes(qjQuery) || m.role.toLowerCase().includes(qjQuery)).slice(0, 5);

  return (
    <main className="min-h-screen bg-[#F4F7FC] crav-grain pt-24 pb-20 px-4">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-3 lg:sticky lg:top-24">
          <div className="px-3 py-2 mb-2 border-b-2 border-[#091529]/10 flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-2xl uppercase text-[#091529] leading-none tracking-wide">Elite <span className="text-[#1246B5]">Admin</span></h1>
              <p className="text-[11px] text-[#43526B]">Live Site CMS</p>
            </div>
            <button
              onClick={() => setQuickJumpOpen(true)}
              title="Quick jump (Ctrl+K)"
              className="px-2 py-1 rounded-md border border-[#091529]/15 text-[10px] font-semibold text-[#43526B] hover:bg-[#F4F7FC] cursor-pointer"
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
                  onClick={() => {
                    setTab(item.id);
                    setNotice(null);
                  }}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1246B5] text-[#F4F7FC] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529]"
                      : "text-[#091529] border-2 border-transparent hover:bg-[#E4ECFA]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {item.label}
                    {item.dirty && (
                      <span
                        title="Unsaved changes"
                        className="w-2 h-2 rounded-full bg-amber-400"
                      />
                    )}
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-md ${
                        active ? "bg-[#F2A900] text-[#091529] font-bold" : "bg-[#E4ECFA] text-[#1D2F4F] font-semibold"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-3 pt-3 border-t-2 border-[#091529]/10 space-y-1">
            <div className="px-3 pb-1 flex flex-wrap gap-2 text-[11px] text-[#43526B]">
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
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-[#E4ECFA] cursor-pointer"
            >
              <FaSignOutAlt className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <section className="flex-1 min-w-0 w-full space-y-5">
          {notice && (
            <div
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm border ${
                notice.type === "ok"
                  ? "bg-[#E0F5F9] border-2 border-[#091529] text-[#091529] font-semibold shadow-[3px_3px_0px_0px_#091529]"
                  : "bg-red-50 border-2 border-red-600 text-red-800 font-semibold shadow-[3px_3px_0px_0px_#DC2626]"
              }`}
            >
              <span>{notice.text}</span>
              <button
                onClick={() => setNotice(null)}
                className="p-1 rounded hover:bg-black/5 cursor-pointer"
              >
                <FaTimes className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-5">
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-4xl uppercase text-[#091529] leading-none tracking-wide">Club <span className="text-[#1246B5]">Control Center</span></h2>
                  <p className="text-sm text-[#43526B] mt-1">
                    Live CMS backed by Vercel Blob. Press <kbd className="px-1.5 py-0.5 rounded bg-[#E4ECFA] border border-[#091529]/30 text-xs">⌘K</kbd> to jump anywhere, or <kbd className="px-1.5 py-0.5 rounded bg-[#E4ECFA] border border-[#091529]/30 text-xs">⌘S</kbd> to save forms.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleExportBackup}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#091529]/30 text-xs font-semibold text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                  >
                    <FaDownload className="w-3 h-3" /> Backup JSON
                  </button>
                  <button
                    onClick={() => setTab("events")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> Manage events
                  </button>
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: "Upcoming", value: upcomingEventsCount, hint: `${draftEventsCount} drafts`, go: "events" as SectionTab },
                  { label: "Past Events", value: pastEventsCount, hint: "Completed", go: "events" as SectionTab },
                  { label: "Spots Filled", value: `${fillPct}%`, hint: `${totalRegistered}/${totalSpots}`, go: "events" as SectionTab },
                  { label: "Team", value: teamDraft.length, hint: `${teamDraft.filter((m) => m.isLead).length} leads`, go: "team" as SectionTab },
                  { label: "Media Files", value: totalMediaCount, hint: formatBytes(totalMediaBytes), go: "media" as SectionTab },
                  { label: "Banner", value: bannerDraft.enabled ? "Live" : "Off", hint: "Top bar", go: "banner" as SectionTab },
                ].map((card) => (
                  <button
                    key={card.label}
                    onClick={() => setTab(card.go)}
                    className="text-left bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-4 hover:border-[#1246B5] transition-colors cursor-pointer"
                  >
                    <p className="text-[11px] font-medium text-[#43526B]">{card.label}</p>
                    <p className="text-xl font-bold text-[#091529] mt-1">{card.value}</p>
                    <p className="text-[11px] text-[#1246B5] font-medium mt-0.5">{card.hint}</p>
                  </button>
                ))}
              </div>

              {/* Health Checks */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <FaExclamationTriangle className="w-4 h-4 text-amber-500" />
                    <h3 className="text-sm font-bold text-[#091529]">Content Health Checks</h3>
                  </div>

                  <div className="space-y-2">
                    <button
                      onClick={() => {
                        setTeamGenFilter("missing_photo");
                        setTab("team");
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F4F7FC] hover:bg-[#E4ECFA] border border-[#091529]/15 text-xs cursor-pointer"
                    >
                      <span className="font-medium text-slate-700">Team members missing photos</span>
                      <span
                        className={`font-bold px-2 py-0.5 rounded-full ${
                          membersMissingPhoto > 0
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {membersMissingPhoto}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setEventFilter("all");
                        setTab("events");
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F4F7FC] hover:bg-[#E4ECFA] border border-[#091529]/15 text-xs cursor-pointer"
                    >
                      <span className="font-medium text-slate-700">Events missing posters</span>
                      <span
                        className={`font-bold px-2 py-0.5 rounded-full ${
                          eventsMissingPoster > 0
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {eventsMissingPoster}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setEventFilter("upcoming");
                        setTab("events");
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F4F7FC] hover:bg-[#E4ECFA] border border-[#091529]/15 text-xs cursor-pointer"
                    >
                      <span className="font-medium text-slate-700">Upcoming events without form link</span>
                      <span
                        className={`font-bold px-2 py-0.5 rounded-full ${
                          eventsMissingLink > 0
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {eventsMissingLink}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Activity Log */}
                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <FaHistory className="w-4 h-4 text-[#1246B5]" />
                    <h3 className="text-sm font-bold text-[#091529]">Recent Activity</h3>
                  </div>

                  {site.activityLog.length === 0 ? (
                    <p className="text-xs text-[#43526B] py-4">
                      Saves, assignments, resets, and backup restores will appear here automatically.
                    </p>
                  ) : (
                    <div className="max-h-52 overflow-y-auto divide-y divide-[#091529]/10">
                      {site.activityLog.slice(0, 12).map((entry) => (
                        <div key={entry.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                          <span className="text-slate-700 font-medium truncate">{entry.action}</span>
                          <span className="text-[11px] text-slate-400 shrink-0">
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
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none tracking-wide">Events</h2>
                  <p className="text-xs text-[#43526B]">
                    Draft, clone, reorder, upload posters, or pick from your Media Library.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleExportEventsCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                  >
                    <FaFileCsv className="w-3 h-3" /> CSV
                  </button>
                  <button
                    onClick={() => void resetSection("events", "Events")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" /> Reset
                  </button>
                  <button
                    onClick={() =>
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
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> New event
                  </button>
                </div>
              </div>

              {editingEvent && (
                <div className="bg-white border-2 border-[#1246B5] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-[#091529]">
                      {eventsDraft.some((e) => e.id === editingEvent.id)
                        ? `Edit: ${editingEvent.title || "Event"}`
                        : "Add new event"}
                    </h3>
                    <button
                      onClick={() => setEditingEvent(null)}
                      className="text-xs text-[#43526B] hover:text-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
                      <input
                        type="text"
                        value={editingEvent.title}
                        onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                        placeholder="Event title"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                      <select
                        value={editingEvent.type}
                        onChange={(e) => setEditingEvent({ ...editingEvent, type: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm bg-white"
                      >
                        {EVENT_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
                      <input
                        type="date"
                        value={editingEvent.date}
                        onChange={(e) => setEditingEvent({ ...editingEvent, date: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Time</label>
                      <input
                        type="text"
                        value={editingEvent.time}
                        onChange={(e) => setEditingEvent({ ...editingEvent, time: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Venue *</label>
                      <input
                        type="text"
                        value={editingEvent.venue || ""}
                        onChange={(e) => setEditingEvent({ ...editingEvent, venue: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                        placeholder="ECS Lab 302"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Spots</label>
                        <input
                          type="number"
                          value={editingEvent.spots ?? 60}
                          onChange={(e) => setEditingEvent({ ...editingEvent, spots: Number(e.target.value) })}
                          className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Registered</label>
                        <input
                          type="number"
                          value={editingEvent.registered}
                          onChange={(e) => setEditingEvent({ ...editingEvent, registered: Number(e.target.value) })}
                          className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Registration form link (Google Form / Unstop / Luma)
                    </label>
                    <input
                      type="url"
                      value={editingEvent.registrationLink === "#" ? "" : editingEvent.registrationLink || ""}
                      onChange={(e) => setEditingEvent({ ...editingEvent, registrationLink: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                      placeholder="https://forms.gle/..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={3}
                      value={editingEvent.description}
                      onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Event poster</label>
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#091529]/30 bg-[#F4F7FC] text-xs font-medium text-slate-700 hover:bg-[#E4ECFA] cursor-pointer"
                      >
                        <FaUpload className="w-3 h-3" />
                        {uploading ? "Uploading..." : "Upload new poster"}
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1246B5]/40 bg-blue-50 text-xs font-semibold text-[#1246B5] hover:bg-blue-100 cursor-pointer"
                      >
                        <FaImage className="w-3 h-3" /> Pick from Media Library
                      </button>
                      {editingEvent.image && (
                        <button
                          type="button"
                          onClick={() => setEditingEvent({ ...editingEvent, image: "" })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <FaUnlink className="w-3 h-3" /> Remove poster
                        </button>
                      )}
                    </div>
                    {editingEvent.image && (
                      <div className="mt-2 h-32 w-full max-w-sm rounded-lg overflow-hidden border border-[#091529]/15">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={editingEvent.image} alt="" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-5">
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingEvent.isPast}
                        onChange={(e) => setEditingEvent({ ...editingEvent, isPast: e.target.checked })}
                      />
                      Mark as past event
                    </label>
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingEvent.isDraft)}
                        onChange={(e) => setEditingEvent({ ...editingEvent, isDraft: e.target.checked })}
                      />
                      Save as draft (hidden from public site)
                    </label>
                  </div>

                  <div className="flex gap-2">
                    <button
                      disabled={saving || !editingEvent.title.trim() || !editingEvent.date}
                      onClick={async () => {
                        const exists = eventsDraft.some((e) => e.id === editingEvent.id);
                        const next = exists
                          ? eventsDraft.map((e) => (e.id === editingEvent.id ? editingEvent : e))
                          : [editingEvent, ...eventsDraft];
                        setEventsDraft(next);
                        const ok = await saveSection(
                          "events",
                          next,
                          "Events",
                          `${exists ? "Updated" : "Created"} event: ${editingEvent.title}`
                        );
                        if (ok) {
                          await syncLegacyAssignment(
                            "events",
                            editingEvent.id,
                            editingEvent.image || null
                          );
                          setEditingEvent(null);
                        }
                      }}
                      className="px-4 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-sm font-semibold hover:bg-[#0B2F80] disabled:opacity-60 cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save event"}
                    </button>
                    <button
                      onClick={() => setEditingEvent(null)}
                      className="px-4 py-2 rounded-lg border border-[#091529]/30 text-sm font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Bulk Event Actions Bar */}
              {selectedEventIds.length > 0 && (
                <div className="bg-[#091529] text-[#F2A900] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">{selectedEventIds.length} selected</span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={async () => {
                        const next = eventsDraft.map((e) =>
                          selectedEventIds.includes(e.id) ? { ...e, isDraft: false } : e
                        );
                        setEventsDraft(next);
                        await saveSection("events", next, "Events", `Published ${selectedEventIds.length} events`);
                        setSelectedEventIds([]);
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 font-medium cursor-pointer"
                    >
                      Publish
                    </button>
                    <button
                      onClick={async () => {
                        const next = eventsDraft.map((e) =>
                          selectedEventIds.includes(e.id) ? { ...e, isPast: true } : e
                        );
                        setEventsDraft(next);
                        await saveSection("events", next, "Events", `Marked ${selectedEventIds.length} events past`);
                        setSelectedEventIds([]);
                      }}
                      className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 font-medium cursor-pointer"
                    >
                      Mark Past
                    </button>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete ${selectedEventIds.length} selected events?`)) return;
                        const next = eventsDraft.filter((e) => !selectedEventIds.includes(e.id));
                        setEventsDraft(next);
                        await saveSection("events", next, "Events", `Deleted ${selectedEventIds.length} events`);
                        setSelectedEventIds([]);
                      }}
                      className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 font-medium cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setSelectedEventIds([])}
                      className="px-2 py-1 text-slate-300 hover:text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] overflow-hidden">
                <div className="p-4 border-b border-[#091529]/15 flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <FaSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={eventSearch}
                      onChange={(e) => setEventSearch(e.target.value)}
                      placeholder="Search events..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[#091529]/30 text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(["all", "upcoming", "past", "draft"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setEventFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                          eventFilter === f
                            ? "bg-[#091529] text-[#F2A900]"
                            : "bg-[#E4ECFA] text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-[#091529]/15">
                  {visibleEvents.map((ev) => {
                    const realIdx = eventsDraft.findIndex((x) => x.id === ev.id);
                    const checked = selectedEventIds.includes(ev.id);
                    return (
                      <div key={ev.id} className="p-4 flex flex-col sm:flex-row gap-4 items-start">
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
                        <div className="w-full sm:w-28 h-20 rounded-lg overflow-hidden bg-[#E4ECFA] border border-[#091529]/15 shrink-0">
                          {ev.image ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                              No poster
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-[#091529]">{ev.title}</h3>
                            {ev.isDraft ? (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                Draft
                              </span>
                            ) : (
                              <span
                                className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                                  ev.isPast ? "bg-[#E4ECFA] text-slate-600" : "bg-blue-50 text-[#1246B5]"
                                }`}
                              >
                                {ev.isPast ? "Past" : "Upcoming"}
                              </span>
                            )}
                            <span className="text-[11px] text-[#43526B]">{ev.type}</span>
                          </div>
                          <p className="text-xs text-[#43526B] mt-1">
                            {ev.date} · {ev.time} · {ev.venue || ev.location} · {ev.registered}/{ev.spots ?? ev.capacity ?? 60}
                          </p>
                          {ev.registrationLink && ev.registrationLink !== "#" && (
                            <a
                              href={ev.registrationLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-[#1246B5] hover:underline mt-1"
                            >
                              Form link <FaExternalLinkAlt className="w-2.5 h-2.5" />
                            </a>
                          )}
                          <div className="flex flex-wrap gap-1.5 mt-2.5">
                            <button
                              onClick={() => setEditingEvent({ ...ev })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#091529]/30 text-xs font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                            >
                              <FaEdit className="w-3 h-3" /> Edit
                            </button>
                            <button
                              onClick={async () => {
                                const next = eventsDraft.map((e) =>
                                  e.id === ev.id ? { ...e, isDraft: !e.isDraft } : e
                                );
                                setEventsDraft(next);
                                await saveSection(
                                  "events",
                                  next,
                                  "Events",
                                  `${ev.isDraft ? "Published" : "Unpublished"} ${ev.title}`
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#091529]/30 text-xs font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                            >
                              {ev.isDraft ? <FaEye className="w-3 h-3" /> : <FaEyeSlash className="w-3 h-3" />}
                              {ev.isDraft ? "Publish" : "Draft"}
                            </button>
                            <button
                              onClick={async () => {
                                const next = eventsDraft.map((e) =>
                                  e.id === ev.id ? { ...e, isPast: !e.isPast } : e
                                );
                                setEventsDraft(next);
                                await saveSection("events", next, "Events");
                              }}
                              className="px-2.5 py-1 rounded-md border border-[#091529]/30 text-xs font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                            >
                              Mark {ev.isPast ? "Upcoming" : "Past"}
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
                              title="Duplicate event"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#091529]/30 text-xs text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                            >
                              <FaClone className="w-3 h-3" /> Clone
                            </button>
                            <button
                              disabled={realIdx <= 0}
                              onClick={async () => {
                                const next = moveItem(eventsDraft, realIdx, -1);
                                setEventsDraft(next);
                                await saveSection("events", next, "Events", "Reordered events");
                              }}
                              title="Move up"
                              className="p-1.5 rounded-md border border-[#091529]/30 text-slate-600 disabled:opacity-30 cursor-pointer"
                            >
                              <FaArrowUp className="w-2.5 h-2.5" />
                            </button>
                            <button
                              disabled={realIdx === eventsDraft.length - 1}
                              onClick={async () => {
                                const next = moveItem(eventsDraft, realIdx, 1);
                                setEventsDraft(next);
                                await saveSection("events", next, "Events", "Reordered events");
                              }}
                              title="Move down"
                              className="p-1.5 rounded-md border border-[#091529]/30 text-slate-600 disabled:opacity-30 cursor-pointer"
                            >
                              <FaArrowDown className="w-2.5 h-2.5" />
                            </button>
                            <button
                              onClick={async () => {
                                if (!window.confirm(`Delete "${ev.title}"?`)) return;
                                const next = eventsDraft.filter((e) => e.id !== ev.id);
                                setEventsDraft(next);
                                await saveSection("events", next, "Events", `Deleted event: ${ev.title}`);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <FaTrash className="w-3 h-3" /> Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {visibleEvents.length === 0 && (
                    <div className="p-8 text-center text-sm text-[#43526B]">No events match your filter.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TEAM MEMBERS */}
          {tab === "team" && (
            <div className="space-y-5">
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none tracking-wide">Team Members</h2>
                  <p className="text-xs text-[#43526B]">
                    Upload photos, pick existing Media Library images, reorder members, or bulk-move generations.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleExportTeamCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                  >
                    <FaFileCsv className="w-3 h-3" /> CSV
                  </button>
                  <button
                    onClick={() => void resetSection("teamMembers", "Team Members")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" /> Reset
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> Add member
                  </button>
                </div>
              </div>

              {editingMember && (
                <div className="bg-white border-2 border-[#1246B5] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-[#091529]">
                      {teamDraft.some((m) => m.id === editingMember.id)
                        ? `Edit: ${editingMember.name}`
                        : "Add new member"}
                    </h3>
                    <button
                      onClick={() => setEditingMember(null)}
                      className="text-xs text-[#43526B] hover:text-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Full name *</label>
                      <input
                        type="text"
                        value={editingMember.name}
                        onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Role *</label>
                      <input
                        type="text"
                        value={editingMember.role}
                        onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Generation</label>
                      <select
                        value={editingMember.generation}
                        onChange={(e) =>
                          setEditingMember({ ...editingMember, generation: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm bg-white"
                      >
                        <option value={2}>Gen-2 (Current)</option>
                        <option value={1}>Gen-1 (2025–26)</option>
                        <option value={0}>Gen-0 (Founders 2024–25)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Year label</label>
                      <input
                        type="text"
                        value={editingMember.year}
                        onChange={(e) => setEditingMember({ ...editingMember, year: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Short bio</label>
                    <textarea
                      rows={2}
                      value={editingMember.bio}
                      onChange={(e) => setEditingMember({ ...editingMember, bio: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Profile photo</label>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#E4ECFA] border border-[#091529]/15 flex items-center justify-center shrink-0">
                        {editingMember.image ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={editingMember.image} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs text-slate-400">None</span>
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
                          if (url) setEditingMember((prev) => (prev ? { ...prev, image: url } : null));
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => memberFileRef.current?.click()}
                        disabled={uploading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#091529]/30 bg-[#F4F7FC] text-xs font-medium text-slate-700 hover:bg-[#E4ECFA] cursor-pointer"
                      >
                        <FaUpload className="w-3 h-3" />
                        {uploading ? "Uploading..." : "Upload new photo"}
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1246B5]/40 bg-blue-50 text-xs font-semibold text-[#1246B5] hover:bg-blue-100 cursor-pointer"
                      >
                        <FaImage className="w-3 h-3" /> Pick from Media Library
                      </button>
                      {editingMember.image && (
                        <button
                          type="button"
                          onClick={() => setEditingMember({ ...editingMember, image: "" })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <FaUnlink className="w-3 h-3" /> Remove photo
                        </button>
                      )}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingMember.isLead}
                      onChange={(e) => setEditingMember({ ...editingMember, isLead: e.target.checked })}
                    />
                    Show in Leadership section
                  </label>

                  <div className="flex gap-2">
                    <button
                      disabled={saving || !editingMember.name.trim()}
                      onClick={async () => {
                        const exists = teamDraft.some((m) => m.id === editingMember.id);
                        const next = exists
                          ? teamDraft.map((m) => (m.id === editingMember.id ? editingMember : m))
                          : [editingMember, ...teamDraft];
                        setTeamDraft(next);
                        const ok = await saveSection(
                          "teamMembers",
                          next,
                          "Team Members",
                          `${exists ? "Updated" : "Added"} member: ${editingMember.name}`
                        );
                        if (ok) {
                          await syncLegacyAssignment(
                            "team",
                            editingMember.id,
                            editingMember.image || null
                          );
                          setEditingMember(null);
                        }
                      }}
                      className="px-4 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-sm font-semibold hover:bg-[#0B2F80] disabled:opacity-60 cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save member"}
                    </button>
                    <button
                      onClick={() => setEditingMember(null)}
                      className="px-4 py-2 rounded-lg border border-[#091529]/30 text-sm font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Bulk Team Actions */}
              {selectedTeamIds.length > 0 && (
                <div className="bg-[#091529] text-[#F2A900] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">{selectedTeamIds.length} selected</span>
                  <div className="flex flex-wrap gap-2">
                    {[2, 1, 0].map((g) => (
                      <button
                        key={g}
                        onClick={async () => {
                          const next = teamDraft.map((m) =>
                            selectedTeamIds.includes(m.id) ? { ...m, generation: g } : m
                          );
                          setTeamDraft(next);
                          await saveSection(
                            "teamMembers",
                            next,
                            "Team Members",
                            `Moved ${selectedTeamIds.length} members to Gen-${g}`
                          );
                          setSelectedTeamIds([]);
                        }}
                        className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 font-medium cursor-pointer"
                      >
                        Move to Gen-{g}
                      </button>
                    ))}
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete ${selectedTeamIds.length} selected members?`)) return;
                        const next = teamDraft.filter((m) => !selectedTeamIds.includes(m.id));
                        setTeamDraft(next);
                        await saveSection(
                          "teamMembers",
                          next,
                          "Team Members",
                          `Deleted ${selectedTeamIds.length} members`
                        );
                        setSelectedTeamIds([]);
                      }}
                      className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 font-medium cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setSelectedTeamIds([])}
                      className="px-2 py-1 text-slate-300 hover:text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] overflow-hidden">
                <div className="p-4 border-b border-[#091529]/15 flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <FaSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={teamSearch}
                      onChange={(e) => setTeamSearch(e.target.value)}
                      placeholder="Search by name or role..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[#091529]/30 text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {([2, 1, 0, "missing_photo", "all"] as const).map((g) => (
                      <button
                        key={String(g)}
                        onClick={() => setTeamGenFilter(g)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                          teamGenFilter === g
                            ? "bg-[#091529] text-[#F2A900]"
                            : "bg-[#E4ECFA] text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {g === "all"
                          ? "All"
                          : g === "missing_photo"
                          ? `No photo (${membersMissingPhoto})`
                          : `Gen-${g}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                  {visibleTeam.map((m) => {
                    const realIdx = teamDraft.findIndex((x) => x.id === m.id);
                    const checked = selectedTeamIds.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className={`border rounded-xl p-4 flex flex-col justify-between gap-3 ${
                          checked ? "border-[#1246B5] bg-blue-50/30" : "border-[#091529]/15"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedTeamIds((prev) =>
                                e.target.checked ? [...prev, m.id] : prev.filter((id) => id !== m.id)
                              )
                            }
                            className="mt-1 shrink-0 cursor-pointer"
                          />
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#E4ECFA] border border-[#091529]/15 shrink-0 flex items-center justify-center">
                            {m.image ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={m.image} alt={m.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xs font-bold text-[#43526B]">
                                {m.name.split(/\s+/).slice(0, 2).map((s) => s[0]).join("")}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <h3 className="text-sm font-bold text-[#091529] truncate">{m.name}</h3>
                              {m.isLead && <FaStar className="w-3 h-3 text-amber-500 shrink-0" title="Lead" />}
                            </div>
                            <p className="text-xs text-[#1246B5] font-medium truncate">{m.role}</p>
                            <p className="text-[11px] text-[#43526B]">Gen-{m.generation} · {m.year}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => setEditingMember({ ...m })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#091529]/30 text-xs font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                          >
                            <FaEdit className="w-3 h-3" /> Edit
                          </button>
                          <button
                            onClick={() =>
                              setPickerModal({
                                folder: "team",
                                onSelect: async (url) => {
                                  const next = teamDraft.map((t) =>
                                    t.id === m.id ? { ...t, image: url } : t
                                  );
                                  setTeamDraft(next);
                                  const ok = await saveSection(
                                    "teamMembers",
                                    next,
                                    "Team Members",
                                    `Assigned photo to ${m.name}`
                                  );
                                  if (ok) {
                                    await syncLegacyAssignment("team", m.id, url);
                                    setPickerModal(null);
                                  }
                                },
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#1246B5]/40 bg-blue-50 text-xs font-medium text-[#1246B5] hover:bg-blue-100 cursor-pointer"
                          >
                            <FaImage className="w-3 h-3" /> Photo
                          </button>
                          {m.image && (
                            <button
                              onClick={async () => {
                                const next = teamDraft.map((t) =>
                                  t.id === m.id ? { ...t, image: "" } : t
                                );
                                setTeamDraft(next);
                                await saveSection(
                                  "teamMembers",
                                  next,
                                  "Team Members",
                                  `Removed photo for ${m.name}`
                                );
                                await syncLegacyAssignment("team", m.id, null);
                              }}
                              title="Remove photo"
                              className="p-1.5 rounded-md border border-amber-200 text-amber-700 hover:bg-amber-50 cursor-pointer"
                            >
                              <FaUnlink className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            disabled={realIdx <= 0}
                            onClick={async () => {
                              const next = moveItem(teamDraft, realIdx, -1);
                              setTeamDraft(next);
                              await saveSection("teamMembers", next, "Team Members", "Reordered team");
                            }}
                            title="Move up"
                            className="p-1.5 rounded-md border border-[#091529]/30 text-slate-600 disabled:opacity-30 cursor-pointer"
                          >
                            <FaArrowUp className="w-2.5 h-2.5" />
                          </button>
                          <button
                            disabled={realIdx === teamDraft.length - 1}
                            onClick={async () => {
                              const next = moveItem(teamDraft, realIdx, 1);
                              setTeamDraft(next);
                              await saveSection("teamMembers", next, "Team Members", "Reordered team");
                            }}
                            title="Move down"
                            className="p-1.5 rounded-md border border-[#091529]/30 text-slate-600 disabled:opacity-30 cursor-pointer"
                          >
                            <FaArrowDown className="w-2.5 h-2.5" />
                          </button>
                          <button
                            onClick={async () => {
                              if (!window.confirm(`Remove "${m.name}" from Gen-${m.generation}?`)) return;
                              const next = teamDraft.filter((t) => t.id !== m.id);
                              setTeamDraft(next);
                              await saveSection("teamMembers", next, "Team Members", `Deleted member: ${m.name}`);
                            }}
                            title="Delete member"
                            className="p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <FaTrash className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {visibleTeam.length === 0 && (
                    <div className="col-span-full py-10 text-center text-sm text-[#43526B]">
                      No members match your filter.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* MEDIA LIBRARY */}
          {tab === "media" && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none tracking-wide">Media Library</h2>
                  <p className="text-xs text-[#43526B]">
                    Click <strong>Assign</strong> on any image to set it as a Team Member photo or Event poster immediately.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(["team", "events"] as MediaFolder[]).map((folder) => (
                    <button
                      key={folder}
                      onClick={() => setMediaFolder(folder)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                        mediaFolder === folder
                          ? "bg-[#1246B5] text-[#F4F7FC]"
                          : "bg-[#E4ECFA] text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {folder}/ ({allMedia[folder].length})
                    </button>
                  ))}
                  <button
                    onClick={() => void loadAllMedia(adminKey)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#091529]/30 text-xs text-slate-600 hover:bg-[#F4F7FC] cursor-pointer"
                  >
                    Refresh
                  </button>
                </div>
              </div>

              {/* Drag & Drop Upload Zone */}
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
                  for (const file of files) {
                    await uploadToBlob(file, mediaFolder);
                  }
                }}
                className={`border-2 border-dashed border-[#1246B5]/40 rounded-2xl p-6 text-center transition-colors ${
                  dragActive ? "border-[#1246B5] bg-blue-50" : "border-[#091529]/30 bg-[#F4F7FC]"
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
                    for (const f of files) {
                      await uploadToBlob(f, mediaFolder);
                    }
                    e.target.value = "";
                  }}
                />
                <FaUpload className="w-5 h-5 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">
                  Drag &amp; drop images into <code>{mediaFolder}/</code> or{" "}
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => mediaFileRef.current?.click()}
                    className="text-[#1246B5] font-semibold hover:underline cursor-pointer"
                  >
                    browse files
                  </button>
                </p>
                <label className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#43526B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compressImages}
                    onChange={(e) => setCompressImages(e.target.checked)}
                  />
                  Auto-compress large photos to fast WebP before uploading
                </label>
                {uploading && (
                  <p className="mt-2 text-xs font-semibold text-[#1246B5]">Uploading to Vercel Blob...</p>
                )}
              </div>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <FaSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={mediaSearch}
                    onChange={(e) => setMediaSearch(e.target.value)}
                    placeholder="Filter filenames..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[#091529]/30 text-sm"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showUnusedOnly}
                    onChange={(e) => setShowUnusedOnly(e.target.checked)}
                  />
                  Unused only
                </label>
              </div>

              {mediaLoading ? (
                <div className="py-12 text-center text-sm text-[#43526B]">Loading files...</div>
              ) : activeFolderMedia.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#43526B]">
                  No images match your filter in <code>{mediaFolder}/</code>.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {activeFolderMedia.map((item) => {
                    const usedBy = usageMap.get(item.url) || [];
                    return (
                      <div
                        key={item.url}
                        className="border border-[#091529]/15 rounded-xl overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="h-44 w-full bg-[#E4ECFA] border-b border-[#091529]/15 relative">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={item.url} alt={item.pathname} className="w-full h-full object-cover" />
                            {usedBy.length > 0 ? (
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-semibold">
                                In use ({usedBy.length})
                              </span>
                            ) : (
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-700/80 text-white text-[10px] font-medium">
                                Unused
                              </span>
                            )}
                          </div>
                          <div className="p-3">
                            <p className="text-xs font-semibold text-slate-800 truncate">{item.pathname}</p>
                            <p className="text-[11px] text-[#43526B] mt-0.5">
                              {formatBytes(item.size)} · {new Date(item.uploadedAt).toLocaleDateString()}
                            </p>
                            {usedBy.length > 0 && (
                              <p className="text-[11px] text-emerald-700 mt-1 truncate" title={usedBy.join(", ")}>
                                {usedBy.join(", ")}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="px-3 pb-3 flex flex-wrap gap-1.5">
                          <button
                            onClick={() =>
                              setAssignModal({
                                url: item.url,
                                pathname: item.pathname,
                                targetType: mediaFolder === "team" ? "team" : "events",
                                search: "",
                              })
                            }
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                          >
                            <FaLink className="w-3 h-3" />
                            Assign
                          </button>
                          <button
                            onClick={() => void copyText(item.url)}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 hover:bg-[#F4F7FC] cursor-pointer"
                            title="Copy URL"
                          >
                            {copiedUrl === item.url ? (
                              <FaCheck className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <FaCopy className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            onClick={() => void deleteBlob(item, mediaFolder)}
                            className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete"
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
          )}

          {/* ANNOUNCEMENT BANNER */}
          {tab === "banner" && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none tracking-wide">Announcement Banner</h2>
                  <p className="text-xs text-[#43526B]">
                    Show a dismissible announcement bar across the top of the entire public website.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void resetSection("announcement", "Announcement Banner")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" /> Reset
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => void saveSection("announcement", bannerDraft, "Announcement Banner")}
                    className="px-4 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    {saving ? "Saving..." : "Save banner"}
                  </button>
                </div>
              </div>

              {/* Live preview */}
              <div className="rounded-xl overflow-hidden border border-[#091529]/15">
                <p className="text-[11px] font-semibold text-[#43526B] bg-[#F4F7FC] px-3 py-1.5 border-b border-[#091529]/15">
                  Live preview
                </p>
                <div className={`px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 ${BANNER_PREVIEW_CLASSES[bannerDraft.theme]}`}>
                  <FaBullhorn className="w-3.5 h-3.5" />
                  <span>{bannerDraft.text || "Your announcement text appears here"}</span>
                  {bannerDraft.link && (
                    <span className="underline">{bannerDraft.linkLabel || "Learn more"} →</span>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bannerDraft.enabled}
                  onChange={(e) => {
                    setBannerDraft({ ...bannerDraft, enabled: e.target.checked });
                    markDirty("banner");
                  }}
                />
                Enable banner on the live website
              </label>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
                  <input
                    type="text"
                    value={bannerDraft.text}
                    onChange={(e) => {
                      setBannerDraft({ ...bannerDraft, text: e.target.value });
                      markDirty("banner");
                    }}
                    placeholder="Registrations close tonight at 8 PM!"
                    className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Button label</label>
                    <input
                      type="text"
                      value={bannerDraft.linkLabel}
                      onChange={(e) => {
                        setBannerDraft({ ...bannerDraft, linkLabel: e.target.value });
                        markDirty("banner");
                      }}
                      placeholder="Register Now"
                      className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Link URL</label>
                    <input
                      type="text"
                      value={bannerDraft.link}
                      onChange={(e) => {
                        setBannerDraft({ ...bannerDraft, link: e.target.value });
                        markDirty("banner");
                      }}
                      placeholder="/events or https://forms.gle/..."
                      className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Color theme</label>
                  <div className="flex flex-wrap gap-2">
                    {(["amber", "blue", "teal", "dark"] as AnnouncementBanner["theme"][]).map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          setBannerDraft({ ...bannerDraft, theme: t });
                          markDirty("banner");
                        }}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold capitalize border-2 cursor-pointer ${
                          bannerDraft.theme === t ? "border-slate-900" : "border-transparent"
                        } ${BANNER_PREVIEW_CLASSES[t]}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FAQS */}
          {tab === "faqs" && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none tracking-wide">FAQs</h2>
                  <p className="text-xs text-[#43526B]">Edit, reorder, add, or remove homepage FAQs.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void resetSection("faqs", "FAQs")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" /> Reset
                  </button>
                  <button
                    onClick={() => {
                      setFaqsDraft([...faqsDraft, { id: Date.now(), question: "", answer: "" }]);
                      markDirty("faqs");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#091529] text-[#F2A900] text-xs font-semibold cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> Add FAQ
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => void saveSection("faqs", faqsDraft, "FAQs")}
                    className="px-4 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {faqsDraft.map((faq, idx) => (
                  <div key={faq.id} className="border border-[#091529]/15 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => {
                          const next = [...faqsDraft];
                          next[idx] = { ...faq, question: e.target.value };
                          setFaqsDraft(next);
                          markDirty("faqs");
                        }}
                        placeholder="Question"
                        className="flex-1 px-3 py-2 rounded-lg border border-[#091529]/30 text-sm font-medium"
                      />
                      <button
                        disabled={idx === 0}
                        onClick={() => {
                          setFaqsDraft(moveItem(faqsDraft, idx, -1));
                          markDirty("faqs");
                        }}
                        className="p-2 rounded-lg border border-[#091529]/30 text-slate-600 disabled:opacity-30 cursor-pointer"
                      >
                        <FaArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        disabled={idx === faqsDraft.length - 1}
                        onClick={() => {
                          setFaqsDraft(moveItem(faqsDraft, idx, 1));
                          markDirty("faqs");
                        }}
                        className="p-2 rounded-lg border border-[#091529]/30 text-slate-600 disabled:opacity-30 cursor-pointer"
                      >
                        <FaArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => {
                          setFaqsDraft(faqsDraft.filter((f) => f.id !== faq.id));
                          markDirty("faqs");
                        }}
                        className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        aria-label="Delete FAQ"
                      >
                        <FaTrash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...faqsDraft];
                        next[idx] = { ...faq, answer: e.target.value };
                        setFaqsDraft(next);
                        markDirty("faqs");
                      }}
                      placeholder="Answer"
                      className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PARTNERS */}
          {tab === "partners" && (
            <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none tracking-wide">Placement Partners</h2>
                  <p className="text-xs text-[#43526B]">Manage partner names, tier badges, and display order.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void resetSection("sponsors", "Partners")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" /> Reset
                  </button>
                  <button
                    onClick={() => {
                      setSponsorsDraft([
                        ...sponsorsDraft,
                        { id: Date.now(), name: "", tier: "Recruiter", logo: "" },
                      ]);
                      markDirty("partners");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#091529] text-[#F2A900] text-xs font-semibold cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> Add partner
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => void saveSection("sponsors", sponsorsDraft, "Partners")}
                    className="px-4 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sponsorsDraft.map((p, idx) => (
                  <div key={p.id} className="border border-[#091529]/15 rounded-xl p-3 flex items-center gap-2">
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) => {
                        const next = [...sponsorsDraft];
                        next[idx] = { ...p, name: e.target.value };
                        setSponsorsDraft(next);
                        markDirty("partners");
                      }}
                      placeholder="Partner name"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#091529]/30 text-sm"
                    />
                    <select
                      value={p.tier}
                      onChange={(e) => {
                        const next = [...sponsorsDraft];
                        next[idx] = { ...p, tier: e.target.value as Sponsor["tier"] };
                        setSponsorsDraft(next);
                        markDirty("partners");
                      }}
                      className="px-2 py-1.5 rounded-lg border border-[#091529]/30 text-xs bg-white"
                    >
                      {PARTNER_TIERS.map((tier) => (
                        <option key={tier} value={tier}>{tier}</option>
                      ))}
                    </select>
                    <button
                      disabled={idx === 0}
                      onClick={() => {
                        setSponsorsDraft(moveItem(sponsorsDraft, idx, -1));
                        markDirty("partners");
                      }}
                      className="p-1.5 rounded border border-[#091529]/30 text-[#43526B] disabled:opacity-30 cursor-pointer"
                    >
                      <FaArrowUp className="w-2.5 h-2.5" />
                    </button>
                    <button
                      onClick={() => {
                        setSponsorsDraft(sponsorsDraft.filter((s) => s.id !== p.id));
                        markDirty("partners");
                      }}
                      className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <FaTrash className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TRACKS & TECH STACK */}
          {tab === "tracks" && (
            <div className="space-y-5">
              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#091529]">ECS Core Tracks</h2>
                    <p className="text-xs text-[#43526B]">Edit the 4 domain cards on the homepage.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => void resetSection("features", "ECS Tracks")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <FaUndo className="w-3 h-3" /> Reset
                    </button>
                    <button
                      disabled={saving}
                      onClick={() => void saveSection("features", featuresDraft, "ECS Tracks")}
                      className="px-4 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save tracks"}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {featuresDraft.map((feat, idx) => (
                    <div key={idx} className="border border-[#091529]/15 rounded-xl p-4 space-y-2">
                      <input
                        type="text"
                        value={feat.title}
                        onChange={(e) => {
                          const next = [...featuresDraft];
                          next[idx] = { ...feat, title: e.target.value };
                          setFeaturesDraft(next);
                          markDirty("tracks");
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#091529]/30 text-sm font-semibold"
                      />
                      <textarea
                        rows={2}
                        value={feat.description}
                        onChange={(e) => {
                          const next = [...featuresDraft];
                          next[idx] = { ...feat, description: e.target.value };
                          setFeaturesDraft(next);
                          markDirty("tracks");
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#091529]/30 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#091529]">Tech Stack Marquee</h2>
                    <p className="text-xs text-[#43526B]">Add or remove technologies scrolling on the homepage.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => void resetSection("techStack", "Tech Stack")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <FaUndo className="w-3 h-3" /> Reset
                    </button>
                    <button
                      disabled={saving}
                      onClick={() => void saveSection("techStack", stackDraft, "Tech Stack")}
                      className="px-4 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save stack"}
                    </button>
                  </div>
                </div>

                <div className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    value={newTech}
                    onChange={(e) => setNewTech(e.target.value)}
                    placeholder="Add tool (e.g. STM32, Rust)"
                    className="flex-1 px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                  />
                  <button
                    onClick={() => {
                      const val = newTech.trim();
                      if (!val) return;
                      setStackDraft([...stackDraft, val]);
                      setNewTech("");
                      markDirty("tracks");
                    }}
                    className="px-4 py-2 rounded-lg bg-[#091529] text-[#F2A900] text-xs font-semibold cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {stackDraft.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4ECFA] border border-[#091529]/15 text-xs font-medium text-slate-800"
                    >
                      {item}
                      <button
                        onClick={() => {
                          setStackDraft(stackDraft.filter((_, i) => i !== idx));
                          markDirty("tracks");
                        }}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl uppercase text-[#091529] leading-none tracking-wide">Club Info &amp; Contact</h2>
                  <p className="text-xs text-[#43526B]">
                    Updates both the <strong>Footer</strong> and the <strong>/contact</strong> page live.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void resetSection("siteInfo", "Club Info")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#091529]/30 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" /> Reset
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => void saveSection("siteInfo", infoDraft, "Club Info")}
                    className="px-4 py-2 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    {saving ? "Saving..." : "Save info"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Instagram handle</label>
                  <input
                    type="text"
                    value={infoDraft.instagramHandle}
                    onChange={(e) => {
                      setInfoDraft({ ...infoDraft, instagramHandle: e.target.value });
                      markDirty("info");
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Instagram URL</label>
                  <input
                    type="url"
                    value={infoDraft.instagramUrl}
                    onChange={(e) => {
                      setInfoDraft({ ...infoDraft, instagramUrl: e.target.value });
                      markDirty("info");
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={infoDraft.phone}
                    onChange={(e) => {
                      setInfoDraft({ ...infoDraft, phone: e.target.value });
                      markDirty("info");
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={infoDraft.email}
                    onChange={(e) => {
                      setInfoDraft({ ...infoDraft, email: e.target.value });
                      markDirty("info");
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Campus address</label>
                <input
                  type="text"
                  value={infoDraft.address}
                  onChange={(e) => {
                    setInfoDraft({ ...infoDraft, address: e.target.value });
                    markDirty("info");
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Footer tagline</label>
                <textarea
                  rows={2}
                  value={infoDraft.tagline}
                  onChange={(e) => {
                    setInfoDraft({ ...infoDraft, tagline: e.target.value });
                    markDirty("info");
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                />
              </div>
            </div>
          )}

          {/* BACKUP & EXPORT */}
          {tab === "backup" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <FaDownload className="w-4 h-4 text-[#1246B5]" />
                    <h2 className="text-base font-bold text-[#091529]">Export Backups &amp; Reports</h2>
                  </div>
                  <p className="text-xs text-[#43526B]">
                    Download a full snapshot of your website content or spreadsheet-ready CSV files.
                  </p>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={handleExportBackup}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#1246B5] text-[#F4F7FC] text-sm font-semibold hover:bg-[#0B2F80] cursor-pointer"
                    >
                      <FaDownload className="w-3.5 h-3.5" /> Download full JSON backup
                    </button>
                    <button
                      onClick={handleExportTeamCsv}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-[#091529]/30 text-slate-700 text-sm font-medium hover:bg-[#F4F7FC] cursor-pointer"
                    >
                      <FaFileCsv className="w-3.5 h-3.5" /> Export Team Roster (CSV)
                    </button>
                    <button
                      onClick={handleExportEventsCsv}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-[#091529]/30 text-slate-700 text-sm font-medium hover:bg-[#F4F7FC] cursor-pointer"
                    >
                      <FaFileCsv className="w-3.5 h-3.5" /> Export Events List (CSV)
                    </button>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-6 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <FaFileImport className="w-4 h-4 text-emerald-600" />
                    <h2 className="text-base font-bold text-[#091529]">Restore from JSON Backup</h2>
                  </div>
                  <p className="text-xs text-[#43526B]">
                    Upload a previously exported backup file. You will see a summary before anything is overwritten.
                  </p>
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
                    className="w-full py-2.5 rounded-lg border border-[#091529]/30 text-slate-700 text-sm font-semibold hover:bg-[#F4F7FC] cursor-pointer"
                  >
                    Select JSON backup file
                  </button>

                  {importPreview && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2.5">
                      <p className="text-xs font-bold text-amber-900">
                        Ready to restore: {importPreview.fileName}
                      </p>
                      <p className="text-xs text-amber-800">
                        Contains: {importPreview.summary.join(", ")}
                      </p>
                      <div className="flex gap-2">
                        <button
                          disabled={saving}
                          onClick={() => void handleConfirmImport()}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 cursor-pointer"
                        >
                          {saving ? "Restoring..." : "Restore now"}
                        </button>
                        <button
                          onClick={() => setImportPreview(null)}
                          className="px-3.5 py-1.5 rounded-lg border border-amber-300 text-xs font-medium text-amber-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* MODAL: Assign Media Library Image to Member / Event */}
      {assignModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0px_0px_#091529] w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[#091529]/15 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={assignModal.url} alt="" className="w-10 h-10 rounded-lg object-cover border border-[#091529]/15 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#091529]">Assign Image</h3>
                  <p className="text-[11px] text-[#43526B] truncate">{assignModal.pathname}</p>
                </div>
              </div>
              <button onClick={() => setAssignModal(null)} className="p-1.5 rounded hover:bg-[#E4ECFA] cursor-pointer">
                <FaTimes className="w-4 h-4 text-[#43526B]" />
              </button>
            </div>

            <div className="p-4 border-b-2 border-[#091529]/10 space-y-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setAssignModal({ ...assignModal, targetType: "team", search: "" })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    assignModal.targetType === "team" ? "bg-[#1246B5] text-[#F4F7FC]" : "bg-[#E4ECFA] text-slate-700"
                  }`}
                >
                  Team Members ({teamDraft.length})
                </button>
                <button
                  onClick={() => setAssignModal({ ...assignModal, targetType: "events", search: "" })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    assignModal.targetType === "events" ? "bg-[#1246B5] text-[#F4F7FC]" : "bg-[#E4ECFA] text-slate-700"
                  }`}
                >
                  Events ({eventsDraft.length})
                </button>
              </div>
              <div className="relative">
                <FaSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={assignModal.search}
                  onChange={(e) => setAssignModal({ ...assignModal, search: e.target.value })}
                  placeholder={assignModal.targetType === "team" ? "Type member name or role..." : "Type event title..."}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#091529]/30 text-sm"
                />
              </div>
            </div>

            <div className="overflow-y-auto divide-y divide-[#091529]/10 flex-1">
              {assignModal.targetType === "team"
                ? teamDraft
                    .filter((m) => {
                      const q = assignModal.search.trim().toLowerCase();
                      return !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q);
                    })
                    .map((m) => (
                      <button
                        key={m.id}
                        disabled={saving}
                        onClick={() => void handleAssignFromLibrary(assignModal.url, "team", m.id, m.name)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-blue-50 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#091529] truncate">{m.name}</p>
                          <p className="text-xs text-[#43526B] truncate">{m.role} · Gen-{m.generation}</p>
                        </div>
                        <span className="text-xs font-semibold text-[#1246B5] shrink-0 flex items-center gap-1">
                          <FaUserCheck className="w-3 h-3" /> Assign
                        </span>
                      </button>
                    ))
                : eventsDraft
                    .filter((ev) => {
                      const q = assignModal.search.trim().toLowerCase();
                      return !q || ev.title.toLowerCase().includes(q) || ev.type.toLowerCase().includes(q);
                    })
                    .map((ev) => (
                      <button
                        key={ev.id}
                        disabled={saving}
                        onClick={() => void handleAssignFromLibrary(assignModal.url, "events", ev.id, ev.title)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-blue-50 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#091529] truncate">{ev.title}</p>
                          <p className="text-xs text-[#43526B] truncate">{ev.date} · {ev.type}</p>
                        </div>
                        <span className="text-xs font-semibold text-[#1246B5] shrink-0">Assign</span>
                      </button>
                    ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Pick Existing Image from Media Library (for Editor) */}
      {pickerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0px_0px_#091529] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[#091529]/15 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#091529]">Pick from Media Library</h3>
                <p className="text-[11px] text-[#43526B]">Select any uploaded image to assign it immediately.</p>
              </div>
              <div className="flex items-center gap-2">
                {(["team", "events"] as MediaFolder[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setPickerModal({ ...pickerModal, folder: f })}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                      pickerModal.folder === f ? "bg-[#1246B5] text-[#F4F7FC]" : "bg-[#E4ECFA] text-slate-700"
                    }`}
                  >
                    {f}/
                  </button>
                ))}
                <button onClick={() => setPickerModal(null)} className="p-1.5 rounded hover:bg-[#E4ECFA] cursor-pointer">
                  <FaTimes className="w-4 h-4 text-[#43526B]" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              {allMedia[pickerModal.folder].length === 0 ? (
                <p className="text-sm text-[#43526B] text-center py-10">
                  No images in <code>{pickerModal.folder}/</code> yet. Upload one from the Media Library tab.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {allMedia[pickerModal.folder].map((item) => (
                    <button
                      key={item.url}
                      onClick={() => pickerModal.onSelect(item.url)}
                      className="group border border-[#091529]/15 rounded-xl overflow-hidden hover:border-[#1246B5] text-left cursor-pointer"
                    >
                      <div className="h-28 w-full bg-[#E4ECFA]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.url} alt={item.pathname} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      </div>
                      <p className="px-2 py-1.5 text-[11px] font-medium text-slate-700 truncate">
                        {item.pathname.split("/").pop()}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Global Quick Jump (Cmd/Ctrl + K) */}
      {quickJumpOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start justify-center pt-24 p-4">
          <div className="bg-white rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0px_0px_#091529] w-full max-w-lg overflow-hidden">
            <div className="p-3 border-b border-[#091529]/15 flex items-center gap-2">
              <FaSearch className="w-4 h-4 text-slate-400 ml-1" />
              <input
                type="text"
                autoFocus
                value={quickJumpQuery}
                onChange={(e) => setQuickJumpQuery(e.target.value)}
                placeholder="Jump to event, member, or section..."
                className="flex-1 text-sm focus:outline-none"
              />
              <button onClick={() => setQuickJumpOpen(false)} className="text-xs text-slate-400 px-2 py-1 cursor-pointer">
                Esc
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-2">
              <div>
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Events</p>
                {qjEvents.map((ev) => (
                  <button
                    key={ev.id}
                    onClick={() => {
                      setTab("events");
                      setEditingEvent({ ...ev });
                      setQuickJumpOpen(false);
                      setQuickJumpQuery("");
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-[#E4ECFA] text-left text-sm font-medium text-slate-800 cursor-pointer flex items-center justify-between"
                  >
                    <span className="truncate">{ev.title}</span>
                    <span className="text-[11px] text-slate-400">{ev.date}</span>
                  </button>
                ))}
              </div>
              <div>
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Team Members</p>
                {qjTeam.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      setTab("team");
                      setEditingMember({ ...m });
                      setQuickJumpOpen(false);
                      setQuickJumpQuery("");
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-[#E4ECFA] text-left text-sm font-medium text-slate-800 cursor-pointer flex items-center justify-between"
                  >
                    <span className="truncate">{m.name}</span>
                    <span className="text-[11px] text-slate-400">{m.role}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
