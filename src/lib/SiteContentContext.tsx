"use client";

import { defaultFaculty } from "./defaultFaculty";
export { defaultFaculty };
import type { SitePayload } from "./sitePayload";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode } from "react";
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
  editorStatus?: "loading" | "ready" | "failed";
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

function mergeContent({content, assignments, legacyEvents = []}: SitePayload): ContentShape {
    const hasCmsTeam = Array.isArray(content.teamMembers);
    const hasCmsEvents = Array.isArray(content.events);
    const teamMap: Record<string, string> = assignments?.team || {};
    const eventMap: Record<string, string> = assignments?.events || {};

    const baseEvents: Event[] = hasCmsEvents
      ? content.events!
      : [...legacyEvents, ...defaultEvents];

    const mergedEvents = baseEvents.map((ev) => ({
      ...ev,
      image: hasCmsEvents ? (ev.image ?? "") : eventMap[String(ev.id)] || ev.image || "",
    }));

    const baseTeam: TeamMember[] = hasCmsTeam ? content.teamMembers! : defaultTeamMembers;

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
}

async function fetchMergedContent(editor: boolean): Promise<ContentShape | null> {
  try {
    const res = await fetch(editor ? "/api/content?editor=1&merged=1" : "/api/content?merged=1", { cache: "no-store" });
    return res.ok ? mergeContent(await res.json()) : null;
  } catch {
    return null;
  }
}

export function SiteContentProvider({ children, initial }: { children: ReactNode; initial: SitePayload }) {
  const editor = usePathname() === "/admin";
  const [editorStatus, setEditorStatus] = useState<"loading" | "ready" | "failed">("loading");
  const published = useMemo(() => mergeContent(initial), [initial]);
  const [state, setState] = useState(published);
  const [refreshed, setRefreshed] = useState<ContentShape>();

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
      return next;
    });
  }, []);

  const patchSection = useCallback(
    <K extends keyof ContentShape>(section: K, value: ContentShape[K]) => {
      setState((prev) => {
        const next = { ...prev, [section]: value };
        return next;
      });
    },
    []
  );

  const refreshContent = useCallback(async () => {
    const next = await fetchMergedContent(editor);
    if (next) {
      if (editor) setState(next);
      else setRefreshed(next);
    }
  }, [editor]);

  useEffect(() => {
    let cancelled = false;
    try { localStorage.removeItem("elite_site_content_cache_v1"); } catch {}
    if (!editor) return;
    fetchMergedContent(true).then((next) => {
      if (cancelled) return;
      if (next) setState(next);
      setEditorStatus(next ? "ready" : "failed");
    });
    return () => {
      cancelled = true;
    };
  }, [editor]);

  return (
    <SiteContentContext.Provider
      value={{ ...(editor ? state : refreshed ?? published), editorStatus, refreshContent, applyServerContent, patchSection }}
    >
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent(): SiteContentState {
  return useContext(SiteContentContext);
}
