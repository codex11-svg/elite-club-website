"use client";

import { sections, collections } from "@/lib/discover";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { FaInstagram, FaMapMarkerAlt, FaPhoneAlt, FaEnvelope, FaArrowRight, FaLock } from "react-icons/fa";
import { useSiteContent } from "@/lib/SiteContentContext";

const footerLinks = {
  Explore: [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Events", href: "/events" },
    { label: "Team", href: "/team" },
    { label: "Faculty", href: "/faculty" },
    { label: "Media", href: "/media" },
  ],
  Discover: [
    ...collections.map(key => ({label: sections[key].name, href: "/" + key})),
    {label:"My dashboard", href:"/join?dashboard=1"},
    {label:"Join the club", href:"/join"},
  ],
};

export default function Footer() {
  const { siteInfo, sitePages } = useSiteContent();
  const pathname = usePathname();

  if (pathname === "/admin" || pathname === "/member-login") return null;

  return (
    <footer className="relative bg-[#091529] text-[#F4F7FC] border-t-4 border-[#1246B5] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-[max(2.5rem,env(safe-area-inset-bottom,0px))]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-[#F4F7FC]/15">
          {/* Brand */}
          <div className="lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-3 mb-5 group">
              <div className="relative w-11 h-11 rounded-xl overflow-hidden border-2 border-[#F4F7FC] bg-white group-hover:-rotate-3 transition-transform">
                <Image
                  src="https://u8bpht0nyapz7tyd.public.blob.vercel-storage.com/WhatsApp%20Image%202026-08-04%20at%2010.09.54%20PM.jpeg"
                  alt="The Elite Club AIKTC"
                  fill
                  className="object-cover"
                />
              </div>
              <span className="font-display text-4xl tracking-wide text-[#2E6FF2]">
                ELITE <span className="text-[#F4F7FC]">CLUB</span>
              </span>
            </Link>
            <p className="text-[#F4F7FC]/75 text-sm leading-relaxed max-w-sm mb-6">
              {siteInfo.tagline}
            </p>
            <a
              href={siteInfo.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#13274A] border-2 border-[#F4F7FC]/20 text-[#F4F7FC] hover:bg-[#1246B5] hover:border-[#F2A900] transition-all hover:-translate-y-0.5 text-xs font-bold"
              aria-label={`Instagram ${siteInfo.instagramHandle}`}
            >
              <FaInstagram className="w-4 h-4 text-[#F2A900]" />
              {siteInfo.instagramHandle}
            </a>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title} className="lg:col-span-2">
              <h2 className="font-display text-2xl tracking-wide text-[#F2A900] mb-4">{title}</h2>
              <ul className="space-y-2.5">
                {links.filter((link) => (link.href !== "/events" || sitePages.showEvents !== false) && (link.href !== "/team" || sitePages.showTeam !== false) && (link.href !== "/faculty" || sitePages.showFaculty !== false) && (link.href !== "/media" || sitePages.showMedia !== false)).map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-[#F4F7FC]/75 hover:text-[#F2A900] transition-colors font-medium"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Campus Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="font-display text-2xl tracking-wide text-[#F2A900] mb-4">Campus</h2>
            <p className="flex items-start gap-2.5 text-xs text-[#F4F7FC]/75 leading-relaxed">
              <FaMapMarkerAlt className="w-3.5 h-3.5 text-[#2E6FF2] mt-0.5 shrink-0" />
              {siteInfo.address}
            </p>
            <a
              href={`tel:${siteInfo.phone.replace(/[^+\d]/g, "")}`}
              className="flex items-center gap-2.5 text-xs text-[#F4F7FC]/75 hover:text-[#F2A900] transition-colors"
            >
              <FaPhoneAlt className="w-3.5 h-3.5 text-[#2E6FF2] shrink-0" />
              {siteInfo.phone}
            </a>
            <a
              href={`mailto:${siteInfo.email}`}
              className="flex items-center gap-2.5 text-xs text-[#F4F7FC]/75 hover:text-[#F2A900] transition-colors"
            >
              <FaEnvelope className="w-3.5 h-3.5 text-[#2E6FF2] shrink-0" />
              {siteInfo.email}
            </a>
          </div>
        </div>

        {/* Oversized Wordmark */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="py-8 flex flex-col items-center text-center select-none"
        >
          <div className="font-display text-[17vw] sm:text-[13vw] leading-[0.82] tracking-tight text-[#2E6FF2] w-full">
            ELITE CLUB
          </div>
          <p className="mt-4 text-xs uppercase tracking-[0.25em] text-[#F4F7FC]/60 font-semibold">
            Embedded &amp; IoT · AI/ML · Full-Stack · Cyber Security · Est. 2024 AIKTC
          </p>
        </motion.div>

        {/* Handcrafted sticker credit matching the rest of the website */}
        <motion.div
          initial={{ opacity: 0, y: 16, rotate: -1 }}
          whileInView={{ opacity: 1, y: 0, rotate: -1 }}
          whileHover={{ rotate: 0, y: -3 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="mb-8 max-w-2xl mx-auto rounded-2xl bg-[#F2A900] text-[#091529] border-2 border-[#091529] shadow-[6px_6px_0px_0px_#1246B5] px-6 py-5 sm:px-7 flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <div className="text-center sm:text-left">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#091529]/75 mb-0.5">
              Website by
            </span>
            <h3 className="font-display text-4xl sm:text-5xl text-[#091529] leading-none tracking-wide">
              Nihal Mujawar
            </h3>
            <p className="text-xs font-bold text-[#091529]/85 mt-1">
              3rd Year ECS Student · AIKTC, New Panvel
            </p>
          </div>

          <Link
            href="/team"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#091529] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider border-2 border-[#091529] hover:bg-[#1246B5] transition-colors shrink-0"
          >
            Meet Gen-2
            <FaArrowRight className="w-3 h-3" />
          </Link>
        </motion.div>

        <div className="pt-5 border-t border-[#F4F7FC]/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#F4F7FC]/55">
          <span>
            {sitePages.footerCopyright?.trim() || `© ${new Date().getFullYear()} The Elite Club · Dept. of Electronics & Computer Science Engineering, AIKTC`}
          </span>
          <Link
            href="/admin"
            target="_blank"
            rel="noopener noreferrer"
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-[#F4F7FC]/70 hover:text-[#F2A900] transition-colors font-semibold cursor-pointer relative z-10"
          >
            <FaLock className="w-3 h-3" />
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
