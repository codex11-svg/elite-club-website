"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import Link from "next/link";
import { FaArrowRight, FaBolt, FaUsers, FaMicrochip } from "react-icons/fa";

const marqueeItems = [
  "BUILT BOLD",
  "CODE FRESH",
  "EST. 2024 AIKTC",
  "DEPT. OF ECS",
  "EMBEDDED & IOT",
  "AI / MACHINE LEARNING",
  "GEN-0 · GEN-1 · GEN-2",
  "HACKATHONS & WORKSHOPS",
];

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const yTitle = useTransform(scrollYProgress, [0, 1], [0, 65]);
  const yStickerLeft = useTransform(scrollYProgress, [0, 1], [0, -45]);
  const yStickerRight = useTransform(scrollYProgress, [0, 1], [0, 35]);

  return (
    <section
      ref={ref}
      className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden pt-24 lg:pt-28 bg-[#F4F7FC] crav-grain"
    >
      {/* Subtle Blue-Spectrum Aurora Orbs */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#1246B5]/12 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute top-1/4 -left-24 w-[340px] h-[340px] rounded-full bg-[#0EA5E9]/14 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute bottom-24 left-1/3 w-[220px] h-[220px] rounded-full bg-[#F2A900]/15 blur-3xl animate-pulse-glow" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex-1 flex flex-col justify-center py-8 lg:py-12">
        {/* Eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="flex flex-wrap items-center justify-center gap-3 mb-6"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border-2 border-[#091529] shadow-[3px_3px_0_0_#091529] text-xs font-bold uppercase tracking-widest text-[#091529]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0EA5E9] animate-pulse" />
            Est. 2024 — AIKTC, New Panvel
          </span>
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#F2A900] border-2 border-[#091529] shadow-[3px_3px_0_0_#091529] text-xs font-bold uppercase tracking-wider text-[#091529]">
            <FaBolt className="w-3 h-3 text-[#1246B5]" />
            Dept. of ECS
          </span>
        </motion.div>

        {/* Monumental stacked display headline */}
        <motion.div style={{ y: yTitle }} className="text-center relative select-none">
          <motion.h1
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[17vw] sm:text-[14vw] lg:text-[11rem] leading-[0.82] uppercase tracking-tight"
          >
            <span className="block text-[#091529]">THE CLUB</span>
            <span className="block relative">
              <span className="text-[#1246B5]">BUILT BOLD</span>
              <motion.span
                style={{ y: yStickerRight }}
                animate={{ rotate: [-6, -2, -6] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                aria-hidden
                className="hidden sm:inline-block absolute -right-2 lg:right-8 -top-3 lg:-top-5 px-3.5 py-1.5 rounded-xl bg-[#F2A900] border-2 border-[#091529] shadow-[4px_4px_0_0_#091529] font-sans text-xs font-black uppercase tracking-wider text-[#091529]"
              >
                Gen-0 → Gen-2
              </motion.span>
            </span>
            <span className="block text-stroke-ink">CODE FRESH</span>
          </motion.h1>

          {/* Floating playful sticker pill — Left */}
          <motion.div
            style={{ y: yStickerLeft }}
            initial={{ opacity: 0, scale: 0.82, rotate: -6 }}
            animate={{ opacity: 1, scale: 1, rotate: -4 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            whileHover={{ scale: 1.07, rotate: 0 }}
            className="hidden md:flex items-center gap-2.5 absolute left-4 lg:left-10 bottom-2 px-4 py-2.5 rounded-2xl bg-[#091529] text-[#F4F7FC] border-2 border-[#091529] shadow-[4px_4px_0_0_#1246B5]"
          >
            <span className="font-display text-3xl text-[#F2A900] leading-none">ECS</span>
            <span className="text-[10px] font-bold uppercase tracking-wider leading-tight text-left">
              AIKTC<br />New Panvel
            </span>
          </motion.div>

          {/* Floating playful sticker pill — Right */}
          <motion.div
            style={{ y: yStickerRight }}
            initial={{ opacity: 0, scale: 0.82, rotate: 6 }}
            animate={{ opacity: 1, scale: 1, rotate: 4 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            whileHover={{ scale: 1.07, rotate: 0 }}
            className="hidden lg:flex items-center gap-2 absolute right-8 bottom-3 px-4 py-2 rounded-2xl bg-[#0EA5E9] text-[#091529] border-2 border-[#091529] shadow-[4px_4px_0_0_#091529]"
          >
            <FaMicrochip className="w-4 h-4 text-[#091529]" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider">
              Hardware + AI
            </span>
          </motion.div>
        </motion.div>

        {/* Subcopy */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-center text-[#43526B] text-base sm:text-lg max-w-2xl mx-auto mt-6 font-medium leading-relaxed"
        >
          Electronics &amp; Computer Science Engineering at AIKTC. From IoT &amp; embedded
          hardware labs to AI models and 15-day mega hackathons — crafted bold across every
          generation.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8"
        >
          <Link
            href="/join"
            className="btn-shimmer crav-sticker group inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#1246B5] text-[#F4F7FC] font-bold uppercase tracking-wider text-sm"
            style={{ background: "linear-gradient(90deg, #1246B5 0%, #2E6FF2 100%)" }}
          >
            Join The Club
            <FaArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            href="/team"
            className="crav-sticker inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-white text-[#091529] font-bold uppercase tracking-wider text-sm hover:bg-[#F2A900]"
          >
            <FaUsers className="w-4 h-4" />
            Explore Gen-0 &amp; Gen-1
          </Link>
        </motion.div>
      </div>

      {/* Infinite Royal Blue Ticker Ribbon */}
      <div
        className="relative z-10 w-full bg-[#1246B5] border-y-2 border-[#091529] py-3.5 overflow-hidden select-none mt-8"
        style={{ background: "linear-gradient(90deg, #0B2F80 0%, #1246B5 50%, #0E7C94 100%)" }}
      >
        <div className="animate-marquee flex items-center gap-8 whitespace-nowrap">
          {[...marqueeItems, ...marqueeItems, ...marqueeItems].map((item, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-8 font-display text-2xl sm:text-3xl tracking-wider text-[#F4F7FC]"
            >
              <span>{item}</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#F2A900] border border-[#091529]" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
