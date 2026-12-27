"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaRandom,
  FaDownload,
  FaWhatsapp,
  FaCopy,
  FaCheck,
  FaBolt,
  FaMicrochip,
  FaBrain,
  FaMagic,
} from "react-icons/fa";

const HARDWARE = [
  "ESP32 + Ultrasonic Sensor",
  "Raspberry Pi Zero + Cam",
  "Arduino Nano + OLED",
  "RFID Tag + Servo Lock",
  "IR Blaster + Sound Sensor",
  "Solar Panel + ESP8266",
  "Smart Relay + Energy Meter",
  "Bluetooth Beacon + Buzzer",
];

const SOFTWARE = [
  "Live Next.js Campus Map",
  "Voice-First Python Assistant",
  "MQTT Real-Time Dashboard",
  "Edge Vision Classifier",
  "WhatsApp Bot Webhook",
  "Offline-First PWA Tracker",
  "QR Check-In Micro-App",
  "Auto-Generated PDF Reporter",
];

const TWISTS = [
  "Under ₹500 Student Budget",
  "Demo-Ready in 24 Hours",
  "Zero Cloud Fees (100% Local)",
  "Built for AIKTC Hostel Life",
  "No Typing — Pure Gestures",
  "Sends Funny Meme Alerts",
  "Runs on a Power Bank",
  "One-Button Pitch Mode",
];

const DIFFICULTIES = [
  { label: "Weekend Build", bg: "#0E7C94", text: "#F4F7FC" },
  { label: "Hackathon Ready", bg: "#1246B5", text: "#F4F7FC" },
  { label: "Lab Showstopper", bg: "#F2A900", text: "#091529" },
];

function pickRandom<T>(arr: T[], exclude?: T): T {
  const pool = exclude && arr.length > 1 ? arr.filter((i) => i !== exclude) : arr;
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function BuildSpinner() {
  const [hw, setHw] = useState(HARDWARE[0]);
  const [sw, setSw] = useState(SOFTWARE[0]);
  const [twist, setTwist] = useState(TWISTS[0]);
  const [difficulty, setDifficulty] = useState(DIFFICULTIES[1]);
  const [spinning, setSpinning] = useState(false);
  const [spins, setSpins] = useState(0);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleSpin = () => {
    if (spinning) return;
    setSpinning(true);
    let tick = 0;

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      tick += 1;
      if (tick < 12) setHw(pickRandom(HARDWARE));
      if (tick < 16) setSw(pickRandom(SOFTWARE));
      if (tick < 20) setTwist(pickRandom(TWISTS));

      if (tick >= 20) {
        if (timerRef.current) clearInterval(timerRef.current);
        setHw((prev) => pickRandom(HARDWARE, prev));
        setSw((prev) => pickRandom(SOFTWARE, prev));
        setTwist((prev) => pickRandom(TWISTS, prev));
        setDifficulty(pickRandom(DIFFICULTIES));
        setSpins((s) => s + 1);
        setSpinning(false);
      }
    }, 65);
  };

  const shareText = `Our next ECS build idea from @eliteclub_aiktc:\n\n🔧 ${hw}\n💻 ${sw}\n✨ ${twist}\n\nSpin yours on the Elite Club site — who's building this with me?`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleWhatsApp = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleDownloadCard = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, "#0B2F80");
    grad.addColorStop(0.55, "#1246B5");
    grad.addColorStop(1, "#0E7C94");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    // Subtle dot grid
    ctx.fillStyle = "rgba(244,247,252,0.12)";
    for (let x = 40; x < 1080; x += 48) {
      for (let y = 40; y < 1080; y += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Main card shadow + body
    ctx.fillStyle = "#091529";
    ctx.beginPath();
    ctx.roundRect(96, 106, 908, 888, 44);
    ctx.fill();

    ctx.fillStyle = "#F4F7FC";
    ctx.strokeStyle = "#091529";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(80, 90, 908, 888, 44);
    ctx.fill();
    ctx.stroke();

    // Header badge
    ctx.fillStyle = "#F2A900";
    ctx.beginPath();
    ctx.roundRect(140, 150, 380, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#091529";
    ctx.font = "900 24px Arial, sans-serif";
    ctx.fillText("NEXT ECS BUILD CHALLENGE", 168, 186);

    // Difficulty pill
    ctx.fillStyle = difficulty.bg;
    ctx.beginPath();
    ctx.roundRect(680, 150, 248, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = difficulty.text;
    ctx.font = "800 22px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(difficulty.label.toUpperCase(), 804, 186);
    ctx.textAlign = "left";

    // 3 Slot rows
    const rows = [
      { tag: "01 · HARDWARE", val: hw, color: "#1246B5" },
      { tag: "02 · SOFTWARE", val: sw, color: "#0E7C94" },
      { tag: "03 · TWIST", val: twist, color: "#F2A900" },
    ];

    rows.forEach((row, i) => {
      const y = 265 + i * 195;
      ctx.fillStyle = "#091529";
      ctx.beginPath();
      ctx.roundRect(148, y + 8, 780, 150, 28);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(140, y, 780, 150, 28);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = row.color;
      ctx.fillRect(140, y, 22, 150);

      ctx.fillStyle = "#43526B";
      ctx.font = "800 22px Arial, sans-serif";
      ctx.fillText(row.tag, 192, y + 52);

      ctx.fillStyle = "#091529";
      ctx.font = "900 40px Arial, sans-serif";
      ctx.fillText(row.val, 192, y + 108, 700);
    });

    // Footer
    ctx.fillStyle = "#091529";
    ctx.font = "800 26px Arial, sans-serif";
    ctx.fillText("THE ELITE CLUB · AIKTC ECS", 140, 916);
    ctx.fillStyle = "#1246B5";
    ctx.textAlign = "right";
    ctx.fillText("@eliteclub_aiktc", 920, 916);

    const link = document.createElement("a");
    link.download = `ecs-build-idea-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const reels = [
    {
      label: "Hardware",
      value: hw,
      icon: FaMicrochip,
      accent: "#1246B5",
      badgeBg: "#E4ECFA",
    },
    {
      label: "Software",
      value: sw,
      icon: FaBrain,
      accent: "#0E7C94",
      badgeBg: "#D8F2F7",
    },
    {
      label: "Twist",
      value: twist,
      icon: FaMagic,
      accent: "#F2A900",
      badgeBg: "#FEF3D1",
    },
  ];

  return (
    <section
      id="build-spinner"
      className="py-20 bg-[#F4F7FC] border-b-4 border-[#091529] relative overflow-hidden"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F2A900] border-2 border-[#091529] shadow-[3px_3px_0_0_#091529] text-xs font-black uppercase tracking-wider text-[#091529] mb-4">
            <FaBolt className="w-3 h-3" />
            Stuck On A Mini-Project?
          </span>
          <h2 className="font-display text-5xl sm:text-6xl md:text-7xl text-[#091529] uppercase leading-[0.92]">
            SPIN YOUR NEXT <span className="text-[#1246B5]">ECS BUILD</span>
          </h2>
          <p className="text-sm sm:text-base text-[#43526B] font-medium mt-3">
            One tap mixes hardware, software, and a chaotic campus twist. Save the card and drop it
            straight into your squad&apos;s group chat.
          </p>
        </div>

        <div className="crav-sticker rounded-3xl bg-[#091529] p-6 sm:p-8 lg:p-10 text-[#F4F7FC]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <span
              className="px-3.5 py-1 rounded-full border-2 border-[#F4F7FC]/20 text-xs font-extrabold uppercase tracking-wider"
              style={{ backgroundColor: difficulty.bg, color: difficulty.text }}
            >
              {difficulty.label}
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-[#F4F7FC]/65">
              {spins === 0 ? "Ready to roll" : `${spins} ${spins === 1 ? "spin" : "spins"} rolled`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {reels.map((reel) => {
              const Icon = reel.icon;
              return (
                <div
                  key={reel.label}
                  className="rounded-2xl bg-[#F4F7FC] text-[#091529] border-2 border-[#091529] p-5 flex flex-col justify-between min-h-[148px] relative overflow-hidden"
                  style={{ boxShadow: `5px 5px 0px 0px ${reel.accent}` }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border border-[#091529]"
                      style={{ backgroundColor: reel.badgeBg, color: "#091529" }}
                    >
                      <Icon className="w-3 h-3" style={{ color: reel.accent }} />
                      {reel.label}
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.p
                      key={reel.value}
                      initial={{ opacity: 0, y: spinning ? 14 : 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: spinning ? -14 : -8 }}
                      transition={{ duration: spinning ? 0.05 : 0.22 }}
                      className="font-display text-2xl sm:text-3xl leading-[1.02] text-[#091529]"
                    >
                      {reel.value}
                    </motion.p>
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleSpin}
              disabled={spinning}
              className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#F2A900] text-[#091529] font-black uppercase tracking-wider text-sm border-2 border-[#091529] shadow-[5px_5px_0_0_#1246B5] disabled:opacity-75 cursor-pointer"
            >
              <FaRandom className={`w-4 h-4 ${spinning ? "animate-spin" : ""}`} />
              {spinning ? "Spinning..." : "Spin The Lab"}
            </motion.button>

            <button
              onClick={handleDownloadCard}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-[#1246B5] text-[#F4F7FC] font-bold uppercase tracking-wider text-xs border-2 border-[#F4F7FC]/25 hover:bg-[#2E6FF2] transition-colors cursor-pointer"
            >
              <FaDownload className="w-3.5 h-3.5" />
              Save Card PNG
            </button>

            <button
              onClick={handleWhatsApp}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-[#0E7C94] text-[#F4F7FC] font-bold uppercase tracking-wider text-xs border-2 border-[#F4F7FC]/25 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <FaWhatsapp className="w-4 h-4" />
              Send to Squad
            </button>

            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-[#13274A] text-[#F4F7FC] font-bold uppercase tracking-wider text-xs border-2 border-[#F4F7FC]/25 hover:border-[#F2A900] transition-colors cursor-pointer"
            >
              {copied ? <FaCheck className="w-3.5 h-3.5 text-[#F2A900]" /> : <FaCopy className="w-3.5 h-3.5" />}
              {copied ? "Copied!" : "Copy Idea"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
