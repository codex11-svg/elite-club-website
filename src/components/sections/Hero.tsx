"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bolt, BookOpen, Layers3, Telescope, Trophy } from "lucide-react";
import { defaultSitePages, useSiteContent } from "@/lib/SiteContentContext";
import { usePublicEvents } from "@/lib/usePublicEvents";
import { collections, sections, safeLink } from "@/lib/discover";
import LabComputer from "./LabComputer";

const icons = [Layers3, BookOpen, Telescope, Trophy];
const colors = ["#a5c9ff","#9ae5cf","#ffd468","#e1ccff"];

export default function Hero() {
  const { sitePages } = useSiteContent();
  const words = sitePages.heroTitle.trim().split(/\s+/);
  const split = Math.ceil(words.length/2);
  const custom = sitePages.heroSubtitle !== defaultSitePages.heroSubtitle;
  const upcoming = usePublicEvents().some(event => !event.isPast);
  const fallback = (sitePages.heroPrimaryLink === "/events" && (sitePages.showEvents === false || !upcoming)) || !safeLink(sitePages.heroPrimaryLink);
  const href = fallback ? "/projects" : sitePages.heroPrimaryLink;
  return <>
    <section className="club-hero">
      <div className="club-width hero-row">
        <div className="hero-copy">
          <p className="eyebrow"><Bolt fill="currentColor" size={17}/> AIKTC · ECS DEPARTMENT <span>/</span> EST. 2024</p>
          <h1 className={words.join("").length > 26 ? "long-title" : ""}>{words.slice(0,split).join(" ")}<br/>
            <span>{words.slice(split).join(" ")}</span>
          </h1>
          <p className="hero-description">{custom ? sitePages.heroSubtitle : "The Elite Club is AIKTC’s student community for electronics and computer science. Build hardware, write code and find your team in New Panvel."}</p>
          <div className="flex gap-3 sm:gap-4 flex-wrap">
            <Link href={href} className="club-button primary">{fallback ? "Explore projects" : sitePages.heroPrimaryCta}<ArrowRight size={18}/></Link>
            <Link href="/join?dashboard=1" className="club-button">My dashboard <ArrowUpRight size={18}/></Link>
          </div>
        </div>
        <LabComputer/>
      </div>
    </section>
    <section aria-label="Student hub" className="club-width hub-grid">
      {collections.map((key,i)=>{
        const Icon = icons[i];
        return <Link href={'/'+key} key={key} className="hub-tile" style={{backgroundColor:colors[i]}}>
          <span className="flex justify-between items-center"><Icon size={30} strokeWidth={2.2}/><ArrowUpRight size={24}/></span>
          <h2>{sections[key].name}</h2>
          <p>{sections[key].hint}</p>
        </Link>;
      })}
    </section>
  </>;
}
