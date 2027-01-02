"use client";

import { useState, useEffect, useMemo } from "react";
import {
  FaClipboardCheck,
  FaDownload,
  FaSyncAlt,
  FaTrash,
  FaSearch,
  FaUserShield,
} from "react-icons/fa";

interface AttendanceRecord {
  id: string;
  userId: string;
  name: string;
  roleLabel: string;
  isOwner: boolean;
  checkedInAt: string;
  dateKey: string;
  source: "admin-login" | "member-login" | "api-login";
}

interface AttendancePanelProps {
  onToast: (type: "ok" | "err" | "info", text: string) => void;
}

function formatIst(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: iso, time: "" };
  try {
    const date = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(d);
    const time = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(d);
    return { date, time };
  } catch {
    return { date: d.toISOString().slice(0, 10), time: d.toISOString().slice(11, 16) };
  }
}

export default function AttendancePanel({ onToast }: AttendancePanelProps) {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const res = await fetch("/api/attendance", {
          signal,
          cache: "no-store",
        });
        const json = (await res.json().catch(() => ({}))) as {
          records?: AttendanceRecord[];
          error?: string;
        };
        if (signal.aborted) return;
        if (!res.ok) {
          setError(json.error || "Could not load attendance log.");
          return;
        }
        setError(null);
        setRecords(Array.isArray(json.records) ? json.records : []);
      } catch {
        if (!signal.aborted) setError("Network error while loading attendance.");
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [refresh]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.roleLabel.toLowerCase().includes(q) ||
        r.dateKey.toLowerCase().includes(q)
    );
  }, [records, search]);

  const handleDownloadCsv = async () => {
    setDownloading(true);
    try {
      const res = await fetch("/api/attendance?format=csv", {
        cache: "no-store",
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        onToast("err", json.error || "Failed to download attendance CSV.");
        return;
      }
      const csv = await res.text();
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `elite-club-attendance-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onToast("ok", `Downloaded attendance CSV (${records.length} records).`);
    } catch {
      onToast("err", "Network error while downloading CSV.");
    } finally {
      setDownloading(false);
    }
  };

  const handleClear = async () => {
    if (!window.confirm("Clear all recorded attendance check-ins? This cannot be undone.")) return;
    try {
      const res = await fetch("/api/attendance", {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        onToast("err", json.error || "Failed to clear attendance log.");
        return;
      }
      setRecords([]);
      onToast("ok", "Attendance log cleared.");
    } catch {
      onToast("err", "Network error while clearing log.");
    }
  };

  return (
    <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-5 sm:p-6 space-y-4 mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#091529] text-[#F2A900] border-2 border-[#091529] flex items-center justify-center shrink-0">
            <FaClipboardCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-2xl uppercase text-[#091529] leading-none">
              Auto Login <span className="text-[#1246B5]">Attendance</span>
            </h3>
            <p className="text-xs text-[#43526B] mt-0.5">
              Automatically logs check-in whenever Admin or an assigned role member signs in. Owner-only download.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => { setLoading(true); setRefresh(value => value + 1); }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F7FC] border-2 border-[#091529]/25 text-xs font-bold text-[#091529] hover:bg-[#E4ECFA] cursor-pointer disabled:opacity-50"
          >
            <FaSyncAlt className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadCsv()}
            disabled={downloading || records.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1246B5] text-white border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] text-xs font-extrabold uppercase cursor-pointer disabled:opacity-50"
          >
            <FaDownload className="w-3 h-3" /> {downloading ? "Preparing..." : "Download CSV"}
          </button>
          <button
            type="button"
            onClick={() => void handleClear()}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border-2 border-red-300 text-red-600 text-xs font-bold cursor-pointer disabled:opacity-40"
            title="Clear attendance history"
          >
            <FaTrash className="w-2.5 h-2.5" /> Clear
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <FaSearch className="w-3 h-3 text-[#43526B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, role, or YYYY-MM-DD..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 text-xs font-medium focus:outline-none focus:border-[#1246B5]"
          />
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#1246B5] bg-[#E4ECFA] px-3 py-1 rounded-full">
          <FaUserShield className="w-3 h-3" /> {filtered.length} check-in{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border-2 border-red-300 rounded-xl px-3 py-2 font-semibold">
          {error}
        </p>
      )}

      <div className="overflow-x-auto border-2 border-[#091529]/15 rounded-2xl">
        <table className="w-full text-left text-xs min-w-[520px]">
          <thead className="bg-[#F4F7FC] border-b-2 border-[#091529]/15 text-[11px] uppercase tracking-wider text-[#43526B]">
            <tr>
              <th className="p-3">Member</th>
              <th className="p-3">Role</th>
              <th className="p-3">Date (IST)</th>
              <th className="p-3">Time (IST)</th>
              <th className="p-3">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#091529]/10">
            {loading ? (
              <tr>
                <td colSpan={5} className="p-5 text-center text-[#43526B]">
                  Loading attendance log...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-5 text-center text-[#43526B]">
                  No attendance check-ins recorded yet. They are captured automatically on every Admin or member login.
                </td>
              </tr>
            ) : (
              filtered.slice(0, 100).map((r) => {
                const { date, time } = formatIst(r.checkedInAt);
                return (
                  <tr key={r.id} className="hover:bg-[#F4F7FC]">
                    <td className="p-3 font-bold text-[#091529]">{r.name}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          r.isOwner
                            ? "bg-[#091529] text-[#F2A900]"
                            : "bg-[#E4ECFA] text-[#1246B5]"
                        }`}
                      >
                        {r.roleLabel}
                      </span>
                    </td>
                    <td className="p-3 text-[#43526B] font-semibold">{date}</td>
                    <td className="p-3 text-[#091529] font-bold">{time}</td>
                    <td className="p-3 text-[#43526B] uppercase text-[10px] font-bold">
                      {r.source.replace("-", " ")}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
