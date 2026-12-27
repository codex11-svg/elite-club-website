"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaCalendarAlt,
  FaEnvelope,
  FaCopy,
  FaCheck,
  FaChalkboardTeacher,
  FaGraduationCap,
  FaAward,
  FaMicrochip,
  FaExpand,
  FaTimes,
  FaArrowLeft,
} from "react-icons/fa";
import { useSiteContent } from "@/lib/SiteContentContext";
import type { FacultyMember } from "@/types";

type DetailTab = "specialization" | "about" | "courses" | "awards";

function FacultyCard({
  member,
  index,
  onZoom,
}: {
  member: FacultyMember;
  index: number;
  onZoom: (member: FacultyMember) => void;
}) {
  const [activeTab, setActiveTab] = useState<DetailTab>("specialization");
  const [copied, setCopied] = useState(false);

  const specializationTags = (member.specialization || "")
    .replace(/\.$/, "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const tabs: Array<{ id: DetailTab; label: string; show: boolean }> = [
    { id: "specialization", label: "Specialization", show: true },
    { id: "about", label: "About", show: Boolean(member.bio?.trim()) },
    { id: "courses", label: "Courses", show: Boolean(member.coursesTaught?.trim()) },
    { id: "awards", label: "Awards", show: Boolean(member.awards?.trim()) },
  ];
  const visibleTabs = tabs.filter((t) => t.show);

  const accentBg = index % 2 === 0 ? "bg-[#F2A900] text-[#091529]" : "bg-[#0E7C94] text-white";
  const cardRotate = index % 2 === 0 ? "hover:-rotate-[0.4deg]" : "hover:rotate-[0.4deg]";

  const handleCopyEmail = () => {
    if (!member.email) return;
    navigator.clipboard?.writeText(member.email).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
      className={`group bg-white border-2 border-[#091529] rounded-[2rem] shadow-[8px_8px_0px_0px_#091529] overflow-hidden transition-transform duration-300 ${cardRotate}`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Portrait Column */}
        <div className="lg:col-span-4 bg-[#E4ECFA] border-b-2 lg:border-b-0 lg:border-r-2 border-[#091529] p-6 sm:p-8 flex flex-col items-center justify-center relative">
          <div className="relative w-52 h-60 sm:w-60 sm:h-68 rounded-3xl overflow-hidden border-2 border-[#091529] shadow-[6px_6px_0px_0px_#1246B5] bg-white">
            {member.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={member.image}
                alt={member.name}
                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#1246B5]/10 text-[#1246B5]">
                <FaChalkboardTeacher className="w-12 h-12 mb-2" />
                <span className="text-xs font-bold uppercase tracking-wider">Faculty Portrait</span>
              </div>
            )}
            {member.image && (
              <button
                type="button"
                onClick={() => onZoom(member)}
                aria-label={`Zoom portrait of ${member.name}`}
                className="absolute bottom-2.5 right-2.5 p-2 rounded-xl bg-[#091529]/85 text-[#F2A900] border border-[#F2A900]/40 hover:bg-[#1246B5] hover:text-white transition-colors cursor-pointer"
              >
                <FaExpand className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {member.joiningDate && (
            <div className="mt-5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border-2 border-[#091529] shadow-[3px_3px_0px_0px_#091529] text-xs font-extrabold text-[#091529]">
              <FaCalendarAlt className="w-3.5 h-3.5 text-[#1246B5]" />
              <span>Joined {member.joiningDate}</span>
            </div>
          )}
        </div>

        {/* Details Column */}
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-2 border-[#091529] text-[11px] font-extrabold uppercase tracking-wider ${accentBg}`}
              >
                <FaGraduationCap className="w-3.5 h-3.5" />
                {member.designation || "Faculty Mentor"}
              </span>
              {member.department && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F4F7FC] border border-[#091529]/25 text-[11px] font-bold text-[#43526B]">
                  {member.department}
                </span>
              )}
            </div>

            <h2 className="font-display text-4xl sm:text-5xl uppercase leading-[0.95] text-[#091529] tracking-wide">
              {member.name}
            </h2>

            {member.email && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${member.email}`}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F4F7FC] border-2 border-[#091529]/20 hover:border-[#1246B5] text-xs font-bold text-[#091529] transition-colors"
                >
                  <FaEnvelope className="w-3.5 h-3.5 text-[#1246B5]" />
                  {member.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border-2 border-[#091529]/20 hover:bg-[#F2A900] hover:border-[#091529] text-xs font-extrabold text-[#091529] transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <FaCheck className="w-3 h-3 text-[#0E7C94]" /> Copied
                    </>
                  ) : (
                    <>
                      <FaCopy className="w-3 h-3" /> Copy
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Interactive Tabs */}
          <div className="border-t-2 border-[#091529]/10 pt-4">
            <div className="flex flex-wrap gap-1.5 mb-4">
              {visibleTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider border-2 transition-colors cursor-pointer ${
                      isActive
                        ? "text-white border-[#091529]"
                        : "bg-[#F4F7FC] text-[#091529] border-[#091529]/15 hover:border-[#091529]"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`faculty-tab-${member.id}`}
                        className="absolute inset-0 bg-[#1246B5] rounded-full"
                        transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="min-h-[82px] bg-[#F4F7FC] border-2 border-[#091529]/15 rounded-2xl p-4"
              >
                {activeTab === "specialization" && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#1246B5]">
                      <FaMicrochip className="w-3.5 h-3.5" />
                      Core Expertise &amp; Domains
                    </div>
                    {specializationTags.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {specializationTags.map((tag) => (
                          <span
                            key={tag}
                            className="px-3 py-1 rounded-full bg-white border-2 border-[#091529] shadow-[2px_2px_0px_0px_#091529] text-xs font-bold text-[#091529]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[#43526B]">No specialization listed yet.</p>
                    )}
                  </div>
                )}

                {activeTab === "about" && (
                  <p className="text-sm text-[#091529]/85 leading-relaxed">{member.bio}</p>
                )}

                {activeTab === "courses" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#1246B5]">
                      <FaChalkboardTeacher className="w-3.5 h-3.5" />
                      Courses Taught
                    </div>
                    <p className="text-sm text-[#091529]/85 leading-relaxed whitespace-pre-line">
                      {member.coursesTaught}
                    </p>
                  </div>
                )}

                {activeTab === "awards" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#0E7C94]">
                      <FaAward className="w-3.5 h-3.5" />
                      Recognition &amp; Awards
                    </div>
                    <p className="text-sm text-[#091529]/85 leading-relaxed whitespace-pre-line">
                      {member.awards}
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export default function FacultyPage() {
  const { faculty, sitePages } = useSiteContent();
  const [zoomed, setZoomed] = useState<FacultyMember | null>(null);

  const visibleFaculty = (faculty || []).filter((f) => f.isVisible !== false);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  if (sitePages.showFaculty === false) {
    return (
      <main className="min-h-[100dvh] crav-grain bg-[#F4F7FC] pt-32 pb-20 px-4">
        <div className="max-w-xl mx-auto bg-white border-2 border-[#091529] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-8 text-center">
          <h1 className="font-display text-4xl uppercase text-[#091529]">Faculty Section Hidden</h1>
          <p className="text-sm text-[#43526B] mt-2">
            This page is currently turned off in Site Pages settings.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase tracking-wider border-2 border-[#091529]"
          >
            <FaArrowLeft className="w-3 h-3" /> Back Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[100dvh] crav-grain bg-[#F4F7FC] pt-28 sm:pt-32 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center space-y-4"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F2A900] text-[#091529] border-2 border-[#091529] shadow-[3px_3px_0px_0px_#091529] text-xs font-extrabold uppercase tracking-wider">
            <FaChalkboardTeacher className="w-3.5 h-3.5" />
            Dept. of ECS · AIKTC New Panvel
          </div>
          <h1 className="font-display text-6xl sm:text-7xl lg:text-8xl uppercase leading-[0.88] text-[#091529]">
            Faculty <span className="text-[#1246B5]">Mentors</span>
          </h1>
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-[#43526B] font-medium">
            Meet the professors guiding The Elite Club across embedded systems, machine learning,
            cybersecurity, networking, and student-led innovation.
          </p>
        </motion.section>

        {/* Cards */}
        {visibleFaculty.length === 0 ? (
          <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-12 text-center space-y-3">
            <FaChalkboardTeacher className="w-10 h-10 text-[#1246B5] mx-auto" />
            <h2 className="font-display text-3xl uppercase text-[#091529]">No Faculty Listed Yet</h2>
            <p className="text-sm text-[#43526B]">
              Club admins can add and manage faculty mentor profiles anytime from the Admin Panel.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {visibleFaculty.map((member, index) => (
              <FacultyCard key={member.id} member={member} index={index} onZoom={setZoomed} />
            ))}
          </div>
        )}
      </div>

      {/* Portrait Lightbox */}
      <AnimatePresence>
        {zoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomed(null)}
            className="fixed inset-0 z-50 bg-[#091529]/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-md w-full bg-white border-2 border-[#091529] rounded-3xl shadow-[8px_8px_0px_0px_#F2A900] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setZoomed(null)}
                aria-label="Close zoom"
                className="absolute top-3 right-3 z-10 p-2 rounded-full bg-[#091529] text-white hover:bg-[#1246B5] cursor-pointer"
              >
                <FaTimes className="w-4 h-4" />
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={zoomed.image}
                alt={zoomed.name}
                className="w-full max-h-[65dvh] object-cover object-top"
              />
              <div className="p-4 border-t-2 border-[#091529]">
                <h3 className="font-display text-2xl uppercase text-[#091529]">{zoomed.name}</h3>
                <p className="text-xs font-bold text-[#1246B5]">{zoomed.designation}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
