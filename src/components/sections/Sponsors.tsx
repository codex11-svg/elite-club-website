"use client";

import { motion } from "framer-motion";
import { FaExternalLinkAlt } from "react-icons/fa";
import { useSiteContent } from "@/lib/SiteContentContext";

const tierStyles: Record<string, string> = {
  "Placement Partner": "bg-[#091529] text-[#F2A900]",
  Recruiter: "bg-[#F2A900] text-[#091529]",
  "Training Partner": "bg-[#0E7C94] text-[#F4F7FC]",
};

export default function Sponsors() {
  const { sponsors } = useSiteContent();

  return (
    <section className="py-16 bg-[#E4ECFA] border-b-4 border-[#091529]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <span className="inline-block px-4 py-1 rounded-full bg-[#FFFFFF] border-2 border-[#091529] text-[#091529] text-xs font-extrabold uppercase tracking-wider mb-3 shadow-[3px_3px_0px_0px_#091529]">
            AIKTC SOET · Key Placement Partners
          </span>
          <h2 className="font-display text-4xl sm:text-5xl md:text-6xl text-[#091529] uppercase leading-[0.95]">
            INDUSTRY <span className="text-[#1246B5]">PARTNERS</span>
          </h2>
          <p className="text-sm text-[#43526B] font-medium max-w-xl mx-auto mt-3">
            Official placement partners and recruiters listed on{" "}
            <a
              href="https://soet.aiktc.ac.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#1246B5] underline underline-offset-2 hover:text-[#0B2F80]"
            >
              soet.aiktc.ac.in
              <FaExternalLinkAlt className="w-2.5 h-2.5" />
            </a>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {sponsors.map((sponsor, idx) => (
            <motion.div
              key={sponsor.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: (idx % 4) * 0.05 }}
              className="crav-sticker-sm rounded-2xl bg-[#FFFFFF] p-5 flex flex-col items-center justify-center text-center gap-2.5"
            >
              <span className="font-display text-2xl sm:text-3xl text-[#091529] uppercase leading-none">
                {sponsor.name}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border border-[#091529] ${
                  tierStyles[sponsor.tier] || "bg-[#E4ECFA] text-[#091529]"
                }`}
              >
                {sponsor.tier}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
