"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaBars,
  FaTimes,
  FaArrowRight,
  FaBullhorn,
  FaBolt,
  FaCalendarAlt,
  FaStar,
  FaRocket,
  FaTools,
} from "react-icons/fa";
import Image from "next/image";
import { useSiteContent } from "@/lib/SiteContentContext";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/events", label: "Events" },
  { href: "/team", label: "Team" },
  { href: "/faculty", label: "Faculty" },
  { href: "/media", label: "Media" },
  { href: "/contact", label: "Contact" },
];

const BANNER_STYLES = {
  blue: "bg-[#1246B5] text-[#F4F7FC] border-[#091529]",
  amber: "bg-[#F2A900] text-[#091529] border-[#091529]",
  teal: "bg-[#0E7C94] text-[#F4F7FC] border-[#091529]",
  dark: "bg-[#091529] text-[#F2A900] border-[#091529]",
};

const BANNER_ICONS = {
  bullhorn: FaBullhorn,
  bolt: FaBolt,
  calendar: FaCalendarAlt,
  star: FaStar,
  rocket: FaRocket,
};

function parseEndOfDay(dateStr?: string): number | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}T23:59:59`
    : trimmed;
  const ms = new Date(normalized).getTime();
  return Number.isNaN(ms) ? null : ms;
}

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [dismissedKey, setDismissedKey] = useState<string>("");
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [topBarHeight, setTopBarHeight] = useState(0);
  const topBarRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const { announcement, maintenance, sitePages } = useSiteContent();
  const visibleNavLinks = navLinks.filter((l) => {
    if (l.href === "/events" && sitePages.showEvents === false) return false;
    if (l.href === "/team" && sitePages.showTeam === false) return false;
    if (l.href === "/faculty" && sitePages.showFaculty === false) return false;
    if (l.href === "/media" && sitePages.showMedia === false) return false;
    return true;
  });

  const bannerKey = `${announcement?.updatedAt || ""}:${announcement?.text || ""}`;

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        setDismissedKey(sessionStorage.getItem("elite_dismissed_banner") || "");
      } catch {
        // ignore
      }
      setNowMs(Date.now());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const expiresAtMs = parseEndOfDay(announcement?.expiresAt);
  const startsAtMs = (() => {
    const raw = announcement?.startsAt?.trim();
    if (!raw) return null;
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00` : raw;
    const ms = new Date(normalized).getTime();
    return Number.isNaN(ms) ? null : ms;
  })();
  const isExpired = expiresAtMs !== null && nowMs !== null && expiresAtMs < nowMs;
  const isScheduledFuture = startsAtMs !== null && nowMs !== null && startsAtMs > nowMs;

  const isPinned = Boolean(announcement?.pinned);
  const showBanner =
    Boolean(announcement?.enabled) &&
    Boolean(announcement?.text?.trim()) &&
    !isExpired &&
    !isScheduledFuture &&
    (isPinned || dismissedKey !== bannerKey) &&
    pathname !== "/admin";

  const showMaintenance = Boolean(maintenance?.enabled) && pathname !== "/admin";

  useEffect(() => {
    const el = topBarRef.current;
    if (!el || (!showBanner && !showMaintenance)) {
      const resetId = window.setTimeout(() => setTopBarHeight(0), 0);
      return () => window.clearTimeout(resetId);
    }

    const measure = () => setTopBarHeight(el.getBoundingClientRect().height);
    measure();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [showBanner, showMaintenance, announcement?.text, maintenance?.message]);

  const bannerThemeClass = BANNER_STYLES[announcement?.theme || "amber"];
  const BannerIcon = BANNER_ICONS[announcement?.icon || "bullhorn"] || FaBullhorn;
  const canDismiss = !isPinned && announcement?.dismissible !== false;
  const badgeLabel = announcement?.badge;

  const handleDismissBanner = () => {
    setDismissedKey(bannerKey);
    try {
      sessionStorage.setItem("elite_dismissed_banner", bannerKey);
    } catch {
      // ignore
    }
  };

  if (pathname === "/admin" || pathname === "/member-login") return null;

  return (
    <>
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed top-0 left-0 right-0 z-50 pt-[env(safe-area-inset-top,0px)] transition-all duration-300 ${
          isScrolled
            ? "bg-[#F4F7FC]/95 backdrop-blur-md border-b-2 border-[#091529] shadow-[0_4px_0_0_rgba(17,17,17,0.08)]"
            : "bg-[#F4F7FC]/90 backdrop-blur-sm border-b border-[#091529]/10"
        }`}
      >
        {(showBanner || showMaintenance) && (
          <div ref={topBarRef}>
            {showMaintenance && (
              <div className="bg-[#091529] text-[#F2A900] border-b-2 border-[#F2A900] px-4 py-1.5 text-xs font-bold">
                <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
                  <FaTools className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-center leading-snug">
                    {maintenance.message || "Website update in progress — check back shortly!"}
                  </span>
                </div>
              </div>
            )}

            {showBanner && (
              <div className={`border-b-2 px-4 py-2 text-xs font-bold ${bannerThemeClass}`}>
                <div
                  className={`max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 relative ${
                    canDismiss ? "pr-8" : ""
                  }`}
                >
                  <BannerIcon className="w-3.5 h-3.5 shrink-0" />
                  {badgeLabel && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border border-[#091529] shrink-0 ${
                        badgeLabel === "URGENT"
                          ? "bg-red-600 text-white"
                          : badgeLabel === "FACULTY"
                          ? "bg-[#091529] text-[#F2A900]"
                          : "bg-white text-[#091529]"
                      }`}
                    >
                      {badgeLabel === "URGENT" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      )}
                      {badgeLabel}
                    </span>
                  )}
                  <span className="text-center leading-snug">{announcement.text}</span>
                  {announcement.link?.trim() && (
                    <a
                      href={announcement.link}
                      target={/^https?:\/\//i.test(announcement.link) ? "_blank" : undefined}
                      rel={/^https?:\/\//i.test(announcement.link) ? "noopener noreferrer" : undefined}
                      className="underline underline-offset-2 whitespace-nowrap font-extrabold hover:opacity-80 shrink-0"
                    >
                      {announcement.linkLabel || "Learn more"} →
                    </a>
                  )}
                  {canDismiss && (
                    <button
                      onClick={handleDismissBanner}
                      aria-label="Dismiss announcement"
                      className="absolute right-0 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-black/10 cursor-pointer"
                    >
                      <FaTimes className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-18 lg:h-20">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="relative w-10 h-10 flex-shrink-0 rounded-xl overflow-hidden border-2 border-[#091529] shadow-[3px_3px_0_0_#091529] bg-white group-hover:-translate-y-0.5 transition-transform">
                <Image
                  src="https://u8bpht0nyapz7tyd.public.blob.vercel-storage.com/WhatsApp%20Image%202026-08-04%20at%2010.09.54%20PM.jpeg"
                  alt="The Elite Club AIKTC"
                  fill
                  className="object-cover"
                  priority
                />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-3xl sm:text-4xl leading-none text-[#1246B5] tracking-wide">
                  ELITE
                </span>
                <span className="font-display text-2xl sm:text-3xl leading-none text-[#091529]">
                  CLUB
                </span>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-1.5 bg-white border-2 border-[#091529] rounded-full px-2 py-1.5 shadow-[4px_4px_0_0_#091529]">
              {visibleNavLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`relative px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${
                      isActive
                        ? "text-[#F4F7FC]"
                        : "text-[#091529] hover:text-[#1246B5]"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="navbar-active"
                        className="absolute inset-0 bg-[#1246B5] rounded-full border border-[#091529]"
                        transition={{ type: "spring", bounce: 0.25, duration: 0.5 }}
                      />
                    )}
                    <span className="relative z-10">{link.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="hidden lg:flex items-center gap-3">
              <Link
                href="/join"
                className="crav-sticker-sm inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-bold uppercase tracking-wider hover:bg-[#0B2F80]"
              >
                Join Club
                <FaArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <button
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              className="lg:hidden p-2.5 rounded-xl bg-white border-2 border-[#091529] shadow-[3px_3px_0_0_#091529] text-[#091529] hover:bg-[#F2A900] transition-colors"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <FaTimes className="w-5 h-5" /> : <FaBars className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </motion.nav>

      {/* Measured dynamic spacer so wrapped banners never overlap page headings */}
      {topBarHeight > 0 && (
        <div aria-hidden="true" style={{ height: `${topBarHeight}px` }} />
      )}

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 lg:hidden"
          >
            <div
              className="absolute inset-0 bg-[#091529]/40 backdrop-blur-xs"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="relative pt-28 px-4" style={{ marginTop: topBarHeight > 0 ? `${topBarHeight}px` : undefined }}>
              <div className="bg-[#F4F7FC] rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0_0_#091529] p-5 space-y-2">
                {visibleNavLinks.map((link, index) => (
                  <motion.div
                    key={link.href}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.04 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`block px-5 py-3 rounded-2xl font-display text-2xl tracking-wide transition-all border-2 ${
                        pathname === link.href
                          ? "bg-[#1246B5] text-[#F4F7FC] border-[#091529] shadow-[3px_3px_0_0_#091529]"
                          : "bg-white text-[#091529] border-transparent hover:border-[#091529]"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                ))}
                <div className="pt-2">
                  <Link
                    href="/join"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl bg-[#091529] text-[#F2A900] font-bold uppercase tracking-wider text-sm border-2 border-[#091529]"
                  >
                    Join The Club
                    <FaArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
