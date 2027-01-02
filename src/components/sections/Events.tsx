"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { FaArrowRight } from "react-icons/fa";
import EventCard from "@/components/cards/EventCard";
import { usePublicEvents } from "@/lib/usePublicEvents";

export default function Events() {
  const events = usePublicEvents();
  const upcomingEvents = events.filter((e) => !e.isPast).slice(0, 3);

  return (
    <section className="py-20 sm:py-24 bg-[#E4ECFA] border-b-2 border-[#091529]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12"
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#1246B5]">
              On The Flat-Top
            </span>
            <h2 className="font-display text-5xl sm:text-7xl leading-[0.88] text-[#091529] mt-1">
              UPCOMING <span className="text-[#1246B5]">EVENTS</span>
            </h2>
          </div>
          <Link
            href="/events"
            className="crav-sticker-sm inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#091529] text-[#F2A900] text-xs font-bold uppercase tracking-wider hover:bg-[#1246B5] hover:text-[#F4F7FC]"
          >
            All Events
            <FaArrowRight className="w-3 h-3" />
          </Link>
        </motion.div>

        {!upcomingEvents.length && (
          <p className="rounded-2xl border-2 border-[#091529] bg-white p-6 text-[#43526B] font-medium">
            No upcoming events scheduled. <Link href="/events?past=1" className="text-[#1246B5] underline font-bold">Explore past events</Link>
          </p>
        )}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {upcomingEvents.map((event, index) => (
            <EventCard key={event.id} event={event} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
