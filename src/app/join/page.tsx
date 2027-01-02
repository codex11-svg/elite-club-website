"use client";

import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaArrowRight,
  FaArrowLeft,
  FaCode,
  FaBrain,
  FaPalette,
  FaShieldAlt,
  FaCloud,
  FaChartBar,
  FaMobileAlt,
  FaRedo,
  FaLightbulb,
  FaIdCard,
} from "react-icons/fa";
import { quizQuestions, domainResults } from "@/lib/data";
import BuildMyPass from "@/components/sections/BuildMyPass";

const domainIcons: Record<string, React.ElementType> = {
  code: FaCode,
  brain: FaBrain,
  palette: FaPalette,
  shield: FaShieldAlt,
  cloud: FaCloud,
  chart: FaChartBar,
  mobile: FaMobileAlt,
};

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function JoinPage() {
  const [mode, setMode] = useState<"pass" | "quiz">("pass");
  const [matchedDomain, setMatchedDomain] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("quiz")) return;
    const timer = setTimeout(() => setMode("quiz"), 0);
    return () => clearTimeout(timer);
  }, []);

  const [quizSeed, setQuizSeed] = useState(0);
  const shuffledQuestions = useMemo(
    () => shuffleArray(quizQuestions).slice(0, 5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [quizSeed]
  );
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(5).fill(null));
  const [showResult, setShowResult] = useState(false);

  const selectedOption = answers[currentQ];

  const scores = useMemo(() => {
    const total: Record<string, number> = {};
    answers.forEach((optIdx, qIdx) => {
      if (optIdx === null) return;
      const option = shuffledQuestions[qIdx]?.options[optIdx];
      if (!option) return;
      Object.entries(option.scores).forEach(([domain, val]) => {
        total[domain] = (total[domain] || 0) + val;
      });
    });
    return total;
  }, [answers, shuffledQuestions]);

  const rankedDomains = useMemo(() => {
    return [...domainResults]
      .map((d) => ({ ...d, score: scores[d.id] || 0 }))
      .sort((a, b) => b.score - a.score);
  }, [scores]);

  const topDomain = rankedDomains[0];
  const maxScore = Math.max(1, topDomain?.score || 1);

  const handleOptionSelect = (optionIndex: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[currentQ] = optionIndex;
      return next;
    });
  };

  const handleNext = () => {
    if (selectedOption === null) return;
    if (currentQ < shuffledQuestions.length - 1) {
      setCurrentQ((prev) => prev + 1);
    } else {
      setShowResult(true);
    }
  };

  const handlePrev = () => {
    if (currentQ > 0) setCurrentQ((prev) => prev - 1);
  };

  const handleRetake = () => {
    setQuizSeed((s) => s + 1);
    setCurrentQ(0);
    setAnswers(Array(5).fill(null));
    setShowResult(false);
  };

  const handleClaimPass = () => {
    setMatchedDomain(topDomain.name);
    setMode("pass");
  };

  const answeredCount = answers.filter((a) => a !== null).length;
  const progress = (answeredCount / shuffledQuestions.length) * 100;

  return (
    <div className="pt-28 pb-20 bg-[#F4F7FC] crav-grain min-h-[100dvh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-10"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[3px_3px_0px_0px_#091529]">
            AIKTC · Dept. of ECS
          </span>
          <h1 className="font-display text-6xl sm:text-7xl md:text-8xl text-[#091529] uppercase leading-[0.9] mb-4">
            JOIN <span className="text-[#1246B5]">ELITE CLUB</span>
          </h1>
          <p className="text-[#43526B] max-w-2xl mx-auto text-sm sm:text-base font-medium">
            Find your ECS track with a five-question quiz, create a Builder Pass or look up a saved pass.
            Apply online and use your private code to check membership, events and certificates.
          </p>
        </motion.div>

        {/* Mode Switcher Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
          <button
            aria-pressed={mode === "pass"} onClick={() => setMode("pass")}
            className={`crav-sticker-sm inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
              mode === "pass"
                ? "bg-[#1246B5] text-[#F4F7FC]"
                : "bg-[#FFFFFF] text-[#091529]"
            }`}
          >
            <FaIdCard className="w-4 h-4" />
            Create My Builder Pass
          </button>
          <button
            aria-pressed={mode === "quiz"} onClick={() => setMode("quiz")}
            className={`crav-sticker-sm inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
              mode === "quiz"
                ? "bg-[#F2A900] text-[#091529]"
                : "bg-[#FFFFFF] text-[#091529]"
            }`}
          >
            <FaLightbulb className="w-4 h-4" />
            Domain Matcher Quiz
          </button>
        </div>

        <AnimatePresence mode="wait">
          {mode === "pass" ? (
            <motion.div
              key="builder-pass-mode"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <BuildMyPass defaultTrack={matchedDomain} />
            </motion.div>
          ) : (
            <motion.div
              key="quiz-mode"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="max-w-3xl mx-auto"
            >
              {!showResult ? (
                <div className="crav-sticker rounded-3xl bg-[#FFFFFF] p-6 sm:p-9">
                  <div className="mb-8">
                    <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-2">
                      <span>
                        Question {currentQ + 1} of {shuffledQuestions.length}
                      </span>
                      <span className="text-[#1246B5]">{Math.round(progress)}% Complete</span>
                    </div>
                    <div className="h-3.5 bg-[#E4ECFA] border-2 border-[#091529] rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-[#1246B5]"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.35 }}
                      />
                    </div>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentQ}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.25 }}
                    >
                      <h2 aria-live="polite" className="font-display text-3xl sm:text-4xl text-[#091529] uppercase leading-tight mb-6">
                        {shuffledQuestions[currentQ].question}
                      </h2>

                      <div className="space-y-3">
                        {shuffledQuestions[currentQ].options.map((option, index) => {
                          const isSelected = selectedOption === index;
                          return (
                            <button
                              key={index}
                              aria-pressed={isSelected} onClick={() => handleOptionSelect(index)}
                              className={`w-full text-left p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer ${
                                isSelected
                                  ? "border-[#091529] bg-[#1246B5] text-[#F4F7FC] shadow-[4px_4px_0px_0px_#091529] -translate-x-0.5 -translate-y-0.5"
                                  : "border-[#091529]/30 bg-[#F4F7FC] text-[#091529] hover:border-[#091529] hover:bg-[#E4ECFA]"
                              }`}
                            >
                              <div className="flex items-center gap-3.5">
                                <div
                                  className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 font-display text-lg leading-none ${
                                    isSelected
                                      ? "border-[#F4F7FC] bg-[#F2A900] text-[#091529]"
                                      : "border-[#091529] bg-[#FFFFFF] text-[#091529]"
                                  }`}
                                >
                                  {String.fromCharCode(65 + index)}
                                </div>
                                <span className="font-semibold text-sm sm:text-base">
                                  {option.text}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex items-center justify-between mt-8 pt-6 border-t-2 border-[#091529]/15">
                    <button
                      onClick={handlePrev}
                      disabled={currentQ === 0}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all ${
                        currentQ === 0
                          ? "text-[#43526B]/40 cursor-not-allowed"
                          : "text-[#091529] hover:bg-[#E4ECFA] cursor-pointer"
                      }`}
                    >
                      <FaArrowLeft className="w-3.5 h-3.5" />
                      Previous
                    </button>

                    <button
                      onClick={handleNext}
                      disabled={selectedOption === null}
                      className={`inline-flex items-center gap-2 px-7 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider border-2 border-[#091529] transition-all ${
                        selectedOption === null
                          ? "bg-[#E4ECFA] text-[#43526B] cursor-not-allowed"
                          : "crav-sticker-sm bg-[#F2A900] text-[#091529] cursor-pointer"
                      }`}
                    >
                      {currentQ === shuffledQuestions.length - 1 ? "See My Match" : "Next"}
                      <FaArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="crav-sticker rounded-3xl bg-[#FFFFFF] p-8 sm:p-10 text-center">
                  <span className="inline-block px-4 py-1 rounded-full bg-[#E4ECFA] border-2 border-[#091529] text-[#1246B5] text-xs font-extrabold uppercase tracking-wider mb-6">
                    Your Top Domain Match
                  </span>

                  {(() => {
                    const Icon = domainIcons[topDomain.icon] || FaCode;
                    return (
                      <>
                        <div className="w-20 h-20 rounded-2xl bg-[#1246B5] border-2 border-[#091529] shadow-[5px_5px_0px_0px_#091529] flex items-center justify-center mx-auto mb-5 text-[#F2A900]">
                          <Icon className="w-10 h-10" />
                        </div>

                        <h2 className="font-display text-5xl sm:text-6xl text-[#091529] uppercase leading-none mb-3">
                          {topDomain.name}
                        </h2>
                        <p className="text-[#43526B] text-sm sm:text-base font-medium max-w-lg mx-auto mb-8 leading-relaxed">
                          {topDomain.description}
                        </p>

                        <div className="text-left bg-[#F4F7FC] border-2 border-[#091529] rounded-2xl p-5 mb-8 space-y-3">
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#091529] mb-2">
                            Your Domain Score Breakdown
                          </p>
                          {rankedDomains.slice(0, 4).map((d, i) => {
                            const pct = Math.round((d.score / maxScore) * 100);
                            return (
                              <div key={d.id}>
                                <div className="flex items-center justify-between text-xs font-bold mb-1">
                                  <span className="text-[#091529]">{d.name}</span>
                                  <span className="text-[#1246B5]">{pct}%</span>
                                </div>
                                <div className="h-2.5 bg-[#E4ECFA] rounded-full overflow-hidden border border-[#091529]/30">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${pct}%` }}
                                    transition={{ duration: 0.5, delay: i * 0.08 }}
                                    className={`h-full ${
                                      i === 0
                                        ? "bg-[#1246B5]"
                                        : i === 1
                                        ? "bg-[#0E7C94]"
                                        : "bg-[#F2A900]"
                                    }`}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                          <button
                            onClick={handleClaimPass}
                            className="crav-sticker-sm inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#1246B5] text-[#F4F7FC] text-sm font-extrabold uppercase tracking-wider cursor-pointer"
                          >
                            <FaIdCard className="w-4 h-4" />
                            Use {topDomain.name} on my pass
                          </button>
                          <button
                            onClick={handleRetake}
                            className="crav-sticker-sm inline-flex items-center gap-2 px-6 py-4 rounded-full bg-[#F2A900] text-[#091529] text-sm font-extrabold uppercase tracking-wider cursor-pointer"
                          >
                            <FaRedo className="w-3.5 h-3.5" />
                            Retake Quiz
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
