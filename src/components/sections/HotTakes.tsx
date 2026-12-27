"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaFire, FaRedo, FaWhatsapp, FaShareAlt, FaCheck, FaArrowRight, FaDownload } from "react-icons/fa";

interface Poll {
  id: string;
  tag: string;
  left: { label: string; sub: string };
  right: { label: string; sub: string };
  noteLeft: string;
  noteRight: string;
}

const polls: Poll[] = [
  {
    id: "mode",
    tag: "SETUP VIBE",
    left: { label: "Dark Mode", sub: "Late-night cozy" },
    right: { label: "Light Mode", sub: "Crisp & bright" },
    noteLeft: "Added Dark Mode to your builder ticket.",
    noteRight: "Added Light Mode to your builder ticket.",
  },
  {
    id: "stack",
    tag: "ECS TRACK",
    left: { label: "Hardware", sub: "ESP32 · PCBs" },
    right: { label: "Software", sub: "Next.js · AI" },
    noteLeft: "Solder & sensors locked in.",
    noteRight: "Clean UI & APIs locked in.",
  },
  {
    id: "sleep",
    tag: "WORK WINDOW",
    left: { label: "Night Sprint", sub: "Quiet focus hours" },
    right: { label: "Morning Lab", sub: "Fresh coffee energy" },
    noteLeft: "Night-owl energy unlocked.",
    noteRight: "Early-bird energy unlocked.",
  },
  {
    id: "learn",
    tag: "LEARNING STYLE",
    left: { label: "Hands-On Build", sub: "Break & learn" },
    right: { label: "Deep Theory", sub: "Understand first" },
    noteLeft: "Straight to the breadboard / editor.",
    noteRight: "Strong fundamentals first.",
  },
  {
    id: "team",
    tag: "COLLAB STYLE",
    left: { label: "Solo Focus", sub: "Headphones on" },
    right: { label: "Squad Jam", sub: "Whiteboard vibes" },
    noteLeft: "Focused solo shipping mode.",
    noteRight: "Team brainstorm mode.",
  },
  {
    id: "lang",
    tag: "FIRST TOOL",
    left: { label: "Python", sub: "Fast prototypes" },
    right: { label: "C / C++", sub: "Close to silicon" },
    noteLeft: "Rapid scripting added.",
    noteRight: "Embedded power added.",
  },
  {
    id: "demo",
    tag: "DEMO DAY",
    left: { label: "Story & Slides", sub: "Explain the why" },
    right: { label: "Live Demo", sub: "Show it running" },
    noteLeft: "Clean storytelling pick.",
    noteRight: "Live product showcase pick.",
  },
];

export default function HotTakes() {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<Record<string, "left" | "right">>({});
  const [shared, setShared] = useState(false);
  const [savedPng, setSavedPng] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ecs_builder_receipt");
      if (saved) setPicks(JSON.parse(saved));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const current = polls[index];
  const isFinished = index >= polls.length;
  const userChoice = current ? picks[current.id] : undefined;

  const handlePick = (side: "left" | "right") => {
    if (!current || userChoice) return;
    const next = { ...picks, [current.id]: side };
    setPicks(next);
    try {
      localStorage.setItem("ecs_builder_receipt", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleNext = () => setIndex((prev) => prev + 1);

  const handleRestart = () => {
    setPicks({});
    setIndex(0);
    try {
      localStorage.removeItem("ecs_builder_receipt");
    } catch {
      // Ignore storage errors
    }
  };

  const chosenLabels = polls.map((p) => {
    const side = picks[p.id];
    return {
      tag: p.tag,
      label: side ? p[side].label : p.left.label,
    };
  });

  const shareText = `My ECS Builder Order at The Elite Club AIKTC: ${chosenLabels
    .slice(0, 4)
    .map((c) => c.label)
    .join(" · ")}. Make yours & tag @eliteclub_aiktc!`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.origin : "";
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "My ECS Builder Receipt", text: shareText, url });
        setShared(true);
        setTimeout(() => setShared(false), 2200);
        return;
      } catch {
        // Fallback copy
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(`${shareText} ${url}`.trim());
      setShared(true);
      setTimeout(() => setShared(false), 2200);
    }
  };

  const handleDownloadReceipt = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#1246B5";
    ctx.fillRect(0, 0, 1080, 1350);

    // Receipt card
    const rx = 120;
    const ry = 130;
    const rw = 840;
    const rh = 1060;
    ctx.fillStyle = "#091529";
    ctx.beginPath();
    ctx.roundRect(rx + 22, ry + 22, rw, rh, 36);
    ctx.fill();

    ctx.fillStyle = "#F4F7FC";
    ctx.strokeStyle = "#091529";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 36);
    ctx.fill();
    ctx.stroke();

    // Header
    ctx.fillStyle = "#1246B5";
    ctx.font = "900 30px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("THE ELITE CLUB · AIKTC ECS", 540, ry + 90);

    ctx.fillStyle = "#091529";
    ctx.font = "900 68px system-ui, sans-serif";
    ctx.fillText("BUILDER RECEIPT", 540, ry + 170);

    // Dashed divider
    ctx.strokeStyle = "#091529";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(rx + 60, ry + 215);
    ctx.lineTo(rx + rw - 60, ry + 215);
    ctx.stroke();
    ctx.setLineDash([]);

    // Items
    ctx.textAlign = "left";
    chosenLabels.forEach((item, i) => {
      const y = ry + 295 + i * 88;
      ctx.fillStyle = "#43526B";
      ctx.font = "700 22px system-ui, sans-serif";
      ctx.fillText(`0${i + 1} · ${item.tag}`, rx + 70, y);

      ctx.fillStyle = "#091529";
      ctx.font = "900 34px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(item.label, rx + rw - 70, y + 6);
      ctx.textAlign = "left";
    });

    // Footer divider
    ctx.strokeStyle = "#091529";
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(rx + 60, ry + 915);
    ctx.lineTo(rx + rw - 60, ry + 915);
    ctx.stroke();
    ctx.setLineDash([]);

    // Footer tag
    ctx.textAlign = "center";
    ctx.fillStyle = "#1246B5";
    ctx.font = "900 30px system-ui, sans-serif";
    ctx.fillText("TOTAL: 100% READY TO BUILD", 540, ry + 975);
    ctx.fillStyle = "#091529";
    ctx.font = "800 26px system-ui, sans-serif";
    ctx.fillText("TAG @eliteclub_aiktc ON YOUR STORY", 540, ry + 1020);

    const a = document.createElement("a");
    a.download = "ecs-builder-receipt.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
    setSavedPng(true);
    setTimeout(() => setSavedPng(false), 2200);
  };

  return (
    <section className="py-16 sm:py-22 bg-[#091529] text-[#F4F7FC] border-b-2 border-[#091529]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-xs font-extrabold uppercase tracking-wider mb-3">
            <FaFire className="w-3.5 h-3.5" />
            Quick Pick · Shareable Receipt
          </span>
          <h2 className="font-display text-5xl sm:text-6xl md:text-7xl uppercase leading-[0.9] text-[#F4F7FC]">
            BUILD YOUR <span className="text-[#F2A900]">ECS RECEIPT</span>
          </h2>
          <p className="text-sm sm:text-base text-[#F4F7FC]/75 font-medium mt-3 max-w-lg mx-auto">
            Pick your 7 builder preferences to print a custom story receipt — zero right or wrong
            answers, just pure campus vibes.
          </p>
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2 mb-7">
          {polls.map((poll, i) => {
            const done = Boolean(picks[poll.id]);
            const active = i === index;
            return (
              <span
                key={poll.id}
                style={{
                  backgroundColor: active
                    ? "#F2A900"
                    : done
                    ? "#2E6FF2"
                    : "rgba(244,247,252,0.2)",
                }}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  active ? "w-8" : "w-2.5"
                }`}
              />
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {!isFinished && current ? (
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.97 }}
              transition={{ duration: 0.25 }}
              className="rounded-3xl bg-[#13274A] border-2 border-[#2E6FF2] p-6 sm:p-9 shadow-[8px_8px_0px_0px_#1246B5]"
            >
              <div className="flex items-center justify-between gap-2 mb-6">
                <span className="px-3 py-1 rounded-full bg-[#091529] text-[#F2A900] text-[10px] font-black uppercase tracking-widest border border-[#F2A900]/40">
                  {current.tag}
                </span>
                <span className="text-xs font-extrabold text-[#F4F7FC]/65 uppercase tracking-wider">
                  {index + 1} / {polls.length}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(["left", "right"] as const).map((side) => {
                  const opt = current[side];
                  const isPicked = userChoice === side;
                  const showNote = Boolean(userChoice);
                  const bgColor = isPicked
                    ? "#F2A900"
                    : side === "left"
                    ? "#1246B5"
                    : "#0E7C94";
                  const textColor = isPicked ? "#091529" : "#F4F7FC";

                  return (
                    <motion.button
                      key={side}
                      type="button"
                      whileHover={!showNote ? { y: -4, scale: 1.02 } : {}}
                      whileTap={!showNote ? { scale: 0.97 } : {}}
                      onClick={() => handlePick(side)}
                      style={{ backgroundColor: bgColor, color: textColor }}
                      className={`relative rounded-2xl border-2 border-[#091529] p-6 sm:p-7 text-left transition-opacity cursor-pointer shadow-[4px_4px_0_0_#091529] min-h-[130px] flex flex-col justify-center ${
                        showNote && !isPicked ? "opacity-60" : "opacity-100"
                      }`}
                    >
                      <span className="font-display text-3xl sm:text-4xl uppercase leading-none block mb-1.5">
                        {opt.label}
                      </span>
                      <p className="text-xs font-bold opacity-85">{opt.sub}</p>
                    </motion.button>
                  );
                })}
              </div>

              {userChoice ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 pt-5 border-t border-[#F4F7FC]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <p className="text-sm font-semibold text-[#F2A900]">
                    {userChoice === "left" ? current.noteLeft : current.noteRight}
                  </p>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="crav-sticker-sm inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase tracking-wider cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    {index === polls.length - 1 ? "Print My Receipt" : "Next Pick"}
                    <FaArrowRight className="w-3 h-3" />
                  </button>
                </motion.div>
              ) : (
                <p className="mt-5 text-center text-xs font-bold uppercase tracking-widest text-[#F4F7FC]/50">
                  Tap one to add it to your receipt
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="receipt-final"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="rounded-3xl bg-[#F4F7FC] text-[#091529] border-2 border-[#091529] p-7 sm:p-10 max-w-xl mx-auto shadow-[8px_8px_0px_0px_#F2A900]"
            >
              <div className="text-center pb-5 border-b-2 border-dashed border-[#091529]/30 mb-5">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#1246B5] block mb-1">
                  The Elite Club · AIKTC ECS
                </span>
                <h3 className="font-display text-5xl uppercase leading-none text-[#091529]">
                  BUILDER RECEIPT
                </h3>
              </div>

              <div className="space-y-3 mb-6">
                {chosenLabels.map((item, i) => (
                  <div
                    key={item.tag}
                    className="flex items-center justify-between gap-4 text-sm border-b border-[#091529]/10 pb-2"
                  >
                    <span className="font-mono text-xs font-bold text-[#43526B]">
                      0{i + 1} · {item.tag}
                    </span>
                    <span className="font-display text-2xl text-[#091529] uppercase leading-none">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t-2 border-dashed border-[#091529]/30 text-center mb-6">
                <p className="font-display text-2xl text-[#1246B5] uppercase">
                  100% READY TO BUILD
                </p>
                <p className="text-[11px] font-bold text-[#43526B] mt-0.5">
                  Save &amp; tag @eliteclub_aiktc on your story
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleDownloadReceipt}
                  className="crav-sticker-sm inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#091529] text-[#F2A900] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  {savedPng ? <FaCheck className="w-3.5 h-3.5" /> : <FaDownload className="w-3.5 h-3.5" />}
                  {savedPng ? "Saved PNG!" : "Download Story PNG"}
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="crav-sticker-sm inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase tracking-wider"
                >
                  <FaWhatsapp className="w-4 h-4" />
                  Share
                </a>
                <button
                  type="button"
                  onClick={handleShare}
                  className="crav-sticker-sm inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  {shared ? <FaCheck className="w-3.5 h-3.5" /> : <FaShareAlt className="w-3.5 h-3.5" />}
                  {shared ? "Copied!" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="crav-sticker-sm inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#FFFFFF] text-[#091529] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  <FaRedo className="w-3 h-3" />
                  Redo
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
