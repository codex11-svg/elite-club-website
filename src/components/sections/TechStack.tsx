"use client";

import { useSiteContent } from "@/lib/SiteContentContext";

export default function TechStack() {
  const { techStack } = useSiteContent();
  const firstHalf = techStack.slice(0, Math.ceil(techStack.length / 2));
  const secondHalf = techStack.slice(Math.ceil(techStack.length / 2));

  return (
    <section className="py-12 sm:py-16 bg-[#091529] border-b-2 border-[#091529] overflow-hidden select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 text-center">
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#F2A900]">
          Hardware &amp; Software Stack
        </span>
        <h2 className="font-display text-4xl sm:text-6xl text-[#F4F7FC] mt-1">
          TOOLS WE <span className="text-[#2E6FF2]">SHIP WITH</span>
        </h2>
      </div>

      <div className="space-y-4">
        <div className="animate-marquee flex items-center gap-4 whitespace-nowrap">
          {[...firstHalf, ...firstHalf, ...firstHalf].map((tech, i) => (
            <span
              key={`r1-${i}`}
              className={`px-6 py-2.5 rounded-full font-display text-2xl sm:text-3xl tracking-wide border-2 border-[#091529] transition-transform hover:-translate-y-1 hover:rotate-1 ${
                i % 3 === 0
                  ? "bg-[#1246B5] text-[#F4F7FC]"
                  : i % 3 === 1
                  ? "bg-[#F2A900] text-[#091529]"
                  : "bg-[#F4F7FC] text-[#091529]"
              }`}
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="animate-marquee-reverse flex items-center gap-4 whitespace-nowrap">
          {[...secondHalf, ...secondHalf, ...secondHalf].map((tech, i) => (
            <span
              key={`r2-${i}`}
              className={`px-6 py-2.5 rounded-full font-display text-2xl sm:text-3xl tracking-wide border-2 border-[#F4F7FC]/20 transition-transform hover:-translate-y-1 hover:-rotate-1 ${
                i % 2 === 0
                  ? "bg-[#13274A] text-[#F4F7FC]"
                  : "bg-[#0E7C94] text-[#F4F7FC]"
              }`}
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
