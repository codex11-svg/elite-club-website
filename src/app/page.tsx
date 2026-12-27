import Hero from "@/components/sections/Hero";
import Stats from "@/components/sections/Stats";
import VibeCheck from "@/components/sections/VibeCheck";
import BuildSpinner from "@/components/sections/BuildSpinner";
import HotTakes from "@/components/sections/HotTakes";
import Features from "@/components/sections/Features";
import Events from "@/components/sections/Events";
import TechStack from "@/components/sections/TechStack";
import Team from "@/components/sections/Team";
import FAQ from "@/components/sections/FAQ";
import Sponsors from "@/components/sections/Sponsors";
import Newsletter from "@/components/sections/Newsletter";
import CTA from "@/components/sections/CTA";

export default function Home() {
  return (
    <>
      <Hero />
      <Stats />
      <VibeCheck />
      <BuildSpinner />
      <HotTakes />
      <Features />
      <Events />
      <TechStack />
      <Team />
      <FAQ />
      <Sponsors />
      <Newsletter />
      <CTA />
    </>
  );
}
