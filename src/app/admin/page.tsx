"use client";

import { useState, useEffect, useCallback, useRef } from "react";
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
} from "react-icons/fa";
import type { Event, TeamMember, FAQ, Sponsor } from "@/types";
import {
  useSiteContent,
  type FeatureItem,
  type SiteInfo,
} from "@/lib/SiteContentContext";

type SectionTab =
  | "overview"
  | "events"
  | "team"
  | "faqs"
  | "partners"
  | "tracks"
  | "info"
  | "media";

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

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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

  useEffect(() => {
    setEventsDraft(site.events);
    setTeamDraft(site.teamMembers);
    setFaqsDraft(site.faqs);
    setSponsorsDraft(site.sponsors);
    setFeaturesDraft(site.features);
    setStackDraft(site.techStack);
    setInfoDraft(site.siteInfo);
  }, [
    site.events,
    site.teamMembers,
    site.faqs,
    site.sponsors,
    site.features,
    site.techStack,
    site.siteInfo,
  ]);

  // Event editor state
  const [eventSearch, setEventSearch] = useState("");
  const [eventFilter, setEventFilter] = useState<"all" | "upcoming" | "past">("all");
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const eventFileRef = useRef<HTMLInputElement | null>(null);

  // Team editor state
  const [teamGenFilter, setTeamGenFilter] = useState<number | "all">(2);
  const [teamSearch, setTeamSearch] = useState("");
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const memberFileRef = useRef<HTMLInputElement | null>(null);

  // Tech stack input
  const [newTech, setNewTech] = useState("");

  // Media library state
  const [mediaFolder, setMediaFolder] = useState<MediaFolder>("events");
  const [mediaItems, setMediaItems] = useState<BlobItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const mediaFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("elite_admin_key");
    if (saved) setAdminKey(saved);
  }, []);

  const showNotice = useCallback((type: "ok" | "err", text: string) => {
    setNotice({ type, text });
  }, []);

  const saveSection = async (section: string, data: unknown, label: string) => {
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
        body: JSON.stringify({ section, data }),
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

  const uploadToBlob = async (
    file: File,
    category: MediaFolder,
    label?: string
  ): Promise<string | null> => {
    if (!adminKey) return null;
    setUploading(true);
    setNotice(null);
    try {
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
      return json.url as string;
    } catch {
      showNotice("err", "Network error uploading image.");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const loadMedia = useCallback(
    async (key: string, folder: MediaFolder) => {
      setMediaLoading(true);
      try {
        const res = await fetch(`/api/media?category=${folder}`, {
          headers: { "x-admin-key": key },
        });
        const json = await res.json();
        if (!res.ok) {
          showNotice("err", json.error || "Could not load media.");
          setMediaItems([]);
          return;
        }
        setMediaItems(json.blobs || []);
      } catch {
        showNotice("err", "Network error loading media.");
      } finally {
        setMediaLoading(false);
      }
    },
    [showNotice]
  );

  useEffect(() => {
    if (adminKey && tab === "media") {
      void loadMedia(adminKey, mediaFolder);
    }
  }, [adminKey, tab, mediaFolder, loadMedia]);

  const deleteBlob = async (item: BlobItem) => {
    if (!adminKey) return;
    if (!window.confirm(`Permanently delete ${item.pathname} from Vercel Blob?`)) return;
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
      setMediaItems((prev) => prev.filter((i) => i.url !== item.url));
      showNotice("ok", "Image deleted from Vercel Blob.");
    } catch {
      showNotice("err", "Network error deleting image.");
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

  // --- Sign-In Screen ---
  if (!adminKey) {
    return (
      <main className="min-h-screen bg-[#F5F7FA] pt-32 pb-20 px-4">
        <div className="max-w-sm mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#1246B5] text-white flex items-center justify-center">
              <FaLock className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">
                Elite Club CMS
              </h1>
              <p className="text-xs text-slate-500">Manage site content without coding</p>
            </div>
          </div>

          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Admin key
              </label>
              <input
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="Enter ADMIN_UPLOAD_KEY"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#1246B5] text-white text-sm font-semibold hover:bg-[#0B2F80] transition-colors cursor-pointer"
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

  const navItems: { id: SectionTab; label: string; count?: number; icon: typeof FaThLarge }[] = [
    { id: "overview", label: "Overview", icon: FaThLarge },
    { id: "events", label: "Events", count: eventsDraft.length, icon: FaCalendarAlt },
    { id: "team", label: "Team Members", count: teamDraft.length, icon: FaUsers },
    { id: "faqs", label: "FAQs", count: faqsDraft.length, icon: FaQuestionCircle },
    { id: "partners", label: "Partners", count: sponsorsDraft.length, icon: FaBuilding },
    { id: "tracks", label: "Tracks & Stack", count: featuresDraft.length, icon: FaLayerGroup },
    { id: "info", label: "Club Info", icon: FaInfoCircle },
    { id: "media", label: "Media Library", icon: FaImage },
  ];

  // Filtered events
  const visibleEvents = eventsDraft.filter((ev) => {
    const matchFilter =
      eventFilter === "all" || (eventFilter === "upcoming" ? !ev.isPast : ev.isPast);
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
    const matchGen = teamGenFilter === "all" || m.generation === teamGenFilter;
    const q = teamSearch.trim().toLowerCase();
    const matchQuery =
      !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q);
    return matchGen && matchQuery;
  });

  return (
    <main className="min-h-screen bg-[#F5F7FA] pt-24 pb-20 px-4">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-60 shrink-0 bg-white border border-slate-200 rounded-2xl p-3 lg:sticky lg:top-24">
          <div className="px-3 py-2 mb-2 border-b border-slate-100">
            <h1 className="text-sm font-bold text-slate-900">Elite Club Admin</h1>
            <p className="text-[11px] text-slate-500">Live Site CMS</p>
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
                      ? "bg-[#1246B5] text-white"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-md ${
                        active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-3 pt-3 border-t border-slate-100">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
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
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-red-50 border-red-200 text-red-700"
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
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <h2 className="text-xl font-bold text-slate-900">Welcome back</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Everything currently shown on the website is already loaded here. Edit any
                  event, member, FAQ, partner, track, or contact detail and save—changes go live
                  instantly with no code edits or redeploys.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  { label: "Events", value: eventsDraft.length, hint: `${eventsDraft.filter((e) => !e.isPast).length} upcoming`, go: "events" as SectionTab },
                  { label: "Team Members", value: teamDraft.length, hint: "Gen-0, Gen-1, Gen-2", go: "team" as SectionTab },
                  { label: "FAQs", value: faqsDraft.length, hint: "Homepage accordion", go: "faqs" as SectionTab },
                  { label: "Partners", value: sponsorsDraft.length, hint: "Placement partners", go: "partners" as SectionTab },
                  { label: "ECS Tracks", value: featuresDraft.length, hint: `${stackDraft.length} tech pills`, go: "tracks" as SectionTab },
                  { label: "Club Info", value: "Live", hint: infoDraft.instagramHandle, go: "info" as SectionTab },
                ].map((card) => (
                  <button
                    key={card.label}
                    onClick={() => setTab(card.go)}
                    className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-[#1246B5] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-medium text-slate-500">{card.label}</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{card.value}</p>
                    <p className="text-xs text-[#1246B5] font-medium mt-1">{card.hint}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* EVENTS */}
          {tab === "events" && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Events</h2>
                  <p className="text-xs text-slate-500">
                    Edit demo events, upload posters, add registration links, or post new ones.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => void resetSection("events", "Events")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" />
                    Reset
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
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1246B5] text-white text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" />
                    New event
                  </button>
                </div>
              </div>

              {editingEvent && (
                <div className="bg-white border-2 border-[#1246B5]/40 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">
                      {eventsDraft.some((e) => e.id === editingEvent.id)
                        ? `Edit: ${editingEvent.title || "Event"}`
                        : "Add new event"}
                    </h3>
                    <button
                      onClick={() => setEditingEvent(null)}
                      className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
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
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        placeholder="Event title"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                      <select
                        value={editingEvent.type}
                        onChange={(e) => setEditingEvent({ ...editingEvent, type: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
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
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Time</label>
                      <input
                        type="text"
                        value={editingEvent.time}
                        onChange={(e) => setEditingEvent({ ...editingEvent, time: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Venue *</label>
                      <input
                        type="text"
                        value={editingEvent.venue || ""}
                        onChange={(e) => setEditingEvent({ ...editingEvent, venue: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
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
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Registered</label>
                        <input
                          type="number"
                          value={editingEvent.registered}
                          onChange={(e) => setEditingEvent({ ...editingEvent, registered: Number(e.target.value) })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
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
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      placeholder="https://forms.gle/..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={3}
                      value={editingEvent.description}
                      onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <FaUpload className="w-3 h-3" />
                        {uploading ? "Uploading..." : "Upload poster"}
                      </button>
                      {editingEvent.image && (
                        <button
                          type="button"
                          onClick={() => setEditingEvent({ ...editingEvent, image: "" })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <FaUnlink className="w-3 h-3" />
                          Remove poster
                        </button>
                      )}
                    </div>
                    {editingEvent.image && (
                      <div className="mt-2 h-32 w-full max-w-sm rounded-lg overflow-hidden border border-slate-200">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={editingEvent.image} alt="" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingEvent.isPast}
                      onChange={(e) => setEditingEvent({ ...editingEvent, isPast: e.target.checked })}
                    />
                    Mark as past event
                  </label>

                  <div className="flex gap-2">
                    <button
                      disabled={saving || !editingEvent.title.trim() || !editingEvent.date}
                      onClick={async () => {
                        const exists = eventsDraft.some((e) => e.id === editingEvent.id);
                        const next = exists
                          ? eventsDraft.map((e) => (e.id === editingEvent.id ? editingEvent : e))
                          : [editingEvent, ...eventsDraft];
                        setEventsDraft(next);
                        const ok = await saveSection("events", next, "Events");
                        if (ok) setEditingEvent(null);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#1246B5] text-white text-sm font-semibold hover:bg-[#0B2F80] disabled:opacity-60 cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save event"}
                    </button>
                    <button
                      onClick={() => setEditingEvent(null)}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <FaSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={eventSearch}
                      onChange={(e) => setEventSearch(e.target.value)}
                      placeholder="Search events..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    {(["all", "upcoming", "past"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setEventFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                          eventFilter === f
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-slate-200">
                  {visibleEvents.map((ev) => (
                    <div key={ev.id} className="p-4 flex flex-col sm:flex-row gap-4 items-start">
                      <div className="w-full sm:w-28 h-20 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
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
                          <h3 className="text-sm font-bold text-slate-900">{ev.title}</h3>
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                              ev.isPast ? "bg-slate-100 text-slate-600" : "bg-blue-50 text-[#1246B5]"
                            }`}
                          >
                            {ev.isPast ? "Past" : "Upcoming"}
                          </span>
                          <span className="text-[11px] text-slate-500">{ev.type}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {ev.date} · {ev.time} · {ev.venue || ev.location}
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
                        <div className="flex flex-wrap gap-2 mt-2.5">
                          <button
                            onClick={() => setEditingEvent({ ...ev })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <FaEdit className="w-3 h-3" /> Edit
                          </button>
                          <button
                            onClick={async () => {
                              const next = eventsDraft.map((e) =>
                                e.id === ev.id ? { ...e, isPast: !e.isPast } : e
                              );
                              setEventsDraft(next);
                              await saveSection("events", next, "Events");
                            }}
                            className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Mark {ev.isPast ? "Upcoming" : "Past"}
                          </button>
                          <button
                            onClick={async () => {
                              if (!window.confirm(`Delete "${ev.title}"?`)) return;
                              const next = eventsDraft.filter((e) => e.id !== ev.id);
                              setEventsDraft(next);
                              await saveSection("events", next, "Events");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <FaTrash className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {visibleEvents.length === 0 && (
                    <div className="p-8 text-center text-sm text-slate-500">No events match your filter.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TEAM MEMBERS */}
          {tab === "team" && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Team Members</h2>
                  <p className="text-xs text-slate-500">
                    Edit Gen-0, Gen-1, and Gen-2 rosters, upload or remove profile photos, or add new members.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => void resetSection("teamMembers", "Team Members")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" />
                    Reset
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1246B5] text-white text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" />
                    Add member
                  </button>
                </div>
              </div>

              {editingMember && (
                <div className="bg-white border-2 border-[#1246B5]/40 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">
                      {teamDraft.some((m) => m.id === editingMember.id)
                        ? `Edit: ${editingMember.name}`
                        : "Add new member"}
                    </h3>
                    <button
                      onClick={() => setEditingMember(null)}
                      className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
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
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Role *</label>
                      <input
                        type="text"
                        value={editingMember.role}
                        onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Generation</label>
                      <select
                        value={editingMember.generation}
                        onChange={(e) =>
                          setEditingMember({ ...editingMember, generation: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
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
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Short bio</label>
                    <textarea
                      rows={2}
                      value={editingMember.bio}
                      onChange={(e) => setEditingMember({ ...editingMember, bio: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Profile photo</label>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <FaUpload className="w-3 h-3" />
                        {uploading ? "Uploading..." : "Upload photo"}
                      </button>
                      {editingMember.image && (
                        <button
                          type="button"
                          onClick={() => setEditingMember({ ...editingMember, image: "" })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <FaUnlink className="w-3 h-3" />
                          Remove photo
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
                        const ok = await saveSection("teamMembers", next, "Team Members");
                        if (ok) setEditingMember(null);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#1246B5] text-white text-sm font-semibold hover:bg-[#0B2F80] disabled:opacity-60 cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save member"}
                    </button>
                    <button
                      onClick={() => setEditingMember(null)}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <FaSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={teamSearch}
                      onChange={(e) => setTeamSearch(e.target.value)}
                      placeholder="Search by name or role..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    {([2, 1, 0, "all"] as const).map((g) => (
                      <button
                        key={String(g)}
                        onClick={() => setTeamGenFilter(g)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                          teamGenFilter === g
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {g === "all" ? "All" : `Gen-${g}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                  {visibleTeam.map((m) => (
                    <div
                      key={m.id}
                      className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                          {m.image ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={m.image} alt={m.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xs font-bold text-slate-500">
                              {m.name.split(/\s+/).slice(0, 2).map((s) => s[0]).join("")}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 truncate">{m.name}</h3>
                          <p className="text-xs text-[#1246B5] font-medium truncate">{m.role}</p>
                          <p className="text-[11px] text-slate-500">Gen-{m.generation} · {m.year}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => setEditingMember({ ...m })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <FaEdit className="w-3 h-3" /> Edit
                        </button>
                        {m.image && (
                          <button
                            onClick={async () => {
                              const next = teamDraft.map((t) =>
                                t.id === m.id ? { ...t, image: "" } : t
                              );
                              setTeamDraft(next);
                              await saveSection("teamMembers", next, "Team Members");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-200 text-xs font-medium text-amber-700 hover:bg-amber-50 cursor-pointer"
                          >
                            <FaUnlink className="w-3 h-3" /> Remove photo
                          </button>
                        )}
                        <button
                          onClick={async () => {
                            if (!window.confirm(`Remove "${m.name}" from Gen-${m.generation}?`)) return;
                            const next = teamDraft.filter((t) => t.id !== m.id);
                            setTeamDraft(next);
                            await saveSection("teamMembers", next, "Team Members");
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <FaTrash className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* FAQS */}
          {tab === "faqs" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">FAQs</h2>
                  <p className="text-xs text-slate-500">Edit questions and answers shown on the homepage.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void resetSection("faqs", "FAQs")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" /> Reset
                  </button>
                  <button
                    onClick={() =>
                      setFaqsDraft([...faqsDraft, { id: Date.now(), question: "", answer: "" }])
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> Add FAQ
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => void saveSection("faqs", faqsDraft, "FAQs")}
                    className="px-4 py-2 rounded-lg bg-[#1246B5] text-white text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {faqsDraft.map((faq, idx) => (
                  <div key={faq.id} className="border border-slate-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => {
                          const next = [...faqsDraft];
                          next[idx] = { ...faq, question: e.target.value };
                          setFaqsDraft(next);
                        }}
                        placeholder="Question"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium"
                      />
                      <button
                        onClick={() => setFaqsDraft(faqsDraft.filter((f) => f.id !== faq.id))}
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
                      }}
                      placeholder="Answer"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PARTNERS */}
          {tab === "partners" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Placement Partners</h2>
                  <p className="text-xs text-slate-500">Manage partner names and tier badges.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void resetSection("sponsors", "Partners")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" /> Reset
                  </button>
                  <button
                    onClick={() =>
                      setSponsorsDraft([
                        ...sponsorsDraft,
                        { id: Date.now(), name: "", tier: "Recruiter", logo: "" },
                      ])
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    <FaPlus className="w-3 h-3" /> Add partner
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => void saveSection("sponsors", sponsorsDraft, "Partners")}
                    className="px-4 py-2 rounded-lg bg-[#1246B5] text-white text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sponsorsDraft.map((p, idx) => (
                  <div key={p.id} className="border border-slate-200 rounded-xl p-3 flex items-center gap-2">
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) => {
                        const next = [...sponsorsDraft];
                        next[idx] = { ...p, name: e.target.value };
                        setSponsorsDraft(next);
                      }}
                      placeholder="Partner name"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
                    />
                    <select
                      value={p.tier}
                      onChange={(e) => {
                        const next = [...sponsorsDraft];
                        next[idx] = { ...p, tier: e.target.value as Sponsor["tier"] };
                        setSponsorsDraft(next);
                      }}
                      className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {PARTNER_TIERS.map((tier) => (
                        <option key={tier} value={tier}>{tier}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => setSponsorsDraft(sponsorsDraft.filter((s) => s.id !== p.id))}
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
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">ECS Core Tracks</h2>
                    <p className="text-xs text-slate-500">Edit the 4 domain cards on the homepage.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => void resetSection("features", "ECS Tracks")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <FaUndo className="w-3 h-3" /> Reset
                    </button>
                    <button
                      disabled={saving}
                      onClick={() => void saveSection("features", featuresDraft, "ECS Tracks")}
                      className="px-4 py-2 rounded-lg bg-[#1246B5] text-white text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save tracks"}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {featuresDraft.map((feat, idx) => (
                    <div key={idx} className="border border-slate-200 rounded-xl p-4 space-y-2">
                      <input
                        type="text"
                        value={feat.title}
                        onChange={(e) => {
                          const next = [...featuresDraft];
                          next[idx] = { ...feat, title: e.target.value };
                          setFeaturesDraft(next);
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold"
                      />
                      <textarea
                        rows={2}
                        value={feat.description}
                        onChange={(e) => {
                          const next = [...featuresDraft];
                          next[idx] = { ...feat, description: e.target.value };
                          setFeaturesDraft(next);
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Tech Stack Marquee</h2>
                    <p className="text-xs text-slate-500">Add or remove technologies scrolling on the homepage.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => void resetSection("techStack", "Tech Stack")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <FaUndo className="w-3 h-3" /> Reset
                    </button>
                    <button
                      disabled={saving}
                      onClick={() => void saveSection("techStack", stackDraft, "Tech Stack")}
                      className="px-4 py-2 rounded-lg bg-[#1246B5] text-white text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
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
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                  <button
                    onClick={() => {
                      const val = newTech.trim();
                      if (!val) return;
                      setStackDraft([...stackDraft, val]);
                      setNewTech("");
                    }}
                    className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {stackDraft.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-slate-800"
                    >
                      {item}
                      <button
                        onClick={() => setStackDraft(stackDraft.filter((_, i) => i !== idx))}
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
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Club Info &amp; Contact</h2>
                  <p className="text-xs text-slate-500">Updates the Footer Instagram link, tagline, and campus contact details.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void resetSection("siteInfo", "Club Info")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <FaUndo className="w-3 h-3" /> Reset
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => void saveSection("siteInfo", infoDraft, "Club Info")}
                    className="px-4 py-2 rounded-lg bg-[#1246B5] text-white text-xs font-semibold hover:bg-[#0B2F80] cursor-pointer"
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
                    onChange={(e) => setInfoDraft({ ...infoDraft, instagramHandle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Instagram URL</label>
                  <input
                    type="url"
                    value={infoDraft.instagramUrl}
                    onChange={(e) => setInfoDraft({ ...infoDraft, instagramUrl: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={infoDraft.phone}
                    onChange={(e) => setInfoDraft({ ...infoDraft, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={infoDraft.email}
                    onChange={(e) => setInfoDraft({ ...infoDraft, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Campus address</label>
                <input
                  type="text"
                  value={infoDraft.address}
                  onChange={(e) => setInfoDraft({ ...infoDraft, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Footer tagline</label>
                <textarea
                  rows={2}
                  value={infoDraft.tagline}
                  onChange={(e) => setInfoDraft({ ...infoDraft, tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {/* MEDIA LIBRARY */}
          {tab === "media" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Media Library</h2>
                  <p className="text-xs text-slate-500">All files stored in your Vercel Blob folders.</p>
                </div>
                <div className="flex gap-2">
                  {(["events", "team"] as MediaFolder[]).map((folder) => (
                    <button
                      key={folder}
                      onClick={() => setMediaFolder(folder)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                        mediaFolder === folder
                          ? "bg-[#1246B5] text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {folder}/
                    </button>
                  ))}
                  <input
                    ref={mediaFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadToBlob(f, mediaFolder);
                      if (url) {
                        showNotice("ok", `Uploaded to ${mediaFolder}/`);
                        await loadMedia(adminKey, mediaFolder);
                      }
                    }}
                  />
                  <button
                    onClick={() => mediaFileRef.current?.click()}
                    disabled={uploading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    <FaUpload className="w-3 h-3" />
                    {uploading ? "Uploading..." : "Upload"}
                  </button>
                </div>
              </div>

              {mediaLoading ? (
                <div className="py-12 text-center text-sm text-slate-500">Loading files...</div>
              ) : mediaItems.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No images in <code>{mediaFolder}/</code> yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {mediaItems.map((item) => (
                    <div
                      key={item.url}
                      className="border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="h-40 w-full bg-slate-100 border-b border-slate-200">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={item.url} alt={item.pathname} className="w-full h-full object-cover" />
                        </div>
                        <div className="p-3">
                          <p className="text-xs font-semibold text-slate-800 truncate">{item.pathname}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {formatBytes(item.size)} · {new Date(item.uploadedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="px-3 pb-3 flex gap-2">
                        <button
                          onClick={() => void copyText(item.url)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {copiedUrl === item.url ? (
                            <FaCheck className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <FaCopy className="w-3 h-3" />
                          )}
                          {copiedUrl === item.url ? "Copied" : "Copy URL"}
                        </button>
                        <button
                          onClick={() => void deleteBlob(item)}
                          className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <FaTrash className="w-3 h-3" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
