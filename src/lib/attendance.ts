import crypto from "crypto";
import { list, put } from "@vercel/blob";
import type { AuthSessionInfo } from "@/lib/adminTypes";
import { hasBlobConfig } from "@/lib/serverAuth";

export const ATTENDANCE_PATH = "meta/attendance-log.json";
const MAX_ATTENDANCE_RECORDS = 2000;
const DEDUPE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

export interface AttendanceRecord {
  id: string;
  userId: string;
  name: string;
  roleLabel: string;
  isOwner: boolean;
  checkedInAt: string; // ISO string
  dateKey: string; // YYYY-MM-DD in IST
  source: "admin-login" | "member-login" | "api-login";
}

function getIstDateKey(date: Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatIstDateTime(iso: string): { date: string; time: string } {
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
      second: "2-digit",
      hour12: true,
    }).format(d);
    return { date, time };
  } catch {
    return { date: d.toISOString().slice(0, 10), time: d.toISOString().slice(11, 19) };
  }
}

export async function readAttendanceLog(): Promise<AttendanceRecord[]> {
  if (!hasBlobConfig()) return [];
  try {
    const { blobs } = await list({ prefix: ATTENDANCE_PATH, limit: 1 });
    const match = blobs.find((b: { pathname: string; url: string }) => b.pathname === ATTENDANCE_PATH);
    if (!match) return [];
    const res = await fetch(`${match.url}?t=${Date.now()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return Array.isArray(data) ? (data as AttendanceRecord[]) : [];
  } catch {
    return [];
  }
}

async function writeAttendanceLog(records: AttendanceRecord[]): Promise<void> {
  await put(ATTENDANCE_PATH, JSON.stringify(records, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
  });
}

export async function recordAttendanceCheckIn(
  session: AuthSessionInfo,
  source: AttendanceRecord["source"]
): Promise<AttendanceRecord | null> {
  if (!hasBlobConfig()) return null;
  try {
    const existing = await readAttendanceLog();
    const now = new Date();
    const nowMs = now.getTime();

    // Prevent duplicate spam check-ins on rapid reload / React strict mode
    const recent = existing.find(
      (r) =>
        r.userId === session.id &&
        nowMs - new Date(r.checkedInAt).getTime() < DEDUPE_WINDOW_MS
    );
    if (recent) return recent;

    const entry: AttendanceRecord = {
      id: `att-${nowMs}-${crypto.randomBytes(3).toString("hex")}`,
      userId: session.id,
      name: session.name || (session.isOwner ? "Super Admin" : "Member"),
      roleLabel: session.roleLabel || (session.isOwner ? "Owner" : "Member"),
      isOwner: session.isOwner,
      checkedInAt: now.toISOString(),
      dateKey: getIstDateKey(now),
      source,
    };

    const next = [entry, ...existing].slice(0, MAX_ATTENDANCE_RECORDS);
    await writeAttendanceLog(next);
    return entry;
  } catch {
    return null;
  }
}

export async function clearAttendanceLog(): Promise<void> {
  if (!hasBlobConfig()) return;
  await writeAttendanceLog([]);
}

function csvSafeCell(val: unknown): string {
  const s = String(val ?? "");
  // Prefix potential spreadsheet formula injection characters
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
  return safe;
}

export function formatAttendanceCsv(records: AttendanceRecord[]): string {
  const headers = ["Date (IST)", "Time (IST)", "Name", "Role", "Account Type", "Login Source", "ISO Timestamp"];
  const rows = records.map((r) => {
    const { date, time } = formatIstDateTime(r.checkedInAt);
    return [
      date,
      time,
      r.name,
      r.roleLabel,
      r.isOwner ? "Admin (Owner)" : "Assigned Role",
      r.source,
      r.checkedInAt,
    ];
  });
  return [headers, ...rows].map((row) => row.map(csvSafeCell).join(",")).join("\n");
}
