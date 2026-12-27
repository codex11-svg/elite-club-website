"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaDice, FaDownload, FaWhatsapp, FaShareAlt, FaCheck } from "react-icons/fa";

interface Archetype {
  id: string;
  badge: string;
  title: string;
  tagline: string;
  power: string;
  redFlag: string;
  tool: string;
  bgColor: string;
  textColor: string;
  chipBg: string;
  chipText: string;
}

const archetypes: Archetype[] = [
  {
    id: "pcb",
    badge: "HARDWARE CHAOS",
    title: "Midnight PCB Solderer",
    tagline: "Fixes breadboards at 2 AM with pure instinct and zero sleep.",
    power: "Spots a loose jumper wire in 0.4s",
    redFlag: "Says 'it worked on my table' during demo",
    tool: "ESP32 + Soldering Iron",
    bgColor: "#1246B5",
    textColor: "#F4F7FC",
    chipBg: "#F2A900",
    chipText: "#091529",
  },
  {
    id: "prompt",
    badge: "SPEEDRUNNER",
    title: "Lab Report Speedrunner",
    tagline: "Submits the entire practical file 3 minutes before the deadline.",
    power: "Writes clean code under insane pressure",
    redFlag: "127 open Chrome tabs right now",
    tool: "VS Code + Hot Chai",
    bgColor: "#F2A900",
    textColor: "#091529",
    chipBg: "#091529",
    chipText: "#F4F7FC",
  },
  {
    id: "packet",
    badge: "CYBER ENERGY",
    title: "Wi-Fi Packet Detective",
    tagline: "Sees one suspicious link and launches a full campus investigation.",
    power: "Never gets caught by a phishing test",
    redFlag: "Opens terminal just to impress friends",
    tool: "Linux + Wireshark",
    bgColor: "#091529",
    textColor: "#F4F7FC",
    chipBg: "#2E6FF2",
    chipText: "#F4F7FC",
  },
  {
    id: "ai",
    badge: "NEURAL BUILDER",
    title: "Overclocked AI Wizard",
    tagline: "Tries to solve literally every college problem with a model.",
    power: "Turns random CSVs into clean insights",
    redFlag: "GPU fans sound like a jet engine",
    tool: "Python + TensorFlow",
    bgColor: "#0E7C94",
    textColor: "#F4F7FC",
    chipBg: "#F4F7FC",
    chipText: "#091529",
  },
  {
    id: "ship",
    badge: "FULL-STACK PRO",
    title: "UI Perfectionist",
    tagline: "Moves one button 2px left, feels deeply accomplished.",
    power: "Makes hackathon projects look launch-ready",
    redFlag: "Rebuilds the navbar 4 times in one night",
    tool: "Next.js + Framer Motion",
    bgColor: "#1246B5",
    textColor: "#F4F7FC",
    chipBg: "#F4F7FC",
    chipText: "#091529",
  },
  {
    id: "debug",
    badge: "CLUTCH PLAYER",
    title: "Last-Minute Bug Whisperer",
    tagline: "One glance at your screen and finds the missing semicolon.",
    power: "Saves the whole team before judges arrive",
    redFlag: "Only appears when snacks are on the table",
    tool: "Console.log + Vibes",
    bgColor: "#091529",
    textColor: "#F4F7FC",
    chipBg: "#F2A900",
    chipText: "#091529",
  },
  {
    id: "arduino",
    badge: "MAKER CORE",
    title: "Arduino Blink Legend",
    tagline: "Started with one blinking LED, now building full IoT setups.",
    power: "Turns sensors into working demos fast",
    redFlag: "Hoards 14 USB cables that all look the same",
    tool: "Arduino + MQTT",
    bgColor: "#F2A900",
    textColor: "#091529",
    chipBg: "#1246B5",
    chipText: "#F4F7FC",
  },
  {
    id: "hype",
    badge: "MAIN CHARACTER",
    title: "Hackathon Hype Lead",
    tagline: "Organizes the squad, pitches the deck, and wins the crowd.",
    power: "Makes 5 slides feel like a keynote launch",
    redFlag: "Starts coding 15 minutes after the pitch deck",
    tool: "Figma + Big Energy",
    bgColor: "#0E7C94",
    textColor: "#F4F7FC",
    chipBg: "#F2A900",
    chipText: "#091529",
  },
];

export default function VibeCheck() {
  const [name, setName] = useState("");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [rolledOnce, setRolledOnce] = useState(false);
  const [saved, setSaved] = useState(false);
  const [shared, setShared] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const current = archetypes[currentIdx];
  const displayName = name.trim() || "You";

  const handleRoll = () => {
    if (spinning) return;
    setSpinning(true);
    let ticks = 0;
    const totalTicks = 12;

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      ticks += 1;
      setCurrentIdx((prev) => (prev + 1 + Math.floor(Math.random() * 2)) % archetypes.length);
      if (ticks >= totalTicks) {
        if (timerRef.current) clearInterval(timerRef.current);
        const finalIdx = Math.floor(Math.random() * archetypes.length);
        setCurrentIdx(finalIdx);
        setSpinning(false);
        setRolledOnce(true);
      }
    }, 85);
  };

  const handleDownloadCard = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#F4F7FC";
    ctx.fillRect(0, 0, 1080, 1080);

    // Subtle dots
    ctx.fillStyle = "rgba(18, 70, 181, 0.12)";
    for (let x = 36; x < 1080; x += 48) {
      for (let y = 36; y < 1080; y += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Card hard shadow
    const cx = 90;
    const cy = 170;
    const cw = 900;
    const ch = 680;
    ctx.fillStyle = "#091529";
    ctx.beginPath();
    ctx.roundRect(cx + 22, cy + 22, cw, ch, 44);
    ctx.fill();

    // Card body
    ctx.fillStyle = current.bgColor;
    ctx.strokeStyle = "#091529";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 44);
    ctx.fill();
    ctx.stroke();

    // Top chip
    ctx.fillStyle = current.chipBg;
    ctx.beginPath();
    ctx.roundRect(cx + 64, cy + 64, 340, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = current.chipText;
    ctx.font = "900 24px system-ui, sans-serif";
    ctx.fillText(current.badge, cx + 96, cy + 101);

    // Name label
    ctx.fillStyle = current.textColor;
    ctx.globalAlpha = 0.8;
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillText(`${displayName.toUpperCase()} GOT:`, cx + 64, cy + 205);
    ctx.globalAlpha = 1;

    // Archetype title
    ctx.font = "900 66px system-ui, sans-serif";
    ctx.fillText(current.title, cx + 64, cy + 290, cw - 128);

    // Tagline
    ctx.globalAlpha = 0.92;
    ctx.font = "600 30px system-ui, sans-serif";
    ctx.fillText(current.tagline, cx + 64, cy + 360, cw - 128);
    ctx.globalAlpha = 1;

    // Power & Red Flag
    ctx.font = "800 28px system-ui, sans-serif";
    ctx.fillText(`POWER: ${current.power}`, cx + 64, cy + 470, cw - 128);
    ctx.fillText(`RED FLAG: ${current.redFlag}`, cx + 64, cy + 530, cw - 128);
    ctx.fillText(`TOOL: ${current.tool}`, cx + 64, cy + 590, cw - 128);

    // Bottom IG callout
    ctx.fillStyle = "#091529";
    ctx.font = "900 32px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TAG @eliteclub_aiktc & CHALLENGE YOUR SQUAD", 540, 955);

    const a = document.createElement("a");
    a.download = `ecs-vibe-${current.id}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  const handleShare = async () => {
    const text = `I rolled "${current.title}" on The Elite Club AIKTC site! Tool: ${current.tool}. Roll yours & tag @eliteclub_aiktc`;
    const url = typeof window !== "undefined" ? window.location.origin : "";

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "My ECS Vibe", text, url });
        setShared(true);
        setTimeout(() => setShared(false), 2200);
        return;
      } catch {
        // Fallback copy
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(`${text} ${url}`.trim());
      setShared(true);
      setTimeout(() => setShared(false), 2200);
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `I just rolled "${current.title}" on The Elite Club AIKTC site! Red flag: ${current.redFlag}. Beat that & tag @eliteclub_aiktc`
  )}`;

  return (
    <section className="py-16 sm:py-22 bg-[#FFFFFF] border-b-2 border-[#091529]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full items-center">
          {/* Left Controls */}
          <div className="w-full min-w-0 space-y-6">
            <div>
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#1246B5] border-2 border-[#091529] text-[#F4F7FC] text-[11px] font-extrabold uppercase tracking-wider mb-3 shadow-[3px_3px_0_0_#091529]">
                ECS Vibe Check
              </span>
              <h2 className="font-display text-5xl sm:text-6xl leading-[0.9] text-[#091529] uppercase">
                WHAT&apos;S YOUR <span className="text-[#1246B5]">ECS ARCHETYPE?</span>
              </h2>
              <p className="text-sm sm:text-base text-[#43526B] font-medium mt-3 max-w-lg leading-relaxed">
                Drop your name, spin the card, download it as a PNG, and send it in your class
                group chat to see what your friends get.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 max-w-lg">
              <input
                type="text"
                maxLength={24}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Type your name (optional)"
                className="flex-1 min-w-0 px-4 py-3.5 rounded-full bg-[#F4F7FC] border-2 border-[#091529] text-[#091529] placeholder-[#43526B] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
              />
              <button
                type="button"
                onClick={handleRoll}
                disabled={spinning}
                className="crav-sticker-sm inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase tracking-wider cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-75"
              >
                <FaDice className={`w-4 h-4 ${spinning ? "animate-spin" : ""}`} />
                {spinning ? "Rolling..." : rolledOnce ? "Roll Again" : "Roll My Vibe"}
              </button>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownloadCard}
                className="crav-sticker-sm inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#091529] text-[#F2A900] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
              >
                {saved ? <FaCheck className="w-3.5 h-3.5" /> : <FaDownload className="w-3.5 h-3.5" />}
                {saved ? "Saved PNG!" : "Save Card PNG"}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="crav-sticker-sm inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
              >
                {shared ? <FaCheck className="w-3.5 h-3.5" /> : <FaShareAlt className="w-3.5 h-3.5" />}
                {shared ? "Copied!" : "Share Result"}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="crav-sticker-sm inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E4ECFA] text-[#091529] text-xs font-extrabold uppercase tracking-wider"
              >
                <FaWhatsapp className="w-4 h-4 text-[#0E7C94]" />
                Challenge Squad
              </a>
            </div>
          </div>

          {/* Right Result Card */}
          <div className="w-full min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0.7, scale: 0.96, rotate: spinning ? 2 : -1 }}
                animate={{ opacity: 1, scale: 1, rotate: -1 }}
                exit={{ opacity: 0.6, scale: 0.95 }}
                whileHover={{ rotate: 0, y: -4 }}
                transition={{ duration: spinning ? 0.08 : 0.28 }}
                style={{ backgroundColor: current.bgColor, color: current.textColor }}
                className="w-full crav-sticker rounded-3xl p-7 sm:p-8 flex flex-col justify-between min-h-[310px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <span
                      style={{ backgroundColor: current.chipBg, color: current.chipText }}
                      className="px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border-2 border-[#091529]"
                    >
                      {current.badge}
                    </span>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider opacity-80">
                      @eliteclub_aiktc
                    </span>
                  </div>

                  <p className="text-xs font-bold uppercase tracking-widest opacity-80 mb-1">
                    {displayName} got:
                  </p>
                  <h3 className="font-display text-4xl sm:text-5xl uppercase leading-none mb-2">
                    {current.title}
                  </h3>
                  <p className="text-sm font-medium opacity-90 leading-relaxed mb-6">
                    {current.tagline}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t-2 border-current/20 text-xs">
                  <div>
                    <span className="font-extrabold uppercase tracking-wider opacity-75 block mb-0.5">
                      Superpower
                    </span>
                    <span className="font-bold">{current.power}</span>
                  </div>
                  <div>
                    <span className="font-extrabold uppercase tracking-wider opacity-75 block mb-0.5">
                      Red Flag
                    </span>
                    <span className="font-bold">{current.redFlag}</span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
