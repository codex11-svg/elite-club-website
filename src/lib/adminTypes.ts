import type { Event, TeamMember, FacultyMember, MediaPost, FAQ, Sponsor } from "@/types";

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

export type RolePermissionKey =
  | "events"
  | "teamMembers"
  | "faculty"
  | "mediaGallery"
  | "media"
  | "announcement"
  | "faqs"
  | "sponsors"
  | "features"
  | "techStack"
  | "siteInfo"
  | "sitePages"
  | "maintenance";

export interface AdminUserRecord {
  sessionVersion?: number;
  id: string;
  name: string;
  email?: string;
  roleLabel: string;
  salt: string;
  passwordHash: string;
  allowedSections: RolePermissionKey[];
  canDelete: boolean;
  draftOnly: boolean;
  canExport: boolean;
  readOnly: boolean;
  active: boolean;
  expiresAt?: string;
  createdAt: string;
  lastActiveAt?: string;
}

export type PublicAdminUser = Omit<AdminUserRecord, "salt" | "passwordHash">;

export interface AuthSessionInfo {
  sessionVersion?: number;
  isOwner: boolean;
  id: string;
  name: string;
  roleLabel: string;
  allowedSections: RolePermissionKey[];
  canDelete: boolean;
  draftOnly: boolean;
  canExport: boolean;
  readOnly: boolean;
  expiresAt?: string;
}

export interface SiteContentData {
  events?: Event[];
  teamMembers?: TeamMember[];
  faculty?: FacultyMember[];
  mediaGallery?: MediaPost[];
  faqs?: FAQ[];
  sponsors?: Sponsor[];
  features?: FeatureItem[];
  techStack?: string[];
  siteInfo?: SiteInfo;
  sitePages?: SitePagesConfig;
  announcement?: AnnouncementBanner;
  maintenance?: MaintenanceConfig;
  activityLog?: ActivityEntry[];
  adminUsers?: AdminUserRecord[];
}
