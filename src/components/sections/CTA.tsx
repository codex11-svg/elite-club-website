"use client";

import Link from "next/link";
import {
  FaArrowRight,
  FaCalendarAlt,
  FaUsers,
  FaEnvelope,
  FaCheckCircle,
  FaCompass,
  FaWrench,
  FaTrophy,
  FaHandsHelping,
} from "react-icons/fa";

const JOURNEY_STEPS = [
  {
    step: "01",
    title: "Show Up & Learn",
    detail:
      "Attend beginner-friendly hands-on labs in IoT, AI/ML, full-stack web, and cyber security—no prior experience required.",
    icon: FaCompass,
    accent: "#1246B5",
  },
  {
    step: "02",
    title: "Pair With Leads",
    detail:
      "Work alongside Gen-2 seniors and faculty mentors from the Dept. of ECS who review your circuits, code, and architecture.",
    icon: FaHandsHelping,
    accent: "#0E7C94",
  },
  {
    step: "03",
    title: "Build For Real",
    detail:
      "Turn classroom concepts into working hardware prototypes, deployed web apps, and campus-ready tools in small squads.",
    icon: FaWrench,
    accent: "#4F46E5",
  },
  {
    step: "04",
    title: "Demo & Stand Out",
    detail:
      "Showcase at campus expos and hackathons, earn verified certificates, and build a portfolio that recruiters actually click.",
    icon: FaTrophy,
    accent: "#091529",
  },
];

const CLUB_HIGHLIGHTS = [
  "Weekly hands-on workshops inside AIKTC labs",
  "Hardware kits, ESP32 boards & mentor guidance",
  "Open to all years — FE to BE students welcome",
  "Hackathon prep, peer code reviews & certificates",
];

export default function CTA() {
  return (
    <section
      className="relative py-20 sm:py-24 text-[#F4F7FC] border-t-4 border-[#091529] overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #091529 0%, #1246B5 60%, #0E7C94 100%)",
      }}
    >
      <div className="relative z-10 site-container">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center mb-12">
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#091529] text-[#F2A900] border-2 border-[#091529] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[4px_4px_0px_0px_rgba(9,21,41,0.45)]">
            How The Club Works
          </span>
          <h2 className="font-display fluid-section-title uppercase text-[#F4F7FC] drop-shadow-[3px_3px_0px_#091529] mb-3">
            Your Path Inside <span className="text-[#F2A900]">Elite Club</span>
          </h2>
          <p className="text-sm sm:text-base text-[#F4F7FC]/90 font-medium leading-relaxed">
            A clear, practical roadmap from your very first workshop at AIKTC to shipping projects you&apos;re proud to put on your resume.
          </p>
        </div>

        {/* 4-Step Informative Roadmap */}
        <div className="responsive-grid mb-10">
          {JOURNEY_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white text-[#091529] border-2 border-[#091529] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-6 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-11 h-11 rounded-2xl border-2 border-[#091529] shadow-[3px_3px_0px_0px_#091529] flex items-center justify-center text-[#F4F7FC]"
                    style={{ backgroundColor: item.accent }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="font-display text-3xl text-[#1246B5]/35 leading-none">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl uppercase text-[#091529] leading-none pt-1">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#43526B] font-medium leading-relaxed">
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>

        {/* What Members Get + Direct Navigation Bar */}
        <div className="bg-[#091529] text-[#F4F7FC] border-2 border-[#F2A900] rounded-3xl shadow-[6px_6px_0px_0px_rgba(9,21,41,0.55)] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <h3 className="font-display text-2xl sm:text-3xl uppercase text-[#F2A900] leading-none">
              What Every Member Gets
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-[#F4F7FC]/90">
              {CLUB_HIGHLIGHTS.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <FaCheckCircle className="w-4 h-4 text-[#F2A900] shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 lg:min-w-[210px]">
            <Link
              href="/events"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#F2A900] text-[#091529] font-extrabold text-xs uppercase tracking-wider hover:bg-[#ffbe24] transition-colors"
            >
              <FaCalendarAlt className="w-3.5 h-3.5" />
              Upcoming Events
              <FaArrowRight className="w-3 h-3" />
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/team"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-[#13274A] text-[#F4F7FC] border border-[#F4F7FC]/25 text-xs font-bold hover:bg-[#1246B5] transition-colors"
              >
                <FaUsers className="w-3 h-3" />
                Team
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-[#13274A] text-[#F4F7FC] border border-[#F4F7FC]/25 text-xs font-bold hover:bg-[#1246B5] transition-colors"
              >
                <FaEnvelope className="w-3 h-3" />
                Contact
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
