"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { FaQuoteLeft, FaStar } from "react-icons/fa";
import { testimonials } from "@/lib/data";

const cardTints = [
  "bg-[#F4F7FC]",
  "bg-[#F2A900]",
  "bg-[#FFFFFF]",
];

export default function Testimonials() {
  return (
    <section className="py-20 bg-[#E4ECFA] border-b-4 border-[#091529]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1 rounded-full bg-[#0E7C94] border-2 border-[#091529] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[3px_3px_0px_0px_#091529]">
            Community Voices
          </span>
          <h2 className="font-display text-5xl sm:text-6xl md:text-7xl text-[#091529] uppercase leading-[0.95]">
            WHY THEY <span className="text-[#1246B5]">LOVE IT</span>
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
              className={`crav-sticker rounded-2xl p-6 flex flex-col justify-between ${
                cardTints[idx % cardTints.length]
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#091529] text-[#F2A900] border-2 border-[#091529] flex items-center justify-center">
                    <FaQuoteLeft className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-0.5 text-[#1246B5]">
                    {[...Array(5)].map((_, s) => (
                      <FaStar key={s} className="w-3.5 h-3.5" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#091529] font-medium leading-relaxed mb-6">
                  &ldquo;{item.content}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t-2 border-[#091529]/15">
                <div className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-[#091529] shrink-0">
                  <Image
                    src={item.avatar}
                    alt={item.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="font-display text-2xl text-[#091529] leading-none">
                    {item.name}
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#43526B] mt-0.5">
                    {item.role}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
