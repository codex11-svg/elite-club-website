"use client";

import DialogLayer from "@/components/ui/DialogLayer";

import MemberDashboard, { type Membership } from "./MemberDashboard";
import { useState, useRef, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaIdBadge,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaDownload,
  FaShareAlt,
  FaWhatsapp,
  FaCheck,
  FaCamera,
  FaRedo,
  FaMagic,
  FaShieldAlt,
  FaCopy,
  FaPrint,
  FaCheckCircle,
  FaSearch,
  FaExclamationTriangle,
  FaTimes,
} from "react-icons/fa";
import { useSiteContent } from "@/lib/SiteContentContext";

type PassType = "student" | "faculty";
type PassThemeKey = "blue" | "amber" | "teal" | "navy";
type BuilderMode = "create" | "lookup";

interface SavedPassRecord extends Membership {
  id: string;
  passId: string;
  passType: PassType;
  name: string;
  subtitle: string;
  group: string;
  detail: string;
  theme: PassThemeKey;
  edition: string;
  photoDataUrl?: string;
  facultyId?: number;
  createdAt: string;
}

const ROLL_NO_REGEX = /^\d{2}EC\d{2}$/i;

const THEMES: Record<
  PassThemeKey,
  {
    label: string;
    bg: string;
    text: string;
    accentBg: string;
    accentText: string;
    border: string;
  }
> = {
  blue: {
    label: "Royal Blue",
    bg: "#1246B5",
    text: "#FFFFFF",
    accentBg: "#F2A900",
    accentText: "#091529",
    border: "#091529",
  },
  amber: {
    label: "Solar Amber",
    bg: "#F2A900",
    text: "#091529",
    accentBg: "#091529",
    accentText: "#F2A900",
    border: "#091529",
  },
  teal: {
    label: "Cyber Teal",
    bg: "#0E7C94",
    text: "#FFFFFF",
    accentBg: "#F2A900",
    accentText: "#091529",
    border: "#091529",
  },
  navy: {
    label: "Deep Navy",
    bg: "#091529",
    text: "#FFFFFF",
    accentBg: "#F2A900",
    accentText: "#091529",
    border: "#F2A900",
  },
};

const STUDENT_YEARS = ["FE", "SE", "TE", "BE"];
const STUDENT_TRACKS = [
  "IoT & Embedded",
  "AI / Machine Learning",
  "Web Development",
  "UI/UX Design",
  "Cloud & DevOps",
  "Data Science",
  "Mobile Development",
  "Cybersecurity",
  "Hardware & PCB",
  "Event Squad",
  "Core Member",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "EC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Deterministic 9x9 verification matrix pattern from a Pass ID string */
function buildMatrix(passId: string): boolean[][] {
  let seed = 0;
  for (let i = 0; i < passId.length; i++) {
    seed = (seed * 33 + passId.charCodeAt(i)) >>> 0;
  }
  const grid: boolean[][] = [];
  for (let r = 0; r < 9; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < 9; c++) {
      const inTL = r < 3 && c < 3;
      const inTR = r < 3 && c > 5;
      const inBL = r > 5 && c < 3;
      if (inTL || inTR || inBL) {
        const rr = r > 5 ? r - 6 : r;
        const cc = c > 5 ? c - 6 : c;
        row.push(rr === 0 || rr === 2 || cc === 0 || cc === 2 || (rr === 1 && cc === 1));
      } else {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        row.push((seed & 1) === 1);
      }
    }
    grid.push(row);
  }
  return grid;
}

/** Resize uploaded avatar images client-side so PNG rendering & cloud storage stay compact */
async function resizeImageToDataUrl(file: File, maxSize = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Invalid image data."));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(c.toDataURL("image/webp", 0.8));
        } catch {
          resolve(c.toDataURL("image/jpeg", 0.8));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through
    }
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

async function loadSafeCanvasImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return null;
  const isDataOrLocal = src.startsWith("data:") || src.startsWith("/");
  return new Promise((resolve) => {
    const img = new Image();
    if (!isDataOrLocal) {
      img.crossOrigin = "anonymous";
    }
    const timer = window.setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

export default function BuildMyPass({ defaultTrack = STUDENT_TRACKS[0] }: { defaultTrack?: string }) {
  const { faculty, siteInfo } = useSiteContent();
  const visibleFaculty = useMemo(
    () => (faculty || []).filter((f) => f.isVisible !== false),
    [faculty]
  );

  const [mode, setMode] = useState<BuilderMode>("create");

  // Create form state
  const [passType, setPassType] = useState<PassType>("student");
  const [name, setName] = useState("");
  const [studentYear, setStudentYear] = useState("SE");
  const [studentTrack, setStudentTrack] = useState(defaultTrack);
  const [studentRoll, setStudentRoll] = useState("");

  const [activeFacultyId, setActiveFacultyId] = useState<number | null>(null);
  const [facultyDesignation, setFacultyDesignation] = useState("Faculty Mentor");
  const [facultyDept, setFacultyDept] = useState("Dept. of ECS");
  const [facultySpec, setFacultySpec] = useState("");

  const [theme, setTheme] = useState<PassThemeKey>("blue");
  const [photoDataUrl, setPhotoDataUrl] = useState<string>("");
  const [issuedPassId, setIssuedPassId] = useState<string>("");
  const [existingPassConflict, setExistingPassConflict] = useState<string>("");

  // Pop-up confirmation modal before one-time pass generation
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  // Lookup state
  const [accessCode, setAccessCode] = useState("");
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("dashboard")) return;
    const timer = window.setTimeout(() => {
      setMode("lookup");
      document.getElementById("build-my-pass")?.scrollIntoView();
    }, 100);
    return () => window.clearTimeout(timer);
  }, []);
  const [lookupInput, setLookupInput] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [foundPass, setFoundPass] = useState<SavedPassRecord | null>(null);

  // Shared UI status
  const [issuing, setIssuing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [savedPng, setSavedPng] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const normalizedRoll = studentRoll.trim().toUpperCase();
  const isRollValid = ROLL_NO_REGEX.test(normalizedRoll);

  // Selected card values depend on whether we are viewing a looked-up pass or creating one
  const isViewingLookup = mode === "lookup" && foundPass !== null;
  const activeType: PassType = isViewingLookup ? foundPass.passType : passType;
  const activeThemeKey: PassThemeKey = isViewingLookup ? foundPass.theme : theme;
  const activeTheme = THEMES[activeThemeKey] || THEMES.blue;

  const displayName = isViewingLookup
    ? foundPass.name
    : name.trim() || (passType === "faculty" ? "Select Faculty Below" : "Your Name");
  const subtitle = isViewingLookup
    ? foundPass.subtitle
    : passType === "faculty"
    ? facultyDesignation
    : `${studentYear} · ECS`;
  const group = isViewingLookup
    ? foundPass.group
    : passType === "faculty"
    ? facultyDept
    : studentTrack;
  const detail = isViewingLookup
    ? foundPass.detail
    : passType === "faculty"
    ? facultySpec.trim()
    : normalizedRoll;
  const activePhoto = isViewingLookup ? foundPass.photoDataUrl || "" : photoDataUrl;

  const previewPassId =
    passType === "faculty"
      ? activeFacultyId
        ? `FAC-${String(activeFacultyId).slice(-6).toUpperCase()}`
        : "FAC-SELECT"
      : isRollValid
      ? normalizedRoll
      : "XXECXX";

  const passId = isViewingLookup ? foundPass.passId : issuedPassId || previewPassId;
  const isSaved = isViewingLookup || Boolean(issuedPassId);
  const matrix = useMemo(() => buildMatrix(passId), [passId]);

  const invalidateIssued = () => {
    if (issuedPassId) setIssuedPassId("");
    if (existingPassConflict) setExistingPassConflict("");
    setFeedback(null);
  };

  const handlePhotoPick = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFeedback({ type: "err", text: "Please select a PNG, JPG, or WebP image file." });
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setFeedback({ type: "err", text: "Image is too large (max 12 MB). Please pick a smaller photo." });
      return;
    }
    try {
      const resized = await resizeImageToDataUrl(file, 360);
      invalidateIssued();
      setPhotoDataUrl(resized);
      setFeedback({ type: "ok", text: "Photo added to your pass!" });
    } catch {
      setFeedback({ type: "err", text: "Could not process that image. Try another photo." });
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSelectFaculty = (memberIdStr: string) => {
    const id = Number(memberIdStr);
    const picked = visibleFaculty.find((f) => f.id === id);
    invalidateIssued();
    if (!picked) {
      setActiveFacultyId(null);
      setName("");
      setFacultyDesignation("Faculty Mentor");
      setFacultyDept("Dept. of ECS");
      setFacultySpec("");
      setPhotoDataUrl("");
      return;
    }
    setPassType("faculty");
    setActiveFacultyId(picked.id);
    setName(picked.name);
    setFacultyDesignation(picked.designation || "Faculty Mentor");
    setFacultyDept(picked.department || "Dept. of ECS");
    setFacultySpec((picked.specialization || "").replace(/\.$/, ""));
    setPhotoDataUrl(picked.image || "");
    setFeedback({ type: "ok", text: `Verified faculty selected: ${picked.name}` });
  };

  const handleRequestIssuePass = () => {
    if (issuing || issuedPassId) return;
    setExistingPassConflict("");
    setFeedback(null);

    if (passType === "student") {
      if (!name.trim()) {
        setFeedback({ type: "err", text: "Enter your full name first." });
        return;
      }
      if (!isRollValid) {
        setFeedback({
          type: "err",
          text: "Only ECS students with a Roll No matching XXECXX (e.g. 24EC40) can build a pass.",
        });
        return;
      }
    } else {
      if (!activeFacultyId || !name.trim()) {
        setFeedback({
          type: "err",
          text: "Only faculty added by the Admin can build a Faculty Pass. Select your name from the dropdown.",
        });
        return;
      }
    }

    // Open one-time generation confirmation pop-up (reminds to add photo before locking)
    setShowPhotoModal(true);
  };

  const handleConfirmIssuePass = async () => {
    setShowPhotoModal(false);
    if (issuing) return;
    setIssuing(true);
    setFeedback(null);
    setExistingPassConflict("");

    try {
      const res = await fetch("/api/passes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passType,
          name: name.trim(),
          subtitle,
          group,
          detail: passType === "student" ? normalizedRoll : facultySpec.trim(),
          theme,
          edition: `${new Date().getFullYear()} Official Pass`,
          photoDataUrl: photoDataUrl || undefined,
          facultyId: passType === "faculty" ? activeFacultyId : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        pass?: SavedPassRecord;
        error?: string;
        existingPassId?: string;
        savedToCloud?: boolean;
        accessCode?: string;
      };

      if (res.status === 409 && json.existingPassId) {
        setExistingPassConflict(json.existingPassId);
        setFeedback({
          type: "err",
          text:
            json.error ||
            `Pass ${json.existingPassId} already exists. Passes cannot be generated again.`,
        });
        return;
      }

      if (!res.ok || !json.pass || !json.savedToCloud || !json.accessCode) {
        setFeedback({ type: "err", text: json.error || "Could not issue pass right now." });
        return;
      }

      setAccessCode(json.accessCode);
      setIssuedPassId(json.pass.passId);
      setFeedback({
        type: "ok",
        text: `Pass ${json.pass.passId} submitted for review. Save your private code below.`,
      });
    } catch {
      setFeedback({
        type: "err",
        text: "Network error while issuing pass. Please try again.",
      });
    } finally {
      setIssuing(false);
    }
  };

  const handleLookupPass = async (overrideId?: string) => {
    const query = (overrideId ?? lookupInput).trim().toUpperCase();
    if (!query) {
      setLookupError("Enter your private access code.");
      return;
    }
    setLookupInput(query);
    setLookupLoading(true);
    setLookupError("");
    setFoundPass(null);
    try {
      const res = await fetch("/api/passes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "lookup", code: query }),
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        pass?: SavedPassRecord;
        error?: string;
      };
      if (!res.ok || !json.pass) {
        setLookupError(json.error || "Private code not recognized.");
        return;
      }
      setFoundPass(json.pass);
    } catch {
      setLookupError("Network error while looking up pass. Please try again.");
    } finally {
      setLookupLoading(false);
    }
  };

  const renderPassCanvas = async (): Promise<HTMLCanvasElement | null> => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 1280;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#F4F7FC";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(18, 70, 181, 0.10)";
    for (let x = 28; x < canvas.width; x += 42) {
      for (let y = 28; y < canvas.height; y += 42) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = "#091529";
    ctx.beginPath();
    ctx.roundRect(410, 42, 140, 26, 13);
    ctx.fill();

    const cx = 80;
    const cy = 92;
    const cw = 800;
    const ch = 1090;
    ctx.fillStyle = "#091529";
    ctx.beginPath();
    ctx.roundRect(cx + 22, cy + 22, cw, ch, 48);
    ctx.fill();

    ctx.fillStyle = activeTheme.bg;
    ctx.strokeStyle = "#091529";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 48);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = activeTheme.accentBg;
    ctx.beginPath();
    ctx.roundRect(cx + 56, cy + 56, 330, 58, 29);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = activeTheme.accentText;
    ctx.font = "900 24px system-ui, sans-serif";
    ctx.fillText(activeType === "faculty" ? "FACULTY PASS" : "STUDENT PASS", cx + 96, cy + 94);

    ctx.fillStyle = activeTheme.text;
    ctx.globalAlpha = 0.85;
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("@eliteclub_aiktc", cx + cw - 56, cy + 94);
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;

    const ax = 480;
    const ay = cy + 290;
    const ar = 115;
    const loadedImg = activePhoto ? await loadSafeCanvasImage(activePhoto) : null;

    ctx.save();
    ctx.beginPath();
    ctx.arc(ax, ay, ar, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.clip();

    if (loadedImg) {
      const scale = Math.max((ar * 2) / loadedImg.width, (ar * 2) / loadedImg.height);
      const w = loadedImg.width * scale;
      const h = loadedImg.height * scale;
      ctx.drawImage(loadedImg, ax - w / 2, ay - h / 2, w, h);
    } else {
      ctx.fillStyle = "#E4ECFA";
      ctx.fillRect(ax - ar, ay - ar, ar * 2, ar * 2);
      ctx.fillStyle = "#1246B5";
      ctx.font = "900 84px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(getInitials(displayName), ax, ay + 28);
      ctx.textAlign = "left";
    }
    ctx.restore();

    ctx.strokeStyle = "#091529";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(ax, ay, ar, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = activeTheme.text;
    ctx.textAlign = "center";
    ctx.font = "900 56px system-ui, sans-serif";
    ctx.fillText(displayName.toUpperCase(), 480, cy + 485, cw - 96);

    ctx.font = "800 28px system-ui, sans-serif";
    ctx.globalAlpha = 0.92;
    ctx.fillText(subtitle, 480, cy + 540, cw - 96);
    ctx.globalAlpha = 1;

    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.strokeStyle =
      activeTheme.text === "#FFFFFF" ? "rgba(255,255,255,0.3)" : "rgba(9,21,41,0.2)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx + 56, cy + 590, cw - 112, 160, 24);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = activeTheme.text;
    ctx.globalAlpha = 0.78;
    ctx.font = "800 18px system-ui, sans-serif";
    ctx.fillText(activeType === "faculty" ? "DEPARTMENT" : "TRACK / SQUAD", cx + 88, cy + 634);
    ctx.globalAlpha = 1;
    ctx.font = "900 30px system-ui, sans-serif";
    ctx.fillText(group, cx + 88, cy + 672, cw - 180);

    if (detail) {
      ctx.globalAlpha = 0.85;
      ctx.font = "700 22px system-ui, sans-serif";
      ctx.fillText(
        activeType === "faculty" ? `Domain: ${detail}` : `Roll No: ${detail}`,
        cx + 88,
        cy + 716,
        cw - 180
      );
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#091529";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(cx + 56, cy + 795, cw - 112, 225, 28);
    ctx.fill();
    ctx.stroke();

    const qrX = cx + 88;
    const qrY = cy + 826;
    const cell = 18;
    ctx.fillStyle = "#091529";
    matrix.forEach((row, r) => {
      row.forEach((on, c) => {
        if (on) {
          ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 1, cell - 1);
        }
      });
    });

    ctx.fillStyle = "#43526B";
    ctx.font = "800 18px system-ui, sans-serif";
    ctx.fillText(isSaved ? "APPLICATION ID" : "PREVIEW ONLY", cx + 290, cy + 872);
    ctx.fillStyle = "#1246B5";
    ctx.font = "900 38px monospace";
    ctx.fillText(passId, cx + 290, cy + 924);
    ctx.fillStyle = "#091529";
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.fillText("The Elite Club · Dept. of ECS", cx + 290, cy + 966);
    ctx.fillStyle = "#43526B";
    ctx.font = "600 17px system-ui, sans-serif";
    ctx.fillText("AIKTC, New Panvel", cx + 290, cy + 995);

    return canvas;
  };

  const handleDownloadPng = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const canvas = await renderPassCanvas();
      if (!canvas) {
        setFeedback({ type: "err", text: "Could not render pass PNG in this browser." });
        return;
      }

      const filename = `elite-pass-${passId.toLowerCase()}.png`;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );

      const a = document.createElement("a");
      a.download = filename;
      let objectUrl: string | null = null;

      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        a.href = objectUrl;
      } else {
        a.href = canvas.toDataURL("image/png");
      }

      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (objectUrl) window.setTimeout(() => URL.revokeObjectURL(objectUrl!), 1500);

      setSavedPng(true);
      setFeedback({ type: "ok", text: `Downloaded ${filename}` });
      window.setTimeout(() => setSavedPng(false), 2200);
    } catch {
      setFeedback({
        type: "err",
        text: "PNG export failed. Try re-uploading your photo.",
      });
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintBadge = async () => {
    try {
      const canvas = await renderPassCanvas();
      if (!canvas) return;
      const dataUrl = canvas.toDataURL("image/png");
      const w = window.open("", "_blank", "width=600,height=800");
      if (!w) {
        setFeedback({ type: "err", text: "Pop-up blocked — allow pop-ups to print your badge." });
        return;
      }
      w.document.write(
        `<!doctype html><html><head><title>${passId} — The Elite Club Pass</title>` +
          `<style>body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#F4F7FC;}img{max-width:420px;width:92%;height:auto;border-radius:18px;}@media print{body{background:#fff;}img{max-width:3.4in;}}</style>` +
          `</head><body><img src="${dataUrl}" alt="${passId}" /><script>window.onload=()=>window.print();</script></body></html>`
      );
      w.document.close();
    } catch {
      setFeedback({ type: "err", text: "Could not open print preview for this badge." });
    }
  };

  const handleCopyPassId = async () => {
    const ok = await copyToClipboard(passId);
    if (ok) {
      setCopiedId(true);
      setFeedback({ type: "ok", text: `Copied Pass ID: ${passId}` });
      window.setTimeout(() => setCopiedId(false), 1800);
    }
  };

  const handleShare = async () => {
    const shareText = `Check out my ${isSaved ? "saved pass" : "pass preview"} for ${
      activeType === "faculty" ? "Faculty" : "Student"
    } members of The Elite Club (AIKTC Dept. of ECS). Build yours & tag @eliteclub_aiktc!`;
    const url = typeof window !== "undefined" ? `${window.location.origin}/#build-my-pass` : "";

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "My Elite Club Pass", text: shareText, url });
        setCopiedShare(true);
        window.setTimeout(() => setCopiedShare(false), 2200);
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }

    const ok = await copyToClipboard(`${shareText} ${url}`.trim());
    if (ok) {
      setCopiedShare(true);
      setFeedback({ type: "ok", text: "Share link & Pass details copied!" });
      window.setTimeout(() => setCopiedShare(false), 2200);
    }
  };

  const handleReset = () => {
    setAccessCode("");
    setName("");
    setStudentRoll("");
    setFacultySpec("");
    setPhotoDataUrl("");
    setActiveFacultyId(null);
    setIssuedPassId("");
    setExistingPassConflict("");
    setFeedback(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `I just built my ${
      activeType === "faculty" ? "Faculty" : "Student"
    } ${isSaved ? "pass" : "pass preview"} for The Elite Club (AIKTC Dept. of ECS)!\nTag @eliteclub_aiktc`
  )}`;

  return (
    <section
      id="build-my-pass"
      className="py-16 sm:py-22 bg-[#FFFFFF] border-b-2 border-[#091529] scroll-mt-20"
    >
      {/* Hidden shared file input */}
      <input
        ref={fileRef}
        type="file" aria-label="Choose pass photo"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handlePhotoPick(e.target.files?.[0] || null)}
      />

      {/* One-Time Generation Photo Confirmation Pop-Up */}
      <AnimatePresence>
        {showPhotoModal && (
          <DialogLayer label="Review application" close={() => setShowPhotoModal(false)} className="fixed inset-0 z-[100] bg-[#091529]/65 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white border-4 border-[#091529] rounded-3xl shadow-[10px_10px_0px_0px_#091529] p-6 space-y-5 relative"
            >
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                aria-label="Close popup"
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-[#E4ECFA] text-[#091529] cursor-pointer"
              >
                <FaTimes className="w-4 h-4" />
              </button>

              <div className="flex items-start gap-3 pr-6">
                <div className="w-12 h-12 rounded-2xl bg-[#F2A900] text-[#091529] border-2 border-[#091529] flex items-center justify-center shrink-0">
                  <FaExclamationTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-2xl uppercase text-[#091529] leading-none">
                    Review <span className="text-[#1246B5]">application</span>
                  </h3>
                  <p className="text-xs font-semibold text-[#43526B] mt-1 leading-relaxed">
                    Pass ID <span className="font-mono font-black text-[#091529]">{previewPassId}</span>{" "}
                    can only be generated <strong>once</strong>. You won&apos;t be able to regenerate it
                    or change your photo afterward. Keep the private code you receive safe. Anyone with that code can view your pass and photo.
                  </p>
                </div>
              </div>

              <div className="bg-[#F4F7FC] border-2 border-[#091529]/15 rounded-2xl p-4 flex items-center gap-4">
                <div className="w-16 h-16 rounded-full border-2 border-[#091529] bg-white overflow-hidden flex items-center justify-center shrink-0">
                  {photoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoDataUrl}
                      alt="Preview"
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <FaCamera className="w-5 h-5 text-[#43526B]" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-extrabold text-[#091529]">
                    {photoDataUrl ? "Photo attached ✓" : "No photo added yet!"}
                  </p>
                  <p className="text-[11px] font-medium text-[#43526B]">
                    {photoDataUrl
                      ? "Your photo will be locked into this official pass."
                      : "We recommend adding your photo before generating."}
                  </p>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4ECFA] border border-[#091529] text-[11px] font-extrabold text-[#1246B5] hover:bg-[#F2A900] hover:text-[#091529] cursor-pointer mt-1"
                  >
                    <FaCamera className="w-3 h-3" />
                    {photoDataUrl ? "Change Photo" : "Add Photo Now"}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleConfirmIssuePass()}
                  className="flex-1 crav-sticker-sm min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  <FaShieldAlt className="w-3.5 h-3.5" />
                  {photoDataUrl ? "Confirm and submit" : "Submit without photo"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(false)}
                  className="min-h-[44px] px-5 py-3 rounded-full border-2 border-[#091529]/25 text-xs font-bold text-[#43526B] hover:border-[#091529] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </DialogLayer>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Builder / Lookup Controls */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#1246B5] border-2 border-[#091529] text-[#F4F7FC] text-[11px] font-extrabold uppercase tracking-wider mb-3 shadow-[3px_3px_0_0_#091529]">
                <FaIdBadge className="w-3.5 h-3.5 text-[#F2A900]" />
                ECS Builder Passes
              </span>
              <h2 className="font-display text-5xl sm:text-6xl leading-[0.9] text-[#091529] uppercase">
                BUILD YOUR <span className="text-[#1246B5]">ELITE PASS</span>
              </h2>
              <p className="text-sm sm:text-base text-[#43526B] font-medium mt-3 max-w-xl leading-relaxed">
                Exclusively for ECS students (Roll No format <strong>XXECXX</strong>, e.g.{" "}
                <strong>24EC40</strong>) and Admin-added Faculty. Each pass can only be generated
                once. The club reviews applications before approving membership.
              </p>
            </div>

            {/* Mode Switcher: Create Pass | Dashboard */}
            <div className="inline-flex p-1 rounded-full bg-[#E4ECFA] border-2 border-[#091529] shadow-[3px_3px_0_0_#091529]">
              <button
                type="button"
                onClick={() => {
                  setFoundPass(null);
                  setLookupInput("");
                  setMode("create");
                  setLookupError("");
                }}
                className={`min-h-[40px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                  mode === "create" ? "bg-[#091529] text-[#F2A900]" : "text-[#091529] hover:bg-white/70"
                }`}
              >
                <FaMagic className="w-3 h-3" /> Create Pass
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("lookup");
                  setFeedback(null);
                }}
                className={`min-h-[40px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                  mode === "lookup" ? "bg-[#1246B5] text-white" : "text-[#091529] hover:bg-white/70"
                }`}
              >
                <FaSearch className="w-3 h-3" /> Dashboard
              </button>
            </div>

            {mode === "lookup" ? (
              <div className="space-y-4 bg-[#F4F7FC] border-2 border-[#091529] rounded-3xl p-5 sm:p-6 shadow-[5px_5px_0_0_#091529]">
                <div>
                  <h3 className="font-display text-2xl uppercase text-[#091529] leading-none">
                    Member <span className="text-[#1246B5]">Dashboard</span>
                  </h3>
                  <p className="text-xs font-medium text-[#43526B] mt-1">
                    Use your private code. If you lose it, contact the club to verify your identity.
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleLookupPass();
                  }}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    type="password" autoComplete="off" aria-label="Private access code"
                    value={lookupInput}
                    onChange={(e) => {
                      setFoundPass(null);
                      setLookupInput(e.target.value.toUpperCase());
                      setLookupError("");
                    }}
                    placeholder="Private access code"
                    className="flex-1 px-4 py-3 rounded-xl bg-white border-2 border-[#091529] font-mono text-sm font-black uppercase text-[#091529] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="crav-sticker-sm min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                  >
                    <FaSearch className="w-3.5 h-3.5" />
                    {lookupLoading ? "Searching..." : "Open dashboard"}
                  </button>
                </form>

                {lookupError && (
                  <p role="alert" className="text-xs font-bold text-red-700 bg-red-50 border-2 border-red-400 rounded-xl px-3.5 py-2.5">
                    {lookupError}
                  </p>
                )}

                {foundPass && (
                  <div className="space-y-3 pt-2">
                    <MemberDashboard member={foundPass} code={lookupInput}
                      refresh={() => handleLookupPass()}
                      close={() => { setFoundPass(null); setLookupInput(""); handleReset(); }} />

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDownloadPng()}
                        disabled={downloading}
                        className="crav-sticker-sm min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#091529] text-[#F2A900] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                      >
                        <FaDownload className="w-3.5 h-3.5" />
                        {downloading ? "Exporting..." : savedPng ? "Saved PNG!" : "Download PNG"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handlePrintBadge()}
                        className="crav-sticker-sm min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#091529] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                      >
                        <FaPrint className="w-3.5 h-3.5" /> Print
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShare()}
                        className="crav-sticker-sm min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                      >
                        <FaShareAlt className="w-3.5 h-3.5" />
                        {copiedShare ? "Copied!" : "Share"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Pass Type Toggle */}
                <div className="inline-flex p-1 rounded-full bg-[#F4F7FC] border-2 border-[#091529] shadow-[3px_3px_0_0_#091529]">
                  <button
                    type="button"
                    onClick={() => {
                      setPassType("student");
                      setActiveFacultyId(null);
                      invalidateIssued();
                    }}
                    className={`min-h-[40px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                      passType === "student"
                        ? "bg-[#1246B5] text-white"
                        : "text-[#091529] hover:bg-[#E4ECFA]"
                    }`}
                  >
                    <FaUserGraduate className="w-3.5 h-3.5" /> Student (XXECXX)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPassType("faculty");
                      invalidateIssued();
                    }}
                    className={`min-h-[40px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                      passType === "faculty"
                        ? "bg-[#091529] text-[#F2A900]"
                        : "text-[#091529] hover:bg-[#E4ECFA]"
                    }`}
                  >
                    <FaChalkboardTeacher className="w-3.5 h-3.5" /> Faculty (Verified)
                  </button>
                </div>

                {/* Form Inputs */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRequestIssuePass();
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
                >
                  {passType === "student" ? (
                    <>
                      <div className="sm:col-span-2">
                        <label htmlFor="pass-name" className="block text-[11px] font-extrabold uppercase tracking-wider text-[#091529] mb-1">
                          Full Name *
                        </label>
                        <input id="pass-name" required
                          type="text"
                          maxLength={48}
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            invalidateIssued();
                          }}
                          placeholder="e.g. Nihal Mujawar"
                          className="w-full px-4 py-2.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-semibold text-[#091529] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pass-studentRoll" className="block text-[11px] font-extrabold uppercase tracking-wider text-[#091529] mb-1">
                          ECS Roll No (XXECXX) *
                        </label>
                        <input id="pass-studentRoll" required
                          type="text"
                          maxLength={6}
                          value={studentRoll}
                          onChange={(e) => {
                            setStudentRoll(e.target.value.toUpperCase());
                            invalidateIssued();
                          }}
                          placeholder="24EC40"
                          className={`w-full px-4 py-2.5 rounded-xl bg-[#F4F7FC] border-2 font-mono text-sm font-black uppercase text-[#091529] focus:outline-none focus:ring-2 ${
                            studentRoll.trim()
                              ? isRollValid
                                ? "border-[#0E7C94] focus:ring-[#0E7C94]"
                                : "border-amber-500 focus:ring-amber-500"
                              : "border-[#091529] focus:ring-[#1246B5]"
                          }`}
                        />
                        {studentRoll.trim() && (
                          <span
                            className={`block text-[10px] font-bold mt-1 ${
                              isRollValid ? "text-[#0E7C94]" : "text-amber-700"
                            }`}
                          >
                            {isRollValid
                              ? `Valid Roll No — Pass ID will be ${normalizedRoll}`
                              : "Must match XXECXX (2 digits, EC, 2 digits)"}
                          </span>
                        )}
                      </div>

                      <div>
                        <label htmlFor="pass-studentYear" className="block text-[11px] font-extrabold uppercase tracking-wider text-[#091529] mb-1">
                          Year
                        </label>
                        <select id="pass-studentYear"
                          value={studentYear}
                          onChange={(e) => {
                            setStudentYear(e.target.value);
                            invalidateIssued();
                          }}
                          className="w-full px-3 py-2.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-bold text-[#091529]"
                        >
                          {STUDENT_YEARS.map((y) => (
                            <option key={y} value={y}>
                              {y} · ECS
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="pass-studentTrack" className="block text-[11px] font-extrabold uppercase tracking-wider text-[#091529] mb-1">
                          Track / Squad
                        </label>
                        <select id="pass-studentTrack"
                          value={studentTrack}
                          onChange={(e) => {
                            setStudentTrack(e.target.value);
                            invalidateIssued();
                          }}
                          className="w-full px-3 py-2.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-bold text-[#091529]"
                        >
                          {STUDENT_TRACKS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="sm:col-span-2">
                        <label htmlFor="pass-activeFacultyId" className="block text-[11px] font-extrabold uppercase tracking-wider text-[#091529] mb-1">
                          Select Admin-Verified Faculty Member *
                        </label>
                        <select id="pass-activeFacultyId" required
                          value={activeFacultyId ? String(activeFacultyId) : ""}
                          onChange={(e) => handleSelectFaculty(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-bold text-[#091529]"
                        >
                          <option value="">-- Choose your name from the verified list --</option>
                          {visibleFaculty.map((f) => (
                            <option key={f.id} value={String(f.id)}>
                              {f.name} — {f.designation}
                            </option>
                          ))}
                        </select>
                        <p className="text-[11px] font-medium text-[#43526B] mt-1">
                          Only faculty members added by the Admin can generate a Faculty Pass. Missing?
                          Ask the Club Admin to add you in the Faculty tab.
                        </p>
                      </div>

                      {activeFacultyId && (
                        <div className="sm:col-span-2 bg-[#E4ECFA] border-2 border-[#091529]/20 rounded-xl p-3 text-xs font-semibold text-[#091529] space-y-0.5">
                          <p className="font-extrabold">{name}</p>
                          <p className="text-[#43526B]">
                            {facultyDesignation} · {facultyDept}
                          </p>
                          {facultySpec && <p className="text-[#1246B5]">Domain: {facultySpec}</p>}
                        </div>
                      )}
                    </>
                  )}
                </form>

                {/* Theme Picker + Photo Upload */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43526B]">
                      Theme:
                    </span>
                    {(Object.keys(THEMES) as PassThemeKey[]).map((key) => {
                      const t = THEMES[key];
                      const active = theme === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setTheme(key);
                            invalidateIssued();
                          }}
                          title={t.label}
                          aria-pressed={active} aria-label={`Select ${t.label} theme`}
                          style={{ backgroundColor: t.bg }}
                          className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                            active
                              ? "border-[#091529] scale-110 ring-2 ring-[#F2A900]"
                              : "border-[#091529]/40 hover:scale-105"
                          }`}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E4ECFA] border-2 border-[#091529] text-xs font-extrabold text-[#091529] hover:bg-[#F2A900] cursor-pointer"
                    >
                      <FaCamera className="w-3.5 h-3.5" />
                      {photoDataUrl ? "Change Photo" : "Add Photo"}
                    </button>
                    {photoDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          invalidateIssued();
                          setPhotoDataUrl("");
                          if (fileRef.current) fileRef.current.value = "";
                        }}
                        className="text-xs font-bold text-[#43526B] hover:text-red-600 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Status / Feedback Banner */}
                <AnimatePresence>
                  {feedback && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className={`flex flex-wrap items-center justify-between gap-2 text-xs font-bold rounded-xl px-3.5 py-2.5 border-2 ${
                        feedback.type === "ok"
                          ? "text-[#0E7C94] bg-[#E0F5F9] border-[#0E7C94]"
                          : "text-red-700 bg-red-50 border-red-400"
                      }`}
                    >
                      <span role="status" className="flex items-center gap-2">
                        {feedback.type === "ok" && <FaCheckCircle className="w-3.5 h-3.5 shrink-0" />}
                        {feedback.text}
                      </span>
                      {existingPassConflict && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode("lookup");
                            setLookupInput("");
                          }}
                          className="px-3 py-1 rounded-full bg-[#091529] text-[#F2A900] text-[10px] font-extrabold uppercase cursor-pointer"
                        >
                          Open dashboard →
                        </button>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {accessCode && (
                  <div role="status" className="bg-[#091529] text-white rounded-2xl p-5 space-y-3 text-sm">
                    <strong className="text-[#F2A900]">Save this private access code now</strong>
                    <code className="block break-all select-all text-base">{accessCode}</code>
                    <p>Store this in a password manager. It will disappear when you leave. Never share it.</p>
                    <button type="button" className="underline cursor-pointer" onClick={() => {
                      setMode("lookup");
                      void handleLookupPass(accessCode);
                    }}>Open my dashboard</button>
                  </div>
                )}
                {passType === "student" && siteInfo.email && !accessCode && (
                  <div className="rounded-2xl bg-[#E4ECFA] p-4 text-sm text-[#091529]">
                    <p className="font-bold">Prefer email?</p>
                    <p className="my-2">Email the club for help. A dashboard code is issued only through the online application.</p>
                    <a className="inline-block text-[#1246B5] font-bold underline"
                      href={`mailto:${siteInfo.email}?subject=Elite%20Club%20membership&body=${encodeURIComponent(
                        `Hello Elite Club,\n\nI would like to join the club.\nName: ${name.trim()}\nYear: ${studentYear}\nTrack: ${studentTrack}\n`
                      )}`}>
                      Email the club
                    </a>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleRequestIssuePass}
                    disabled={issuing || Boolean(issuedPassId)}
                    className={`crav-sticker-sm min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:cursor-default ${
                      issuedPassId
                        ? "bg-[#0E7C94] text-white"
                        : "bg-[#F2A900] text-[#091529] disabled:opacity-70"
                    }`}
                  >
                    {issuedPassId ? (
                      <>
                        <FaShieldAlt className="w-3.5 h-3.5" /> Saved: {issuedPassId}
                      </>
                    ) : (
                      <>
                        <FaMagic className="w-3.5 h-3.5" />
                        {issuing ? "Submitting..." : "Submit application"}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDownloadPng()}
                    disabled={downloading}
                    className="crav-sticker-sm min-h-[44px] inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#091529] text-[#F2A900] text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:opacity-70"
                  >
                    {savedPng ? (
                      <FaCheck className="w-3.5 h-3.5" />
                    ) : (
                      <FaDownload className="w-3.5 h-3.5" />
                    )}
                    {downloading ? "Exporting..." : savedPng ? "Saved PNG!" : "Download PNG"}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handlePrintBadge()}
                    className="crav-sticker-sm min-h-[44px] inline-flex items-center gap-2 px-4 py-3 rounded-full bg-white text-[#091529] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <FaPrint className="w-3.5 h-3.5" /> Print
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="crav-sticker-sm min-h-[44px] inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#E4ECFA] text-[#091529] text-xs font-extrabold uppercase tracking-wider"
                  >
                    <FaWhatsapp className="w-4 h-4 text-[#0E7C94]" />
                    WhatsApp
                  </a>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-3 rounded-full border-2 border-[#091529]/25 text-xs font-bold text-[#43526B] hover:border-[#091529] cursor-pointer"
                  >
                    <FaRedo className="w-3 h-3" /> Reset
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Right Live Pass Card Preview */}
          <div className="lg:col-span-5 flex justify-center">
            <motion.div
              key={`${activeType}-${activeThemeKey}-${isViewingLookup ? foundPass?.passId : "create"}`}
              initial={{ opacity: 0.9, scale: 0.97, rotate: -1 }}
              animate={{ opacity: 1, scale: 1, rotate: -1 }}
              whileHover={{ rotate: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              style={{
                backgroundColor: activeTheme.bg,
                color: activeTheme.text,
              }}
              className="w-full max-w-[360px] rounded-[2rem] border-4 border-[#091529] shadow-[10px_10px_0px_0px_#091529] p-6 space-y-5 relative"
            >
              <div className="w-16 h-3 rounded-full bg-[#091529] mx-auto -mt-2 mb-1 opacity-85" />

              <div className="flex items-center justify-between gap-2">
                <span
                  style={{
                    backgroundColor: activeTheme.accentBg,
                    color: activeTheme.accentText,
                  }}
                  className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border-2 border-[#091529]"
                >
                  {activeType === "faculty" ? "Faculty Pass" : "Student Pass"}
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-85">
                  @eliteclub_aiktc
                </span>
              </div>

              <div className="text-center space-y-3">
                <div className="w-28 h-28 rounded-full border-4 border-[#091529] bg-white mx-auto overflow-hidden flex items-center justify-center shadow-[4px_4px_0_0_#091529]">
                  {activePhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activePhoto}
                      alt={displayName}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="font-display text-4xl text-[#1246B5]">
                      {getInitials(displayName)}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="font-display text-3xl sm:text-4xl uppercase leading-none tracking-wide break-words">
                    {displayName}
                  </h3>
                  <p className="text-xs font-extrabold uppercase tracking-widest opacity-90 mt-1">
                    {subtitle}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-black/15 border border-current/20 p-3.5 text-center space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-75 block">
                  {activeType === "faculty" ? "Department" : "Track / Squad"}
                </span>
                <p className="text-sm font-black">{group}</p>
                {detail && (
                  <p className="text-[11px] font-semibold opacity-90 pt-0.5 truncate">
                    {activeType === "faculty" ? detail : `Roll No: ${detail}`}
                  </p>
                )}
              </div>

              <div className="bg-white text-[#091529] border-2 border-[#091529] rounded-2xl p-3 flex items-center gap-3">
                <div className="grid grid-cols-9 gap-[1px] shrink-0 bg-white p-0.5">
                  {matrix.flatMap((row, r) =>
                    row.map((on, c) => (
                      <span
                        key={`${r}-${c}`}
                        className={`w-[5px] h-[5px] ${on ? "bg-[#091529]" : "bg-transparent"}`}
                      />
                    ))
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#43526B] block">
                    {isSaved ? "Application ID" : "Preview Pass ID"}
                  </span>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-sm font-black text-[#1246B5] truncate">
                      {passId}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyPassId()}
                      title="Copy Pass ID"
                      aria-label="Copy Pass ID"
                      className="p-1.5 rounded-lg bg-[#E4ECFA] text-[#1246B5] hover:bg-[#F2A900] hover:text-[#091529] cursor-pointer shrink-0"
                    >
                      {copiedId ? (
                        <FaCheck className="w-2.5 h-2.5" />
                      ) : (
                        <FaCopy className="w-2.5 h-2.5" />
                      )}
                    </button>
                  </div>
                  <span className="text-[9px] font-bold text-[#091529] block">
                    The Elite Club · AIKTC ECS
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
