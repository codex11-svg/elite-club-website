"use client";

import { useState, useEffect, useCallback, useRef } from "react";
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
} from "react-icons/fa";

type Category = "events" | "team";

interface BlobItem {
  url: string;
  pathname: string;
  size: number;
  uploadedAt: string;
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
  const [label, setLabel] = useState("");
  const [items, setItems] = useState<BlobItem[]>([]);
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
      fetchItems(adminKey, category);
    }
  }, [adminKey, category, fetchItems]);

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

  const uploadFile = async (file: File) => {
    if (!adminKey) return;
    setUploading(true);
    setError("");
    setSuccess("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category);
      if (label.trim()) formData.append("label", label.trim());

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
      setSuccess(`Uploaded & auto-sorted into ${data.pathname}`);
      setLabel("");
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
              Vercel Blob · Auto-Sorted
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
            onClick={() => setCategory("events")}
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
            onClick={() => setCategory("team")}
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

        {/* Upload Dropzone */}
        <div className="crav-sticker rounded-3xl bg-white p-6 mb-8">
          <div className="mb-4">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-1.5">
              Optional Name / Label (auto-slugified)
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={
                category === "events" ? "e.g. iot-workshop-2026" : "e.g. nuzhat-neverekar"
              }
              className="w-full max-w-md px-4 py-2.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-medium text-[#091529] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
            />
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
              {uploading ? "Uploading to Vercel Blob..." : `Drop image to upload to ${category}/`}
            </p>
            <p className="text-xs text-[#43526B] font-medium">
              JPG, PNG, WebP, or GIF · Max 5 MB · Auto-sorted newest first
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
                    </div>
                    <div className="p-4">
                      <p className="text-xs font-extrabold text-[#091529] truncate">
                        {item.pathname}
                      </p>
                      <p className="text-[11px] font-medium text-[#43526B] mt-0.5">
                        {formatBytes(item.size)} ·{" "}
                        {new Date(item.uploadedAt).toLocaleDateString()}
                      </p>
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
