"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaFire, FaRedo, FaWhatsapp, FaShareAlt, FaCheck, FaArrowRight } from "react-icons/fa";

interface Poll {
  id: string;
  tag: string;
  left: { label: string; sub: string; pct: number };
  right: { label: string; sub: string; pct: number };
  verdictLeft: string;
  verdictRight: string;
}

const polls: Poll[] = [
  {
    id: "mode",
    tag: "CLASSIC DEBATE",
    left: { label: "Dark Mode", sub: "Save the eyes", pct: 84 },
    right: { label: "Light Mode", sub: "Chaos energy", pct: 16 },
    verdictLeft: "Respect. Only psychopaths code at 2 AM in bright white.",
    verdictRight: "Bold move. Do you also sit in the front row?",
  },
  {
    id: "stack",
    tag: "ECS IDENTITY",
    left: { label: "Hardware", sub: "ESP32 · PCBs", pct: 46 },
    right: { label: "Software", sub: "Next.js · AI", pct: 54 },
    verdictLeft: "Real builders touch wires and smell solder.",
    verdictRight: "Clean deploys, zero burnt fingers.",
  },
  {
    id: "sleep",
    tag: "COLLEGE REALITY",
    left: { label: "2 AM Hackathon", sub: "Pure flow state", pct: 89 },
    right: { label: "8 AM Lecture", sub: "First bench", pct: 11 },
    verdictLeft: "Zero sleep, maximum shipping energy.",
    verdictRight: "Honestly impressive. Who are you?",
  },
  {
    id: "debug",
    tag: "HONESTY CHECK",
    left: { label: "Read The Docs", sub: "Old school", pct: 23 },
    right: { label: "Ask AI In 2s", sub: "Be honest", pct: 77 },
    verdictLeft: "Rare breed. Teach the rest of us patience.",
    verdictRight: "At least you're honest about it.",
  },
  {
    id: "pain",
    tag: "PURE PAIN",
    left: { label: "Loose Jumper Wire", sub: "Invisible bug", pct: 61 },
    right: { label: "Centering A Div", sub: "CSS trauma", pct: 39 },
    verdictLeft: "3 hours wasted because one pin was slightly bent.",
    verdictRight: "Just slap flex items-center justify-center and pray.",
  },
  {
    id: "team",
    tag: "BUILD STYLE",
    left: { label: "Solo Build", sub: "Full control", pct: 38 },
    right: { label: "Squad Build", sub: "More chaos", pct: 62 },
    verdictLeft: "Fast, focused, zero merge conflicts.",
    verdictRight: "More jokes, better demos, free snacks.",
  },
  {
    id: "lang",
    tag: "CODE WARS",
    left: { label: "Python", sub: "3 lines & done", pct: 71 },
    right: { label: "C / C++", sub: "Pointers forever", pct: 29 },
    verdictLeft: "Why suffer when `import magic` exists?",
    verdictRight: "You actually understand memory. Respect.",
  },
  {
    id: "demo",
    tag: "JUDGING DAY",
    left: { label: "Pitch Deck", sub: "Sell the dream", pct: 32 },
    right: { label: "Live Demo", sub: "High risk", pct: 68 },
    verdictLeft: "5 clean slides can save anything.",
    verdictRight: "Praying to the demo gods right before clicking run.",
  },
];

export default function HotTakes() {
  const [index, setIndex] = useState(0);
  const [votes, setVotes] = useState<Record<string, "left" | "right">>({});
  const [shared, setShared] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ecs_hot_takes_votes");
      if (saved) setVotes(JSON.parse(saved));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const current = polls[index];
  const isFinished = index >= polls.length;
  const userChoice = current ? votes[current.id] : undefined;

  const handleVote = (side: "left" | "right") => {
    if (!current || userChoice) return;
    const next = { ...votes, [current.id]: side };
    setVotes(next);
    try {
      localStorage.setItem("ecs_hot_takes_votes", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleNext = () => {
    setIndex((prev) => prev + 1);
  };

  const handleRestart = () => {
    setVotes({});
    setIndex(0);
    try {
      localStorage.removeItem("ecs_hot_takes_votes");
    } catch {
      // Ignore storage errors
    }
  };

  const majorityMatches = polls.reduce((acc, poll) => {
    const choice = votes[poll.id];
    if (!choice) return acc;
    const leftWins = poll.left.pct >= poll.right.pct;
    if ((choice === "left" && leftWins) || (choice === "right" && !leftWins)) {
      return acc + 1;
    }
    return acc;
  }, 0);

  const summaryTitle =
    majorityMatches >= 6
      ? "Pure ECS Mainstream"
      : majorityMatches >= 4
      ? "Balanced Builder"
      : "Certified Contrarian";

  const shareText = `I got "${summaryTitle}" (${majorityMatches}/${polls.length} majority match) on The Elite Club AIKTC Hot Takes! Drop yours & tag @eliteclub_aiktc`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.origin : "";
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "ECS Hot Takes", text: shareText, url });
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

  return (
    <section className="py-16 sm:py-22 bg-[#091529] text-[#F4F7FC] border-b-2 border-[#091529]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-xs font-extrabold uppercase tracking-wider mb-3">
            <FaFire className="w-3.5 h-3.5" />
            This Or That · Campus Poll
          </span>
          <h2 className="font-display text-5xl sm:text-6xl md:text-7xl uppercase leading-[0.9] text-[#F4F7FC]">
            ECS <span className="text-[#F2A900]">HOT TAKES</span>
          </h2>
          <p className="text-sm sm:text-base text-[#F4F7FC]/75 font-medium mt-3 max-w-lg mx-auto">
            8 quick debates. Tap your pick, see how your campus thinks, and send your score to
            the group chat.
          </p>
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2 mb-7">
          {polls.map((poll, i) => {
            const done = Boolean(votes[poll.id]);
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

              {/* Split Versus Choice Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(["left", "right"] as const).map((side) => {
                  const opt = current[side];
                  const isPicked = userChoice === side;
                  const showResult = Boolean(userChoice);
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
                      whileHover={!showResult ? { y: -4, scale: 1.02 } : {}}
                      whileTap={!showResult ? { scale: 0.97 } : {}}
                      onClick={() => handleVote(side)}
                      style={{ backgroundColor: bgColor, color: textColor }}
                      className={`relative overflow-hidden rounded-2xl border-2 border-[#091529] p-6 sm:p-7 text-left transition-opacity cursor-pointer shadow-[4px_4px_0_0_#091529] min-h-[140px] flex flex-col justify-between ${
                        showResult && !isPicked ? "opacity-65" : "opacity-100"
                      }`}
                    >
                      <div className="relative z-10">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-display text-3xl sm:text-4xl uppercase leading-none">
                            {opt.label}
                          </span>
                          {showResult && (
                            <span className="font-display text-3xl leading-none">
                              {opt.pct}%
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold opacity-85">{opt.sub}</p>
                      </div>

                      {showResult && (
                        <div className="relative z-10 mt-4 h-2.5 w-full rounded-full bg-[#091529]/25 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${opt.pct}%` }}
                            transition={{ duration: 0.45, ease: "easeOut" }}
                            style={{
                              backgroundColor: isPicked ? "#091529" : "#F4F7FC",
                            }}
                            className="h-full rounded-full"
                          />
                        </div>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {/* Verdict + Next */}
              {userChoice ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 pt-5 border-t border-[#F4F7FC]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <p className="text-sm font-semibold text-[#F2A900]">
                    {userChoice === "left" ? current.verdictLeft : current.verdictRight}
                  </p>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="crav-sticker-sm inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase tracking-wider cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    {index === polls.length - 1 ? "See My Result" : "Next Take"}
                    <FaArrowRight className="w-3 h-3" />
                  </button>
                </motion.div>
              ) : (
                <p className="mt-5 text-center text-xs font-bold uppercase tracking-widest text-[#F4F7FC]/50">
                  Tap one to lock your vote
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="hot-takes-result"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="rounded-3xl bg-[#F2A900] text-[#091529] border-2 border-[#091529] p-8 sm:p-10 text-center shadow-[8px_8px_0px_0px_#1246B5]"
            >
              <span className="inline-block px-4 py-1 rounded-full bg-[#091529] text-[#F2A900] text-[11px] font-extrabold uppercase tracking-wider mb-4">
                Your ECS Poll Verdict
              </span>
              <h3 className="font-display text-5xl sm:text-6xl uppercase leading-none mb-2">
                {summaryTitle}
              </h3>
              <p className="text-sm sm:text-base font-bold text-[#091529]/85 mb-7">
                You matched the ECS majority on {majorityMatches} out of {polls.length} hot takes.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="crav-sticker-sm inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#091529] text-[#F2A900] text-xs font-extrabold uppercase tracking-wider w-full sm:w-auto"
                >
                  <FaWhatsapp className="w-4 h-4" />
                  Send to Group Chat
                </a>
                <button
                  type="button"
                  onClick={handleShare}
                  className="crav-sticker-sm inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer w-full sm:w-auto"
                >
                  {shared ? <FaCheck className="w-3.5 h-3.5" /> : <FaShareAlt className="w-3.5 h-3.5" />}
                  {shared ? "Copied!" : "Copy Result"}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="crav-sticker-sm inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#FFFFFF] text-[#091529] text-xs font-extrabold uppercase tracking-wider cursor-pointer w-full sm:w-auto"
                >
                  <FaRedo className="w-3 h-3" />
                  Vote Again
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
