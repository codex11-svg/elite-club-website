"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaPlus, FaMinus } from "react-icons/fa";
import { useSiteContent } from "@/lib/SiteContentContext";

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const { faqs } = useSiteContent();

  return (
    <section className="py-20 bg-[#F4F7FC] crav-grain border-b-4 border-[#091529]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[3px_3px_0px_0px_#091529]">
            FAQ
          </span>
          <h2 className="font-display text-5xl sm:text-6xl md:text-7xl text-[#091529] uppercase leading-[0.95]">
            FREQUENTLY <span className="text-[#1246B5]">ASKED</span>
          </h2>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.id}
                className="crav-sticker-sm rounded-2xl bg-[#FFFFFF] overflow-hidden"
              >
                <button
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-display text-2xl sm:text-3xl text-[#091529] leading-tight">
                    {faq.question}
                  </span>
                  <span
                    className={`w-9 h-9 rounded-full border-2 border-[#091529] flex items-center justify-center shrink-0 transition-colors ${
                      isOpen
                        ? "bg-[#1246B5] text-[#F4F7FC]"
                        : "bg-[#F2A900] text-[#091529]"
                    }`}
                  >
                    {isOpen ? <FaMinus className="w-3.5 h-3.5" /> : <FaPlus className="w-3.5 h-3.5" />}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 pt-3 text-sm text-[#43526B] font-medium leading-relaxed border-t-2 border-[#091529]/15 bg-[#F4F7FC]">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
