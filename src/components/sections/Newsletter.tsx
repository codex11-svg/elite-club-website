"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FaInstagram, FaShareAlt, FaWhatsapp, FaCheck } from "react-icons/fa";

const IG_URL = "https://www.instagram.com/eliteclub_aiktc/";

const reactions = [
  { id: "fire", emoji: "🔥", label: "Fire" },
  { id: "hyped", emoji: "⚡", label: "Hyped" },
  { id: "joining", emoji: "🚀", label: "Joining" },
  { id: "ecs", emoji: "💻", label: "ECS Pride" },
];

export default function Newsletter() {
  const [shared, setShared] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({
    fire: 0,
    hyped: 0,
    joining: 0,
    ecs: 0,
  });
  const [lastPopped, setLastPopped] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("elite_club_reactions");
      if (saved) setCounts(JSON.parse(saved));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleReact = (id: string) => {
    setCounts((prev) => {
      const next = { ...prev, [id]: (prev[id] || 0) + 1 };
      try {
        localStorage.setItem("elite_club_reactions", JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    setLastPopped(id);
    setTimeout(() => setLastPopped(null), 260);
  };

  const handleShare = async () => {
    const shareData = {
      title: "The Elite Club · AIKTC ECS",
      text: "Check out The Elite Club (AIKTC ECS Dept.) — roll your ECS Vibe, pick your first build & claim your custom 3D Builder Pass!",
      url: typeof window !== "undefined" ? window.location.origin : "",
    };

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData);
        setShared(true);
        setTimeout(() => setShared(false), 2500);
        return;
      } catch {
        // User cancelled or share failed; fall through to copy
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`.trim());
      setShared(true);
      setTimeout(() => setShared(false), 2500);
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    "Yo check out The Elite Club (AIKTC ECS Dept.) — roll your ECS Vibe, make your custom 3D Builder Pass & tag @eliteclub_aiktc!"
  )}`;

  return (
    <section className="py-16 bg-[#F4F7FC] crav-grain">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="crav-sticker rounded-3xl bg-[#F2A900] p-8 sm:p-11 text-center"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-[#091529] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider mb-4">
            Send It To The Group Chat
          </span>
          <h2 className="font-display text-5xl sm:text-6xl text-[#091529] uppercase leading-[0.92] mb-3">
            DON&apos;T GATEKEEP <span className="text-[#1246B5]">THIS</span>
          </h2>
          <p className="text-sm sm:text-base text-[#091529]/85 font-semibold max-w-lg mx-auto mb-6">
            Tap your reaction, follow <span className="font-extrabold">@eliteclub_aiktc</span>, or
            send this straight to your ECS squad.
          </p>

          {/* Interactive Reaction Tap Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-7">
            {reactions.map((r) => (
              <motion.button
                key={r.id}
                type="button"
                onClick={() => handleReact(r.id)}
                animate={{ scale: lastPopped === r.id ? 1.18 : 1 }}
                transition={{ type: "spring", stiffness: 450, damping: 16 }}
                className="crav-sticker-sm inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFFFFF] text-[#091529] text-xs font-extrabold cursor-pointer select-none"
              >
                <span className="text-base leading-none">{r.emoji}</span>
                <span>{r.label}</span>
                {counts[r.id] > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#1246B5] text-[#F4F7FC] text-[10px] font-black">
                    {counts[r.id]}
                  </span>
                )}
              </motion.button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <a
              href={IG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="crav-sticker-sm inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#091529] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider w-full sm:w-auto"
            >
              <FaInstagram className="w-4 h-4 text-[#F2A900]" />
              Follow @eliteclub_aiktc
            </a>

            <button
              type="button"
              onClick={handleShare}
              className="crav-sticker-sm inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider cursor-pointer w-full sm:w-auto"
            >
              {shared ? (
                <>
                  <FaCheck className="w-3.5 h-3.5 text-[#F2A900]" />
                  Copied! Send It
                </>
              ) : (
                <>
                  <FaShareAlt className="w-3.5 h-3.5" />
                  Share With Friends
                </>
              )}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="crav-sticker-sm inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#FFFFFF] text-[#091529] text-xs font-extrabold uppercase tracking-wider w-full sm:w-auto"
            >
              <FaWhatsapp className="w-4 h-4 text-[#0E7C94]" />
              Drop on WhatsApp
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
