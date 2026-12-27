"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import {
  FaCloudUploadAlt,
  FaLock,
  FaCopy,
  FaCheck,
  FaTrash,
  FaSignOutAlt,
  FaCalendarAlt,
  FaUsers,
  FaCode,
  FaSearch,
  FaTimes,
  FaCheckCircle,
} from "react-icons/fa";
import { events, teamMembers } from "@/lib/data";

type Category = "events" | "team";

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

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminUploadPage() {
  const [adminKey, setAdminKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [category, setCategory] = useState<Category>("events");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTargetId, setSelectedTargetId] = useState<number | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [items, setItems] = useState<BlobItem[]>([]);
  const [assignments, setAssignments] = useState<Assignments>({ team: {}, events: {} });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("elite_admin_key");
    if (saved) setAdminKey(saved);
  }, []);

  const options = useMemo<TargetOption[]>(() => {
    if (category === "team") {
      return teamMembers.map((m) => ({
        id: m.id,
        title: m.name,
        subtitle: `Gen-${m.generation} · ${m.role}`,
        slugBase: `${m.name}-gen-${m.generation}`,
      }));
    }
    return events.map((ev) => ({
      id: ev.id,
      title: ev.title,
      subtitle: `${ev.type} · ${ev.date}`,
      slugBase: ev.title,
    }));
  }, [category]);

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

  const fetchItems = useCallback(async (key: string, cat: Category) => {
    setLoading(true);
    setError("");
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
        setError(data.error || "Failed to load images.");
        setItems([]);
        return;
      }
      setItems(data.blobs || []);
    } catch {
      setError("Network error while loading images.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminKey) {
      void fetchItems(adminKey, category);
      void loadAssignments();
    }
  }, [adminKey, category, fetchItems, loadAssignments]);

  const switchCategory = (next: Category) => {
    setCategory(next);
    setSearchQuery("");
    setSelectedTargetId(null);
    setDropdownOpen(false);
    setError("");
    setSuccess("");
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    sessionStorage.setItem("elite_admin_key", trimmed);
    setAdminKey(trimmed);
    setKeyInput("");
  };

  const handleSignOut = () => {
    sessionStorage.removeItem("elite_admin_key");
    setAdminKey("");
    setItems([]);
    setError("");
    setSuccess("");
  };

  const assignImage = async (targetId: number, url: string, targetTitle?: string) => {
    if (!adminKey) return false;
    setError("");
    try {
      const res = await fetch("/api/media/assignments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({ category, targetId, url }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to assign image.");
        return false;
      }
      setAssignments({
        team: data?.team || {},
        events: data?.events || {},
      });
      const label = targetTitle || options.find((o) => o.id === targetId)?.title || `#${targetId}`;
      setSuccess(`Assigned live to ${label}! Refresh the page to see it on the site.`);
      return true;
    } catch {
      setError("Network error while assigning image.");
      return false;
    }
  };

  const uploadFile = async (file: File) => {
    if (!adminKey) return;
    setUploading(true);
    setError("");
    setSuccess("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category);
      if (selectedTarget) {
        formData.append("label", selectedTarget.slugBase);
      } else if (searchQuery.trim()) {
        formData.append("label", searchQuery.trim());
      }

      const res = await fetch("/api/media", {
        method: "POST",
        headers: { "x-admin-key": adminKey },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed.");
        return;
      }

      if (selectedTarget) {
        const assigned = await assignImage(selectedTarget.id, data.url, selectedTarget.title);
        if (assigned) {
          setSuccess(`Uploaded & assigned live to ${selectedTarget.title}!`);
        }
      } else {
        setSuccess(`Uploaded to ${data.pathname}. Pick a member/event below to assign it.`);
      }

      setSearchQuery("");
      setSelectedTargetId(null);
      await fetchItems(adminKey, category);
    } catch {
      setError("Network error during upload.");
    } finally {
      setUploading(false);
    }
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    void uploadFile(files[0]);
  };

  const handleDelete = async (url: string) => {
    if (!adminKey) return;
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/media", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Delete failed.");
        return;
      }
      setItems((prev) => prev.filter((item) => item.url !== url));
      setSuccess("Image deleted from Vercel Blob.");
    } catch {
      setError("Network error while deleting.");
    }
  };

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const getAssignedNames = (url: string): string[] => {
    const map = assignments[category];
    return Object.entries(map)
      .filter(([, assignedUrl]) => assignedUrl === url)
      .map(([id]) => options.find((o) => String(o.id) === id)?.title || `#${id}`);
  };

  if (!adminKey) {
    return (
      <main className="min-h-screen bg-[#F4F7FC] pt-32 pb-20 px-4">
        <div className="max-w-md mx-auto crav-sticker rounded-3xl bg-white p-8 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#1246B5] text-[#F2A900] border-2 border-[#091529] shadow-[4px_4px_0_0_#091529] flex items-center justify-center">
            <FaLock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-4xl text-[#091529] uppercase leading-none mb-2">
            MEDIA <span className="text-[#1246B5]">VAULT</span>
          </h1>
          <p className="text-xs text-[#43526B] font-medium mb-6">
            Protected Vercel Blob uploader for Elite Club event posters &amp; member photos.
          </p>

          <form onSubmit={handleUnlock} className="space-y-4">
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Enter ADMIN_UPLOAD_KEY"
              className="w-full px-4 py-3 rounded-2xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-semibold text-[#091529] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
              required
            />
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider border-2 border-[#091529] shadow-[4px_4px_0_0_#091529] hover:bg-[#0B2F80] transition-colors cursor-pointer"
            >
              Unlock Vault
            </button>
          </form>

          {error && (
            <p className="mt-4 text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F4F7FC] pt-28 pb-20 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[11px] font-black uppercase tracking-wider text-[#091529] mb-2">
              Vercel Blob · Live Assign
            </span>
            <h1 className="font-display text-4xl sm:text-5xl text-[#091529] uppercase leading-none">
              CLUB MEDIA <span className="text-[#1246B5]">UPLOADER</span>
            </h1>
          </div>

          <button
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border-2 border-[#091529] shadow-[3px_3px_0_0_#091529] text-xs font-bold text-[#091529] hover:bg-[#E4ECFA] cursor-pointer"
          >
            <FaSignOutAlt className="w-3.5 h-3.5" />
            Lock Vault
          </button>
        </div>

        {/* Category tabs */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={() => switchCategory("events")}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider border-2 border-[#091529] transition-all cursor-pointer ${
              category === "events"
                ? "bg-[#1246B5] text-[#F4F7FC] shadow-[4px_4px_0_0_#091529]"
                : "bg-white text-[#091529] hover:bg-[#E4ECFA]"
            }`}
          >
            <FaCalendarAlt className="w-3.5 h-3.5" />
            Events (events/)
          </button>
          <button
            onClick={() => switchCategory("team")}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider border-2 border-[#091529] transition-all cursor-pointer ${
              category === "team"
                ? "bg-[#1246B5] text-[#F4F7FC] shadow-[4px_4px_0_0_#091529]"
                : "bg-white text-[#091529] hover:bg-[#E4ECFA]"
            }`}
          >
            <FaUsers className="w-3.5 h-3.5" />
            Team Photos (team/)
          </button>
        </div>

        {/* Upload Dropzone + Searchable Member/Event Picker */}
        <div className="crav-sticker rounded-3xl bg-white p-6 mb-8">
          <div className="mb-5 relative max-w-lg">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-1.5">
              {category === "team"
                ? "Search & Select Member to Assign Photo"
                : "Search & Select Event to Assign Poster"}
            </label>

            {selectedTarget ? (
              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#E4ECFA] border-2 border-[#1246B5]">
                <div>
                  <p className="text-sm font-extrabold text-[#091529] flex items-center gap-1.5">
                    <FaCheckCircle className="w-3.5 h-3.5 text-[#1246B5]" />
                    {selectedTarget.title}
                  </p>
                  <p className="text-[11px] font-semibold text-[#43526B]">
                    {selectedTarget.subtitle} — uploaded image will auto-assign live
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTargetId(null)}
                  className="p-1.5 rounded-full bg-white border border-[#091529] text-[#091529] hover:bg-red-50 cursor-pointer"
                  aria-label="Clear selection"
                >
                  <FaTimes className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <FaSearch className="w-3.5 h-3.5 text-[#43526B] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setDropdownOpen(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setDropdownOpen(true);
                    }}
                    placeholder={
                      category === "team"
                        ? "Type name, role, or gen-2..."
                        : "Type event name, hackathon, workshop..."
                    }
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-medium text-[#091529] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
                  />
                </div>

                {dropdownOpen && (
                  <div className="mt-1.5 max-h-60 overflow-y-auto rounded-2xl bg-white border-2 border-[#091529] shadow-[4px_4px_0_0_#091529] divide-y divide-[#091529]/10 z-20 relative">
                    {filteredOptions.length === 0 ? (
                      <div className="px-4 py-3 text-xs font-medium text-[#43526B]">
                        No matching {category === "team" ? "members" : "events"}. You can still upload directly below.
                      </div>
                    ) : (
                      filteredOptions.map((opt) => {
                        const hasAssigned = Boolean(assignments[category][String(opt.id)]);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSelectedTargetId(opt.id);
                              setSearchQuery("");
                              setDropdownOpen(false);
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-[#E4ECFA] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div>
                              <p className="text-sm font-bold text-[#091529]">{opt.title}</p>
                              <p className="text-[11px] font-medium text-[#43526B]">{opt.subtitle}</p>
                            </div>
                            {hasAssigned && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase">
                                Assigned
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                    <button
                      type="button"
                      onClick={() => setDropdownOpen(false)}
                      className="w-full text-center py-2 text-[11px] font-bold text-[#43526B] hover:bg-[#F4F7FC] cursor-pointer"
                    >
                      Close list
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
              handleFilesSelected(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer ${
              dragActive
                ? "border-[#1246B5] bg-[#E4ECFA]"
                : "border-[#091529]/40 bg-[#F4F7FC] hover:border-[#1246B5]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => handleFilesSelected(e.target.files)}
            />
            <FaCloudUploadAlt className="w-10 h-10 text-[#1246B5] mx-auto mb-3" />
            <p className="font-display text-2xl text-[#091529] uppercase leading-none mb-1">
              {uploading
                ? "Uploading to Vercel Blob..."
                : selectedTarget
                  ? `Drop photo for ${selectedTarget.title}`
                  : `Drop image to upload to ${category}/`}
            </p>
            <p className="text-xs text-[#43526B] font-medium">
              JPG, PNG, WebP, or GIF · Max 5 MB · Filename cleaned automatically (lowercase, hyphens)
            </p>
          </div>

          {error && (
            <p className="mt-4 text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}
          {success && (
            <p className="mt-4 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
              {success}
            </p>
          )}
        </div>

        {/* Sorted Blob Grid */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-3xl text-[#091529] uppercase leading-none">
            {category === "events" ? "EVENT IMAGES" : "TEAM PHOTOS"}{" "}
            <span className="text-[#1246B5]">({items.length})</span>
          </h2>
        </div>

        {loading ? (
          <div className="crav-sticker rounded-3xl bg-white p-12 text-center text-sm font-bold text-[#43526B]">
            Loading from Vercel Blob...
          </div>
        ) : items.length === 0 ? (
          <div className="crav-sticker rounded-3xl bg-white p-12 text-center text-sm font-bold text-[#43526B]">
            No images uploaded in <code>{category}/</code> yet. Drop your first one above!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item) => {
              const snippet = `image: "${item.url}",`;
              const assignedNames = getAssignedNames(item.url);
              return (
                <motion.div
                  key={item.url}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="crav-sticker-sm rounded-2xl bg-white overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-44 w-full bg-[#E4ECFA] border-b-2 border-[#091529]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.pathname}
                        className="w-full h-full object-cover"
                      />
                      {assignedNames.length > 0 && (
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold uppercase border border-[#091529] shadow-[2px_2px_0_0_#091529]">
                          {assignedNames.join(", ")}
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="text-xs font-extrabold text-[#091529] truncate">
                        {item.pathname}
                      </p>
                      <p className="text-[11px] font-medium text-[#43526B] mt-0.5">
                        {formatBytes(item.size)} ·{" "}
                        {new Date(item.uploadedAt).toLocaleDateString()}
                      </p>

                      {/* Quick assign dropdown */}
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (val) {
                            void assignImage(val, item.url);
                            e.target.value = "";
                          }
                        }}
                        className="mt-3 w-full px-3 py-2 rounded-xl bg-[#F4F7FC] border border-[#091529]/40 text-xs font-bold text-[#091529] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
                      >
                        <option value="">
                          {category === "team" ? "Assign to member..." : "Assign to event..."}
                        </option>
                        {options.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.title} ({opt.subtitle})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="px-4 pb-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => copyText(item.url, `url-${item.url}`)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-[#1246B5] text-[#F4F7FC] text-[11px] font-bold uppercase cursor-pointer"
                    >
                      {copiedId === `url-${item.url}` ? (
                        <FaCheck className="w-3 h-3" />
                      ) : (
                        <FaCopy className="w-3 h-3" />
                      )}
                      {copiedId === `url-${item.url}` ? "Copied" : "Copy URL"}
                    </button>
                    <button
                      onClick={() => copyText(snippet, `snip-${item.url}`)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-full bg-[#F2A900] text-[#091529] border border-[#091529] text-[11px] font-bold uppercase cursor-pointer"
                      title="Copy data.ts line"
                    >
                      {copiedId === `snip-${item.url}` ? (
                        <FaCheck className="w-3 h-3" />
                      ) : (
                        <FaCode className="w-3 h-3" />
                      )}
                      Snippet
                    </button>
                    <button
                      onClick={() => handleDelete(item.url)}
                      className="p-2 rounded-full bg-white border border-[#091529] text-red-600 hover:bg-red-50 cursor-pointer"
                      aria-label="Delete image"
                    >
                      <FaTrash className="w-3 h-3" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
