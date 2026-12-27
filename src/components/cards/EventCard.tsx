"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { FaCalendarAlt, FaClock, FaMapMarkerAlt, FaArrowRight } from "react-icons/fa";
import { Event } from "@/types";

interface EventCardProps {
  event: Event;
  index?: number;
}

export default function EventCard({ event, index = 0 }: EventCardProps) {
  const capacity = event.spots ?? event.capacity ?? 100;
  const pct = Math.min(100, Math.round((event.registered / capacity) * 100));

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      className="crav-sticker bg-[#F4F7FC] rounded-3xl overflow-hidden flex flex-col justify-between h-full"
    >
      <div>
        <div className="relative h-48 w-full overflow-hidden border-b-2 border-[#091529]">
          <Image
            src={event.image}
            alt={event.title}
            fill
            className="object-cover hover:scale-105 transition-transform duration-500"
          />
          <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] shadow-[2px_2px_0_0_#091529] text-[10px] font-black uppercase tracking-wider text-[#091529]">
            {event.type}
          </span>
        </div>

        <div className="p-6">
          <h3 className="font-display text-3xl text-[#091529] leading-none mb-2.5">
            {event.title}
          </h3>
          <p className="text-xs text-[#43526B] leading-relaxed font-medium mb-4 line-clamp-2">
            {event.description}
          </p>

          <div className="space-y-1.5 text-xs font-semibold text-[#1D2F4F]">
            <div className="flex items-center gap-2">
              <FaCalendarAlt className="w-3.5 h-3.5 text-[#1246B5]" />
              <span>{event.date}</span>
            </div>
            <div className="flex items-center gap-2">
              <FaClock className="w-3.5 h-3.5 text-[#1246B5]" />
              <span>{event.time}</span>
            </div>
            <div className="flex items-center gap-2">
              <FaMapMarkerAlt className="w-3.5 h-3.5 text-[#1246B5]" />
              <span>{event.venue || event.location}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="mb-4">
          <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
            <span className="text-[#43526B] uppercase tracking-wider">Spots Filled</span>
            <span className="text-[#091529]">{event.registered}/{capacity}</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white border-2 border-[#091529] overflow-hidden">
            <div
              className="h-full bg-[#1246B5] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <Link
          href="/join"
          className="flex items-center justify-center gap-2 w-full py-2.5 rounded-full bg-[#091529] text-[#F4F7FC] text-xs font-bold uppercase tracking-wider border-2 border-[#091529] hover:bg-[#1246B5] transition-colors"
        >
          {event.isPast ? "Completed" : "Register Now"}
          {!event.isPast && <FaArrowRight className="w-3 h-3" />}
        </Link>
      </div>
    </motion.div>
  );
}
