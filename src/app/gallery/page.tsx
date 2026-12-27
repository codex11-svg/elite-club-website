"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { FaTimes, FaChevronLeft, FaChevronRight, FaFilter } from "react-icons/fa";
import { galleryItems } from "@/lib/data";

const categories = ["All", ...Array.from(new Set(galleryItems.map((item) => item.category)))];

export default function GalleryPage() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredItems = galleryItems.filter(
    (item) => selectedCategory === "All" || item.category === selectedCategory
  );

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    document.body.style.overflow = "hidden";
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    document.body.style.overflow = "auto";
  }, []);

  const goToPrev = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : prev === 0 ? filteredItems.length - 1 : prev - 1
    );
  }, [filteredItems.length]);

  const goToNext = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : prev === filteredItems.length - 1 ? 0 : prev + 1
    );
  }, [filteredItems.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") goToPrev();
      if (e.key === "ArrowRight") goToNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxIndex, closeLightbox, goToPrev, goToNext]);

  return (
    <div className="pt-28 pb-20 bg-[#F4F7FC] crav-grain min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-12"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-[#0E7C94] border-2 border-[#091529] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[3px_3px_0px_0px_#091529]">
            Moments &amp; Highlights
          </span>
          <h1 className="font-display text-6xl sm:text-7xl md:text-8xl text-[#091529] uppercase leading-[0.9] mb-4">
            EVENT <span className="text-[#1246B5]">GALLERY</span>
          </h1>
          <p className="text-[#43526B] max-w-xl mx-auto text-sm sm:text-base font-medium">
            Capturing builds, workshops, hackathons, and campus energy from The Elite Club.
          </p>
        </motion.div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-10">
          <span className="inline-flex items-center gap-1.5 mr-1 text-xs font-extrabold uppercase tracking-wider text-[#091529]">
            <FaFilter className="w-3.5 h-3.5 text-[#1246B5]" />
            Category:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setLightboxIndex(null);
              }}
              className={`crav-sticker-sm px-4 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                selectedCategory === cat
                  ? "bg-[#1246B5] text-[#F4F7FC]"
                  : "bg-[#FFFFFF] text-[#091529]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: (index % 3) * 0.05 }}
              onClick={() => openLightbox(index)}
              className="crav-sticker group cursor-pointer rounded-2xl overflow-hidden bg-[#FFFFFF]"
            >
              <div className="relative aspect-[4/3] overflow-hidden border-b-2 border-[#091529]">
                <Image
                  src={item.src}
                  alt={item.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-[10px] font-extrabold uppercase tracking-wider">
                  {item.category}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <h3 className="font-display text-2xl text-[#091529] uppercase leading-none">
                  {item.title}
                </h3>
                <span className="text-[11px] font-bold text-[#43526B] shrink-0">
                  {item.date}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {lightboxIndex !== null && filteredItems[lightboxIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-[#091529]/90 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={closeLightbox}
          >
            <button
              onClick={closeLightbox}
              className="crav-sticker-sm absolute top-5 right-5 w-11 h-11 rounded-full bg-[#F2A900] flex items-center justify-center text-[#091529] z-10 cursor-pointer"
              aria-label="Close gallery preview"
            >
              <FaTimes className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                goToPrev();
              }}
              className="crav-sticker-sm absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#FFFFFF] flex items-center justify-center text-[#091529] z-10 cursor-pointer"
              aria-label="Previous image"
            >
              <FaChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                goToNext();
              }}
              className="crav-sticker-sm absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#FFFFFF] flex items-center justify-center text-[#091529] z-10 cursor-pointer"
              aria-label="Next image"
            >
              <FaChevronRight className="w-4 h-4" />
            </button>

            <motion.div
              key={lightboxIndex}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="crav-sticker max-w-4xl w-full rounded-3xl bg-[#F4F7FC] p-3 sm:p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden border-2 border-[#091529]">
                <Image
                  src={filteredItems[lightboxIndex].src}
                  alt={filteredItems[lightboxIndex].title}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="pt-3 px-1 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-3xl text-[#091529] uppercase leading-none">
                  {filteredItems[lightboxIndex].title}
                </h3>
                <span className="text-xs font-bold uppercase tracking-wider text-[#1246B5]">
                  {filteredItems[lightboxIndex].category} · {filteredItems[lightboxIndex].date}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
