"use client";

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import type { Event, TeamMember, FAQ, Sponsor } from "@/types";
import {
  events as defaultEvents,
  teamMembers as defaultTeamMembers,
  faqs as defaultFaqs,
  sponsors as defaultSponsors,
  features as defaultFeatures,
  techStack as defaultTechStack,
} from "@/lib/data";

export interface FeatureItem {
  title: string;
  description: string;
  icon: string;
}

export interface SiteInfo {
  instagramHandle: string;
  instagramUrl: string;
  address: string;
  phone: string;
  email: string;
  tagline: string;
}

export interface AnnouncementBanner {
  enabled: boolean;
  text: string;
  link: string;
  linkLabel: string;
  theme: "blue" | "amber" | "teal" | "dark";
}

export interface ActivityEntry {
  id: string;
  action: string;
  section: string;
  at: string;
}

export const defaultSiteInfo: SiteInfo = {
  instagramHandle: "@eliteclub_aiktc",
  instagramUrl: "https://www.instagram.com/eliteclub_aiktc/",
  address: "Plot No. 2 & 3, Sector - 16, Near Thana Naka, Khandagao, New Panvel, Navi Mumbai",
  phone: "+91 91371 23439",
  email: "aiktc.newpanvel@aiktc.ac.in",
  tagline: "Department of Electronics & Computer Science Engineering at Anjuman-I-Islam Kalsekar Technical Campus (AIKTC), New Panvel. Building bold hardware & software since 2024.",
};

export const defaultAnnouncement: AnnouncementBanner = {
  enabled: false,
  text: "Registrations are open for our next hands-on workshop!",
  link: "/events",
  linkLabel: "View Events",
  theme: "amber",
};

export interface SiteContentState {
  events: Event[];
  teamMembers: TeamMember[];
  faqs: FAQ[];
  sponsors: Sponsor[];
  features: FeatureItem[];
  techStack: string[];
  siteInfo: SiteInfo;
  announcement: AnnouncementBanner;
  activityLog: ActivityEntry[];
  refreshContent: () => Promise<void>;
}

const DEFAULT_STATE: Omit<SiteContentState, "refreshContent"> = {
  events: defaultEvents,
  teamMembers: defaultTeamMembers,
  faqs: defaultFaqs,
  sponsors: defaultSponsors,
  features: defaultFeatures,
  techStack: defaultTechStack,
  siteInfo: defaultSiteInfo,
  announcement: defaultAnnouncement,
  activityLog: [],
};

const SiteContentContext = createContext<SiteContentState>({
  ...DEFAULT_STATE,
  refreshContent: async () => {},
});

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(DEFAULT_STATE);

  const refreshContent = useCallback(async () => {
    try {
      const [contentRes, assignmentsRes, legacyEventsRes] = await Promise.all([
        fetch("/api/content", { cache: "no-store" }),
        fetch("/api/media/assignments", { cache: "no-store" }),
        fetch("/api/events", { cache: "no-store" }),
      ]);

      const content = contentRes.ok ? await contentRes.json() : {};
      const assignments = assignmentsRes.ok
        ? await assignmentsRes.json()
        : { team: {}, events: {} };
      const legacyEventsJson = legacyEventsRes.ok ? await legacyEventsRes.json() : { events: [] };
      const legacyEvents: Event[] = Array.isArray(legacyEventsJson?.events)
        ? legacyEventsJson.events
        : [];

      const teamMap: Record<string, string> = assignments?.team || {};
      const eventMap: Record<string, string> = assignments?.events || {};

      // When CMS content exists, it is the single source of truth so clearing a photo stays cleared.
      // Only fall back to legacy assignments.json when CMS has no saved array or item image is unset.
      const hasCmsEvents = Array.isArray(content?.events);
      const baseEvents: Event[] = hasCmsEvents
        ? content.events
        : [...legacyEvents, ...defaultEvents];

      const mergedEvents = baseEvents.map((ev) => ({
        ...ev,
        image: hasCmsEvents
          ? (ev.image ?? "")
          : (eventMap[String(ev.id)] || ev.image || ""),
      }));

      const hasCmsTeam = Array.isArray(content?.teamMembers);
      const baseTeam: TeamMember[] = hasCmsTeam
        ? content.teamMembers
        : defaultTeamMembers;

      const mergedTeam = baseTeam.map((m) => ({
        ...m,
        image: hasCmsTeam
          ? (m.image ?? "")
          : (teamMap[String(m.id)] || m.image || ""),
      }));

      setState({
        events: mergedEvents,
        teamMembers: mergedTeam,
        faqs: Array.isArray(content?.faqs) ? content.faqs : defaultFaqs,
        sponsors: Array.isArray(content?.sponsors) ? content.sponsors : defaultSponsors,
        features: Array.isArray(content?.features) ? content.features : defaultFeatures,
        techStack: Array.isArray(content?.techStack) ? content.techStack : defaultTechStack,
        siteInfo:
          content?.siteInfo && typeof content.siteInfo === "object"
            ? { ...defaultSiteInfo, ...content.siteInfo }
            : defaultSiteInfo,
        announcement:
          content?.announcement && typeof content.announcement === "object"
            ? { ...defaultAnnouncement, ...content.announcement }
            : defaultAnnouncement,
        activityLog: Array.isArray(content?.activityLog) ? content.activityLog : [],
      });
    } catch {
      // Keep static defaults silently
    }
  }, []);

  useEffect(() => {
    void refreshContent();
  }, [refreshContent]);

  return (
    <SiteContentContext.Provider value={{ ...state, refreshContent }}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent(): SiteContentState {
  return useContext(SiteContentContext);
}
