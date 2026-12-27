"use client";

import { useState, useRef, useMemo } from "react";
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from "framer-motion";
import {
  FaCheck,
  FaCopy,
  FaEnvelope,
  FaIdCard,
  FaMicrochip,
  FaBrain,
  FaCode,
  FaShieldAlt,
  FaCloud,
  FaChartBar,
  FaMagic,
  FaDownload,
  FaShareAlt,
} from "react-icons/fa";

const CLUB_EMAIL = "aiktc.newpanvel@aiktc.ac.in";

const domains = [
  { id: "Embedded & IoT", label: "Embedded & IoT", icon: FaMicrochip },
  { id: "AI / Machine Learning", label: "AI / ML", icon: FaBrain },
  { id: "Web Development", label: "Web Dev", icon: FaCode },
  { id: "Cybersecurity", label: "Cyber Security", icon: FaShieldAlt },
  { id: "Cloud & DevOps", label: "Cloud & DevOps", icon: FaCloud },
  { id: "Data Science", label: "Data Science", icon: FaChartBar },
];

const years = ["FE (1st Yr)", "SE (2nd Yr)", "TE (3rd Yr)", "BE (4th Yr)"];

const themes = [
  {
    id: "royal",
    label: "Royal Blue",
    bgColor: "#1246B5",
    textColor: "#F4F7FC",
    chipBg: "#F2A900",
    chipText: "#091529",
    accentColor: "#F2A900",
    swatch: "#1246B5",
  },
  {
    id: "gold",
    label: "Amber Gold",
    bgColor: "#F2A900",
    textColor: "#091529",
    chipBg: "#091529",
    chipText: "#F4F7FC",
    accentColor: "#1246B5",
    swatch: "#F2A900",
  },
  {
    id: "navy",
    label: "Midnight",
    bgColor: "#091529",
    textColor: "#F4F7FC",
    chipBg: "#2E6FF2",
    chipText: "#F4F7FC",
    accentColor: "#2E6FF2",
    swatch: "#091529",
  },
  {
    id: "cyan",
    label: "Deep Cyan",
    bgColor: "#0E7C94",
    textColor: "#F4F7FC",
    chipBg: "#F4F7FC",
    chipText: "#091529",
    accentColor: "#F2A900",
    swatch: "#0E7C94",
  },
];

const confettiColors = ["#1246B5", "#F2A900", "#0E7C94", "#2E6FF2", "#FFFFFF"];

interface BuilderPassProps {
  defaultDomain?: string;
}

export default function BuilderPass({ defaultDomain }: BuilderPassProps) {
  const [name, setName] = useState("");
  const [year, setYear] = useState("SE (2nd Yr)");
  const [domain, setDomain] = useState(
    domains.some((d) => d.id === defaultDomain) ? defaultDomain! : "Embedded & IoT"
  );
  const [themeId, setThemeId] = useState("royal");
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [sharedPass, setSharedPass] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [celebrate, setCelebrate] = useState(0);

  const cardRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-120, 120], [10, -10]), {
    stiffness: 220,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-180, 180], [-12, 12]), {
    stiffness: 220,
    damping: 22,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set(e.clientX - (rect.left + rect.width / 2));
    mouseY.set(e.clientY - (rect.top + rect.height / 2));
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const theme = themes.find((t) => t.id === themeId) || themes[0];
  const activeDomain = domains.find((d) => d.id === domain) || domains[0];
  const DomainIcon = activeDomain.icon;

  const passId = useMemo(() => {
    const seed = (name.trim() || "ELITE")
      .split("")
      .reduce((acc, ch) => acc + ch.charCodeAt(0) * 7, 1024);
    const code = String((seed % 9000) + 1000);
    return `EC-26-${code}`;
  }, [name]);

  const displayName = name.trim() || "Your Name Here";

  const applicationText = `Hi Elite Club Team,\n\nI'd love to join The Elite Club (AIKTC ECS Dept.).\n\nBuilder Pass ID: ${passId}\nName: ${displayName}\nYear: ${year}\nPreferred Domain: ${domain}\n\nLooking forward to building with the team!`;

  const triggerCelebrate = () => {
    setCelebrate((c) => c + 1);
  };

  const handleCopyApplication = () => {
    navigator.clipboard.writeText(applicationText);
    setCopiedMsg(true);
    triggerCelebrate();
    setTimeout(() => setCopiedMsg(false), 2200);
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(CLUB_EMAIL);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleSharePass = async () => {
    const shareText = `Just made my Elite Club Builder Pass (${passId}) for ${domain} at AIKTC ECS! Make yours & tag @eliteclub_aiktc`;
    const url = typeof window !== "undefined" ? window.location.href : "";

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "My Elite Club Builder Pass", text: shareText, url });
        setSharedPass(true);
        triggerCelebrate();
        setTimeout(() => setSharedPass(false), 2200);
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(`${shareText} ${url}`.trim());
      setSharedPass(true);
      triggerCelebrate();
      setTimeout(() => setSharedPass(false), 2200);
    }
  };

  const handleDownloadStoryCard = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Outer background
    ctx.fillStyle = "#E4ECFA";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle dot grid
    ctx.fillStyle = "rgba(18, 70, 181, 0.1)";
    for (let x = 36; x < canvas.width; x += 48) {
      for (let y = 36; y < canvas.height; y += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Card hard shadow
    const cx = 100;
    const cy = 280;
    const cw = 880;
    const ch = 640;
    ctx.fillStyle = "#091529";
    ctx.beginPath();
    ctx.roundRect(cx + 22, cy + 22, cw, ch, 44);
    ctx.fill();

    // Main Card
    ctx.fillStyle = theme.bgColor;
    ctx.strokeStyle = "#091529";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 44);
    ctx.fill();
    ctx.stroke();

    // Header label
    ctx.fillStyle = theme.textColor;
    ctx.font = "bold 26px system-ui, sans-serif";
    ctx.fillText("AIKTC · DEPT. OF ECS", cx + 64, cy + 95);

    // Title
    ctx.font = "900 72px system-ui, sans-serif";
    ctx.fillText("ELITE ", cx + 64, cy + 175);
    const eliteWidth = ctx.measureText("ELITE ").width;
    ctx.fillStyle = theme.accentColor;
    ctx.fillText("PASS", cx + 64 + eliteWidth, cy + 175);

    // Pass ID chip
    ctx.fillStyle = theme.chipBg;
    ctx.beginPath();
    ctx.roundRect(cx + cw - 270, cy + 70, 210, 62, 31);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.chipText;
    ctx.font = "900 28px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(passId, cx + cw - 165, cy + 111);
    ctx.textAlign = "left";

    // Member Name
    ctx.fillStyle = theme.textColor;
    ctx.globalAlpha = 0.75;
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.fillText("PROSPECTIVE BUILDER", cx + 64, cy + 310);
    ctx.globalAlpha = 1;

    ctx.font = "900 76px system-ui, sans-serif";
    ctx.fillText(displayName.slice(0, 22), cx + 64, cy + 395);

    // Track & Year badges
    ctx.fillStyle = theme.chipBg;
    ctx.beginPath();
    ctx.roundRect(cx + 64, cy + 445, 330, 64, 32);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.chipText;
    ctx.font = "800 28px system-ui, sans-serif";
    ctx.fillText(domain, cx + 92, cy + 487);

    ctx.fillStyle = theme.textColor;
    ctx.font = "800 28px system-ui, sans-serif";
    ctx.fillText(year, cx + 425, cy + 487);

    // Footer IG Tag
    ctx.fillStyle = "#091529";
    ctx.font = "800 32px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("POST ON YOUR STORY & TAG @eliteclub_aiktc", canvas.width / 2, 1085);
    ctx.fillStyle = "#1246B5";
    ctx.font = "700 26px system-ui, sans-serif";
    ctx.fillText("Built for The Elite Club · AIKTC New Panvel", canvas.width / 2, 1140);

    const link = document.createElement("a");
    link.download = `elite-pass-${passId.toLowerCase()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();

    setDownloaded(true);
    triggerCelebrate();
    setTimeout(() => setDownloaded(false), 2200);
  };

  return (
    <div className="relative w-full">
      {/* Confetti burst overlay */}
      <AnimatePresence>
        {celebrate > 0 && (
          <div
            key={celebrate}
            className="pointer-events-none fixed inset-0 z-[90] overflow-hidden flex items-center justify-center"
          >
            {[...Array(24)].map((_, i) => {
              const angle = (i / 24) * Math.PI * 2;
              const dist = 160 + (i % 4) * 70;
              return (
                <motion.span
                  key={i}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
                  animate={{
                    opacity: 0,
                    x: Math.cos(angle) * dist,
                    y: Math.sin(angle) * dist + 80,
                    scale: 0.4,
                    rotate: (i % 2 === 0 ? 1 : -1) * 260,
                  }}
                  transition={{ duration: 1.05, ease: "easeOut" }}
                  style={{ backgroundColor: confettiColors[i % confettiColors.length] }}
                  className="absolute w-3.5 h-3.5 rounded-sm border-2 border-[#091529]"
                />
              );
            })}
          </div>
        )}
      </AnimatePresence>

      {/* Bulletproof 2-column responsive layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full items-start">
        {/* Controls Panel */}
        <div className="w-full min-w-0 crav-sticker rounded-3xl bg-[#FFFFFF] p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#1246B5] text-[#F2A900] border-2 border-[#091529] flex items-center justify-center shrink-0 shadow-[3px_3px_0_0_#091529]">
              <FaIdCard className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-3xl text-[#091529] uppercase leading-none">
                Customize Your Pass
              </h2>
              <p className="text-xs font-semibold text-[#43526B] mt-1">
                Download as IG Story card &amp; tag @eliteclub_aiktc
              </p>
            </div>
          </div>

          {/* Name input */}
          <div className="w-full">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-2">
              Full Name
            </label>
            <input
              type="text"
              maxLength={28}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ayesha Shaikh"
              className="w-full px-4 py-3 rounded-2xl bg-[#F4F7FC] border-2 border-[#091529] text-[#091529] placeholder-[#43526B] font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
            />
          </div>

          {/* Year pills */}
          <div className="w-full">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-2">
              Academic Year
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {years.map((yr) => {
                const isSelected = year === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setYear(yr)}
                    style={{
                      backgroundColor: isSelected ? "#1246B5" : "#F4F7FC",
                      color: isSelected ? "#F4F7FC" : "#091529",
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl border-2 border-[#091529] text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                      isSelected ? "shadow-[3px_3px_0_0_#091529] -translate-y-0.5" : ""
                    }`}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Domain pills */}
          <div className="w-full">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-2">
              ECS Track
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {domains.map((d) => {
                const Icon = d.icon;
                const active = domain === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDomain(d.id)}
                    style={{
                      backgroundColor: active ? "#F2A900" : "#F4F7FC",
                      color: "#091529",
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 border-[#091529] text-xs font-extrabold transition-all cursor-pointer ${
                      active ? "shadow-[3px_3px_0_0_#091529] -translate-y-0.5" : ""
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{d.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card Theme swatches */}
          <div className="w-full">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-2">
              Card Color
            </label>
            <div className="flex flex-wrap gap-2.5">
              {themes.map((t) => {
                const active = themeId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setThemeId(t.id);
                      triggerCelebrate();
                    }}
                    style={{
                      backgroundColor: active ? "#091529" : "#F4F7FC",
                      color: active ? "#F4F7FC" : "#091529",
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border-2 border-[#091529] text-xs font-extrabold cursor-pointer transition-all ${
                      active ? "shadow-[3px_3px_0_0_#1246B5]" : ""
                    }`}
                  >
                    <span
                      style={{ backgroundColor: t.swatch }}
                      className="w-3.5 h-3.5 rounded-full border border-[#091529] shrink-0"
                    />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live 3D Interactive Builder Pass Preview */}
        <div className="w-full min-w-0 space-y-6">
          <div
            style={{ perspective: "1000px" }}
            className="w-full py-1"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <motion.div
              ref={cardRef}
              style={{
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
                backgroundColor: theme.bgColor,
                color: theme.textColor,
              }}
              className="w-full crav-sticker relative rounded-3xl p-7 sm:p-8 min-h-[300px] flex flex-col justify-between overflow-hidden select-none cursor-grab active:cursor-grabbing"
            >
              {/* Decorative corner ring & watermark */}
              <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full border-4 border-current opacity-10" />
              <div className="pointer-events-none absolute bottom-4 right-5 font-display text-7xl opacity-10 leading-none">
                ECS
              </div>

              {/* Card Header */}
              <div className="flex items-start justify-between gap-3 relative z-10 w-full">
                <div className="min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] opacity-80 block">
                    AIKTC · Dept. of ECS
                  </span>
                  <h3 className="font-display text-4xl uppercase leading-none mt-1">
                    ELITE <span style={{ color: theme.accentColor }}>PASS</span>
                  </h3>
                </div>
                <span
                  style={{ backgroundColor: theme.chipBg, color: theme.chipText }}
                  className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border-2 border-[#091529] shrink-0 whitespace-nowrap"
                >
                  {passId}
                </span>
              </div>

              {/* Card Body */}
              <div className="relative z-10 my-6 w-full">
                <p className="text-[10px] font-bold uppercase tracking-widest opacity-75 mb-1">
                  Prospective Builder
                </p>
                <div className="font-display text-4xl sm:text-5xl leading-tight tracking-wide break-words">
                  {displayName}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-4">
                  <span
                    style={{ backgroundColor: theme.chipBg, color: theme.chipText }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border-2 border-[#091529] whitespace-nowrap"
                  >
                    <DomainIcon className="w-3.5 h-3.5 shrink-0" />
                    {domain}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold border-2 border-current/40 whitespace-nowrap">
                    {year}
                  </span>
                </div>
              </div>

              {/* Card Footer Barcode Strip */}
              <div className="relative z-10 pt-4 border-t-2 border-current/20 flex items-center justify-between gap-3 w-full">
                <div className="flex items-end gap-[3px] h-7 opacity-80" aria-hidden>
                  {[10, 22, 16, 26, 12, 24, 18, 26, 10, 20, 14, 24, 16, 26, 12, 20, 18, 24].map(
                    (h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}px` }}
                        className="w-[3px] bg-current rounded-full"
                      />
                    )
                  )}
                </div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest opacity-80 whitespace-nowrap">
                  @eliteclub_aiktc
                </span>
              </div>
            </motion.div>
          </div>

          {/* One-Click Share & Download Actions */}
          <div className="w-full crav-sticker-sm rounded-3xl bg-[#E4ECFA] p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleDownloadStoryCard}
                className="w-full crav-sticker-sm inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#091529] text-[#F2A900] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
              >
                {downloaded ? (
                  <>
                    <FaCheck className="w-3.5 h-3.5" />
                    Saved for Story!
                  </>
                ) : (
                  <>
                    <FaDownload className="w-3.5 h-3.5" />
                    Download IG Story PNG
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleSharePass}
                className="w-full crav-sticker-sm inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#0E7C94] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
              >
                {sharedPass ? (
                  <>
                    <FaCheck className="w-3.5 h-3.5" />
                    Ready to Share!
                  </>
                ) : (
                  <>
                    <FaShareAlt className="w-3.5 h-3.5" />
                    Share With Friends
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleCopyApplication}
                className="w-full crav-sticker-sm inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
              >
                {copiedMsg ? (
                  <>
                    <FaCheck className="w-3.5 h-3.5" />
                    Pass Copied!
                  </>
                ) : (
                  <>
                    <FaMagic className="w-3.5 h-3.5" />
                    Copy Join Message
                  </>
                )}
              </button>
              <a
                href={`mailto:${CLUB_EMAIL}?subject=${encodeURIComponent(
                  `Join The Elite Club - ${passId} (${domain})`
                )}&body=${encodeURIComponent(applicationText)}`}
                onClick={triggerCelebrate}
                className="w-full crav-sticker-sm inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider"
              >
                <FaEnvelope className="w-3.5 h-3.5" />
                Send Application
              </a>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 text-xs font-bold text-[#091529]">
              <span className="truncate text-[#43526B]">Email: {CLUB_EMAIL}</span>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#091529] text-[#F2A900] text-[10px] font-extrabold uppercase cursor-pointer shrink-0 whitespace-nowrap"
              >
                {copiedEmail ? <FaCheck className="w-2.5 h-2.5" /> : <FaCopy className="w-2.5 h-2.5" />}
                {copiedEmail ? "Copied" : "Copy Email"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
