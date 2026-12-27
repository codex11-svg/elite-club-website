"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaSearch, FaCrown, FaStar, FaUsers, FaTimes } from "react-icons/fa";
import Image from "next/image";
import TeamCard from "@/components/cards/TeamCard";
import { teamMembers } from "@/lib/data";
import { useMediaAssignments } from "@/lib/useMediaAssignments";

const generations = [
  {
    id: 2,
    label: "Gen-2",
    subtitle: "Current · 2026",
    icon: FaUsers,
    description: "The active student engineering team leading workshops, labs, and campus projects.",
    activeBg: "bg-[#1246B5] text-[#F4F7FC]",
    iconBg: "bg-[#091529] text-[#F4F7FC]",
  },
  {
    id: 1,
    label: "Gen-1",
    subtitle: "Expansion · 2025–26",
    icon: FaStar,
    description: "Scaled domain tracks across AI/ML, Cyber Security, IoT & Cloud Computing.",
    activeBg: "bg-[#0E7C94] text-[#F4F7FC]",
    iconBg: "bg-[#091529] text-[#F4F7FC]",
  },
  {
    id: 0,
    label: "Gen-0",
    subtitle: "Founders · 2024–25",
    icon: FaCrown,
    description: "The inaugural batch that launched The Elite Club under Dept. of ECS at AIKTC.",
    activeBg: "bg-[#F2A900] text-[#091529]",
    iconBg: "bg-[#091529] text-[#F4F7FC]",
  },
];

export default function TeamPage() {
  const [activeGen, setActiveGen] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem("selectedGen");
      if (saved) {
        sessionStorage.removeItem("selectedGen");
        return parseInt(saved, 10);
      }
    }
    return 2;
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);

  const handleImageClick = (imageUrl: string, name: string) => {
    setPreviewImage({ url: imageUrl, name });
    document.body.style.overflow = "hidden";
  };

  const closePreview = () => {
    setPreviewImage(null);
    document.body.style.overflow = "auto";
  };

  const assignments = useMediaAssignments();
  const filteredMembers = teamMembers
    .filter((member) => {
      const genMatch = member.generation === activeGen;
      const searchMatch =
        searchQuery === "" ||
        member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.role.toLowerCase().includes(searchQuery.toLowerCase());
      return genMatch && searchMatch;
    })
    .map((member) => ({
      ...member,
      image: assignments.team[String(member.id)] || member.image,
    }));

  const leads = filteredMembers.filter((m) => m.isLead);
  const members = filteredMembers.filter((m) => !m.isLead);
  const currentGen = generations.find((g) => g.id === activeGen)!;

  return (
    <div className="pt-28 pb-20 bg-[#F4F7FC] crav-grain min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-12"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[3px_3px_0px_0px_#091529]">
            AIKTC · Dept. of ECS
          </span>
          <h1 className="font-display text-6xl sm:text-7xl md:text-8xl text-[#091529] uppercase leading-[0.9] mb-4">
            OUR ELITE <span className="text-[#1246B5]">TEAM</span>
          </h1>
          <p className="text-[#43526B] max-w-2xl mx-auto text-sm sm:text-base font-medium">
            Meet every generation that built The Elite Club — from Gen-0 founders (2024–25)
            and Gen-1 domain leads (2025–26) to our active Gen-2 core team.
          </p>
        </motion.div>

        <div className="mb-10">
          <div className="flex flex-wrap items-center justify-center gap-4 mb-6">
            {generations.map((gen) => {
              const Icon = gen.icon;
              const isActive = activeGen === gen.id;
              return (
                <button
                  key={gen.id}
                  onClick={() => setActiveGen(gen.id)}
                  className={`crav-sticker-sm flex items-center gap-3 px-6 py-3.5 rounded-2xl min-w-[200px] cursor-pointer ${
                    isActive ? gen.activeBg : "bg-[#FFFFFF] text-[#091529]"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl border-2 border-[#091529] flex items-center justify-center ${
                      isActive ? gen.iconBg : "bg-[#E4ECFA] text-[#091529]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="font-display text-2xl leading-none uppercase">
                      {gen.label}
                    </div>
                    <div
                      className={`text-[11px] font-bold mt-0.5 ${
                        isActive ? "opacity-90" : "text-[#43526B]"
                      }`}
                    >
                      {gen.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.p
              key={activeGen}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="text-center text-[#43526B] text-sm font-medium mb-8"
            >
              {currentGen.description}
            </motion.p>
          </AnimatePresence>

          <div className="relative max-w-md mx-auto">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#091529]" />
            <input
              type="text"
              placeholder={`Search ${currentGen.label} members...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-full bg-[#FFFFFF] border-2 border-[#091529] text-[#091529] placeholder-[#43526B] shadow-[4px_4px_0px_0px_#091529] focus:outline-none focus:ring-2 focus:ring-[#1246B5] text-sm font-medium"
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeGen}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
          >
            {leads.length > 0 && (
              <div className="mb-14">
                <h2 className="font-display text-4xl text-[#091529] uppercase mb-1 flex items-center gap-2.5">
                  <FaCrown className="w-6 h-6 text-[#1246B5]" />
                  Leadership
                </h2>
                <p className="text-[#43526B] text-sm font-medium mb-6">
                  Core leads of {currentGen.label}
                </p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {leads.map((member, index) => (
                    <TeamCard
                      key={member.id}
                      member={member}
                      index={index}
                      onImageClick={handleImageClick}
                    />
                  ))}
                </div>
              </div>
            )}

            {members.length > 0 && (
              <div>
                <h2 className="font-display text-4xl text-[#091529] uppercase mb-1 flex items-center gap-2.5">
                  <FaUsers className="w-6 h-6 text-[#0E7C94]" />
                  Members
                </h2>
                <p className="text-[#43526B] text-sm font-medium mb-6">
                  Domain leads and core members of {currentGen.label}
                </p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {members.map((member, index) => (
                    <TeamCard
                      key={member.id}
                      member={member}
                      index={index}
                      onImageClick={handleImageClick}
                    />
                  ))}
                </div>
              </div>
            )}

            {filteredMembers.length === 0 && (
              <div className="text-center py-20 text-[#43526B] font-bold">
                No members found in {currentGen.label} matching your search.
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {previewImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-[#091529]/80 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
            onClick={closePreview}
          >
            <button
              onClick={closePreview}
              className="crav-sticker-sm absolute top-6 right-6 w-11 h-11 rounded-full bg-[#F2A900] flex items-center justify-center text-[#091529] z-10 cursor-pointer"
              aria-label="Close image modal"
            >
              <FaTimes className="w-4 h-4" />
            </button>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="crav-sticker relative max-w-lg max-h-[85vh] overflow-hidden rounded-2xl bg-[#F4F7FC] p-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative w-[300px] h-[300px] sm:w-[420px] sm:h-[420px] rounded-xl overflow-hidden border-2 border-[#091529]">
                <Image
                  src={previewImage.url}
                  alt={previewImage.name}
                  fill
                  className="object-cover"
                />
              </div>
              <p className="font-display text-center text-[#091529] py-3 text-3xl uppercase leading-none">
                {previewImage.name}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
