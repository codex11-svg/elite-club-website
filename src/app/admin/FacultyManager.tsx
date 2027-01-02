"use client";

import Image from "next/image";

import { useState, useRef } from "react";
import {
  FaPlus,
  FaTrash,
  FaEdit,
  FaArrowUp,
  FaArrowDown,
  FaEye,
  FaEyeSlash,
  FaUpload,
  FaTimes,
  FaUndo,
  FaExternalLinkAlt,
  FaEnvelope,
  FaCalendarAlt,
  FaCheck,
  FaSearch,
  FaChalkboardTeacher,
} from "react-icons/fa";
import type { FacultyMember } from "@/types";
import { defaultFaculty } from "@/lib/SiteContentContext";
import { compressImageToWebp, formatBytes } from "@/lib/imageToWebp";

interface FacultyManagerProps {
  faculty: FacultyMember[];
  readOnly?: boolean;
  onSave: (next: FacultyMember[], prev: FacultyMember[], label: string, allowUndo?: boolean) => Promise<boolean>;
  onToast: (type: "ok" | "err" | "info", text: string) => void;
}

const emptyDraft = (): FacultyMember => ({
  id: Date.now(),
  name: "",
  designation: "Faculty Coordinator",
  department: "Electronics & Telecommunication",
  joiningDate: "",
  email: "",
  specialization: "",
  image: "",
  bio: "",
  coursesTaught: "",
  awards: "",
  isVisible: true,
});

export default function FacultyManager({
  faculty,
  readOnly = false,
  onSave,
  onToast,
}: FacultyManagerProps) {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<FacultyMember | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);


  const filtered = faculty.filter((f) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      f.name.toLowerCase().includes(q) ||
      f.email.toLowerCase().includes(q) ||
      (f.specialization || "").toLowerCase().includes(q) ||
      (f.designation || "").toLowerCase().includes(q)
    );
  });

  const startAdd = () => {
    setIsNew(true);
    setEditing(emptyDraft());
  };

  const startEdit = (member: FacultyMember) => {
    setIsNew(false);
    setEditing({ ...member });
  };

  const handleUploadImage = async (file: File) => {
    if (readOnly) return;
    if (!file.type.startsWith("image/")) {
      onToast("err", "Please select a valid image file (JPG, PNG, WebP).");
      return;
    }
    setUploading(true);
    try {
      const compressed = await compressImageToWebp(file, {
        quality: 0.88,
        maxDimension: 1024,
      });
      const formData = new FormData();
      formData.append("file", compressed.file);
      formData.append("category", "faculty");
      const res = await fetch("/api/media", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        onToast("err", json.error || "Failed to upload faculty photo.");
        return;
      }
      const url = json.url || json.blob?.url;
      if (!url) {
        onToast("err", "Upload succeeded but no URL returned.");
        return;
      }
      setEditing((prev) => (prev ? { ...prev, image: url } : prev));
      const savingsMsg = compressed.converted
        ? ` (${formatBytes(compressed.originalSize)} → ${formatBytes(compressed.compressedSize)} WebP, -${compressed.savedPercent}%)`
        : "";
      onToast("ok", `Faculty photo uploaded${savingsMsg}! Save the profile to apply.`);
    } catch {
      onToast("err", "Network error while uploading photo.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const [saving, setSaving] = useState(false);
  const handleSaveModal = async () => {
    if (saving || uploading || readOnly) return;
    if (!editing) return;
    if (!editing.name.trim()) {
      onToast("err", "Faculty name is required.");
      return;
    }
    const clean: FacultyMember = {
      ...editing,
      name: editing.name.trim(),
      designation: editing.designation?.trim() || "Faculty Member",
      department: editing.department?.trim() || "Electronics & Telecommunication",
      joiningDate: editing.joiningDate?.trim() || "",
      email: editing.email?.trim() || "",
      specialization: editing.specialization?.trim() || "",
      image: editing.image?.trim() || "",
      bio: editing.bio?.trim() || "",
      coursesTaught: editing.coursesTaught?.trim() || "",
      awards: editing.awards?.trim() || "",
      isVisible: editing.isVisible !== false,
    };

    const prev = faculty;
    const next = isNew
      ? [...faculty, clean]
      : faculty.map((f) => (f.id === clean.id ? clean : f));

    setSaving(true);
    const saved = await onSave(
      next,
      prev,
      isNew ? `Added faculty: ${clean.name}` : `Updated faculty: ${clean.name}`,
      true
    );
    setSaving(false);
    if (saved) setEditing(current => current === editing ? null : current);
  };

  const handleDelete = (member: FacultyMember) => {
    if (readOnly) return;
    const prev = faculty;
    const next = faculty.filter((f) => f.id !== member.id);
    onSave(next, prev, `Removed faculty: ${member.name}`, true);
  };

  const handleToggleVisible = (member: FacultyMember) => {
    if (readOnly) return;
    const prev = faculty;
    const next = faculty.map((f) =>
      f.id === member.id ? { ...f, isVisible: f.isVisible === false } : f
    );
    const nowVisible = member.isVisible === false;
    onSave(
      next,
      prev,
      nowVisible ? `Shown ${member.name} on /faculty` : `Hidden ${member.name} from /faculty`,
      true
    );
  };

  const handleMoveById = (id: number, dir: -1 | 1) => {
    if (readOnly) return;
    const visibleIdx = filtered.findIndex((f) => f.id === id);
    const neighbor = filtered[visibleIdx + dir];
    if (visibleIdx < 0 || !neighbor) return;
    const fromIdx = faculty.findIndex((f) => f.id === id);
    const toIdx = faculty.findIndex((f) => f.id === neighbor.id);
    if (fromIdx < 0 || toIdx < 0) return;
    const prev = faculty;
    const next = [...faculty];
    [next[fromIdx], next[toIdx]] = [next[toIdx], next[fromIdx]];
    onSave(next, prev, "Reordered faculty list", true);
  };

  const handleResetDefaults = () => {
    if (readOnly) return;
    const prev = faculty;
    onSave(defaultFaculty, prev, "Reset faculty to default profiles", true);
  };

  return (
    <div className="space-y-5">
      {/* Header card */}
      <div className="bg-white border-2 border-[#091529] shadow-[4px_4px_0px_0px_#091529] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1246B5] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] flex items-center justify-center text-[#F2A900] shrink-0">
            <FaChalkboardTeacher className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-black text-[#091529] leading-tight">
              Faculty Directory
            </h2>
            <p className="text-xs sm:text-sm text-[#43526B] mt-0.5">
              Manage faculty profiles, portraits, specialization tabs, and visibility on the public{" "}
              <a
                href="/faculty"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1246B5] font-bold hover:underline inline-flex items-center gap-1"
              >
                /faculty <FaExternalLinkAlt className="w-2.5 h-2.5" />
              </a>{" "}
              page.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-3 py-2 rounded-xl text-xs font-extrabold bg-[#F4F7FC] text-[#091529] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] hover:translate-y-[-1px] transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FaUndo className="w-3 h-3" /> Reset Defaults
              </button>
              <button
                type="button"
                onClick={startAdd}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-[#1246B5] text-[#F4F7FC] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] hover:bg-[#0E3893] transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FaPlus className="w-3.5 h-3.5" /> Add Faculty
              </button>
            </>
          )}
        </div>
      </div>

      {/* Search bar */}
      <div className="relative">
        <FaSearch className="w-3.5 h-3.5 text-[#43526B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search faculty by name, email, designation, or specialization..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529] placeholder:text-[#43526B]/70 focus:outline-none focus:ring-2 focus:ring-[#F2A900]"
        />
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-[#091529]/40 rounded-2xl p-10 text-center">
          <p className="font-display text-lg font-black text-[#091529]">No faculty profiles found</p>
          <p className="text-xs text-[#43526B] mt-1">
            {search ? "Try a different search keyword." : "Add a faculty member or restore the default profiles."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((member, visibleIdx) => {
            const hidden = member.isVisible === false;
            return (
              <div
                key={member.id}
                className={`bg-white border-2 border-[#091529] shadow-[4px_4px_0px_0px_#091529] rounded-2xl p-4 flex flex-col sm:flex-row gap-4 transition-opacity ${
                  hidden ? "opacity-65" : ""
                }`}
              >
                {/* Portrait */}
                <div className="w-24 h-28 sm:w-28 sm:h-32 rounded-xl overflow-hidden bg-[#E4ECFA] border-2 border-[#091529] shrink-0 mx-auto sm:mx-0">
                  {member.image ? (
                    <Image width={112} height={128}
                      src={member.image}
                      alt={member.name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#1246B5]">
                      <FaChalkboardTeacher className="w-8 h-8" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base sm:text-lg font-black text-[#091529] leading-snug">
                        {member.name}
                      </h3>
                      {hidden && (
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#091529] text-[#F2A900]">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-[#1246B5] mt-0.5">
                      {member.designation || "Faculty Member"}
                      {member.department ? ` · ${member.department}` : ""}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[11px] font-medium text-[#43526B]">
                      {member.joiningDate && (
                        <span className="inline-flex items-center gap-1">
                          <FaCalendarAlt className="w-3 h-3 text-[#F2A900]" />
                          {member.joiningDate}
                        </span>
                      )}
                      {member.email && (
                        <span className="inline-flex items-center gap-1 break-all">
                          <FaEnvelope className="w-3 h-3 text-[#1246B5]" />
                          {member.email}
                        </span>
                      )}
                    </div>
                    {member.specialization && (
                      <p className="text-xs text-[#1D2F4F] mt-2 line-clamp-2 bg-[#F4F7FC] border border-[#091529]/15 rounded-lg px-2.5 py-1.5">
                        {member.specialization}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  {!readOnly && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#091529]/10">
                      <button
                        type="button"
                        onClick={() => startEdit(member)}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-[#F2A900] text-[#091529] border-2 border-[#091529] hover:brightness-95 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FaEdit className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleVisible(member)}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#F4F7FC] text-[#091529] border-2 border-[#091529]/20 hover:border-[#091529] inline-flex items-center gap-1 cursor-pointer"
                        title={hidden ? "Show on /faculty" : "Hide from /faculty"}
                      >
                        {hidden ? <FaEye className="w-3 h-3" /> : <FaEyeSlash className="w-3 h-3" />}
                        {hidden ? "Show" : "Hide"}
                      </button>
                      <button
                        type="button"
                        disabled={visibleIdx <= 0}
                        onClick={() => handleMoveById(member.id, -1)}
                        className="p-1.5 rounded-lg bg-[#F4F7FC] text-[#091529] border-2 border-[#091529]/20 hover:border-[#091529] disabled:opacity-30 cursor-pointer"
                        title="Move up"
                      >
                        <FaArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={visibleIdx >= filtered.length - 1}
                        onClick={() => handleMoveById(member.id, 1)}
                        className="p-1.5 rounded-lg bg-[#F4F7FC] text-[#091529] border-2 border-[#091529]/20 hover:border-[#091529] disabled:opacity-30 cursor-pointer"
                        title="Move down"
                      >
                        <FaArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(member)}
                        className="ml-auto px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-red-50 text-red-700 border-2 border-red-200 hover:border-red-600 inline-flex items-center gap-1 cursor-pointer"
                        title="Remove faculty member"
                      >
                        <FaTrash className="w-3 h-3" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit / Add Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#091529]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#F4F7FC] border-2 border-[#091529] shadow-[6px_6px_0px_0px_#091529] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-[#1246B5] text-[#F4F7FC] px-5 py-3.5 border-b-2 border-[#091529] flex items-center justify-between">
              <h3 className="font-display text-lg font-black">
                {isNew ? "Add Faculty Member" : "Edit Faculty Member"}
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
              {/* Portrait upload */}
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-white border-2 border-[#091529] rounded-xl p-3.5">
                <div className="w-20 h-24 rounded-xl overflow-hidden bg-[#E4ECFA] border-2 border-[#091529] shrink-0">
                  {editing.image ? (
                    <Image width={112} height={128}
                      src={editing.image}
                      alt={editing.name || "Faculty preview"}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#1246B5]">
                      <FaChalkboardTeacher className="w-7 h-7" />
                    </div>
                  )}
                </div>
                <div className="flex-1 w-full space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadImage(f);
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#F2A900] text-[#091529] border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <FaUpload className="w-3 h-3" />
                      {uploading ? "Uploading..." : "Upload Portrait"}
                    </button>
                    {editing.image && (
                      <button
                        type="button"
                        onClick={() => setEditing({ ...editing, image: "" })}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-50 text-red-700 border-2 border-red-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FaTrash className="w-3 h-3" /> Remove Photo
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={editing.image}
                    onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                    placeholder="Or paste image URL (e.g. /faculty/prof.jpg or https://...)"
                    className="w-full px-3 py-1.5 rounded-lg bg-[#F4F7FC] border border-[#091529]/30 text-xs font-medium text-[#091529]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Full Name *
                  </span>
                  <input
                    type="text"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="e.g. Dr Geeta Tushar Desai"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-semibold text-[#091529]"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Designation
                  </span>
                  <input
                    type="text"
                    value={editing.designation}
                    onChange={(e) => setEditing({ ...editing, designation: e.target.value })}
                    placeholder="e.g. HOD / Assistant Professor"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529]"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Department
                  </span>
                  <input
                    type="text"
                    value={editing.department}
                    onChange={(e) => setEditing({ ...editing, department: e.target.value })}
                    placeholder="e.g. Electronics & Telecommunication"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529]"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Joining Date
                  </span>
                  <input
                    type="text"
                    value={editing.joiningDate}
                    onChange={(e) => setEditing({ ...editing, joiningDate: e.target.value })}
                    placeholder="e.g. July 18, 2016"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529]"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Email
                  </span>
                  <input
                    type="email"
                    value={editing.email}
                    onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                    placeholder="name@aiktc.ac.in"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529]"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Specialization
                  </span>
                  <textarea
                    rows={2}
                    value={editing.specialization}
                    onChange={(e) => setEditing({ ...editing, specialization: e.target.value })}
                    placeholder="e.g. Image Processing, Machine learning and remote sensing"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529]"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    About / Bio (optional)
                  </span>
                  <textarea
                    rows={2}
                    value={editing.bio || ""}
                    onChange={(e) => setEditing({ ...editing, bio: e.target.value })}
                    placeholder="Short academic bio or club mentorship note..."
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529]"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Courses Taught (optional)
                  </span>
                  <textarea
                    rows={2}
                    value={editing.coursesTaught || ""}
                    onChange={(e) => setEditing({ ...editing, coursesTaught: e.target.value })}
                    placeholder="Comma-separated or short list..."
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529]"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                    Awards / Honors (optional)
                  </span>
                  <textarea
                    rows={2}
                    value={editing.awards || ""}
                    onChange={(e) => setEditing({ ...editing, awards: e.target.value })}
                    placeholder="Notable awards or recognitions..."
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white border-2 border-[#091529] text-sm font-medium text-[#091529]"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-[#091529] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isVisible !== false}
                  onChange={(e) => setEditing({ ...editing, isVisible: e.target.checked })}
                />
                Visible on public /faculty page
              </label>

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
                  {isNew ? "Add Faculty" : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
