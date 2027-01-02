"use client";

import { useState, useEffect, useMemo } from "react";
import {
  FaIdBadge,
  FaDownload,
  FaSyncAlt,
  FaTrash,
  FaSearch,
  FaCheckCircle,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaExternalLinkAlt,
} from "react-icons/fa";

import EventAttendance from "./EventAttendance";

interface IssuedPassRecord {
  status: string;
  id: string;
  passId: string;
  passType: "student" | "faculty";
  name: string;
  subtitle: string;
  group: string;
  detail: string;
  theme: "blue" | "amber" | "teal" | "navy";
  edition: string;
  createdAt: string;
}

interface PassesManagerProps {
  isOwner: boolean;
  onToast: (type: "ok" | "err" | "info", text: string) => void;
}

export default function PassesManager({
  isOwner,
  onToast,
}: PassesManagerProps) {
  const [passes, setPasses] = useState<IssuedPassRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [filterType, setFilterType] = useState<"all" | "student" | "faculty">("all");
  const [verifyInput, setVerifyInput] = useState("");
  const [verifyResult, setVerifyResult] = useState<IssuedPassRecord | "not_found" | null>(null);

  const [replacement, setReplacement] = useState("");
  async function decide(passId: string, status: string) {
    if (status === "rotate" && !window.confirm("Have you verified identity? This immediately revokes the old code.")) return;
    try {
      const res = await fetch("/api/passes", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passId, status }),
      });
      const result = await res.json();
      if (!res.ok) return onToast("err", result.error);
      setReplacement(result.accessCode ? passId + " · " + result.accessCode : "");
      setVerifyResult(null);
      setRefresh(value => value + 1);
      onToast("ok", "Membership updated.");
    } catch { onToast("err", "Could not update membership."); }
  }

  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const res = await fetch("/api/passes", {
          signal,
          cache: "no-store",
        });
        const json = (await res.json().catch(() => ({}))) as {
          passes?: IssuedPassRecord[];
          error?: string;
        };
        if (signal.aborted) return;
        if (!res.ok) {
          onToast("err", json.error || "Could not load issued passes.");
          return;
        }
        setPasses(Array.isArray(json.passes) ? json.passes : []);
      } catch {
        if (!signal.aborted) onToast("err", "Network error loading passes.");
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [onToast, refresh]);

  const studentCount = useMemo(
    () => passes.filter((p) => p.passType === "student").length,
    [passes]
  );
  const facultyCount = useMemo(
    () => passes.filter((p) => p.passType === "faculty").length,
    [passes]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return passes.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (filterType !== "all" && p.passType !== filterType) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.passId.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q)
      );
    });
  }, [passes, search, filterType, statusFilter]);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const target = verifyInput.trim().toUpperCase();
    if (!target) return;
    const found = passes.find((p) => p.passId.toUpperCase() === target);
    setVerifyResult(found || "not_found");
  };

  const handleDownloadCsv = async () => {
    try {
      const res = await fetch("/api/passes?format=csv", {
        cache: "no-store",
      });
      if (!res.ok) {
        onToast("err", "Failed to download passes CSV.");
        return;
      }
      const csv = await res.text();
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `elite-club-passes-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onToast("ok", `Exported ${passes.length} issued passes to CSV.`);
    } catch {
      onToast("err", "Network error exporting CSV.");
    }
  };

  const handleDelete = async (passId: string) => {
    if (!isOwner) return;
    try {
      const res = await fetch("/api/passes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passId }),
      });
      if (!res.ok) {
        onToast("err", "Failed to delete pass.");
        return;
      }
      setPasses((prev) => prev.filter((p) => p.passId !== passId));
      onToast("ok", `Deleted pass ${passId}.`);
    } catch {
      onToast("err", "Network error deleting pass.");
    }
  };

  const handleClearAll = async () => {
    if (!isOwner || !window.confirm("Delete ALL issued passes? This cannot be undone.")) return;
    try {
      const res = await fetch("/api/passes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearAll: true }),
      });
      if (!res.ok) {
        onToast("err", "Failed to clear passes.");
        return;
      }
      setPasses([]);
      onToast("ok", "All issued passes cleared.");
    } catch {
      onToast("err", "Network error clearing passes.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#1246B5] text-[#F2A900] border-2 border-[#091529] flex items-center justify-center shrink-0">
            <FaIdBadge className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-3xl uppercase text-[#091529] leading-none">
              Membership <span className="text-[#1246B5]">review</span>
            </h2>
            <p className="text-xs text-[#43526B] mt-1">
              Verify identity before approving. {passes.filter(p => p.status === "pending").length} pending · {passes.filter(p => p.status === "approved").length} approved
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/#build-my-pass"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F7FC] border-2 border-[#091529]/25 text-xs font-bold text-[#091529] hover:bg-[#E4ECFA]"
          >
            Open Builder <FaExternalLinkAlt className="w-2.5 h-2.5" />
          </a>
          <button
            type="button"
            onClick={() => { setLoading(true); setRefresh(value => value + 1); }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F7FC] border-2 border-[#091529]/25 text-xs font-bold cursor-pointer"
          >
            <FaSyncAlt className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadCsv()}
            disabled={passes.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1246B5] text-white border-2 border-[#091529] text-xs font-extrabold uppercase cursor-pointer disabled:opacity-50"
          >
            <FaDownload className="w-3 h-3" /> Export CSV
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={() => void handleClearAll()}
              disabled={passes.length === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border-2 border-red-300 text-red-600 text-xs font-bold cursor-pointer disabled:opacity-40"
            >
              <FaTrash className="w-2.5 h-2.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Stats + Quick Verify */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white border-2 border-[#091529] rounded-2xl p-3 text-center">
            <span className="font-display text-3xl text-[#1246B5] block leading-none">{passes.length}</span>
            <span className="text-[10px] font-extrabold uppercase text-[#43526B]">Total</span>
          </div>
          <div className="bg-white border-2 border-[#091529] rounded-2xl p-3 text-center">
            <span className="font-display text-3xl text-[#091529] block leading-none">{studentCount}</span>
            <span className="text-[10px] font-extrabold uppercase text-[#43526B]">Students</span>
          </div>
          <div className="bg-white border-2 border-[#091529] rounded-2xl p-3 text-center">
            <span className="font-display text-3xl text-[#0E7C94] block leading-none">{facultyCount}</span>
            <span className="text-[10px] font-extrabold uppercase text-[#43526B]">Faculty</span>
          </div>
        </div>

        <form
          onSubmit={handleVerify}
          className="lg:col-span-2 bg-white border-2 border-[#091529] rounded-2xl p-4 flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={verifyInput}
            onChange={(e) => {
              setVerifyInput(e.target.value);
              setVerifyResult(null);
            }}
            placeholder="Verify Pass ID (e.g. ELT-2026-STD-A1B2)..."
            className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-mono font-bold"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#091529] text-[#F2A900] text-xs font-extrabold uppercase cursor-pointer"
          >
            Verify Pass
          </button>
          {verifyResult && (
            <span
              className={`w-full text-xs font-bold pt-1 ${
                verifyResult === "not_found" ? "text-red-600" : "text-[#0E7C94]"
              }`}
            >
              {verifyResult === "not_found" ? (
                "No issued pass found with that ID."
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <FaCheckCircle /> {verifyResult.status} {verifyResult.passType} application — {verifyResult.name} ({verifyResult.subtitle} · {verifyResult.group})
                </span>
              )}
            </span>
          )}
        </form>
      </div>

      <EventAttendance refresh={refresh} />
      {replacement && <p role="status" className="rounded-2xl bg-[#091529] text-white break-all p-5">
        Private replacement code · <code className="select-all">{replacement}</code>
        <button className="underline ml-4" onClick={() => setReplacement("")}>Dismiss</button>
      </p>}
      {/* Filters & Table */}
      <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <FaSearch className="w-3 h-3 text-[#43526B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search passes" value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Pass ID, track, or dept..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs"
            />
          </div>
          <select className="px-3 py-2 text-sm" aria-label="Membership status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="declined">Declined</option>
          </select>
          <div className="flex flex-wrap gap-1">
            {(["all", "student", "faculty"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={filterType === t} onClick={() => setFilterType(t)}
                className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase cursor-pointer border ${
                  filterType === t
                    ? "bg-[#1246B5] text-white border-[#091529]"
                    : "bg-[#F4F7FC] text-[#091529] border-[#091529]/20"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border-2 border-[#091529]/15 rounded-2xl">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-[#F4F7FC] border-b-2 border-[#091529]/15 text-[11px] uppercase tracking-wider text-[#43526B]">
              <tr>
                <th className="p-3">Pass ID</th>
                <th className="p-3">Type</th>
                <th className="p-3">Name</th>
                <th className="p-3">Year / Designation</th>
                <th className="p-3">Track / Dept</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#091529]/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[#43526B]">
                    Loading issued passes...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[#43526B]">
                    No passes issued yet. Share the Build My Pass section on the homepage!
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F4F7FC]">
                    <td className="p-3 font-mono font-black text-[#1246B5]">{p.passId}</td>
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          p.passType === "faculty"
                            ? "bg-[#091529] text-[#F2A900]"
                            : "bg-[#E4ECFA] text-[#1246B5]"
                        }`}
                      >
                        {p.passType === "faculty" ? (
                          <FaChalkboardTeacher className="w-2.5 h-2.5" />
                        ) : (
                          <FaUserGraduate className="w-2.5 h-2.5" />
                        )}
                        {p.passType}
                      </span>
                    </td>
                    <td className="p-3 font-bold text-[#091529]">{p.name}
                      <div className="text-xs uppercase text-[#1246B5]">{p.status}</div>
                    </td>
                    <td className="p-3 text-[#43526B]">{p.subtitle}</td>
                    <td className="p-3 text-[#43526B]">{p.group}</td>
                    <td className="p-3 text-right">
                      <div className="flex flex-wrap justify-end gap-2 mb-2">
                        {p.status !== "approved" && <button type="button" className="rounded-lg bg-[#1246B5] text-white px-3 py-2 cursor-pointer" onClick={() => decide(p.passId, "approved")}>Approve</button>}
                        {p.status !== "declined" && <button type="button" className="rounded-lg border px-3 py-2 cursor-pointer" onClick={() => decide(p.passId, "declined")}>Decline</button>}
                        <button type="button" className="underline cursor-pointer" onClick={() => decide(p.passId, "rotate")}>Replace code</button>
                      </div>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(p.passId)}
                          className="p-1.5 rounded-lg border border-red-300 text-red-600 cursor-pointer"
                          title="Delete pass"
                        >
                          <FaTrash className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
