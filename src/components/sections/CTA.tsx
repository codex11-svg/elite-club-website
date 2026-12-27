"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  FaArrowRight,
  FaMicrochip,
  FaBrain,
  FaCode,
  FaShieldAlt,
  FaRandom,
  FaCopy,
  FaCheck,
  FaTerminal,
} from "react-icons/fa";

type TrackId = "iot" | "ai" | "web" | "cyber";

interface Challenge {
  title: string;
  time: string;
  level: string;
  summary: string;
  stack: string[];
  cmd: string;
  output: string;
}

const TRACKS: Array<{
  id: TrackId;
  label: string;
  icon: typeof FaMicrochip;
  accent: string;
  challenges: Challenge[];
}> = [
  {
    id: "iot",
    label: "IoT & Hardware",
    icon: FaMicrochip,
    accent: "#0E7C94",
    challenges: [
      {
        title: "Smart Classroom Energy Monitor",
        time: "1 Weekend",
        level: "Beginner–Mid",
        summary:
          "Read live current & occupancy on an ESP32 and auto-alert unused fans or lights in a campus lab.",
        stack: ["ESP32", "MQTT", "PIR Sensor", "Next.js"],
        cmd: "$ elite init classroom-energy --board=esp32",
        output: "✓ Telemetry streaming to /api/sensors every 3s",
      },
      {
        title: "RFID Lab Check-In Node",
        time: "6 Hours",
        level: "Beginner",
        summary:
          "Tap a student ID card to log workshop attendance straight into a live club dashboard.",
        stack: ["ESP8266", "RC522", "JSON API", "OLED"],
        cmd: "$ elite init rfid-checkin --sensor=rc522",
        output: "✓ Ready — tap card to register attendance",
      },
      {
        title: "Air Quality Pocket Meter",
        time: "1 Weekend",
        level: "Mid",
        summary:
          "Measure CO₂ & PM2.5 around New Panvel and push live heat alerts to a phone web app.",
        stack: ["ESP32", "MQ-135", "BME280", "PWA"],
        cmd: "$ elite init air-pocket --display=ssd1306",
        output: "✓ AQI 68 (Moderate) · logging locally",
      },
    ],
  },
  {
    id: "ai",
    label: "AI / ML",
    icon: FaBrain,
    accent: "#4F46E5",
    challenges: [
      {
        title: "PCB Defect Spotter",
        time: "1 Weekend",
        level: "Mid",
        summary:
          "Upload a photo of a soldered PCB and highlight cold joints or missing pins with computer vision.",
        stack: ["Python", "YOLOv8", "FastAPI", "React"],
        cmd: "$ elite init pcb-spotter --model=yolov8n",
        output: "✓ 94.2% precision on test bench images",
      },
      {
        title: "Syllabus Study Copilot",
        time: "8 Hours",
        level: "Beginner",
        summary:
          "Drop past ECS question papers and generate instant topic summaries and rapid-fire quizzes.",
        stack: ["Python", "RAG", "Embeddings", "Next.js"],
        cmd: "$ elite init syllabus-copilot --index=ecs-pdfs",
        output: "✓ Indexed 14 papers · ready for Q&A",
      },
      {
        title: "Hand-Gesture Volume Dial",
        time: "4 Hours",
        level: "Beginner",
        summary:
          "Control laptop media or robot servos smoothly using a standard webcam and MediaPipe landmarks.",
        stack: ["OpenCV", "MediaPipe", "Python"],
        cmd: "$ elite init gesture-dial --cam=0",
        output: "✓ Tracking 21 hand landmarks at 30 FPS",
      },
    ],
  },
  {
    id: "web",
    label: "Full-Stack",
    icon: FaCode,
    accent: "#1246B5",
    challenges: [
      {
        title: "Campus Canteen Live Queue",
        time: "1 Weekend",
        level: "Beginner–Mid",
        summary:
          "Show real-time wait times and trending snacks so students skip the lunch rush.",
        stack: ["Next.js", "Tailwind", "Vercel Blob", "SSE"],
        cmd: "$ elite init canteen-queue --template=nextjs",
        output: "✓ Live queue updating across connected tabs",
      },
      {
        title: "Hackathon Team Matcher",
        time: "6 Hours",
        level: "Beginner",
        summary:
          "Swipe or filter by skills (hardware, frontend, pitch, ML) to lock in a balanced squad fast.",
        stack: ["TypeScript", "Next.js", "Supabase"],
        cmd: "$ elite init squad-match --mode=hackathon",
        output: "✓ 12 teams balanced · demo ready",
      },
      {
        title: "QR Event Ticket Verifier",
        time: "1 Day",
        level: "Mid",
        summary:
          "Generate unique QR passes for workshops and scan them at the registration desk offline-first.",
        stack: ["React", "Canvas QR", "PWA", "CSV"],
        cmd: "$ elite init qr-desk --offline=true",
        output: "✓ Camera scanner primed · 0 dupes allowed",
      },
    ],
  },
  {
    id: "cyber",
    label: "CyberSec",
    icon: FaShieldAlt,
    accent: "#091529",
    challenges: [
      {
        title: "Mini Campus CTF Box",
        time: "1 Weekend",
        level: "Mid",
        summary:
          "Build 5 bite-sized web, crypto, and forensics flags to introduce juniors to ethical hacking.",
        stack: ["Docker", "Node.js", "Linux", "CTFd"],
        cmd: "$ elite init campus-ctf --flags=5",
        output: "✓ Sandbox live on localhost:4000 (safe mode)",
      },
      {
        title: "Phishing Link Inspector",
        time: "5 Hours",
        level: "Beginner",
        summary:
          "Paste a suspicious URL to inspect redirects, SSL age, and lookalike domain patterns safely.",
        stack: ["TypeScript", "Next.js", "URL API"],
        cmd: "$ elite init link-check --strict=true",
        output: "✓ Domain risk score computed in 42ms",
      },
      {
        title: "Wi-Fi Security Audit Lab",
        time: "1 Day",
        level: "Mid–Adv",
        summary:
          "Practice packet capture analysis on your own local router and write a hardening checklist.",
        stack: ["Wireshark", "Python", "Scapy", "Markdown"],
        cmd: "$ elite init net-lab --interface=local",
        output: "✓ Capturing local test packets safely",
      },
    ],
  },
];

export default function CTA() {
  const [activeTrackId, setActiveTrackId] = useState<TrackId>("iot");
  const [ideaIndex, setIdeaIndex] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  const track = TRACKS.find((t) => t.id === activeTrackId) || TRACKS[0];
  const challenge = track.challenges[ideaIndex % track.challenges.length];
  const ActiveIcon = track.icon;

  const handleSelectTrack = (id: TrackId) => {
    setActiveTrackId(id);
    setIdeaIndex(0);
    setCopied(false);
  };

  const handleShuffle = () => {
    setIdeaIndex((prev) => (prev + 1) % track.challenges.length);
    setCopied(false);
  };

  const handleCopyBrief = async () => {
    const brief = [
      `🚀 Elite Club Weekend Build — ${track.label}`,
      `Project: ${challenge.title}`,
      `Time: ${challenge.time} | Level: ${challenge.level}`,
      `Goal: ${challenge.summary}`,
      `Stack: ${challenge.stack.join(", ")}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(brief);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <section
      className="relative py-20 sm:py-24 text-[#F4F7FC] border-t-4 border-[#091529] overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #091529 0%, #1246B5 58%, #0E7C94 100%)",
      }}
    >
      {/* Subtle geometric accents */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
        className="pointer-events-none hidden sm:block absolute -top-24 -right-24 w-64 h-64 rounded-[36px] bg-[#F2A900] border-4 border-[#091529] opacity-85"
      />
      <motion.div
        animate={{ y: [0, -14, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none hidden sm:block absolute -bottom-20 -left-16 w-52 h-52 rounded-full bg-[#0EA5E9] opacity-25 border-4 border-[#091529]/30"
      />

      <div className="relative z-10 site-container">
        {/* Heading */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#091529] text-[#F2A900] border-2 border-[#091529] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[4px_4px_0px_0px_rgba(9,21,41,0.45)]">
            <FaTerminal className="w-3 h-3" />
            Weekend Build Lab
          </span>
          <h2 className="font-display fluid-section-title uppercase text-[#F4F7FC] drop-shadow-[3px_3px_0px_#091529] mb-3">
            Pick Your Next <span className="text-[#F2A900]">Project</span>
          </h2>
          <p className="text-sm sm:text-base text-[#F4F7FC]/90 font-medium leading-relaxed">
            Tap a track, shuffle real weekend build ideas, copy the starter brief, and ship it with the club.
          </p>
        </div>

        {/* Interactive Track Switcher */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-7">
          {TRACKS.map((t) => {
            const Icon = t.icon;
            const active = t.id === activeTrackId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTrack(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full border-2 text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                  active
                    ? "bg-[#F2A900] text-[#091529] border-[#091529] shadow-[4px_4px_0px_0px_#091529]"
                    : "bg-[#091529]/60 text-[#F4F7FC] border-[#F4F7FC]/30 hover:bg-[#091529]"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Interactive Challenge + Mini Terminal Card */}
        <div className="max-w-5xl mx-auto bg-white text-[#091529] border-2 border-[#091529] rounded-3xl shadow-[8px_8px_0px_0px_#091529] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Challenge Details */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeTrackId}-${ideaIndex}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-white text-[11px] font-extrabold uppercase tracking-wider border border-[#091529]"
                      style={{ backgroundColor: track.accent }}
                    >
                      <ActiveIcon className="w-3 h-3" />
                      {track.label}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#E4ECFA] text-[#1246B5] text-[11px] font-bold">
                      {challenge.time}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#F2A900]/25 text-[#091529] text-[11px] font-bold">
                      {challenge.level}
                    </span>
                  </div>

                  <h3 className="font-display text-3xl sm:text-4xl uppercase text-[#091529] leading-none">
                    {challenge.title}
                  </h3>
                  <p className="text-sm text-[#43526B] font-medium leading-relaxed">
                    {challenge.summary}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {challenge.stack.map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-1 rounded-lg bg-[#F4F7FC] border border-[#091529]/25 text-[#091529] text-[11px] font-bold"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleShuffle}
                  className="crav-sticker-sm inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  <FaRandom className="w-3 h-3" />
                  Shuffle Idea ({(ideaIndex % track.challenges.length) + 1}/{track.challenges.length})
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyBrief()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F4F7FC] text-[#091529] border-2 border-[#091529] text-xs font-extrabold uppercase tracking-wider hover:bg-[#E4ECFA] cursor-pointer"
                >
                  {copied ? (
                    <>
                      <FaCheck className="w-3 h-3 text-[#0E7C94]" /> Brief Copied!
                    </>
                  ) : (
                    <>
                      <FaCopy className="w-3 h-3" /> Copy Starter Brief
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right: Live Mini Terminal Preview */}
            <div className="lg:col-span-5 bg-[#091529] text-[#F4F7FC] p-6 sm:p-7 flex flex-col justify-between gap-5 border-t-2 lg:border-t-0 lg:border-l-2 border-[#091529]">
              <div>
                <div className="flex items-center gap-1.5 mb-4">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F2A900]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-[11px] font-mono text-[#F4F7FC]/60">
                    elite-lab ~ zsh
                  </span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`term-${activeTrackId}-${ideaIndex}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="font-mono text-xs leading-relaxed space-y-2.5 break-words"
                  >
                    <p className="text-[#F2A900]">{challenge.cmd}</p>
                    <p className="text-emerald-300">{challenge.output}</p>
                    <p className="text-[#F4F7FC]/65">
                      stack: [{challenge.stack.map((s) => `"${s}"`).join(", ")}]
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 pt-3 border-t border-[#F4F7FC]/15">
                <Link
                  href="/events"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#F2A900] text-[#091529] font-extrabold text-xs uppercase tracking-wider hover:bg-[#ffbe24] transition-colors"
                >
                  Explore Events
                  <FaArrowRight className="w-3 h-3" />
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/team"
                    className="inline-flex items-center justify-center px-3 py-2 rounded-full bg-[#13274A] text-[#F4F7FC] border border-[#F4F7FC]/25 text-xs font-bold hover:bg-[#1246B5] transition-colors"
                  >
                    Meet Team
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center justify-center px-3 py-2 rounded-full bg-[#13274A] text-[#F4F7FC] border border-[#F4F7FC]/25 text-xs font-bold hover:bg-[#1246B5] transition-colors"
                  >
                    Contact Us
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
