"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  FaCalendarAlt,
  FaUsers,
  FaImage,
  FaPlus,
  FaTrash,
  FaEdit,
  FaSearch,
  FaTimes,
  FaCopy,
  FaCheck,
  FaExternalLinkAlt,
  FaLock,
  FaSignOutAlt,
  FaUpload,
  FaUnlink,
} from "react-icons/fa";
import type { Event } from "@/types";
import { events as staticEvents, teamMembers } from "@/lib/data";

type Tab = "events" | "team" | "posters";
type MediaCategory = "events" | "team";

interface BlobItem {
  url: string;
  pathname: string;
  size: number;
  uploadedAt: string;
}

interface Assignments {
  team: Record<string, string>;
  events: Record<string, string>;
}

interface TargetOption {
  id: number;
  title: string;
  subtitle: string;
  slugBase: string;
}

const EVENT_TYPES = ["Workshop", "Hackathon", "Bootcamp", "Seminar", "Competition"];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const EMPTY_FORM = {
  id: undefined as number | undefined,
  title: "",
  type: "Workshop",
  date: "",
  time: "10:00 AM - 01:00 PM",
  venue: "",
  spots: "60",
  registered: "0",
  registrationLink: "",
  description: "",
  image: "",
  isPast: false,
};

export default function AdminDashboard() {
  const [adminKey, setAdminKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [tab, setTab] = useState<Tab>("events");

  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Events manager state
  const [customEvents, setCustomEvents] = useState<Event[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const posterInputRef = useRef<HTMLInputElement | null>(null);

  // Media manager state
  const [items, setItems] = useState<BlobItem[]>([]);
  const [assignments, setAssignments] = useState<Assignments>({ team: {}, events: {} });
  const [mediaLoading, setMediaLoading] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTargetId, setSelectedTargetId] = useState<number | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mediaCategory: MediaCategory = tab === "team" ? "team" : "events";

  useEffect(() => {
    const saved = sessionStorage.getItem("elite_admin_key");
    if (saved) setAdminKey(saved);
  }, []);

  const showNotice = useCallback((type: "ok" | "err", text: string) => {
    setNotice({ type, text });
  }, []);

  const loadCustomEvents = useCallback(async () => {
    setEventsLoading(true);
    try {
      const res = await fetch("/api/events", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { events?: Event[] };
        setCustomEvents(Array.isArray(data?.events) ? data.events : []);
      }
    } catch {
      // ignore
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const loadAssignments = useCallback(async () => {
    try {
      const res = await fetch("/api/media/assignments", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as Partial<Assignments>;
        setAssignments({
          team: data?.team && typeof data.team === "object" ? data.team : {},
          events: data?.events && typeof data.events === "object" ? data.events : {},
        });
      }
    } catch {
      // ignore
    }
  }, []);

  const loadMedia = useCallback(
    async (key: string, cat: MediaCategory) => {
      setMediaLoading(true);
      try {
        const res = await fetch(`/api/media?category=${cat}`, {
          headers: { "x-admin-key": key },
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401) {
            sessionStorage.removeItem("elite_admin_key");
            setAdminKey("");
          }
          showNotice("err", data.error || "Could not load images.");
          setItems([]);
          return;
        }
        setItems(data.blobs || []);
      } catch {
        showNotice("err", "Network error loading images.");
      } finally {
        setMediaLoading(false);
      }
    },
    [showNotice]
  );

  useEffect(() => {
    if (!adminKey) return;
    void loadCustomEvents();
    void loadAssignments();
  }, [adminKey, loadCustomEvents, loadAssignments]);

  useEffect(() => {
    if (!adminKey) return;
    if (tab === "team" || tab === "posters") {
      void loadMedia(adminKey, tab === "team" ? "team" : "events");
    }
  }, [adminKey, tab, loadMedia]);

  const allEvents = useMemo(() => [...customEvents, ...staticEvents], [customEvents]);

  const options = useMemo<TargetOption[]>(() => {
    if (mediaCategory === "team") {
      return teamMembers.map((m) => ({
        id: m.id,
        title: m.name,
        subtitle: `Gen-${m.generation} · ${m.role}`,
        slugBase: `${m.name}-gen-${m.generation}`,
      }));
    }
    return allEvents.map((ev) => ({
      id: ev.id,
      title: ev.title,
      subtitle: `${ev.type} · ${ev.date}`,
      slugBase: ev.title,
    }));
  }, [mediaCategory, allEvents]);

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.title.toLowerCase().includes(q) ||
        opt.subtitle.toLowerCase().includes(q)
    );
  }, [options, searchQuery]);

  const selectedTarget = useMemo(
    () => options.find((o) => o.id === selectedTargetId) || null,
    [options, selectedTargetId]
  );

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    sessionStorage.setItem("elite_admin_key", trimmed);
    setAdminKey(trimmed);
    setKeyInput("");
    setNotice(null);
  };

  const handleLock = () => {
    sessionStorage.removeItem("elite_admin_key");
    setAdminKey("");
    setItems([]);
    setNotice(null);
  };

  const switchTab = (next: Tab) => {
    setTab(next);
    setSearchQuery("");
    setSelectedTargetId(null);
    setDropdownOpen(false);
    setNotice(null);
  };

  // --- Events CRUD ---
  const handlePosterUploadForEvent = async (file: File) => {
    if (!adminKey) return;
    setUploadingPoster(true);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", "events");
      if (form.title.trim()) formData.append("label", form.title.trim());

      const res = await fetch("/api/media", {
        method: "POST",
        headers: { "x-admin-key": adminKey },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Poster upload failed.");
        return;
      }
      setForm((prev) => ({ ...prev, image: data.url }));
      showNotice("ok", "Poster uploaded. Click Save Event to publish.");
    } catch {
      showNotice("err", "Network error uploading poster.");
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminKey) return;
    setSavingEvent(true);
    setNotice(null);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({
          id: form.id,
          title: form.title,
          type: form.type,
          date: form.date,
          time: form.time,
          venue: form.venue,
          spots: Number(form.spots) || 60,
          registered: Number(form.registered) || 0,
          registrationLink: form.registrationLink,
          description: form.description,
          image: form.image,
          isPast: form.isPast,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          sessionStorage.removeItem("elite_admin_key");
          setAdminKey("");
        }
        showNotice("err", data.error || "Could not save event.");
        return;
      }
      setCustomEvents(data.events || []);
      const wasEdit = Boolean(form.id);
      setForm(EMPTY_FORM);
      showNotice("ok", wasEdit ? "Event updated." : "Event published live to the website.");
    } catch {
      showNotice("err", "Network error saving event.");
    } finally {
      setSavingEvent(false);
    }
  };

  const handleTogglePast = async (ev: Event) => {
    if (!adminKey) return;
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({ ...ev, isPast: !ev.isPast }),
      });
      const data = await res.json();
      if (res.ok) {
        setCustomEvents(data.events || []);
        showNotice("ok", `"${ev.title}" moved to ${!ev.isPast ? "Past" : "Upcoming"}.`);
      } else {
        showNotice("err", data.error || "Could not update status.");
      }
    } catch {
      showNotice("err", "Network error updating event.");
    }
  };

  const handleDeleteEvent = async (ev: Event) => {
    if (!adminKey) return;
    if (!window.confirm(`Delete "${ev.title}" from the live website?`)) return;
    try {
      const res = await fetch("/api/events", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({ id: ev.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setCustomEvents(data.events || []);
        if (form.id === ev.id) setForm(EMPTY_FORM);
        showNotice("ok", `"${ev.title}" deleted.`);
      } else {
        showNotice("err", data.error || "Could not delete event.");
      }
    } catch {
      showNotice("err", "Network error deleting event.");
    }
  };

  // --- Media Assign / Unassign / Upload / Delete ---
  const assignImage = async (targetId: number, url: string, cat: MediaCategory = mediaCategory) => {
    if (!adminKey) return false;
    try {
      const res = await fetch("/api/media/assignments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({ category: cat, targetId, url }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not assign image.");
        return false;
      }
      setAssignments({ team: data.team || {}, events: data.events || {} });
      const label = options.find((o) => o.id === targetId)?.title || `#${targetId}`;
      showNotice("ok", `Assigned photo to ${label}.`);
      return true;
    } catch {
      showNotice("err", "Network error assigning image.");
      return false;
    }
  };

  const unassignImage = async (targetId: string | number, cat: MediaCategory = mediaCategory) => {
    if (!adminKey) return;
    const label = options.find((o) => String(o.id) === String(targetId))?.title || `#${targetId}`;
    try {
      const res = await fetch("/api/media/assignments", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({ category: cat, targetId }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not remove assignment.");
        return;
      }
      setAssignments({ team: data.team || {}, events: data.events || {} });
      showNotice("ok", `Removed photo assignment from ${label}.`);
    } catch {
      showNotice("err", "Network error removing assignment.");
    }
  };

  const uploadMediaFile = async (file: File) => {
    if (!adminKey) return;
    setUploadingMedia(true);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", mediaCategory);
      if (selectedTarget) formData.append("label", selectedTarget.slugBase);
      else if (searchQuery.trim()) formData.append("label", searchQuery.trim());

      const res = await fetch("/api/media", {
        method: "POST",
        headers: { "x-admin-key": adminKey },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Upload failed.");
        return;
      }

      if (selectedTarget) {
        await assignImage(selectedTarget.id, data.url, mediaCategory);
      } else {
        showNotice("ok", `Uploaded ${data.pathname}. You can assign it below.`);
      }

      setSearchQuery("");
      setSelectedTargetId(null);
      await loadMedia(adminKey, mediaCategory);
    } catch {
      showNotice("err", "Network error during upload.");
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleDeleteBlob = async (item: BlobItem) => {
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
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Delete failed.");
        return;
      }
      // Also clear any assignments pointing to this deleted image
      const assignedIds = Object.entries(assignments[mediaCategory])
        .filter(([, u]) => u === item.url)
        .map(([id]) => id);
      for (const id of assignedIds) {
        await fetch("/api/media/assignments", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": adminKey,
          },
          body: JSON.stringify({ category: mediaCategory, targetId: id }),
        });
      }
      setItems((prev) => prev.filter((i) => i.url !== item.url));
      await loadAssignments();
      showNotice("ok", "Image deleted.");
    } catch {
      showNotice("err", "Network error deleting image.");
    }
  };

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(url);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const getAssignedEntries = (url: string): { id: string; title: string }[] => {
    return Object.entries(assignments[mediaCategory])
      .filter(([, u]) => u === url)
      .map(([id]) => ({
        id,
        title: options.find((o) => String(o.id) === id)?.title || `#${id}`,
      }));
  };

  // --- Sign-In View ---
  if (!adminKey) {
    return (
      <main className="min-h-screen bg-[#F5F7FA] pt-32 pb-20 px-4">
        <div className="max-w-sm mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-[#1246B5] text-white flex items-center justify-center">
              <FaLock className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">
                Elite Club Admin
              </h1>
              <p className="text-xs text-slate-500">AIKTC · Dept. of ECS</p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Admin key
              </label>
              <input
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="Enter your upload key"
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

  return (
    <main className="min-h-screen bg-[#F5F7FA] pt-24 pb-20 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Club Admin</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Post upcoming events, manage registration links, and update member or event photos.
            </p>
          </div>
          <button
            onClick={handleLock}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <FaSignOutAlt className="w-3 h-3" />
            Sign out
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: "events" as Tab, label: "Events", count: customEvents.length, icon: FaCalendarAlt },
            { id: "team" as Tab, label: "Member Photos", count: Object.keys(assignments.team).length, icon: FaUsers },
            { id: "posters" as Tab, label: "Event Posters", count: Object.keys(assignments.events).length, icon: FaImage },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => switchTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1246B5] text-white border-[#1246B5]"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-md ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Inline Notice Banner */}
        {notice && (
          <div
            className={`mb-6 flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm border ${
              notice.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            <span>{notice.text}</span>
            <button
              onClick={() => setNotice(null)}
              className="p-1 rounded hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss"
            >
              <FaTimes className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* TAB 1: EVENTS MANAGER */}
        {tab === "events" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Form */}
            <form
              onSubmit={handleSaveEvent}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {form.id ? "Edit event" : "Post upcoming event"}
                </h2>
                {form.id && (
                  <button
                    type="button"
                    onClick={() => setForm(EMPTY_FORM)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Cancel edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Event title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. ESP32 & IoT Hands-On Lab"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Time</label>
                  <input
                    type="text"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    placeholder="10:00 AM - 01:00 PM"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Venue *</label>
                  <input
                    type="text"
                    required
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    placeholder="ECS Lab 302"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Total spots</label>
                  <input
                    type="number"
                    min={1}
                    value={form.spots}
                    onChange={(e) => setForm({ ...form, spots: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Registered</label>
                  <input
                    type="number"
                    min={0}
                    value={form.registered}
                    onChange={(e) => setForm({ ...form, registered: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Registration form link
                </label>
                <input
                  type="url"
                  value={form.registrationLink}
                  onChange={(e) => setForm({ ...form, registrationLink: e.target.value })}
                  placeholder="https://forms.gle/..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short summary of what students will learn or build..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Event poster
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={posterInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handlePosterUploadForEvent(f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => posterInputRef.current?.click()}
                    disabled={uploadingPoster}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <FaUpload className="w-3 h-3" />
                    {uploadingPoster ? "Uploading..." : "Upload poster"}
                  </button>
                  {form.image && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, image: "" })}
                      className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                    >
                      Remove poster
                    </button>
                  )}
                </div>
                {form.image && (
                  <div className="mt-2 rounded-lg overflow-hidden border border-slate-200 h-28 w-full bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={form.image} alt="Event poster preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPast}
                  onChange={(e) => setForm({ ...form, isPast: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Mark as past event
              </label>

              <button
                type="submit"
                disabled={savingEvent}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#1246B5] text-white text-sm font-semibold hover:bg-[#0B2F80] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <FaPlus className="w-3.5 h-3.5" />
                {savingEvent ? "Saving..." : form.id ? "Save changes" : "Publish event"}
              </button>
            </form>

            {/* Posted Events List */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Live posted events ({customEvents.length})
                </h2>
                <span className="text-xs text-slate-500">Shown first on /events</span>
              </div>

              {eventsLoading ? (
                <div className="p-10 text-center text-sm text-slate-500">Loading events...</div>
              ) : customEvents.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No custom events posted yet. Use the form on the left to publish your first event.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {customEvents.map((ev) => (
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
                          <h3 className="text-sm font-bold text-slate-900 truncate">{ev.title}</h3>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                              ev.isPast
                                ? "bg-slate-100 text-slate-600"
                                : "bg-blue-50 text-[#1246B5]"
                            }`}
                          >
                            {ev.isPast ? "Past" : "Upcoming"}
                          </span>
                          <span className="text-[11px] text-slate-500">{ev.type}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {ev.date} · {ev.time} · {ev.venue}
                        </p>
                        {ev.registrationLink && ev.registrationLink !== "#" && (
                          <a
                            href={ev.registrationLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1246B5] hover:underline mt-1"
                          >
                            Registration form
                            <FaExternalLinkAlt className="w-2.5 h-2.5" />
                          </a>
                        )}

                        <div className="flex flex-wrap gap-2 mt-3">
                          <button
                            onClick={() =>
                              setForm({
                                id: ev.id,
                                title: ev.title,
                                type: ev.type,
                                date: ev.date,
                                time: ev.time,
                                venue: ev.venue || "",
                                spots: String(ev.spots ?? 60),
                                registered: String(ev.registered ?? 0),
                                registrationLink: ev.registrationLink === "#" ? "" : ev.registrationLink || "",
                                description: ev.description,
                                image: ev.image || "",
                                isPast: ev.isPast,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <FaEdit className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            onClick={() => void handleTogglePast(ev)}
                            className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Move to {ev.isPast ? "Upcoming" : "Past"}
                          </button>
                          <button
                            onClick={() => void handleDeleteEvent(ev)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <FaTrash className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TABS 2 & 3: MEMBER PHOTOS / EVENT POSTERS */}
        {(tab === "team" || tab === "posters") && (
          <div className="space-y-6">
            {/* Upload card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                {mediaCategory === "team" ? "Upload & assign member photo" : "Upload & assign event poster"}
              </h2>

              <div className="mb-4 relative max-w-md">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {mediaCategory === "team" ? "Select member (optional)" : "Select event (optional)"}
                </label>

                {selectedTarget ? (
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-blue-50 border border-[#1246B5]/30">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{selectedTarget.title}</p>
                      <p className="text-xs text-slate-600">{selectedTarget.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedTargetId(null)}
                      className="p-1.5 rounded-md text-slate-600 hover:bg-white cursor-pointer"
                      aria-label="Clear selection"
                    >
                      <FaTimes className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <FaSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onFocus={() => setDropdownOpen(true)}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setDropdownOpen(true);
                        }}
                        placeholder={
                          mediaCategory === "team"
                            ? "Search member by name, role, or gen-2..."
                            : "Search event by title or type..."
                        }
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                      />
                    </div>
                    {dropdownOpen && (
                      <div className="mt-1 max-h-56 overflow-y-auto rounded-lg bg-white border border-slate-200 shadow-lg divide-y divide-slate-100 absolute left-0 right-0 z-20">
                        {filteredOptions.length === 0 ? (
                          <div className="px-3.5 py-2.5 text-xs text-slate-500">No matches found.</div>
                        ) : (
                          filteredOptions.map((opt) => {
                            const hasPhoto = Boolean(assignments[mediaCategory][String(opt.id)]);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  setSelectedTargetId(opt.id);
                                  setSearchQuery("");
                                  setDropdownOpen(false);
                                }}
                                className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <div>
                                  <p className="text-sm font-medium text-slate-900">{opt.title}</p>
                                  <p className="text-xs text-slate-500">{opt.subtitle}</p>
                                </div>
                                {hasPhoto && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                                    Has photo
                                  </span>
                                )}
                              </button>
                            );
                          })
                        )}
                        <button
                          type="button"
                          onClick={() => setDropdownOpen(false)}
                          className="w-full text-center py-2 text-xs text-slate-500 hover:bg-slate-50 cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) void uploadMediaFile(f);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
                  dragActive
                    ? "border-[#1246B5] bg-blue-50"
                    : "border-slate-300 bg-slate-50 hover:border-[#1246B5]"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadMediaFile(f);
                  }}
                />
                <FaUpload className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-800">
                  {uploadingMedia
                    ? "Uploading..."
                    : selectedTarget
                      ? `Drop image here to assign to ${selectedTarget.title}`
                      : "Click or drag an image to upload"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  JPG, PNG, WebP, or GIF · Max 5 MB
                </p>
              </div>
            </div>

            {/* Uploaded Images Grid */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  Uploaded files ({items.length})
                </h2>
              </div>

              {mediaLoading ? (
                <div className="py-12 text-center text-sm text-slate-500">Loading images...</div>
              ) : items.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No images uploaded here yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {items.map((item) => {
                    const assignedList = getAssignedEntries(item.url);
                    return (
                      <div
                        key={item.url}
                        className="rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between bg-white"
                      >
                        <div>
                          <div className="h-44 w-full bg-slate-100 border-b border-slate-200">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.url}
                              alt={item.pathname}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="p-3.5 space-y-2.5">
                            <div>
                              <p className="text-xs font-semibold text-slate-800 truncate">
                                {item.pathname}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {formatBytes(item.size)} ·{" "}
                                {new Date(item.uploadedAt).toLocaleDateString()}
                              </p>
                            </div>

                            {assignedList.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {assignedList.map((entry) => (
                                  <span
                                    key={entry.id}
                                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium"
                                  >
                                    {entry.title}
                                    <button
                                      type="button"
                                      onClick={() => void unassignImage(entry.id)}
                                      className="text-emerald-700 hover:text-red-600 cursor-pointer"
                                      title={`Remove assignment from ${entry.title}`}
                                      aria-label={`Unassign from ${entry.title}`}
                                    >
                                      <FaUnlink className="w-2.5 h-2.5" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}

                            <select
                              defaultValue=""
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                if (val) {
                                  void assignImage(val, item.url);
                                  e.target.value = "";
                                }
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#1246B5]/30 focus:border-[#1246B5]"
                            >
                              <option value="">
                                {mediaCategory === "team" ? "Assign to member..." : "Assign to event..."}
                              </option>
                              {options.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.title} ({opt.subtitle})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="px-3.5 pb-3.5 flex items-center gap-2">
                          <button
                            onClick={() => void copyUrl(item.url)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {copiedId === item.url ? (
                              <FaCheck className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <FaCopy className="w-3 h-3" />
                            )}
                            {copiedId === item.url ? "Copied" : "Copy URL"}
                          </button>
                          <button
                            onClick={() => void handleDeleteBlob(item)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete image from Vercel Blob"
                          >
                            <FaTrash className="w-3 h-3" />
                            Delete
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
      </div>
    </main>
  );
}
