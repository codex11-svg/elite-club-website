"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { FaArrowRight } from "react-icons/fa";

export default function CTA() {
  return (
    <section
      className="relative py-24 bg-[#1246B5] text-[#F4F7FC] border-t-4 border-[#091529] overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #0B2F80 0%, #1246B5 55%, #0E7C94 100%)",
      }}
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-[40px] bg-[#F2A900] border-4 border-[#091529] opacity-90"
      />
      <motion.div
        animate={{ y: [0, -18, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-20 -left-16 w-60 h-60 rounded-full bg-[#0EA5E9] opacity-30 border-4 border-[#091529]/30"
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#091529] text-[#F2A900] border-2 border-[#091529] text-xs font-extrabold uppercase tracking-wider mb-6 shadow-[4px_4px_0px_0px_rgba(9,21,41,0.4)]">
            AIKTC · Dept. of ECS
          </span>

          <h2 className="font-display text-6xl sm:text-8xl md:text-[9rem] uppercase leading-[0.88] tracking-tight text-[#F4F7FC] drop-shadow-[4px_4px_0px_#091529] mb-6">
            FEEL THE <span className="text-[#F2A900]">SHIFT</span>
          </h2>

          <p className="text-[#F4F7FC] text-base sm:text-lg max-w-xl mx-auto mb-10 font-medium leading-relaxed">
            Pick an ECS build, claim your custom Builder Pass, and ship real IoT, AI/ML,
            full-stack, and cyber security projects with the club.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Link
                href="/join"
                className="btn-shimmer crav-sticker-sm group inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#F2A900] text-[#091529] font-extrabold text-sm uppercase tracking-wider"
              >
                Create My Builder Pass
                <FaArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Link
                href="/contact"
                className="crav-sticker-sm inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#F4F7FC] text-[#091529] font-extrabold text-sm uppercase tracking-wider hover:bg-[#E4ECFA]"
              >
                Contact Us
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
