"use client";

import Features from "@/components/sections/Features";
import Events from "@/components/sections/Events";
import TechStack from "@/components/sections/TechStack";
import Team from "@/components/sections/Team";
import FAQ from "@/components/sections/FAQ";
import Sponsors from "@/components/sections/Sponsors";
import { useSiteContent } from "@/lib/SiteContentContext";

export default function HomeSections() {
  const { sitePages } = useSiteContent();
  return (
    <>
      {sitePages.showTracks !== false && <Features />}
      {sitePages.showEvents !== false && <Events />}
      {sitePages.showTechStack !== false && <TechStack />}
      {sitePages.showTeam !== false && <Team />}
      {sitePages.showFaqs !== false && <FAQ />}
      {sitePages.showPartners !== false && <Sponsors />}
    </>
  );
}
