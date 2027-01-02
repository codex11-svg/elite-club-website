import { siteUrl, pageMetadata, pages } from "@/lib/seo";
import Hero from "@/components/sections/Hero";
import Stats from "@/components/sections/Stats";
import BuildMyPass from "@/components/sections/BuildMyPass";
import BuildSpinner from "@/components/sections/BuildSpinner";
import HomeSections from "@/components/layout/HomeSections";
import Newsletter from "@/components/sections/Newsletter";
import CTA from "@/components/sections/CTA";

export const metadata = pageMetadata("/", ...pages["/"]);

const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "The Elite Club",
  url: siteUrl,
  foundingDate: "2024",
  description: pages["/"][1],
  parentOrganization: { "@type": "CollegeOrUniversity", name: "Anjuman-I-Islam Kalsekar Technical Campus" },
  address: { "@type": "PostalAddress", addressLocality: "New Panvel", addressRegion: "Maharashtra", addressCountry: "IN" },
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g,"\\u003c") }} />
      <Hero />
      <Stats />
      <BuildMyPass />
      <BuildSpinner />
      <HomeSections />
      <Newsletter />
      <CTA />
    </>
  );
}
