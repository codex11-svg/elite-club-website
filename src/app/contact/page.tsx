"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  FaEnvelope,
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaInstagram,
  FaCopy,
  FaCheck,
  FaExternalLinkAlt,
} from "react-icons/fa";
import { useSiteContent } from "@/lib/SiteContentContext";

export default function ContactPage() {
  const { siteInfo } = useSiteContent();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const cleanPhoneHref = `tel:${siteInfo.phone.replace(/[^\d+]/g, "")}`;

  const contactInfo = [
    {
      id: "email",
      icon: FaEnvelope,
      label: "Official Campus Email",
      value: siteInfo.email,
      href: `mailto:${siteInfo.email}`,
      cardBg: "bg-[#1246B5] text-[#F4F7FC]",
      iconBg: "bg-[#F2A900] text-[#091529]",
      copyable: true,
    },
    {
      id: "phone",
      icon: FaPhoneAlt,
      label: "Campus Phone",
      value: siteInfo.phone,
      href: cleanPhoneHref,
      cardBg: "bg-[#08667a] text-[#F4F7FC]",
      iconBg: "bg-[#FFFFFF] text-[#091529]",
      copyable: true,
    },
    {
      id: "location",
      icon: FaMapMarkerAlt,
      label: "AIKTC SOET Campus",
      value: siteInfo.address,
      href: "https://soet.aiktc.ac.in",
      cardBg: "bg-[#FFFFFF] text-[#091529]",
      iconBg: "bg-[#1246B5] text-[#F4F7FC]",
      copyable: false,
    },
  ];

  const handleCopy = async (id: string, value: string) => {
    try { await navigator.clipboard.writeText(value); }
    catch { window.prompt("Copy this contact detail", value); return; }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="pt-28 pb-20 bg-[#F4F7FC] crav-grain min-h-[100dvh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-14"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[3px_3px_0px_0px_#091529]">
            Official AIKTC SOET Contact
          </span>
          <h1 className="font-display text-6xl sm:text-7xl md:text-8xl text-[#091529] uppercase leading-[0.9] mb-4">
            GET IN <span className="text-[#1246B5]">TOUCH</span>
          </h1>
          <p className="text-[#43526B] max-w-xl mx-auto text-sm sm:text-base font-medium">
            Reach out to The Elite Club or AIKTC School of Engineering &amp; Technology for
            events, collaborations, and workshops.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 mb-14">
          {contactInfo.map((info, idx) => (
            <motion.div
              key={info.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.06 }}
              className={`crav-sticker rounded-3xl p-7 flex flex-col justify-between ${info.cardBg}`}
            >
              <div>
                <div
                  className={`w-13 h-13 rounded-2xl border-2 border-[#091529] flex items-center justify-center mb-5 shadow-[3px_3px_0px_0px_#091529] ${info.iconBg}`}
                >
                  <info.icon className="w-5 h-5" />
                </div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider mb-2">
                  {info.label}
                </p>
                <p className="text-sm font-bold leading-relaxed break-words">
                  {info.value}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-current/20 flex items-center gap-2">
                <a
                  href={info.href}
                  aria-label={`Open ${info.label}`}
                  target={info.href.startsWith("http") ? "_blank" : undefined}
                  rel={info.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider underline underline-offset-4"
                >
                  Open
                  <FaExternalLinkAlt className="w-2.5 h-2.5" />
                </a>
                {info.copyable && (
                  <button
                    aria-live="polite" aria-label={`${copiedId === info.id ? "Copied" : "Copy"} ${info.label}`}
                    onClick={() => handleCopy(info.id, info.value)}
                    className="ml-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#091529] text-[#F2A900] text-[11px] font-bold cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    {copiedId === info.id ? (
                      <>
                        <FaCheck className="w-3 h-3" />
                        Copied
                      </>
                    ) : (
                      <>
                        <FaCopy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        <div className="crav-sticker rounded-3xl bg-[#E4ECFA] p-8 sm:p-10 text-center">
          <h2 className="font-display text-4xl sm:text-5xl text-[#091529] uppercase leading-none mb-2">
            FOLLOW <span className="text-[#1246B5]">THE CLUB</span>
          </h2>
          <p className="text-sm text-[#43526B] font-medium mb-7">
            Stay updated on upcoming sessions, reels, and campus announcements.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href={siteInfo.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="crav-sticker-sm inline-flex items-center gap-3 px-6 py-3 rounded-full bg-[#FFFFFF] text-[#091529] font-extrabold text-sm hover:bg-[#1246B5] hover:text-[#F4F7FC] transition-colors"
            >
              <FaInstagram className="w-4 h-4" />
              <span>{siteInfo.instagramHandle || "Instagram"}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
