"use client";

import { useState, useMemo, useEffect } from "react";
import {
  FaUserShield,
  FaPlus,
  FaTrash,
  FaPause,
  FaPlay,
  FaCopy,
  FaKey,
  FaEye,
  FaEdit,
  FaExclamationTriangle,
  FaCheck,
  FaTimes,
} from "react-icons/fa";
import type { ActivityEntry } from "@/lib/SiteContentContext";
import type { PublicAdminUser, RolePermissionKey } from "@/lib/adminTypes";

export const ROLE_PERMISSION_LABELS: Array<{ key: RolePermissionKey; label: string }> = [
  { key: "events", label: "Events" },
  { key: "teamMembers", label: "Team" },
  { key: "faculty", label: "Faculty" },
  { key: "mediaGallery", label: "Public gallery" },
  { key: "media", label: "Image library" },
  { key: "announcement", label: "Banner" },
  { key: "faqs", label: "FAQs" },
  { key: "sponsors", label: "Partners" },
  { key: "features", label: "Tracks" },
  { key: "techStack", label: "Tech Stack" },
  { key: "siteInfo", label: "Club Info" },
  { key: "sitePages", label: "Site Pages" },
  { key: "maintenance", label: "Maintenance" },
];

export const ROLE_PRESETS: Array<{
  label: string;
  allowedSections: RolePermissionKey[];
  canDelete: boolean;
  draftOnly: boolean;
  canExport: boolean;
  readOnly: boolean;
}> = [
  {
    label: "Events Manager",
    allowedSections: ["events", "media", "announcement"],
    canDelete: false,
    draftOnly: false,
    canExport: true,
    readOnly: false,
  },
  {
    label: "Events Draft Editor",
    allowedSections: ["events", "media"],
    canDelete: false,
    draftOnly: true,
    canExport: false,
    readOnly: false,
  },
  {
    label: "Media & Design Lead",
    allowedSections: ["media", "announcement", "teamMembers"],
    canDelete: false,
    draftOnly: false,
    canExport: false,
    readOnly: false,
  },
  {
    label: "Tech Content Editor",
    allowedSections: ["features", "techStack", "faqs", "sitePages"],
    canDelete: false,
    draftOnly: false,
    canExport: true,
    readOnly: false,
  },
  {
    label: "Partners & PR Lead",
    allowedSections: ["sponsors", "announcement", "siteInfo"],
    canDelete: false,
    draftOnly: false,
    canExport: true,
    readOnly: false,
  },
  {
    label: "Team Coordinator",
    allowedSections: ["teamMembers", "media"],
    canDelete: false,
    draftOnly: false,
    canExport: true,
    readOnly: false,
  },
  {
    label: "Read-Only Reviewer",
    allowedSections: ROLE_PERMISSION_LABELS.map((p) => p.key),
    canDelete: false,
    draftOnly: false,
    canExport: false,
    readOnly: true,
  },
];

function generateTempPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return "EC-" + Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

interface RolesManagerProps {
  users: PublicAdminUser[];
  activityLog: ActivityEntry[];
  onUsersChange: (nextUsers: PublicAdminUser[]) => void;
  onPreviewRole: (user: PublicAdminUser) => void;
  onCopyText: (text: string, label?: string) => void;
  onToast: (type: "ok" | "err" | "info", text: string) => void;
}

interface UserDraft {
  id?: string;
  name: string;
  email: string;
  roleLabel: string;
  password: string;
  allowedSections: RolePermissionKey[];
  canDelete: boolean;
  draftOnly: boolean;
  canExport: boolean;
  readOnly: boolean;
  active: boolean;
  expiresAt: string;
}

const EMPTY_DRAFT: UserDraft = {
  name: "",
  email: "",
  roleLabel: "Events Manager",
  password: "",
  allowedSections: ["events", "media", "announcement"],
  canDelete: false,
  draftOnly: false,
  canExport: true,
  readOnly: false,
  active: true,
  expiresAt: "",
};

export default function RolesManager({
  users,
  activityLog,
  onUsersChange,
  onPreviewRole,
  onCopyText,
  onToast,
}: RolesManagerProps) {
  const [draft, setDraft] = useState<UserDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [invite, setInvite] = useState("");
  const [portalUrl, setPortalUrl] = useState("/admin");
  useEffect(() => {
    const id = window.setTimeout(() => {
      setNowMs(Date.now());
      setPortalUrl(`${window.location.origin}/member-login`);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const editCounts = useMemo(() => {
    const map = new Map<string, number>();
    activityLog.forEach((entry) => {
      if (entry.actorName) {
        map.set(entry.actorName, (map.get(entry.actorName) || 0) + 1);
      }
    });
    return map;
  }, [activityLog]);

  const handleSaveUser = async () => {
    if (!draft || !draft.name.trim()) return;
    if ((!draft.id || draft.password.trim()) && draft.password.trim().length < 6) {
      onToast("err", "Password must be at least 6 characters.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "upsertUser",
          user: {
            id: draft.id,
            name: draft.name.trim(),
            email: draft.email.trim(),
            roleLabel: draft.roleLabel.trim() || "Editor",
            password: draft.password.trim() || undefined,
            allowedSections: draft.allowedSections,
            canDelete: draft.canDelete,
            draftOnly: draft.draftOnly,
            canExport: draft.canExport,
            readOnly: draft.readOnly,
            active: draft.active,
            expiresAt: draft.expiresAt,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast("err", json.error || "Could not save role.");
        return;
      }
      if (Array.isArray(json.users)) onUsersChange(json.users);
      if (draft.password.trim()) {
        setInvite(`Elite Club Admin Access\nName: ${draft.name}\nRole: ${draft.roleLabel}\nPassword: ${draft.password.trim()}\nLogin Portal: ${portalUrl}`);
        setShowPassword(false);
      } else {
        onToast("ok", `Updated role for ${draft.name}`);
      }
      setShowPassword(false);
      setDraft(null);
    } catch {
      onToast("err", "Network error saving role.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user: PublicAdminUser) => {
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "upsertUser",
          user: { id: user.id, name: user.name, active: !user.active },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast("err", json.error || "Could not update status.");
        return;
      }
      if (Array.isArray(json.users)) onUsersChange(json.users);
      onToast("ok", user.active ? `Paused ${user.name}` : `Resumed ${user.name}`);
    } catch {
      onToast("err", "Network error.");
    }
  };

  const handleDeleteUser = async (user: PublicAdminUser) => {
    if (!window.confirm(`Revoke admin access for ${user.name}?`)) return;
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "deleteUser", userId: user.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast("err", json.error || "Failed to revoke access.");
        return;
      }
      if (Array.isArray(json.users)) onUsersChange(json.users);
      onToast("ok", `Revoked access for ${user.name}`);
    } catch {
      onToast("err", "Network error.");
    }
  };

  const handlePauseAll = async () => {
    if (!window.confirm("Pause ALL non-owner technical member accounts right now?")) return;
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "pauseAllUsers" }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast("err", json.error || "Failed to pause all.");
        return;
      }
      if (Array.isArray(json.users)) onUsersChange(json.users);
      onToast("info", "All non-owner role accounts paused.");
    } catch {
      onToast("err", "Network error.");
    }
  };

  const toggleSection = (key: RolePermissionKey) => {
    if (!draft) return;
    const has = draft.allowedSections.includes(key);
    setDraft({
      ...draft,
      allowedSections: has
        ? draft.allowedSections.filter((k) => k !== key)
        : [...draft.allowedSections, key],
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl uppercase text-[#091529] leading-none flex items-center gap-2">
            <FaUserShield className="w-6 h-6 text-[#1246B5]" />
            Roles &amp; <span className="text-[#1246B5]">Access Control</span>
          </h2>
          <p className="text-xs text-[#43526B] mt-1">
            Choose which sections each team member can manage. Changing a password signs them out.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {users.length > 0 && (
            <button
              onClick={() => void handlePauseAll()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-amber-400 bg-amber-50 text-amber-800 text-xs font-bold cursor-pointer"
            >
              <FaExclamationTriangle className="w-3 h-3" /> Pause All
            </button>
          )}
          <button
            onClick={() =>
              setDraft({
                ...EMPTY_DRAFT,
                password: generateTempPassword(),
              })
            }
            className="crav-sticker-sm inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            <FaPlus className="w-3 h-3" /> Assign Role
          </button>
        </div>
        <div className="w-full pt-3 mt-1 border-t border-[#091529]/10 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#43526B] flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-extrabold uppercase tracking-wider text-[#091529]">Member Login URL (Name + Password):</span>
            <code className="px-2.5 py-1 rounded-lg bg-[#F4F7FC] border border-[#091529]/20 text-[#1246B5] font-bold text-xs break-all">{portalUrl}</code>
            <span className="text-[11px]">(opens standalone in a new tab)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onCopyText(portalUrl, "Login portal URL copied!")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[#091529]/25 bg-[#F4F7FC] text-[#091529] text-xs font-bold hover:bg-[#E4ECFA] cursor-pointer"
            >
              <FaCopy className="w-3 h-3" /> Copy Login Link
            </button>
            <a
              href="/member-login"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[#1246B5] bg-[#1246B5]/10 text-[#1246B5] text-xs font-bold hover:bg-[#1246B5] hover:text-white transition-colors"
            >
              Open ↗
            </a>
          </div>
        </div>
      </div>

      {/* Role Editor Card */}
      {draft && (
        <div className="bg-white border-2 border-[#1246B5] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl uppercase text-[#091529]">
              {draft.id ? `Edit Role: ${draft.name}` : "Assign New Technical Member Role"}
            </h3>
            <button
              onClick={() => {setShowPassword(false);setDraft(null);}}
              className="text-xs font-bold text-[#43526B] hover:text-[#091529] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {/* One-Click Presets */}
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B] mb-1.5">
              One-Click Role Presets
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ROLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      roleLabel: preset.label,
                      allowedSections: [...preset.allowedSections],
                      canDelete: preset.canDelete,
                      draftOnly: preset.draftOnly,
                      canExport: preset.canExport,
                      readOnly: preset.readOnly,
                    })
                  }
                  className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                    draft.roleLabel === preset.label
                      ? "bg-[#091529] text-[#F2A900] border-[#091529]"
                      : "bg-[#F4F7FC] text-[#091529] border-[#091529]/20 hover:bg-[#E4ECFA]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Member Name *</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. Aarav Patil"
                className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Email / Tag</label>
              <input
                type="text"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                placeholder="optional"
                className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Role Label</label>
              <input
                type="text"
                value={draft.roleLabel}
                onChange={(e) => setDraft({ ...draft, roleLabel: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Access Expiry (optional)</label>
              <input
                type="date"
                value={draft.expiresAt}
                onChange={(e) => setDraft({ ...draft, expiresAt: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-xs"
              />
            </div>
          </div>

          {/* Password Generator */}
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-bold mb-1">
                {draft.id ? "New Password (leave blank to keep current)" : "Assigned Access Password *"}
              </label>
              <input
                type={showPassword ? "text" : "password"} autoComplete="new-password"
                aria-label="Assigned password"
                value={draft.password}
                onChange={(e) => setDraft({ ...draft, password: e.target.value })}
                placeholder={draft.id ? "Unchanged" : "Minimum 6 characters"}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#091529]/25 text-xs font-mono"
              />
            </div>
            <button type="button" aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)} className="text-xs font-bold underline">
              {showPassword ? "Hide password" : "Show password"}
            </button>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, password: generateTempPassword() })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E4ECFA] border border-[#1246B5] text-[#1246B5] text-xs font-bold cursor-pointer"
            >
              <FaKey className="w-3 h-3" /> Generate
            </button>
          </div>

          {/* Allowed Sections */}
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B] mb-1.5">
              Allowed Sections
            </p>
            <div className="flex flex-wrap gap-2">
              {ROLE_PERMISSION_LABELS.map((item) => {
                const checked = draft.allowedSections.includes(item.key);
                return (
                  <label
                    key={item.key}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-bold cursor-pointer ${
                      checked
                        ? "bg-[#1246B5] text-white border-[#091529]"
                        : "bg-[#F4F7FC] text-[#43526B] border-[#091529]/15"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSection(item.key)}
                      className="hidden"
                    />
                    {checked ? <FaCheck className="w-2.5 h-2.5" /> : null}
                    {item.label}
                  </label>
                );
              })}
            </div>
          </div>

          {/* Guardrails */}
          <div className="flex flex-wrap gap-4 pt-2 border-t border-[#091529]/10 text-xs font-bold">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.draftOnly}
                onChange={(e) => setDraft({ ...draft, draftOnly: e.target.checked })}
              />
              Draft-Only Events (Owner approves)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.canDelete}
                onChange={(e) => setDraft({ ...draft, canDelete: e.target.checked })}
              />
              Allow Delete / Reset
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.canExport}
                onChange={(e) => setDraft({ ...draft, canExport: e.target.checked })}
              />
              Allow CSV/JSON Export
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.readOnly}
                onChange={(e) => setDraft({ ...draft, readOnly: e.target.checked })}
              />
              Read-Only Mode
            </label>
          </div>

          <button
            disabled={saving || !draft.name.trim()}
            onClick={() => void handleSaveUser()}
            className="crav-sticker-sm px-5 py-2 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving..." : draft.id ? "Update Role" : "Create role"}
          </button>
        </div>
      )}

      {invite && <div role="status" className="rounded-2xl bg-white border-2 p-4 text-sm space-y-3">
        <p>Role saved. Copy the sign-in details before leaving this section and share them privately.</p>
        <button className="club-button primary" onClick={() => onCopyText(invite, "Private invitation copied")}>Copy private invite</button>
        <button className="ml-3 underline" onClick={() => setInvite("")}>Dismiss</button>
      </div>}
      {/* Active Role Cards */}
      {users.length === 0 ? (
        <div className="bg-white border-2 border-[#091529] rounded-3xl p-8 text-center text-sm text-[#43526B]">
          No technical member roles assigned yet. Click <strong>Assign Role</strong> to delegate restricted access.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {users.map((u) => {
            const edits = editCounts.get(u.name) || 0;
            const expired = Boolean(nowMs !== null && u.expiresAt && new Date(`${u.expiresAt}T23:59:59`).getTime() < nowMs);
            return (
              <div
                key={u.id}
                className={`bg-white border-2 rounded-3xl p-5 space-y-3 ${
                  u.active && !expired ? "border-[#091529]" : "border-[#091529]/30 opacity-80"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#091529]">{u.name}</h3>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#E4ECFA] text-[#1246B5]">
                        {u.roleLabel}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                          expired
                            ? "bg-red-100 text-red-700"
                            : u.active
                            ? "bg-[#E0F5F9] text-[#0E7C94]"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {expired ? "Expired" : u.active ? "Active" : "Paused"}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#43526B] mt-0.5">
                      {edits} actions logged
                      {u.lastActiveAt ? ` · Last active ${new Date(u.lastActiveAt).toLocaleDateString()}` : ""}
                      {u.expiresAt ? ` · Expires ${u.expiresAt}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {u.allowedSections.map((k) => (
                    <span
                      key={k}
                      className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F4F7FC] border border-[#091529]/15"
                    >
                      {ROLE_PERMISSION_LABELS.find((p) => p.key === k)?.label || k}
                    </span>
                  ))}
                  {u.draftOnly && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                      Draft-Only
                    </span>
                  )}
                  {u.readOnly && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                      Read-Only
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#091529]/10">
                  <button
                    onClick={() => onPreviewRole(u)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F2A900] text-[#091529] text-xs font-extrabold cursor-pointer"
                  >
                    <FaEye className="w-3 h-3" /> Preview as
                  </button>
                  <button
                    onClick={() =>
                      setDraft({
                        id: u.id,
                        name: u.name,
                        email: u.email || "",
                        roleLabel: u.roleLabel,
                        password: "",
                        allowedSections: [...u.allowedSections],
                        canDelete: u.canDelete,
                        draftOnly: u.draftOnly,
                        canExport: u.canExport,
                        readOnly: u.readOnly,
                        active: u.active,
                        expiresAt: u.expiresAt || "",
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F4F7FC] border border-[#091529]/25 text-xs font-bold cursor-pointer"
                  >
                    <FaEdit className="w-3 h-3" /> Edit
                  </button>
                  <button
                    onClick={() => void handleToggleActive(u)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F4F7FC] border border-[#091529]/25 text-xs font-bold cursor-pointer"
                  >
                    {u.active ? <FaPause className="w-2.5 h-2.5" /> : <FaPlay className="w-2.5 h-2.5" />}
                    {u.active ? "Pause" : "Resume"}
                  </button>
                  <button
                    onClick={() => void handleDeleteUser(u)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 border border-red-300 text-red-600 text-xs font-bold cursor-pointer"
                  >
                    <FaTrash className="w-2.5 h-2.5" /> Revoke
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Visual Permission Matrix Table */}
      {users.length > 0 && (
        <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] overflow-hidden">
          <div className="px-5 py-3 border-b-2 border-[#091529]/10">
            <h3 className="font-display text-2xl uppercase text-[#091529]">
              Permission Matrix
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-[#E4ECFA] text-[#091529] uppercase font-extrabold">
                <tr>
                  <th className="p-2.5">Member</th>
                  {ROLE_PERMISSION_LABELS.map((p) => (
                    <th key={p.key} className="p-2 text-center">
                      {p.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#091529]/10">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-2.5 font-bold whitespace-nowrap">
                      {u.name}
                      <span className="block text-[10px] font-normal text-[#43526B]">
                        {u.roleLabel}
                      </span>
                    </td>
                    {ROLE_PERMISSION_LABELS.map((p) => {
                      const has = u.allowedSections.includes(p.key);
                      return (
                        <td key={p.key} className="p-2 text-center">
                          {has ? (
                            <span className="inline-flex w-5 h-5 items-center justify-center rounded-full bg-[#E0F5F9] text-[#0E7C94]">
                              <FaCheck className="w-2.5 h-2.5" />
                            </span>
                          ) : (
                            <span className="inline-flex w-5 h-5 items-center justify-center rounded-full bg-[#F4F7FC] text-[#43526B]/40">
                              <FaTimes className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
