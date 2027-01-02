"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaFilter, FaSearch } from "react-icons/fa";
import EventCard from "@/components/cards/EventCard";
import { usePublicEvents } from "@/lib/usePublicEvents";

export default function EventList() {
  const [selectedType, setSelectedType] = useState("All");
  const showPast = useSearchParams().get("past") === "1";
  const setShowPast = (past: boolean) => window.history.replaceState(null, "", past ? "/events?past=1" : "/events");
  const [searchQuery, setSearchQuery] = useState("");
  const events = usePublicEvents();

  const eventTypes = ["All", ...new Set(events.map(event => event.type))];
  const filtering = selectedType !== "All" || Boolean(searchQuery);
  const filteredEvents = events.filter((event) => {
    const typeMatch = selectedType === "All" || event.type === selectedType;
    const pastMatch = showPast ? event.isPast : !event.isPast;
    const searchMatch =
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description.toLowerCase().includes(searchQuery.toLowerCase());
    return typeMatch && pastMatch && searchMatch;
  });

  return (
    <div className="pt-28 pb-20 bg-[#F4F7FC] crav-grain min-h-[100dvh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-12"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-[#F2A900] border-2 border-[#091529] text-[#091529] text-xs font-extrabold uppercase tracking-wider mb-4 shadow-[3px_3px_0px_0px_#091529]">
            Workshops · Labs · Hackathons
          </span>
          <h1 className="font-display text-6xl sm:text-7xl md:text-8xl text-[#091529] uppercase leading-[0.9] mb-4">
            OUR <span className="text-[#1246B5]">EVENTS</span>
          </h1>
          <p className="text-[#43526B] max-w-xl mx-auto text-sm sm:text-base font-medium">
            Filter by upcoming or past sessions, search topics, and pick your next build sprint.
          </p>
        </motion.div>

        <div className="crav-sticker rounded-3xl bg-[#E4ECFA] p-5 sm:p-6 mb-10 space-y-5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="relative flex-1 sm:max-w-sm">
              <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#091529]" />
              <input
                type="text"
                aria-label="Search events"
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#FFFFFF] border-2 border-[#091529] text-[#091529] placeholder-[#43526B] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button
                aria-pressed={!showPast}
                onClick={() => setShowPast(false)}
                className={`crav-sticker-sm px-5 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                  !showPast
                    ? "bg-[#1246B5] text-[#F4F7FC]"
                    : "bg-[#FFFFFF] text-[#091529]"
                }`}
              >
                Upcoming
              </button>
              <button
                aria-pressed={showPast}
                onClick={() => setShowPast(true)}
                className={`crav-sticker-sm px-5 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                  showPast
                    ? "bg-[#091529] text-[#F2A900]"
                    : "bg-[#FFFFFF] text-[#091529]"
                }`}
              >
                Past Events
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 mr-1 text-[#091529] font-extrabold text-xs uppercase tracking-wider">
              <FaFilter className="w-3.5 h-3.5 text-[#1246B5]" />
              Filter:
            </div>
            {eventTypes.map((type) => (
              <button
                aria-pressed={selectedType === type}
                key={type}
                onClick={() => setSelectedType(type)}
                className={`crav-sticker-sm px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                  selectedType === type
                    ? "bg-[#F2A900] text-[#091529]"
                    : "bg-[#FFFFFF] text-[#091529]"
                }`}
              >
                {type}
              </button>
            ))}
            <span className="ml-auto text-xs font-bold text-[#43526B]">
              {filteredEvents.length} shown
            </span>
          </div>
        </div>

        <h2 className="sr-only">{showPast ? "Past events" : "Upcoming events"}</h2>
        <AnimatePresence mode="wait">
          {filteredEvents.length > 0 ? (
            <motion.div
              key={`${showPast}-${selectedType}-${searchQuery}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredEvents.map((event, index) => (
                <EventCard key={event.id} event={event} index={index} />
              ))}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="crav-sticker rounded-3xl bg-[#FFFFFF] text-center py-16 px-6"
            >
              <p className="font-display text-4xl text-[#091529] uppercase mb-2">
                {filtering ? "No matching events" : showPast ? "No past events" : "No upcoming events"}
              </p>
              <p className="text-[#43526B] text-sm font-medium">
                {filtering ? "Try another topic or event type." : showPast ? "The archive is empty." : "Check back for the next workshop or hackathon."}
              </p>
              <button type="button" className="mt-5 rounded-full px-5 py-3 font-bold text-white bg-[#1246B5] cursor-pointer"
                onClick={() => { if (filtering) { setSearchQuery(""); setSelectedType("All"); } else setShowPast(!showPast); }}>
                {filtering ? "Clear filters" : showPast ? "View upcoming events" : "Explore past events"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
