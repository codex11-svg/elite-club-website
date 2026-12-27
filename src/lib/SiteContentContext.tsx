"use client";

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import type { Event, TeamMember, FacultyMember, MediaPost, FAQ, Sponsor } from "@/types";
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

export interface SitePagesConfig {
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroPrimaryLink: string;
  footerCopyright: string;
  showEvents: boolean;
  showTracks: boolean;
  showTeam: boolean;
  showFaculty?: boolean;
  showMedia?: boolean;
  showPartners: boolean;
  showFaqs: boolean;
  showTechStack: boolean;
}

export interface AnnouncementHistoryItem {
  id: string;
  text: string;
  badge?: AnnouncementBanner["badge"];
  link?: string;
  linkLabel?: string;
  theme?: AnnouncementBanner["theme"];
  publishedAt: string;
}

export interface AnnouncementBanner {
  enabled: boolean;
  text: string;
  link: string;
  linkLabel: string;
  theme: "blue" | "amber" | "teal" | "dark";
  icon?: "bullhorn" | "bolt" | "calendar" | "star" | "rocket";
  badge?: "NEW" | "URGENT" | "EVENT" | "FACULTY" | "RESULT";
  audience?: "all" | "students" | "faculty";
  pinned?: boolean;
  dismissible?: boolean;
  startsAt?: string;
  expiresAt?: string;
  updatedAt?: string;
  history?: AnnouncementHistoryItem[];
}

export interface MaintenanceConfig {
  enabled: boolean;
  message: string;
}

export interface ActivityEntry {
  id: string;
  action: string;
  section: string;
  at: string;
  actorName?: string;
  actorRole?: string;
}

export const defaultSiteInfo: SiteInfo = {
  instagramHandle: "@eliteclub_aiktc",
  instagramUrl: "https://www.instagram.com/eliteclub_aiktc/",
  address: "Plot No. 2 & 3, Sector - 16, Near Thana Naka, Khandagao, New Panvel, Navi Mumbai",
  phone: "+91 91371 23439",
  email: "aiktc.newpanvel@aiktc.ac.in",
  tagline: "Department of Electronics & Computer Science Engineering at Anjuman-I-Islam Kalsekar Technical Campus (AIKTC), New Panvel. Building bold hardware & software since 2024.",
};

export const defaultSitePages: SitePagesConfig = {
  heroTitle: "Build Bold. Think Elite.",
  heroSubtitle: "The official technical club of the Department of Electronics & Computer Science Engineering at AIKTC, New Panvel.",
  heroPrimaryCta: "Explore Events",
  heroPrimaryLink: "/events",
  footerCopyright: "© 2027 The Elite Club — Dept. of ECS, AIKTC.",
  showEvents: true,
  showTracks: true,
  showTeam: true,
  showFaculty: true,
  showMedia: true,
  showPartners: true,
  showFaqs: true,
  showTechStack: true,
};

export const defaultAnnouncement: AnnouncementBanner = {
  enabled: false,
  text: "Registrations are open for our next hands-on workshop!",
  link: "/events",
  linkLabel: "View Events",
  theme: "amber",
  icon: "bullhorn",
  badge: "NEW",
  audience: "all",
  pinned: false,
  dismissible: true,
  startsAt: "",
  expiresAt: "",
  updatedAt: "",
  history: [],
};

export const defaultMaintenance: MaintenanceConfig = {
  enabled: false,
  message: "We are updating the Elite Club website with fresh events. Check back in a few minutes!",
};

export const defaultFaculty: FacultyMember[] = [
  {
    id: 1,
    name: "Dr Geeta Tushar Desai",
    designation: "Head of Department & Faculty Mentor",
    department: "Electronics & Computer Science Engineering, AIKTC",
    joiningDate: "July 18, 2016",
    email: "hod.et@aiktc.ac.in",
    specialization: "Image Processing, Machine learning and remote sensing",
    image: "/faculty/dr-geeta-desai.jpg",
    bio: "Guiding the Department of Electronics & Computer Science Engineering and mentoring The Elite Club at AIKTC, New Panvel.",
    coursesTaught: "",
    awards: "",
    isVisible: true,
  },
  {
    id: 2,
    name: "Muhammed Ismaeel Ab Saeed Shaikh",
    designation: "Faculty Coordinator",
    department: "Electronics & Computer Science Engineering, AIKTC",
    joiningDate: "January 7, 2025",
    email: "ismaeel.shaikh123@gmail.com",
    specialization: "Cyber security, Networking, Electronic Devices, Linux, Embedded System.",
    image: "/faculty/prof-ismaeel-shaikh.jpg",
    bio: "Supporting hands-on technical initiatives, embedded systems labs, networking workshops, and cybersecurity learning with The Elite Club.",
    coursesTaught: "",
    awards: "",
    isVisible: true,
  },
];

export const defaultMediaGallery: MediaPost[] = [];

type ContentShape = {
  events: Event[];
  teamMembers: TeamMember[];
  faculty: FacultyMember[];
  mediaGallery: MediaPost[];
  faqs: FAQ[];
  sponsors: Sponsor[];
  features: FeatureItem[];
  techStack: string[];
  siteInfo: SiteInfo;
  sitePages: SitePagesConfig;
  announcement: AnnouncementBanner;
  maintenance: MaintenanceConfig;
  activityLog: ActivityEntry[];
};

export interface SiteContentState extends ContentShape {
  refreshContent: () => Promise<void>;
  applyServerContent: (content: Record<string, unknown>) => void;
  patchSection: <K extends keyof ContentShape>(section: K, value: ContentShape[K]) => void;
}

const DEFAULT_STATE: ContentShape = {
  events: defaultEvents,
  teamMembers: defaultTeamMembers,
  faculty: defaultFaculty,
  mediaGallery: defaultMediaGallery,
  faqs: defaultFaqs,
  sponsors: defaultSponsors,
  features: defaultFeatures,
  techStack: defaultTechStack,
  siteInfo: defaultSiteInfo,
  sitePages: defaultSitePages,
  announcement: defaultAnnouncement,
  maintenance: defaultMaintenance,
  activityLog: [],
};

const SiteContentContext = createContext<SiteContentState>({
  ...DEFAULT_STATE,
  refreshContent: async () => {},
  applyServerContent: () => {},
  patchSection: () => {},
});

const CACHE_KEY = "elite_site_content_cache_v1";

function readCachedContent(): ContentShape | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ContentShape>;
    if (!parsed || typeof parsed !== "object") return null;
    return { ...DEFAULT_STATE, ...parsed };
  } catch {
    return null;
  }
}

function writeCachedContent(data: ContentShape): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

async function fetchMergedContent(): Promise<ContentShape | null> {
  try {
    const contentRes = await fetch("/api/content", { cache: "no-store" });
    const content = contentRes.ok ? await contentRes.json() : {};
    const hasCmsEvents = Array.isArray(content?.events);
    const hasCmsTeam = Array.isArray(content?.teamMembers);

    let assignments = { team: {} as Record<string, string>, events: {} as Record<string, string> };
    let legacyEvents: Event[] = [];

    if (!hasCmsEvents || !hasCmsTeam) {
      const [assignmentsRes, legacyEventsRes] = await Promise.all([
        fetch("/api/media/assignments", { cache: "no-store" }),
        !hasCmsEvents ? fetch("/api/events", { cache: "no-store" }) : Promise.resolve(null),
      ]);
      if (assignmentsRes.ok) {
        assignments = await assignmentsRes.json();
      }
      if (legacyEventsRes && legacyEventsRes.ok) {
        const legacyEventsJson = await legacyEventsRes.json();
        legacyEvents = Array.isArray(legacyEventsJson?.events) ? legacyEventsJson.events : [];
      }
    }

    const teamMap: Record<string, string> = assignments?.team || {};
    const eventMap: Record<string, string> = assignments?.events || {};

    const baseEvents: Event[] = hasCmsEvents
      ? content.events
      : [...legacyEvents, ...defaultEvents];

    const mergedEvents = baseEvents.map((ev) => ({
      ...ev,
      image: hasCmsEvents ? (ev.image ?? "") : eventMap[String(ev.id)] || ev.image || "",
    }));

    const baseTeam: TeamMember[] = hasCmsTeam ? content.teamMembers : defaultTeamMembers;

    const mergedTeam = baseTeam.map((m) => ({
      ...m,
      image: hasCmsTeam ? (m.image ?? "") : teamMap[String(m.id)] || m.image || "",
    }));

    return {
      events: mergedEvents,
      teamMembers: mergedTeam,
      faculty: Array.isArray(content?.faculty) ? content.faculty : defaultFaculty,
      mediaGallery: Array.isArray(content?.mediaGallery) ? content.mediaGallery : defaultMediaGallery,
      faqs: Array.isArray(content?.faqs) ? content.faqs : defaultFaqs,
      sponsors: Array.isArray(content?.sponsors) ? content.sponsors : defaultSponsors,
      features: Array.isArray(content?.features) ? content.features : defaultFeatures,
      techStack: Array.isArray(content?.techStack) ? content.techStack : defaultTechStack,
      siteInfo:
        content?.siteInfo && typeof content.siteInfo === "object"
          ? { ...defaultSiteInfo, ...content.siteInfo }
          : defaultSiteInfo,
      sitePages:
        content?.sitePages && typeof content.sitePages === "object"
          ? { ...defaultSitePages, ...content.sitePages }
          : defaultSitePages,
      announcement:
        content?.announcement && typeof content.announcement === "object"
          ? { ...defaultAnnouncement, ...content.announcement }
          : defaultAnnouncement,
      maintenance:
        content?.maintenance && typeof content.maintenance === "object"
          ? { ...defaultMaintenance, ...content.maintenance }
          : defaultMaintenance,
      activityLog: Array.isArray(content?.activityLog) ? content.activityLog : [],
    };
  } catch {
    return null;
  }
}

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ContentShape>(DEFAULT_STATE);

  const applyServerContent = useCallback((content: Record<string, unknown>) => {
    setState((prev) => {
      const next: ContentShape = {
        events: Array.isArray(content?.events) ? (content.events as Event[]) : prev.events,
        teamMembers: Array.isArray(content?.teamMembers)
          ? (content.teamMembers as TeamMember[])
          : prev.teamMembers,
        faculty: Array.isArray(content?.faculty)
          ? (content.faculty as FacultyMember[])
          : prev.faculty,
        mediaGallery: Array.isArray(content?.mediaGallery)
          ? (content.mediaGallery as MediaPost[])
          : prev.mediaGallery,
        faqs: Array.isArray(content?.faqs) ? (content.faqs as FAQ[]) : prev.faqs,
        sponsors: Array.isArray(content?.sponsors) ? (content.sponsors as Sponsor[]) : prev.sponsors,
        features: Array.isArray(content?.features)
          ? (content.features as FeatureItem[])
          : prev.features,
        techStack: Array.isArray(content?.techStack) ? (content.techStack as string[]) : prev.techStack,
        siteInfo:
          content?.siteInfo && typeof content.siteInfo === "object"
            ? { ...defaultSiteInfo, ...(content.siteInfo as Partial<SiteInfo>) }
            : prev.siteInfo,
        sitePages:
          content?.sitePages && typeof content.sitePages === "object"
            ? { ...defaultSitePages, ...(content.sitePages as Partial<SitePagesConfig>) }
            : prev.sitePages,
        announcement:
          content?.announcement && typeof content.announcement === "object"
            ? { ...defaultAnnouncement, ...(content.announcement as Partial<AnnouncementBanner>) }
            : prev.announcement,
        maintenance:
          content?.maintenance && typeof content.maintenance === "object"
            ? { ...defaultMaintenance, ...(content.maintenance as Partial<MaintenanceConfig>) }
            : prev.maintenance,
        activityLog: Array.isArray(content?.activityLog)
          ? (content.activityLog as ActivityEntry[])
          : prev.activityLog,
      };
      writeCachedContent(next);
      return next;
    });
  }, []);

  const patchSection = useCallback(
    <K extends keyof ContentShape>(section: K, value: ContentShape[K]) => {
      setState((prev) => {
        const next = { ...prev, [section]: value };
        writeCachedContent(next);
        return next;
      });
    },
    []
  );

  const refreshContent = useCallback(async () => {
    const next = await fetchMergedContent();
    if (next) {
      setState(next);
      writeCachedContent(next);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const cached = readCachedContent();
    if (cached) {
      window.setTimeout(() => {
        if (!cancelled) setState(cached);
      }, 0);
    }
    fetchMergedContent().then((next) => {
      if (!cancelled && next) {
        setState(next);
        writeCachedContent(next);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SiteContentContext.Provider
      value={{ ...state, refreshContent, applyServerContent, patchSection }}
    >
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent(): SiteContentState {
  return useContext(SiteContentContext);
}
