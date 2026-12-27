"use client";

import { motion } from "framer-motion";
import { FaMicrochip, FaBrain, FaCodeBranch, FaShieldAlt } from "react-icons/fa";
import { useSiteContent } from "@/lib/SiteContentContext";

const icons = [FaMicrochip, FaBrain, FaCodeBranch, FaShieldAlt];

const layerStyles = [
  { tag: "Layer 01", num: "01", bg: "bg-[#1246B5] text-[#F4F7FC]", badge: "bg-[#F2A900] text-[#091529]" },
  { tag: "Layer 02", num: "02", bg: "bg-[#F2A900] text-[#091529]", badge: "bg-[#091529] text-[#F4F7FC]" },
  { tag: "Layer 03", num: "03", bg: "bg-[#0E7C94] text-[#F4F7FC]", badge: "bg-[#F4F7FC] text-[#091529]" },
  { tag: "Layer 04", num: "04", bg: "bg-[#091529] text-[#F4F7FC]", badge: "bg-[#2E6FF2] text-[#F4F7FC]" },
];

export default function Features() {
  const { features } = useSiteContent();

  return (
    <section className="py-20 sm:py-24 bg-[#F4F7FC] border-b-2 border-[#091529] crav-grain">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-14"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-white border-2 border-[#091529] shadow-[3px_3px_0_0_#091529] text-xs font-bold uppercase tracking-widest text-[#1246B5] mb-4">
            ECS Core Layers
          </span>
          <h2 className="font-display text-5xl sm:text-7xl leading-[0.88] text-[#091529]">
            EVERY LAYER PACKED WITH{" "}
            <span className="text-[#1246B5]">ENGINEERING</span>
          </h2>
          <p className="text-[#43526B] text-base sm:text-lg mt-4 font-medium">
            Four hands-on tracks stacked from embedded silicon to cloud software.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = icons[index % icons.length];
            const style = layerStyles[index % layerStyles.length];
            return (
              <motion.div
                key={`${feature.title}-${index}`}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -8, rotate: index % 2 === 0 ? 1 : -1 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.45,
                  delay: index * 0.08,
                  y: { type: "spring", stiffness: 300, damping: 20 },
                }}
                className={`crav-sticker relative overflow-hidden rounded-3xl p-7 flex flex-col justify-between cursor-default ${style.bg}`}
              >
                <span
                  aria-hidden
                  className="pointer-events-none font-display text-8xl leading-none opacity-10 absolute -bottom-3 right-3 select-none"
                >
                  {style.num}
                </span>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-6">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border-2 border-[#091529] ${style.badge}`}
                    >
                      {style.tag}
                    </span>
                    <Icon className="w-6 h-6 opacity-90" />
                  </div>
                  <h3 className="font-display text-3xl sm:text-4xl leading-none mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-sm font-medium leading-relaxed opacity-90">
                    {feature.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
