"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  FaMicrochip,
  FaBrain,
  FaCode,
  FaShieldAlt,
  FaArrowRight,
  FaTerminal,
  FaClock,
} from "react-icons/fa";

const starterBuilds = [
  {
    id: "iot",
    tab: "IoT Node",
    title: "Smart Campus Climate Node",
    domain: "Embedded & IoT",
    level: "Beginner",
    time: "1 Weekend",
    icon: FaMicrochip,
    accent: "#1246B5",
    summary:
      "Wire a DHT22 sensor to an ESP32, stream live room temperature & humidity over MQTT, and plot it on a web dashboard.",
    parts: ["ESP32 Board", "DHT22 Sensor", "MQTT Broker", "Next.js Chart"],
    logs: [
      "$ boot esp32 --board aiktc-lab-04",
      "[OK] Wi-Fi connected (ECS-LAB-NET)",
      "[OK] DHT22 reading: 26.4°C · 58% RH",
      "[TX] Published packet -> /campus/room302",
      "✓ Live telemetry online.",
    ],
  },
  {
    id: "ai",
    tab: "AI Vision",
    title: "Smart Lab Attendance Cam",
    domain: "AI / ML",
    level: "Intermediate",
    time: "2 Days",
    icon: FaBrain,
    accent: "#0E7C94",
    summary:
      "Use Python and OpenCV to detect faces in a lab demo feed and log verified student check-ins automatically.",
    parts: ["Python 3", "OpenCV", "TensorFlow", "CSV Logger"],
    logs: [
      "$ python attendance_cam.py --cam 0",
      "[OK] Loaded face detection weights",
      "[SCAN] Frame #142 · 2 students detected",
      "[LOG] Check-in recorded -> lab_log.csv",
      "✓ Ready for live demo.",
    ],
  },
  {
    id: "web",
    tab: "Web App",
    title: "Club Event Check-In Portal",
    domain: "Full-Stack",
    level: "Beginner",
    time: "1 Weekend",
    icon: FaCode,
    accent: "#F2A900",
    summary:
      "Ship a fast mobile-friendly RSVP and QR check-in page for department workshops, seminars, and hackathons.",
    parts: ["React / Next.js", "TypeScript", "Tailwind CSS", "QR Codes"],
    logs: [
      "$ npm run build --target=production",
      "[OK] Compiled 6 routes cleanly",
      "[RSVP] New pass issued -> EC-26-4821",
      "[CHECK-IN] Seat confirmed · Auditorium",
      "✓ Deployed to campus link.",
    ],
  },
  {
    id: "cyber",
    tab: "Net Radar",
    title: "Wi-Fi Packet Radar Lab",
    domain: "Cyber Security",
    level: "Intermediate",
    time: "1 Evening",
    icon: FaShieldAlt,
    accent: "#091529",
    summary:
      "Inspect local HTTP/DNS traffic safely inside an isolated lab environment and spot common phishing patterns.",
    parts: ["Linux", "Wireshark", "Python", "Sandbox Lab"],
    logs: [
      "$ sudo tshark -i eth0 -c 10",
      "[CAP] Inspecting isolated lab subnet",
      "[INFO] DNS query -> workshop.local",
      "[SAFE] 0 suspicious payloads found",
      "✓ Lab report exported.",
    ],
  },
];

export default function Stats() {
  const [activeId, setActiveId] = useState(starterBuilds[0].id);
  const current = starterBuilds.find((b) => b.id === activeId) || starterBuilds[0];
  const Icon = current.icon;

  return (
    <section className="py-16 sm:py-22 bg-[#E4ECFA] border-b-2 border-[#091529]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-[11px] font-extrabold uppercase tracking-wider mb-3 shadow-[3px_3px_0_0_#091529]">
              Interactive Preview
            </span>
            <h2 className="font-display text-5xl sm:text-6xl leading-[0.9] text-[#091529] uppercase">
              PICK YOUR FIRST <span className="text-[#1246B5]">ECS BUILD</span>
            </h2>
          </div>

          {/* Interactive Track Tabs */}
          <div className="flex flex-wrap gap-2.5">
            {starterBuilds.map((build) => {
              const BuildIcon = build.icon;
              const isActive = build.id === activeId;
              return (
                <button
                  key={build.id}
                  type="button"
                  onClick={() => setActiveId(build.id)}
                  style={{
                    backgroundColor: isActive ? "#1246B5" : "#FFFFFF",
                    color: isActive ? "#F4F7FC" : "#091529",
                  }}
                  className={`crav-sticker-sm inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                    isActive ? "-translate-y-0.5" : ""
                  }`}
                >
                  <BuildIcon className="w-3.5 h-3.5 shrink-0" />
                  {build.tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Lab Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch"
          >
            {/* Left: Build Details */}
            <div className="w-full min-w-0 crav-sticker rounded-3xl bg-[#FFFFFF] p-7 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <div
                      style={{
                        backgroundColor: current.accent,
                        color: current.accent === "#F2A900" ? "#091529" : "#F4F7FC",
                      }}
                      className="w-12 h-12 rounded-2xl border-2 border-[#091529] flex items-center justify-center shrink-0 shadow-[3px_3px_0_0_#091529]"
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#1246B5]">
                      {current.domain}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4F7FC] border-2 border-[#091529] text-[11px] font-extrabold text-[#091529]">
                    <FaClock className="w-3 h-3 text-[#1246B5]" />
                    {current.level} · {current.time}
                  </span>
                </div>

                <h3 className="font-display text-4xl sm:text-5xl text-[#091529] uppercase leading-none mb-3">
                  {current.title}
                </h3>
                <p className="text-sm sm:text-base text-[#43526B] font-medium leading-relaxed mb-6">
                  {current.summary}
                </p>

                <div className="flex flex-wrap gap-2 mb-7">
                  {current.parts.map((part) => (
                    <span
                      key={part}
                      className="px-3 py-1.5 rounded-full bg-[#E4ECFA] border-2 border-[#091529] text-[11px] font-extrabold text-[#091529]"
                    >
                      {part}
                    </span>
                  ))}
                </div>
              </div>

              <Link
                href="/join"
                className="crav-sticker-sm inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase tracking-wider w-fit"
              >
                Build This With Us
                <FaArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Right: Live Simulated Console */}
            <div className="w-full min-w-0 crav-sticker rounded-3xl bg-[#091529] text-[#F4F7FC] p-6 sm:p-7 flex flex-col justify-between font-mono">
              <div>
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#F4F7FC]/15">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#F2A900]" />
                    <span className="w-3 h-3 rounded-full bg-[#0E7C94]" />
                    <span className="w-3 h-3 rounded-full bg-[#2E6FF2]" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F4F7FC]/65">
                    <FaTerminal className="w-3 h-3 text-[#F2A900]" />
                    ecs-lab-sim
                  </span>
                </div>

                <div className="space-y-3 text-xs sm:text-sm">
                  {current.logs.map((line, i) => (
                    <motion.div
                      key={`${current.id}-log-${i}`}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.12, duration: 0.25 }}
                      className={`leading-relaxed break-words ${
                        i === 0
                          ? "text-[#F2A900] font-bold"
                          : i === current.logs.length - 1
                          ? "text-[#2E6FF2] font-bold"
                          : "text-[#F4F7FC]/85"
                      }`}
                    >
                      {line}
                    </motion.div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#F4F7FC]/15 flex items-center justify-between text-[11px] text-[#F4F7FC]/60">
                <span>Click another tab to switch simulation</span>
                <span className="text-[#F2A900] font-bold">READY</span>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
