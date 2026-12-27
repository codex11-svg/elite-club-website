import Hero from "@/components/sections/Hero";
import Stats from "@/components/sections/Stats";
import VibeCheck from "@/components/sections/VibeCheck";
import BuildSpinner from "@/components/sections/BuildSpinner";
import HomeSections from "@/components/layout/HomeSections";
import Newsletter from "@/components/sections/Newsletter";
import CTA from "@/components/sections/CTA";

export default function Home() {
  return (
    <>
      <Hero />
      <Stats />
      <VibeCheck />
      <BuildSpinner />
      <HomeSections />
      <Newsletter />
      <CTA />
    </>
  );
}
