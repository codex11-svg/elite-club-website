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
import { ChevronDown } from "lucide-react";
import { collections, sections } from "@/lib/discover";
const discoverLinks = collections.map(key => ({href: "/" + key, label: sections[key].name}));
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
    ? `${trimmed}T23:59:59.999+05:30`
    : trimmed;
  const ms = new Date(normalized).getTime();
  return Number.isNaN(ms) ? null : ms;
}

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [clubOpen, setClubOpen] = useState(false);
  const clubMenu = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const desktop = window.matchMedia("(min-width: 1120px)");
    const dismiss = () => setIsMobileMenuOpen(false);
    desktop.addEventListener("change", dismiss);
    const background = Array.from(document.querySelectorAll<HTMLElement>("main, footer"));
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    background.forEach(element => { element.inert = true; });
    menuButton.current?.focus();
    return () => {
      desktop.removeEventListener("change", dismiss);
      document.body.style.overflow = overflow;
      background.forEach(element => { element.inert = false; });
    };
  }, [isMobileMenuOpen]);
  useEffect(() => {
    function dismiss(e: PointerEvent) {
      if (!clubMenu.current?.contains(e.target as Node)) setClubOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (clubOpen) clubMenu.current?.querySelector("button")?.focus();
      if (isMobileMenuOpen) menuButton.current?.focus();
      setClubOpen(false);
      setIsMobileMenuOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [clubOpen, isMobileMenuOpen]);
  const [isScrolled, setIsScrolled] = useState(false);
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

  const mainLinks = [...visibleNavLinks.filter(link => ["/", "/events"].includes(link.href)), ...discoverLinks];
  const clubLinks = [...visibleNavLinks.filter(link => !["/", "/events"].includes(link.href)), {href: "/join?dashboard=1", label: "Dashboard"}];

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
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => { window.clearTimeout(id); window.clearInterval(timer); };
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
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00+05:30` : raw;
    const ms = new Date(normalized).getTime();
    return Number.isNaN(ms) ? null : ms;
  })();
  const isExpired = expiresAtMs !== null && nowMs !== null && expiresAtMs < nowMs;
  const isScheduledFuture = startsAtMs !== null && nowMs !== null && startsAtMs > nowMs;

  const isPinned = Boolean(announcement?.pinned);
  const showBanner =
    nowMs !== null && Boolean(announcement?.enabled) &&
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
        initial={false}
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
                  {announcement.audience && announcement.audience !== "all" && (
                    <span>{announcement.audience === "faculty" ? "For faculty" : "For ECS students"}</span>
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
                <span className="font-black text-xl sm:text-2xl leading-none text-[#1246B5] tracking-tighter">
                  ELITE
                </span>
                <span className="font-black text-xl sm:text-2xl leading-none text-[#091529] tracking-tighter">
                  CLUB
                </span>
              </div>
            </Link>

            <div className="hidden min-[1120px]:flex items-center gap-1">
              {mainLinks.map(link => <Link key={link.href} href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className={`px-3 py-2 text-sm font-bold rounded-lg hover:bg-[#e0ebff] ${pathname === link.href ? "bg-[#deeaff] text-[#1246b5]" : ""}`}>{link.label}</Link>)}
              <div className="relative" ref={clubMenu} onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setClubOpen(false);
              }}>
                <button className="flex items-center gap-1 text-sm font-bold px-3 py-2 rounded-lg cursor-pointer hover:bg-[#e0ebff]"
                  aria-expanded={clubOpen} onClick={() => setClubOpen(!clubOpen)}>Club <ChevronDown size={15}/></button>
                {clubOpen && <div className="absolute right-0 top-full mt-2 bg-white rounded-2xl crav-sticker-sm w-48 p-2">
                  {clubLinks.map(link => <Link key={link.href} href={link.href} onClick={() => setClubOpen(false)}
                    className="block px-4 py-2 rounded-xl text-sm font-bold hover:bg-[#e4ecfa]">{link.label}</Link>)}
                </div>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/join" className="club-button primary !py-2.5 !px-4 !text-sm max-[385px]:hidden">
                Join Club <FaArrowRight className="w-3 h-3" />
              </Link>
              <button ref={menuButton} aria-expanded={isMobileMenuOpen}
                onClick={() => setIsMobileMenuOpen(open => !open)}
                className="min-[1120px]:hidden p-2.5 rounded-xl bg-white border-2 border-[#091529] shadow-[3px_3px_0_0_#091529] text-[#091529] hover:bg-[#F2A900]"
                aria-label="Toggle menu">
                {isMobileMenuOpen ? <FaTimes className="w-5 h-5" /> : <FaBars className="w-5 h-5" />}
              </button>
            </div>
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
            className="fixed inset-0 z-40 min-[1120px]:hidden overflow-y-auto"
          >
            <div
              className="absolute inset-0 bg-[#091529]/40 backdrop-blur-xs"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="relative pt-24 pb-8 px-4" style={{ marginTop: topBarHeight > 0 ? `${topBarHeight}px` : undefined }}>
              <div className="bg-[#F4F7FC] rounded-3xl border-2 border-[#091529] shadow-[8px_8px_0_0_#091529] p-4 grid grid-cols-2 gap-2">
                {[...mainLinks, ...clubLinks].map((link, index) => (
                  <motion.div
                    key={link.href}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.012 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`block px-2 py-3 text-center rounded-xl font-bold text-[13px] transition-all border-2 ${
                        pathname === link.href
                          ? "bg-[#1246B5] text-[#F4F7FC] border-[#091529] shadow-[3px_3px_0_0_#091529]"
                          : "bg-white text-[#091529] border-transparent hover:border-[#091529]"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                ))}
                <div className="pt-2 col-span-2">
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
