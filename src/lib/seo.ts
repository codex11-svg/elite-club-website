import type { Metadata } from "next";

export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : "https://elite-club-website.vercel.app")).origin;

export const pages = {
  "/": ["The Elite Club | AIKTC ECS, New Panvel", "Explore student projects, workshops, learning resources and the Electronics and Computer Science community at AIKTC in New Panvel."],
  "/about": ["About the club", "Learn how AIKTC ECS students collaborate on hardware labs, software projects, hackathons and peer mentorship in New Panvel."],
  "/events": ["Events and workshops", "Find upcoming Elite Club workshops, hackathons and seminars, check registration availability and browse past events at AIKTC."],
  "/team": ["Student teams", "Meet the founders, domain leads and current student team behind The Elite Club at AIKTC."],
  "/faculty": ["Faculty mentors", "Meet the faculty mentors guiding student engineering projects at AIKTC’s Department of Electronics and Computer Science."],
  "/media": ["Club photos and media", "Explore photos from Elite Club workshops, technical events and campus celebrations at AIKTC."],
  "/contact": ["Contact the club", "Reach The Elite Club at AIKTC, New Panvel, for workshop proposals, student collaborations and membership questions."],
  "/join": ["Join The Elite Club", "Find your ECS track, apply for club membership and access your private dashboard for event registration and attendance certificates."],
} as const;

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const fullTitle = path === "/" ? title : title + " | The Elite Club AIKTC";
  const image = new URL(path === "/faculty" ? "/faculty/opengraph-image" : "/opengraph-image", siteUrl).href;
  return {
    title: {absolute: fullTitle}, description,
    alternates: {canonical: new URL(path, siteUrl).href},
    openGraph: { url: new URL(path, siteUrl).href, siteName: "The Elite Club", title: fullTitle,
      locale: "en_IN", type: "website", description, images: [{url: image, width:1200, height:630, alt:"The Elite Club at AIKTC"}] },
    twitter: {card:"summary_large_image", title:fullTitle, description, images:[image]},
  };
}

export const privateRobots = {index:false,follow:false,nocache:true};
