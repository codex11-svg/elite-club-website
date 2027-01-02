"use client";

import { useState, useRef, useEffect } from "react";
import {
  FaPlus,
  FaTrash,
  FaEdit,
  FaUpload,
  FaTimes,
  FaCheck,
  FaSearch,
  FaStar,
  FaRegStar,
  FaEye,
  FaEyeSlash,
  FaArrowUp,
  FaArrowDown,
  FaExternalLinkAlt,
  FaPhotoVideo,
  FaCompressArrowsAlt,
  FaCheckCircle,
  FaExclamationCircle,
} from "react-icons/fa";
import type { MediaPost } from "@/types";
import { compressImageToWebp, formatBytes } from "@/lib/imageToWebp";

interface MediaShowcaseManagerProps {
  posts: MediaPost[];
  readOnly?: boolean;
  onSave: (next: MediaPost[], prev: MediaPost[], label: string, allowUndo?: boolean) => Promise<boolean>;
  onToast: (type: "ok" | "err" | "info", text: string) => void;
}

interface UploadQueueItem {
  id: string;
  name: string;
  status: "compressing" | "uploading" | "done" | "error";
  originalSize: number;
  compressedSize?: number;
  savedPercent?: number;
  converted?: boolean;
  error?: string;
}

const CATEGORIES: MediaPost["category"][] = [
  "Events",
  "Celebrations",
  "Workshops",
  "Campus",
];

const QUALITY_PRESETS = [
  { label: "Balanced (86% · recommended)", value: 0.86 },
  { label: "Max Quality (94%)", value: 0.94 },
  { label: "Compact (76%)", value: 0.76 },
] as const;

const emptyPost = (): MediaPost => ({
  id: Date.now() + Math.floor(Math.random() * 10000),
  title: "",
  category: "Events",
  date: new Date().toISOString().slice(0, 10),
  caption: "",
  image: "",
  featured: false,
  isHidden: false,
});

export default function MediaShowcaseManager({
  posts,
  readOnly = false,
  onSave,
  onToast,
}: MediaShowcaseManagerProps) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [catFilter, setCatFilter] = useState<"All" | MediaPost["category"]>("All");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [editing, setEditing] = useState<MediaPost | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadCat, setUploadCat] = useState<MediaPost["category"]>("Events");
  const [webpQuality, setWebpQuality] = useState<number>(0.86);
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const singleInputRef = useRef<HTMLInputElement | null>(null);

  // Debounce search input (300 ms) so large galleries filter smoothly
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim().toLowerCase()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);


  const filtered = posts.filter((p) => {
    if (catFilter !== "All" && p.category !== catFilter) return false;
    if (!debouncedSearch) return true;
    return (
      p.title.toLowerCase().includes(debouncedSearch) ||
      p.caption.toLowerCase().includes(debouncedSearch) ||
      p.category.toLowerCase().includes(debouncedSearch) ||
      p.date.toLowerCase().includes(debouncedSearch)
    );
  });

  const uploadSingleFile = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", "showcase");
    const res = await fetch("/api/media", {
      method: "POST",
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || `Failed to upload ${file.name}`);
    }
    return json.url || json.blob?.url || null;
  };

  const updateQueueItem = (id: string, patch: Partial<UploadQueueItem>) => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleBulkUpload = async (fileInput: FileList | File[]) => {
    const files = Array.from(fileInput).filter((f) => f.type.startsWith("image/"));
    if (readOnly || files.length === 0) {
      if (!readOnly && Array.from(fileInput).length > 0) {
        onToast("err", "Only image files (JPG, PNG, WebP, GIF) can be uploaded.");
      }
      return;
    }

    setUploading(true);
    const initialQueue: UploadQueueItem[] = files.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      status: "compressing",
      originalSize: file.size,
    }));
    setQueue(initialQueue);

    const added: MediaPost[] = [];
    let failed = 0;
    let totalOrig = 0;
    let totalComp = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const qItem = initialQueue[i];
        try {
          // Step 1: Compress to WebP in-browser preserving sharp visual quality
          updateQueueItem(qItem.id, { status: "compressing" });
          const compressed = await compressImageToWebp(file, {
            quality: webpQuality,
            maxDimension: 1920,
          });
          totalOrig += compressed.originalSize;
          totalComp += compressed.compressedSize;

          // Step 2: Upload WebP (or original if smaller/GIF) to Vercel Blob
          updateQueueItem(qItem.id, {
            status: "uploading",
            compressedSize: compressed.compressedSize,
            savedPercent: compressed.savedPercent,
            converted: compressed.converted,
          });

          const url = await uploadSingleFile(compressed.file);
          if (!url) {
            throw new Error("No URL returned");
          }

          const cleanTitle = file.name
            .replace(/\.[^.]+$/, "")
            .replace(/[-_]+/g, " ")
            .trim();

          added.push({
            id: Date.now() + Math.floor(Math.random() * 10000) + i,
            title: cleanTitle || "Club Moment",
            category: uploadCat,
            date: new Date().toISOString().slice(0, 10),
            caption: "",
            image: url,
            featured: false,
            isHidden: false,
          });

          updateQueueItem(qItem.id, { status: "done" });
        } catch (err) {
          failed += 1;
          updateQueueItem(qItem.id, {
            status: "error",
            error: err instanceof Error ? err.message : "Upload failed",
          });
        }
      }

      if (added.length > 0) {
        const savedPct =
          totalOrig > 0 ? Math.max(0, Math.round(((totalOrig - totalComp) / totalOrig) * 100)) : 0;
        const savingsSuffix =
          totalComp < totalOrig
            ? ` · ${formatBytes(totalOrig)} → ${formatBytes(totalComp)} WebP (-${savedPct}%)`
            : "";
        onSave(
          [...added, ...posts],
          posts,
          `Uploaded ${added.length} photo${added.length === 1 ? "" : "s"} to ${uploadCat}${savingsSuffix}`,
          true
        );
      }
      if (failed > 0) {
        onToast("err", `${failed} file${failed === 1 ? "" : "s"} failed to upload.`);
      }
    } finally {
      setUploading(false);
      if (multiInputRef.current) multiInputRef.current.value = "";
    }
  };

  const handleSingleModalUpload = async (file: File) => {
    if (readOnly) return;
    if (!file.type.startsWith("image/")) {
      onToast("err", "Please select an image file.");
      return;
    }
    setUploading(true);
    try {
      const compressed = await compressImageToWebp(file, {
        quality: webpQuality,
        maxDimension: 1920,
      });
      const url = await uploadSingleFile(compressed.file);
      if (url) {
        setEditing((prev) => (prev ? { ...prev, image: url } : prev));
        const msg = compressed.converted
          ? `Compressed to WebP (${formatBytes(compressed.originalSize)} → ${formatBytes(compressed.compressedSize)}, -${compressed.savedPercent}%)! Click Save to publish.`
          : "Photo uploaded! Click Save to publish.";
        onToast("ok", msg);
      }
    } catch (e) {
      onToast("err", e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (singleInputRef.current) singleInputRef.current.value = "";
    }
  };

  const [saving, setSaving] = useState(false);
  const handleSaveModal = async () => {
    if (saving || uploading || readOnly) return;
    if (!editing) return;
    if (!editing.image.trim()) {
      onToast("err", "An image URL or uploaded photo is required.");
      return;
    }
    const clean: MediaPost = {
      ...editing,
      title: editing.title.trim() || "Club Moment",
      caption: editing.caption.trim(),
      image: editing.image.trim(),
      date: editing.date.trim() || new Date().toISOString().slice(0, 10),
    };
    const next = isNew
      ? [clean, ...posts]
      : posts.map((p) => (p.id === clean.id ? clean : p));
    setSaving(true);
    const saved = await onSave(
      next,
      posts,
      isNew ? `Added media post: ${clean.title}` : `Updated media post: ${clean.title}`,
      true
    );
    setSaving(false);
    if (saved) setEditing(current => current === editing ? null : current);
  };

  const handleToggleFeatured = (post: MediaPost) => {
    if (readOnly) return;
    const next = posts.map((p) =>
      p.id === post.id ? { ...p, featured: !p.featured } : p
    );
    onSave(
      next,
      posts,
      post.featured ? `Unfeatured ${post.title}` : `Featured ${post.title}`,
      true
    );
  };

  const handleToggleHidden = (post: MediaPost) => {
    if (readOnly) return;
    const next = posts.map((p) =>
      p.id === post.id ? { ...p, isHidden: !p.isHidden } : p
    );
    onSave(
      next,
      posts,
      post.isHidden ? `Published ${post.title}` : `Hidden ${post.title}`,
      true
    );
  };

  const handleDelete = (post: MediaPost) => {
    if (readOnly) return;
    const next = posts.filter((p) => p.id !== post.id);
    setSelectedIds((prev) => prev.filter((id) => id !== post.id));
    onSave(next, posts, `Deleted media post: ${post.title}`, true);
  };

  const handleBulkDelete = () => {
    if (readOnly || selectedIds.length === 0) return;
    const count = selectedIds.length;
    const set = new Set(selectedIds);
    const next = posts.filter((p) => !set.has(p.id));
    setSelectedIds([]);
    onSave(next, posts, `Deleted ${count} media post${count === 1 ? "" : "s"}`, true);
  };

  const handleMoveById = (id: number, dir: -1 | 1) => {
    if (readOnly) return;
    const visibleIdx = filtered.findIndex((p) => p.id === id);
    const neighbor = filtered[visibleIdx + dir];
    if (visibleIdx < 0 || !neighbor) return;
    const fromIdx = posts.findIndex((p) => p.id === id);
    const toIdx = posts.findIndex((p) => p.id === neighbor.id);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...posts];
    [next[fromIdx], next[toIdx]] = [next[toIdx], next[fromIdx]];
    onSave(next, posts, "Reordered media gallery", true);
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    const allFilteredIds = filtered.map((p) => p.id);
    const allSelected = allFilteredIds.length > 0 && allFilteredIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allFilteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...allFilteredIds])));
    }
  };

  const totalQueueOrig = queue.reduce((a, b) => a + b.originalSize, 0);
  const totalQueueComp = queue.reduce((a, b) => a + (b.compressedSize ?? b.originalSize), 0);
  const totalQueueSaved =
    totalQueueOrig > 0
      ? Math.max(0, Math.round(((totalQueueOrig - totalQueueComp) / totalQueueOrig) * 100))
      : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border-2 border-[#091529] shadow-[4px_4px_0px_0px_#091529] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0E7C94] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] flex items-center justify-center text-white shrink-0">
            <FaPhotoVideo className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-black text-[#091529] leading-tight">
              Public gallery
            </h2>
            <p className="text-xs sm:text-sm text-[#43526B] mt-0.5">
              Select multiple photos at once — every image is auto-compressed to sharp{" "}
              <span className="font-extrabold text-[#1246B5]">WebP</span> before uploading to{" "}
              <a
                href="/media"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1246B5] font-bold hover:underline inline-flex items-center gap-1"
              >
                /media <FaExternalLinkAlt className="w-2.5 h-2.5" />
              </a>
              .
            </p>
          </div>
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={uploadCat}
              onChange={(e) => setUploadCat(e.target.value as MediaPost["category"])}
              aria-label="Upload category"
              className="px-2.5 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-xs font-extrabold text-[#091529] min-h-[40px]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={webpQuality}
              onChange={(e) => setWebpQuality(Number(e.target.value))}
              aria-label="WebP compression quality"
              className="px-2.5 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-xs font-extrabold text-[#091529] min-h-[40px]"
            >
              {QUALITY_PRESETS.map((q) => (
                <option key={q.value} value={q.value}>
                  {q.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setIsNew(true);
                setEditing(emptyPost());
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-[#1246B5] text-[#F4F7FC] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] inline-flex items-center gap-1.5 cursor-pointer min-h-[40px]"
            >
              <FaPlus className="w-3 h-3" /> Add by URL
            </button>
          </div>
        )}
      </div>

      {/* Multi-photo Drag & Drop Zone with Auto-WebP Compression */}
      {!readOnly && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) {
              void handleBulkUpload(e.dataTransfer.files);
            }
          }}
          className={`rounded-2xl border-2 border-dashed p-5 sm:p-6 transition-all text-center ${
            isDragging
              ? "border-[#1246B5] bg-[#E4ECFA] scale-[1.01]"
              : "border-[#091529]/40 bg-white hover:border-[#1246B5]"
          }`}
        >
          <input
            ref={multiInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) void handleBulkUpload(e.target.files);
            }}
          />
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F2A900] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] flex items-center justify-center text-[#091529] shrink-0">
              <FaCompressArrowsAlt className="w-5 h-5" />
            </div>
            <div className="text-center sm:text-left">
              <p className="font-display text-base sm:text-lg font-black text-[#091529]">
                Drag & drop multiple photos here
              </p>
              <p className="text-xs text-[#43526B] mt-0.5">
                Auto-converts JPG & PNG to sharp <strong>WebP</strong> (max 1920px, {Math.round(webpQuality * 100)}% quality) · Animated GIFs kept untouched.
              </p>
            </div>
            <button
              type="button"
              disabled={uploading}
              onClick={() => multiInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-[#F2A900] text-[#091529] border-2 border-[#091529] shadow-[3px_3px_0px_0px_#091529] hover:brightness-95 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 shrink-0 min-h-[44px]"
            >
              <FaUpload className="w-3.5 h-3.5" />
              {uploading ? "Compressing & Uploading..." : "Select Multiple Photos"}
            </button>
          </div>
        </div>
      )}

      {/* Live WebP Compression Queue */}
      {queue.length > 0 && (
        <div className="bg-white border-2 border-[#091529] shadow-[4px_4px_0px_0px_#091529] rounded-2xl p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-black text-[#091529]">
                WebP Upload Queue ({queue.filter((q) => q.status === "done").length}/{queue.length})
              </span>
              {totalQueueComp < totalQueueOrig && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-extrabold">
                  {formatBytes(totalQueueOrig)} → {formatBytes(totalQueueComp)} (-{totalQueueSaved}%)
                </span>
              )}
            </div>
            {!uploading && (
              <button
                type="button"
                onClick={() => setQueue([])}
                className="text-[11px] font-bold text-[#43526B] hover:text-[#091529] cursor-pointer"
              >
                Dismiss
              </button>
            )}
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-[#091529]/10">
            {queue.map((item) => (
              <div key={item.id} className="py-1.5 flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-[#091529] truncate">{item.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  {item.compressedSize !== undefined ? (
                    <span className="text-[11px] font-bold text-[#43526B]">
                      {formatBytes(item.originalSize)} →{" "}
                      <span className="text-emerald-700">
                        {formatBytes(item.compressedSize)}
                        {item.converted ? ` (-${item.savedPercent}%)` : ""}
                      </span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#43526B]">
                      {formatBytes(item.originalSize)}
                    </span>
                  )}
                  {item.status === "compressing" && (
                    <span className="px-2 py-0.5 rounded-full bg-[#E4ECFA] text-[#1246B5] text-[10px] font-extrabold">
                      WebP...
                    </span>
                  )}
                  {item.status === "uploading" && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10px] font-extrabold">
                      Uploading...
                    </span>
                  )}
                  {item.status === "done" && (
                    <FaCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  {item.status === "error" && (
                    <span title={item.error || "Failed"} className="inline-flex items-center gap-1 text-red-600 font-bold text-[10px]">
                      <FaExclamationCircle className="w-3.5 h-3.5" /> Failed
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters & Bulk bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 items-center">
          {(["All", ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 border-[#091529] transition-all cursor-pointer ${
                catFilter === cat
                  ? "bg-[#1246B5] text-[#F4F7FC] shadow-[2px_2px_0px_0px_#091529]"
                  : "bg-white text-[#091529] hover:bg-[#E4ECFA]"
              }`}
            >
              {cat}
              {cat !== "All" && (
                <span className="ml-1.5 opacity-75">
                  {posts.filter((p) => p.category === cat).length}
                </span>
              )}
            </button>
          ))}
          {!readOnly && filtered.length > 0 && (
            <button
              type="button"
              onClick={selectAllFiltered}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#F4F7FC] text-[#1246B5] border border-[#091529]/25 hover:border-[#1246B5] cursor-pointer"
            >
              {filtered.every((p) => selectedIds.includes(p.id)) ? "Unselect all" : "Select all"}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!readOnly && selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleBulkDelete}
              className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-red-600 text-white border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FaTrash className="w-3 h-3" /> Delete ({selectedIds.length})
            </button>
          )}
          <div className="relative flex-1 sm:w-60">
            <FaSearch className="w-3 h-3 text-[#43526B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search photos..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border-2 border-[#091529] text-xs font-medium text-[#091529]"
            />
          </div>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-[#091529]/40 rounded-2xl p-12 text-center">
          <FaPhotoVideo className="w-10 h-10 text-[#1246B5]/40 mx-auto mb-3" />
          <p className="font-display text-lg font-black text-[#091529]">
            {posts.length === 0 ? "No photos uploaded yet" : "No photos match your filter"}
          </p>
          <p className="text-xs text-[#43526B] mt-1 max-w-md mx-auto">
            {posts.length === 0
              ? "Drag & drop multiple photos above or click \"Select Multiple Photos\" to compress them to WebP and publish straight to /media."
              : "Try switching categories or clearing your search query."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((post, visibleIdx) => {
            const isSelected = selectedIds.includes(post.id);
            return (
              <div
                key={post.id}
                className={`bg-white border-2 border-[#091529] shadow-[4px_4px_0px_0px_#091529] rounded-2xl overflow-hidden flex flex-col ${
                  post.isHidden ? "opacity-65" : ""
                } ${isSelected ? "ring-4 ring-[#F2A900]" : ""}`}
              >
                <div className="relative aspect-[4/3] bg-[#E4ECFA] border-b-2 border-[#091529] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.image}
                    alt={post.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                  {!readOnly && (
                    <label className="absolute top-2.5 left-2.5 w-7 h-7 rounded-md bg-white border-2 border-[#091529] flex items-center justify-center cursor-pointer shadow-xs">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(post.id)}
                        className="accent-[#1246B5] w-4 h-4"
                      />
                    </label>
                  )}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#091529] text-[#F4F7FC] border border-white/20">
                      {post.category}
                    </span>
                    {post.featured && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F2A900] text-[#091529] border border-[#091529]">
                        Featured
                      </span>
                    )}
                    {post.isHidden && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-600 text-white">
                        Hidden
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-black text-[#091529] line-clamp-1">
                      {post.title}
                    </h3>
                    <p className="text-[11px] font-bold text-[#43526B] mt-0.5">{post.date}</p>
                    {post.caption && (
                      <p className="text-xs text-[#1D2F4F] mt-1 line-clamp-2">{post.caption}</p>
                    )}
                  </div>

                  {!readOnly && (
                    <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-[#091529]/10">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNew(false);
                          setEditing({ ...post });
                        }}
                        className="px-2 py-1 rounded-lg text-[11px] font-extrabold bg-[#F2A900] text-[#091529] border-2 border-[#091529] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FaEdit className="w-2.5 h-2.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(post)}
                        className="p-1.5 rounded-lg bg-[#F4F7FC] border border-[#091529]/20 text-[#F2A900] cursor-pointer"
                        title={post.featured ? "Remove featured" : "Mark featured"}
                      >
                        {post.featured ? <FaStar className="w-3 h-3" /> : <FaRegStar className="w-3 h-3 text-[#43526B]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleHidden(post)}
                        className="p-1.5 rounded-lg bg-[#F4F7FC] border border-[#091529]/20 text-[#091529] cursor-pointer"
                        title={post.isHidden ? "Show on /media" : "Hide from /media"}
                      >
                        {post.isHidden ? <FaEye className="w-3 h-3" /> : <FaEyeSlash className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        disabled={visibleIdx <= 0}
                        onClick={() => handleMoveById(post.id, -1)}
                        className="p-1.5 rounded-lg bg-[#F4F7FC] border border-[#091529]/20 text-[#091529] disabled:opacity-30 cursor-pointer"
                        title="Move earlier"
                      >
                        <FaArrowUp className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        disabled={visibleIdx >= filtered.length - 1}
                        onClick={() => handleMoveById(post.id, 1)}
                        className="p-1.5 rounded-lg bg-[#F4F7FC] border border-[#091529]/20 text-[#091529] disabled:opacity-30 cursor-pointer"
                        title="Move later"
                      >
                        <FaArrowDown className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(post)}
                        className="ml-auto p-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:border-red-600 cursor-pointer"
                        title="Delete photo"
                      >
                        <FaTrash className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#091529]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#F4F7FC] border-2 border-[#091529] shadow-[6px_6px_0px_0px_#091529] rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-[#0E7C94] text-white px-5 py-3.5 border-b-2 border-[#091529] flex items-center justify-between">
              <h3 className="font-display text-lg font-black">
                {isNew ? "Add Media Photo" : "Edit Media Photo"}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <FaTimes className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {editing.image && (
                <div className="aspect-video rounded-xl overflow-hidden border-2 border-[#091529] bg-[#E4ECFA]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={editing.image}
                    alt={editing.title || "Preview"}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={singleInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleSingleModalUpload(f);
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => singleInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#F2A900] text-[#091529] border-2 border-[#091529] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <FaUpload className="w-3 h-3" />
                  {uploading ? "Compressing..." : "Upload WebP"}
                </button>
                <input
                  type="text"
                  value={editing.image}
                  onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                  placeholder="Or paste image URL..."
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-white border-2 border-[#091529] text-xs font-medium text-[#091529]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Title
                  </span>
                  <input
                    type="text"
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="e.g. Annual Tech Fest Celebration"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-semibold text-[#091529]"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Category
                  </span>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({ ...editing, category: e.target.value as MediaPost["category"] })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-semibold text-[#091529]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Date
                  </span>
                  <input
                    type="date"
                    value={editing.date}
                    onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529]"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Caption (optional)
                  </span>
                  <textarea
                    rows={2}
                    value={editing.caption}
                    onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
                    placeholder="Short caption describing this moment..."
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="flex items-center gap-2 text-xs font-bold text-[#091529] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featured)}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  />
                  Mark as Featured
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-[#091529] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!editing.isHidden}
                    onChange={(e) => setEditing({ ...editing, isHidden: !e.target.checked })}
                  />
                  Visible on public /media page
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t-2 border-[#091529]/10">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-white text-[#091529] border-2 border-[#091529] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving || uploading} onClick={handleSaveModal}
                  className="px-5 py-2 rounded-xl text-xs font-extrabold bg-[#1246B5] text-[#F4F7FC] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FaCheck className="w-3 h-3" />
                  {isNew ? "Publish Photo" : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
