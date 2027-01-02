"use client";

import { usePathname } from "next/navigation";
import { motion, useScroll, useSpring } from "framer-motion";

export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const path = usePathname();
  if (path === "/admin") return null;
  return (
    <motion.div
      style={{
        scaleX,
        background: "linear-gradient(90deg, #1246B5 0%, #0E7C94 55%, #F2A900 100%)",
      }}
      className="fixed top-0 left-0 right-0 h-1.5 bg-[#1246B5] origin-left z-[60] pointer-events-none"
    />
  );
}
