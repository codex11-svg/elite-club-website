"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { TeamMember } from "@/types";

interface TeamCardProps {
  member: TeamMember;
  index?: number;
  onImageClick?: (imageUrl: string, name: string) => void;
}

const genBadge: Record<number, { label: string; className: string }> = {
  0: {
    label: "GEN-0",
    className: "bg-[#F2A900] text-[#091529] border-[#091529]",
  },
  1: {
    label: "GEN-1",
    className: "bg-[#0E7C94] text-[#F4F7FC] border-[#091529]",
  },
  2: {
    label: "GEN-2",
    className: "bg-[#1246B5] text-[#F4F7FC] border-[#091529]",
  },
};

const avatarColors = [
  "bg-[#1246B5] text-[#F4F7FC]",
  "bg-[#091529] text-[#F2A900]",
  "bg-[#F2A900] text-[#091529]",
  "bg-[#0E7C94] text-[#F4F7FC]",
];

export default function TeamCard({ member, index = 0, onImageClick }: TeamCardProps) {
  const [failedImage, setFailedImage] = useState<string>();
  const hasValidImage = Boolean(member.image?.trim()) && member.image !== failedImage;

  const initials = member.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");

  const badge = genBadge[member.generation] || {
    label: `GEN-${member.generation}`,
    className: "bg-[#E4ECFA] text-[#091529] border-[#091529]",
  };

  const avatarColor = avatarColors[index % avatarColors.length];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.35, delay: (index % 4) * 0.05 }}
      className="crav-sticker rounded-2xl bg-[#F4F7FC] p-6 flex flex-col justify-between h-full"
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-4">
          <button type="button" disabled={!hasValidImage || !onImageClick}
            aria-label={hasValidImage && onImageClick ? `Enlarge portrait of ${member.name}` : hasValidImage ? member.name : `${initials} — ${member.name}`}
            onClick={() => hasValidImage && onImageClick?.(member.image, member.name)}
            className={`relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#091529] flex items-center justify-center shrink-0 shadow-[3px_3px_0px_0px_#091529] ${avatarColor} ${
              hasValidImage && onImageClick ? "cursor-pointer hover:scale-105 transition-transform" : ""
            }`}
          >
            {hasValidImage ? (
              <Image
                src={member.image}
                alt={member.name}
                fill
                className="object-cover"
                onError={() => setFailedImage(member.image)}
              />
            ) : (
              <span className="font-display text-2xl tracking-wide leading-none">
                {initials}
              </span>
            )}
          </button>

          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border-2 ${badge.className}`}
          >
            {badge.label}
          </span>
        </div>

        <h3 className="font-display text-2xl text-[#091529] leading-none tracking-wide">
          {member.name}
        </h3>
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#0E7C94] mt-1.5 mb-2.5">
          {member.role}
        </p>
        <p className="text-xs text-[#43526B] leading-relaxed line-clamp-3">
          {member.bio}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t-2 border-[#091529]/15 flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#43526B] truncate">
          {member.year}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#1246B5] shrink-0">
          ECS Dept.
        </span>
      </div>
    </motion.div>
  );
}
