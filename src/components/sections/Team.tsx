"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { FaArrowRight, FaCrown, FaStar, FaUsers, FaCalendarAlt } from "react-icons/fa";
import TeamCard from "@/components/cards/TeamCard";
import { teamMembers } from "@/lib/data";
import { useMediaAssignments } from "@/lib/useMediaAssignments";

const generations = [
  {
    id: 2,
    label: "Gen-2",
    subtitle: "Current · 2026",
    icon: FaUsers,
    desc: "Active student engineering team leading workshops, hardware labs, and software releases.",
    activeBg: "bg-[#1246B5] text-[#F4F7FC]",
  },
  {
    id: 1,
    label: "Gen-1",
    subtitle: "Expansion · 2025–26",
    icon: FaStar,
    desc: "Scaled into dedicated domains across AI/ML, Cyber Security, IoT & Cloud Computing.",
    activeBg: "bg-[#0E7C94] text-[#F4F7FC]",
  },
  {
    id: 0,
    label: "Gen-0",
    subtitle: "Founders · 2024–25",
    icon: FaCrown,
    desc: "Inaugural batch that launched The Elite Club under Dept. of ECS at AIKTC.",
    activeBg: "bg-[#F2A900] text-[#091529]",
  },
];

const roadmapHighlights: Record<number, { date: string; title: string; detail: string }[]> = {
  0: [
    { date: "Sep 2, 2024", title: "Journey Begins", detail: "Elite Club founded under the Dept. of Electronics & Computer Science Engineering." },
    { date: "Sep 15, 2024", title: "Engineer's Day", detail: "Poster Making, Project Presentation, and Debate competitions." },
    { date: "Sep 27, 2024", title: "Reliance Jio Visit", detail: "Industrial visit organized for department students." },
    { date: "Oct 5, 2024", title: "Fresher's Party", detail: "Welcoming first-year students into the ECS community." },
    { date: "Oct 2024", title: "DSA & WT Session", detail: "Expert session on Data Structures, Algorithms & Web Technologies." },
    { date: "Jan 2025", title: "Full Stack Bootcamp", detail: "One-week bootcamp on web design, coding, and deployment." },
    { date: "Feb 2025", title: "1st Mega Hackathon", detail: "15-day hackathon across hardware and software domains." },
    { date: "2025", title: "Expert Lectures", detail: "Guest lectures focused on academic excellence." },
  ],
  1: [
    { date: "Jul 23, 2025", title: "Dept. Orientation", detail: "Gen-1 kicked off with Department Orientation." },
    { date: "Jul 28, 2025", title: "Team Installation", detail: "Club Coordinator & Leads Meeting and Installation." },
    { date: "Aug 21, 2025", title: "IoT & Cloud Session", detail: "Hands-on session by Dr. Riyaz Pathan & Mr. Salman Ansari." },
    { date: "Aug 30, 2025", title: "Domain Meeting", detail: "Domain-specific guidance by Prof. Ismaeel Shaikh (Online)." },
    { date: "Sep 15, 2025", title: "Wellness Talk", detail: "Anxiety & Coping Skills session by Meraj Mir." },
    { date: "Sep 16–17, 2025", title: "WT Workshop", detail: "2-day Web Technologies workshop by Abdul Salam sir." },
    { date: "2025", title: "Cyber Security", detail: "Hands-on Cyber Security & Networking + Phishing attack talk by Mahekh." },
    { date: "Oct 4 & 18, 2025", title: "AI/ML & QA Talks", detail: "Expert sessions on AI/ML and Software Testing & Quality Assurance." },
  ],
};

const roadmapAccents = [
  "bg-[#1246B5] text-[#F4F7FC]",
  "bg-[#F2A900] text-[#091529]",
  "bg-[#0E7C94] text-[#F4F7FC]",
  "bg-[#091529] text-[#F4F7FC]",
];

export default function Team() {
  const [activeGen, setActiveGen] = useState<number>(2);
  const assignments = useMediaAssignments();
  const currentGenMembers = teamMembers
    .filter((m) => m.generation === activeGen)
    .slice(0, 8)
    .map((m) => ({
      ...m,
      image: assignments.team[String(m.id)] || m.image,
    }));
  const activeMeta = generations.find((g) => g.id === activeGen)!;
  const activeRoadmap = roadmapHighlights[activeGen];

  return (
    <section className="py-20 bg-[#F4F7FC] crav-grain border-y-4 border-[#091529]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="inline-block px-4 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[3px_3px_0px_0px_#091529]">
              Our Generations
            </span>
            <h2 className="font-display text-5xl sm:text-6xl md:text-7xl text-[#091529] uppercase leading-[0.95]">
              MEET THE <span className="text-[#1246B5]">TEAM</span>
            </h2>
            <p className="text-[#43526B] text-sm sm:text-base max-w-xl mt-3 font-medium">
              {activeMeta.desc}
            </p>
          </div>

          <Link
            href="/team"
            className="crav-sticker-sm group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#091529] text-[#F4F7FC] font-bold text-sm uppercase tracking-wider w-fit"
          >
            View All Generations
            <FaArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Generation Toggle Tabs */}
        <div className="flex flex-wrap gap-3 mb-10">
          {generations.map((gen) => {
            const Icon = gen.icon;
            const isActive = activeGen === gen.id;
            return (
              <button
                key={gen.id}
                onClick={() => setActiveGen(gen.id)}
                className={`crav-sticker-sm inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full text-sm font-extrabold uppercase tracking-wide cursor-pointer ${
                  isActive ? gen.activeBg : "bg-[#FFFFFF] text-[#091529]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{gen.label}</span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    isActive
                      ? "bg-black/15 border-current/25"
                      : "bg-[#E4ECFA] text-[#091529] border-[#091529]/20"
                  }`}
                >
                  {gen.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Team Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`gen-grid-${activeGen}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {currentGenMembers.map((member, index) => (
              <TeamCard key={`${activeGen}-${member.id}`} member={member} index={index} />
            ))}
          </motion.div>
        </AnimatePresence>

        {/* Gen-0 / Gen-1 Roadmap */}
        {activeRoadmap && (
          <div className="mt-16 pt-12 border-t-4 border-[#091529]">
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <div className="w-11 h-11 rounded-xl bg-[#1246B5] border-2 border-[#091529] text-[#F4F7FC] flex items-center justify-center shadow-[3px_3px_0px_0px_#091529]">
                <FaCalendarAlt className="w-4 h-4" />
              </div>
              <h3 className="font-display text-3xl sm:text-5xl text-[#091529] uppercase leading-none">
                {activeMeta.label} <span className="text-[#1246B5]">ROADMAP</span>{" "}
                <span className="text-2xl sm:text-3xl text-[#43526B]">({activeMeta.subtitle})</span>
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {activeRoadmap.map((item, idx) => (
                <div
                  key={`${activeGen}-rm-${idx}`}
                  className="crav-sticker-sm rounded-2xl bg-[#FFFFFF] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`font-display text-xl px-2.5 py-0.5 rounded-lg border-2 border-[#091529] leading-none ${
                          roadmapAccents[idx % roadmapAccents.length]
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#091529] bg-[#E4ECFA] border border-[#091529]/30 px-2.5 py-0.5 rounded-full">
                        {item.date}
                      </span>
                    </div>
                    <h4 className="font-display text-2xl text-[#091529] leading-tight mb-1.5">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[#43526B] leading-relaxed font-medium">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
