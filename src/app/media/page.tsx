"use client";

import DialogLayer from "@/components/ui/DialogLayer";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaPhotoVideo,
  FaSearch,
  FaStar,
  FaCalendarAlt,
  FaTimes,
  FaChevronLeft,
  FaChevronRight,
  FaArrowLeft,
  FaLock,
} from "react-icons/fa";
import { useSiteContent } from "@/lib/SiteContentContext";

const CATEGORIES = ["All", "Events", "Celebrations", "Workshops", "Campus"] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

export default function MediaPage() {
  const { mediaGallery, sitePages } = useSiteContent();
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim().toLowerCase()), 300);
    return () => window.clearTimeout(t);
  }, [search]);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const visiblePosts = useMemo(
    () => (mediaGallery || []).filter((item) => !item.isHidden && Boolean(item.image?.trim())),
    [mediaGallery]
  );

  const hasFeatured = useMemo(
    () => visiblePosts.some((item) => item.featured),
    [visiblePosts]
  );

  const filtered = useMemo(() => {
    const q = debouncedSearch;
    return visiblePosts.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (featuredOnly && !item.featured) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [visiblePosts, category, featuredOnly, debouncedSearch]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((idx) => (idx === null ? null : (idx + 1) % filtered.length));
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((idx) =>
          idx === null ? null : (idx - 1 + filtered.length) % filtered.length
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, filtered.length]);

  const activeItem = activeIndex !== null ? filtered[activeIndex] : null;

  if (sitePages.showMedia === false) {
    return (
      <div className="min-h-[100dvh] crav-grain bg-[#F4F7FC] pt-32 pb-20 px-4">
        <div className="max-w-xl mx-auto bg-white border-2 border-[#091529] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-8 text-center">
          <h1 className="font-display text-4xl uppercase text-[#091529]">Media Section Hidden</h1>
          <p className="text-sm text-[#43526B] mt-2">
            This page is currently turned off in Site Pages settings.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase tracking-wider border-2 border-[#091529]"
          >
            <FaArrowLeft className="w-3 h-3" /> Back Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] crav-grain bg-[#F4F7FC] pt-28 sm:pt-32 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center space-y-4"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0E7C94] text-white border-2 border-[#091529] shadow-[3px_3px_0px_0px_#091529] text-xs font-extrabold uppercase tracking-wider">
            <FaPhotoVideo className="w-3.5 h-3.5" />
            Events · Celebrations · Campus Life
          </div>
          <h1 className="font-display text-6xl sm:text-7xl lg:text-8xl uppercase leading-[0.88] text-[#091529]">
            Club <span className="text-[#1246B5]">Media</span>
          </h1>
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-[#43526B] font-medium">
            Moments from our workshops, hackathons, celebrations, and behind-the-scenes builds at
            AIKTC.
          </p>
        </motion.section>

        {/* Controls */}
        <div className="bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat} aria-pressed={active}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setActiveIndex(null);
                  }}
                  className={`relative px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider border-2 transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1246B5] text-white border-[#091529] shadow-[2px_2px_0px_0px_#091529]"
                      : "bg-[#F4F7FC] text-[#091529] border-[#091529]/15 hover:border-[#091529]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
            {hasFeatured && (
              <button
                type="button" aria-pressed={featuredOnly}
                onClick={() => {
                  setFeaturedOnly((v) => !v);
                  setActiveIndex(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider border-2 cursor-pointer ${
                  featuredOnly
                    ? "bg-[#F2A900] text-[#091529] border-[#091529]"
                    : "bg-white text-[#43526B] border-[#091529]/20"
                }`}
              >
                <FaStar className="w-3 h-3" /> Featured
              </button>
            )}
          </div>

          <div className="relative w-full lg:w-72">
            <FaSearch className="w-3.5 h-3.5 text-[#43526B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search" aria-label="Search photos"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setActiveIndex(null);
              }}
              placeholder="Search photos..."
              className="w-full pl-9 pr-4 py-2 rounded-full bg-[#F4F7FC] border-2 border-[#091529]/20 focus:border-[#1246B5] text-xs font-semibold outline-none"
            />
          </div>
        </div>

        {/* Grid / Empty State */}
        {filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border-2 border-[#091529] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-12 text-center space-y-4"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#E4ECFA] border-2 border-[#091529] flex items-center justify-center text-[#1246B5]">
              <FaPhotoVideo className="w-7 h-7" />
            </div>
            <h2 className="font-display text-3xl uppercase text-[#091529]">
              {visiblePosts.length === 0 ? "Fresh Photos Coming Soon" : "No Matching Photos"}
            </h2>
            <p className="text-sm text-[#43526B] max-w-md mx-auto">
              {visiblePosts.length === 0
                ? "Event highlights, celebration snaps, and workshop galleries uploaded from the Admin Panel will appear here instantly."
                : "Try clearing your search or switching to another category filter."}
            </p>
            {visiblePosts.length === 0 && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#091529] text-[#F2A900] text-xs font-extrabold uppercase tracking-wider border-2 border-[#091529] hover:bg-[#1246B5] hover:text-white transition-colors"
              >
                <FaLock className="w-3 h-3" /> Upload in Admin Panel
              </Link>
            )}
          </motion.div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((item, idx) => (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.25 }}
                  className="group relative bg-white border-2 border-[#091529] rounded-3xl shadow-[5px_5px_0px_0px_#091529] hover:-translate-y-1 transition-transform overflow-hidden cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-[#E4ECFA] overflow-hidden border-b-2 border-[#091529]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-full bg-[#091529] text-white text-[10px] font-extrabold uppercase tracking-wider">
                        {item.category}
                      </span>
                      {item.featured && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F2A900] text-[#091529] border border-[#091529] text-[10px] font-extrabold uppercase tracking-wider">
                          <FaStar className="w-2.5 h-2.5" /> Featured
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <h2 className="font-display text-2xl uppercase leading-tight text-[#091529]">
                        <button type="button" className="text-left cursor-pointer after:absolute after:inset-0" aria-label={`Open photo ${item.title}`}
                          onClick={() => setActiveIndex(idx)}>{item.title}</button>
                      </h2>
                      {item.caption && (
                        <p className="text-xs text-[#43526B] mt-1 line-clamp-2">{item.caption}</p>
                      )}
                    </div>
                    {item.date && (
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1246B5] pt-1">
                        <FaCalendarAlt className="w-3 h-3" />
                        <span>{item.date}</span>
                      </div>
                    )}
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {activeItem && activeIndex !== null && (
          <DialogLayer label="Photo viewer" close={() => setActiveIndex(null)} className="fixed inset-0 z-50 bg-[#091529]/90 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-white border-2 border-[#091529] rounded-3xl shadow-[8px_8px_0px_0px_#F2A900] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close lightbox"
                className="absolute top-3 right-3 z-10 p-2 rounded-full bg-[#091529] text-white hover:bg-[#1246B5] cursor-pointer"
              >
                <FaTimes className="w-4 h-4" />
              </button>

              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + filtered.length) % filtered.length)
                    }
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-[#091529]/85 text-[#F2A900] hover:bg-[#1246B5] hover:text-white cursor-pointer"
                  >
                    <FaChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((activeIndex + 1) % filtered.length)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-[#091529]/85 text-[#F2A900] hover:bg-[#1246B5] hover:text-white cursor-pointer"
                  >
                    <FaChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              <div className="bg-[#091529] flex items-center justify-center max-h-[68dvh] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeItem.image}
                  alt={activeItem.title}
                  className="max-h-[68dvh] w-auto object-contain"
                />
              </div>
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t-2 border-[#091529]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E4ECFA] text-[#1246B5] text-[10px] font-extrabold uppercase tracking-wider">
                      {activeItem.category}
                    </span>
                    {activeItem.date && (
                      <span className="text-xs font-bold text-[#43526B]">{activeItem.date}</span>
                    )}
                  </div>
                  <h3 className="font-display text-3xl uppercase text-[#091529]">
                    {activeItem.title}
                  </h3>
                  {activeItem.caption && (
                    <p className="text-xs text-[#43526B] mt-1">{activeItem.caption}</p>
                  )}
                </div>
                <span className="text-xs font-extrabold text-[#43526B] shrink-0">
                  {activeIndex + 1} / {filtered.length}
                </span>
              </div>
            </motion.div>
          </DialogLayer>
        )}
      </AnimatePresence>
    </div>
  );
}
