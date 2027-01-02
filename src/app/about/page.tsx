"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  FaMicrochip,
  FaUsers,
  FaBolt,
  FaCode,
  FaLightbulb,
  FaGraduationCap,
  FaArrowRight,
  FaCheckCircle,
} from "react-icons/fa";

const whatWeDo = [
  {
    icon: FaMicrochip,
    title: "Hardware & IoT Labs",
    text: "Hands-on prototyping with Arduino, ESP32, Raspberry Pi, Verilog, and PCB design.",
  },
  {
    icon: FaCode,
    title: "Software & AI/ML Sprints",
    text: "Full-stack bootcamps, Next.js builds, Python data pipelines, and applied machine learning.",
  },
  {
    icon: FaBolt,
    title: "Hackathons & Competitions",
    text: "High-energy internal and inter-college hackathons across both hardware and software tracks.",
  },
  {
    icon: FaUsers,
    title: "Industry Expert Sessions",
    text: "Guest lectures, cyber security labs, and industrial visits like Reliance Jio.",
  },
  {
    icon: FaLightbulb,
    title: "Peer Mentorship",
    text: "Cross-generation guidance from Gen-0 founders and Gen-1 domain leads to Gen-2 builders.",
  },
];

const pillars = [
  {
    id: "academics",
    icon: FaGraduationCap,
    title: "Academic Excellence",
    accent: "bg-[#1246B5] text-[#F4F7FC]",
    summary: "Bridging classroom ECS fundamentals with practical engineering labs and real deployments.",
    points: [
      "Structured workshops on DSA, Web Technologies, IoT & Cloud",
      "Hands-on exam and mini-project readiness sessions",
      "Faculty-guided domain talks from AIKTC SOET mentors",
    ],
  },
  {
    id: "community",
    icon: FaUsers,
    title: "Community Building",
    accent: "bg-[#0E7C94] text-[#F4F7FC]",
    summary: "Three active generations collaborating across Embedded, AI/ML, Full-Stack & Cyber Security.",
    points: [
      "Inclusive for beginners and experienced developers alike",
      "Regular Engineer's Day showcases and Fresher's onboarding",
      "Cross-year teamwork on campus tech initiatives",
    ],
  },
  {
    id: "innovation",
    icon: FaLightbulb,
    title: "Innovation Hub",
    accent: "bg-[#F2A900] text-[#091529]",
    summary: "Turning raw ideas into working circuits, web platforms, and hackathon-winning prototypes.",
    points: [
      "15-day Mega Hackathon across hardware & software domains",
      "Open student builds for department and campus problems",
      "Strong focus on shipping, testing, and quality engineering",
    ],
  },
];

export default function AboutPage() {
  const [activePillar, setActivePillar] = useState(pillars[0].id);
  const currentPillar = pillars.find((p) => p.id === activePillar)!;

  return (
    <div className="pt-28 pb-20 bg-[#F4F7FC] crav-grain min-h-[100dvh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-14"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[3px_3px_0px_0px_#091529]">
            Est. 2024 · AIKTC SOET
          </span>
          <h1 className="font-display text-6xl sm:text-7xl md:text-8xl text-[#091529] uppercase leading-[0.9] mb-4">
            ABOUT <span className="text-[#1246B5]">ELITE CLUB</span>
          </h1>
          <p className="text-[#43526B] max-w-2xl mx-auto text-sm sm:text-base font-medium leading-relaxed">
            The student-driven technical club under the Department of Electronics &amp; Computer
            Science Engineering, Anjuman-I-Islam Kalsekar Technical Campus (AIKTC), New Panvel.
          </p>
        </motion.div>

        {/* Story & What We Do */}
        <div className="grid lg:grid-cols-12 gap-8 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="lg:col-span-5 space-y-6"
          >
            <div className="crav-sticker rounded-3xl bg-[#1246B5] text-[#F4F7FC] p-7 sm:p-8">
              <h2 className="font-display text-4xl uppercase leading-none mb-3 text-[#F2A900]">
                Our Mission
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#F4F7FC]/95 font-medium">
                To empower ECS engineers through hands-on workshops, hardware prototyping,
                and real software builds — creating a collaborative space where students learn
                by shipping together.
              </p>
            </div>

            <div className="crav-sticker rounded-3xl bg-[#FFFFFF] p-7 sm:p-8">
              <h2 className="font-display text-4xl uppercase leading-none mb-3 text-[#091529]">
                About <span className="text-[#1246B5]">AIKTC ECS</span>
              </h2>
              <p className="text-sm text-[#43526B] leading-relaxed font-medium mb-4">
                Located in New Panvel, Navi Mumbai, AIKTC School of Engineering and Technology
                is an autonomous institute affiliated with the University of Mumbai and approved
                by AICTE. Founded in 2024, The Elite Club bridges electronics hardware with
                modern computer science for every batch.
              </p>
              <a
                href="https://soet.aiktc.ac.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1246B5] hover:text-[#0B2F80] underline underline-offset-4"
              >
                Visit AIKTC SOET
                <FaArrowRight className="w-3 h-3" />
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="lg:col-span-7 crav-sticker rounded-3xl bg-[#E4ECFA] p-7 sm:p-8"
          >
            <h2 className="font-display text-4xl sm:text-5xl uppercase leading-none mb-6 text-[#091529]">
              WHAT WE <span className="text-[#1246B5]">BUILD &amp; DO</span>
            </h2>
            <div className="space-y-4">
              {whatWeDo.map((item, idx) => (
                <div
                  key={item.title}
                  className="crav-sticker-sm rounded-2xl bg-[#FFFFFF] p-4 flex items-start gap-4"
                >
                  <div
                    className={`w-11 h-11 rounded-xl border-2 border-[#091529] flex items-center justify-center shrink-0 ${
                      idx % 3 === 0
                        ? "bg-[#1246B5] text-[#F4F7FC]"
                        : idx % 3 === 1
                        ? "bg-[#F2A900] text-[#091529]"
                        : "bg-[#0E7C94] text-[#F4F7FC]"
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl text-[#091529] leading-none mb-1">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#43526B] font-medium leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Interactive Pillars Switcher */}
        <div className="crav-sticker rounded-3xl bg-[#FFFFFF] p-7 sm:p-10 mb-14">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <h2 className="font-display text-4xl sm:text-5xl uppercase text-[#091529] leading-none">
              OUR <span className="text-[#1246B5]">CORE PILLARS</span>
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {pillars.map((pillar) => {
                const isActive = activePillar === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    aria-pressed={activePillar === pillar.id} onClick={() => setActivePillar(pillar.id)}
                    className={`crav-sticker-sm px-4 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                      isActive ? pillar.accent : "bg-[#F4F7FC] text-[#091529]"
                    }`}
                  >
                    {pillar.title}
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentPillar.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid md:grid-cols-12 gap-6 items-center"
            >
              <div className="md:col-span-5">
                <div
                  className={`w-16 h-16 rounded-2xl border-2 border-[#091529] shadow-[4px_4px_0px_0px_#091529] flex items-center justify-center mb-4 ${currentPillar.accent}`}
                >
                  <currentPillar.icon className="w-8 h-8" />
                </div>
                <h3 className="font-display text-4xl text-[#091529] uppercase leading-none mb-2">
                  {currentPillar.title}
                </h3>
                <p className="text-sm text-[#43526B] font-medium leading-relaxed">
                  {currentPillar.summary}
                </p>
              </div>
              <div className="md:col-span-7 space-y-3">
                {currentPillar.points.map((pt) => (
                  <div
                    key={pt}
                    className="flex items-start gap-3 p-4 rounded-2xl bg-[#F4F7FC] border-2 border-[#091529]"
                  >
                    <FaCheckCircle className="w-4 h-4 text-[#1246B5] mt-0.5 shrink-0" />
                    <span className="text-sm font-semibold text-[#091529]">{pt}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Action Strip */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/team"
            className="crav-sticker-sm inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#1246B5] text-[#F4F7FC] text-sm font-extrabold uppercase tracking-wider"
          >
            Meet the Generations
            <FaArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/join"
            className="crav-sticker-sm inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#F2A900] text-[#091529] text-sm font-extrabold uppercase tracking-wider"
          >
            Take Domain Quiz
          </Link>
        </div>
      </div>
    </div>
  );
}
