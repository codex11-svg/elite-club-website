"use client";

import { useState } from "react";
import { ArrowUpRight, Bookmark, BookOpen, Check, Code2, Download, FileText, IdCard, Layers3, Link2, Search, Shuffle, Sparkles, Telescope, Trophy, X } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useCampusDate } from "@/lib/useCampusDate";
import { useStoredObject } from "@/lib/useStoredObject";
import { collections, orderEntries, sections, type Entry, type Collection } from "@/lib/discover";

const icons = { projects: Layers3, resources: BookOpen, opportunities: Telescope, achievements: Trophy };
const colors = { projects:"#a5c9ff",resources:"#9ae5cf",opportunities:"#ffd468",achievements:"#e1ccff" };

function Cover({item}: {item:Entry}) {
  const [failed,setFailed] = useState(false);
  const Icon = item.id === "builder" ? IdCard : item.id === "matcher" ? Sparkles : item.id === "spinner" ? Shuffle : Code2;
  if (item.image && !failed) return <div className="relative h-44 border-b-2 bg-[#e4ecfa]">
    <Image fill unoptimized src={item.image} alt="" className="object-cover" onError={()=>setFailed(true)}/>
  </div>;
  if (item.collection !== "projects") return null;
  return <div className="project-cover" aria-hidden="true">
    <div className="mini-window">
      <div className="flex gap-1 border-b-2 p-2">{["#ff998a","#ffcd45","#93e1bb"].map(color=><span key={color} className="rounded-full w-2 h-2 border" style={{backgroundColor:color}}/>)}</div>
      <div className="flex items-center gap-4 p-4">
        <Icon size={38} strokeWidth={2.2}/>
        <div className="space-y-2 w-16"><div className="bg-[#1246b5] h-1.5 rounded"/><div className="bg-[#091529] h-1.5 rounded w-10"/><div className="bg-[#091529] h-1.5 rounded w-12"/></div>
      </div>
    </div>
  </div>;
}

function formatDate(date:string) {
  return new Date(date+"T00:00:00Z").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
}

export default function CollectionView({collection,items,initialDay,initialArchive}:{collection:Collection;items:Entry[];initialDay:string;initialArchive:boolean}) {
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("");
  const [showSaved,setShowSaved]=useState(false);
  const [archive,setArchive]=useState(initialArchive);
  const [message,setMessage]=useState("");
  const [saved,save]=useStoredObject<Record<string,boolean>>("elite_bookmarks_v1",{});
  const day=useCampusDate() || initialDay;
  const meta=sections[collection];
  const Icon=icons[collection];
  const board=collection==="opportunities";
  const closed=(item:Entry)=>!!item.date && item.date<day;
  const list=orderEntries(items,day).filter(item=>(
    (!showSaved || saved[item.id]) && (!category || item.category===category) &&
    (!board || closed(item)===archive) &&
    [item.title,item.category,item.credit,item.description].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ));
  async function share(item:Entry){
    const link=window.location.origin+"/"+collection+(board && closed(item)?"?closed=1":"")+"#"+item.id;
    try { await navigator.clipboard.writeText(link); setMessage("Link copied to clipboard."); }
    catch { window.prompt("Copy this link",link); }
  }
  return <div className="crav-grain pt-28 pb-20 min-h-screen">
    <div className="club-width">
      <nav aria-label="Student hub" className="flex flex-wrap gap-2 mb-7">
        {collections.map(key => <Link href={"/"+key} key={key} aria-current={collection===key?"page":undefined}
          className="rounded-full px-3 py-2 text-xs sm:text-sm font-bold border border-[#091529] hover:underline" style={{backgroundColor:collection===key?colors[key]:"white"}}>{sections[key].name}</Link>)}
      </nav>
      <header className="flex gap-5 justify-between items-center mb-7">
        <div>
          <h1 className="text-[clamp(2.3rem,5.5vw,5rem)] leading-[1.04] font-black tracking-[-0.055em]">{meta.title}</h1>
          <p className="mt-3 text-[#43526B] max-w-xl text-base sm:text-lg">{meta.intro}</p>
        </div>
        <div className="hidden md:grid place-items-center size-24 border-2 rounded-3xl shadow-[5px_5px_#091529] rotate-6 mr-3" style={{backgroundColor:colors[collection]}}><Icon size={46}/></div>
      </header>
      <div className="hub-controls">
        <label className="relative flex items-center flex-1 min-w-0 max-sm:w-full">
          <Search size={18} className="absolute left-4"/>
          <input type="search" placeholder={"Search "+meta.name.toLowerCase()} aria-label={"Search "+meta.name} value={query} onChange={e=>setQuery(e.target.value)}
            className="w-full bg-white border-2 rounded-xl py-3 pl-11 pr-4"/>
        </label>
        <select aria-label="Category" value={category} onChange={e=>setCategory(e.target.value)} className="bg-white border-2 rounded-xl p-3 font-bold">
          <option value="">All categories</option>
          {[...new Set(items.map(item=>item.category))].map(c=><option key={c}>{c}</option>)}
        </select>
        {board && <select aria-label="Availability" className="bg-white border-2 rounded-xl p-3 font-bold" value={archive?"closed":"open"} onChange={e=>setArchive(e.target.value==="closed")}>
          <option value="open">Current</option><option value="closed">Closed</option>
        </select>}
        <button aria-pressed={showSaved} onClick={()=>setShowSaved(!showSaved)} className="club-button !shadow-none aria-pressed:bg-[#091529] aria-pressed:text-white">
          <Bookmark size={17}/> Saved ({items.filter(item=>saved[item.id]).length})
        </button>
      </div>
      <div role="status" className="flex flex-wrap gap-3 items-center justify-between text-sm font-bold text-[#43526b] py-5">
        <span>{list.length} {list.length===1?"result":"results"}</span>
        {message && <button className="cursor-pointer inline-flex items-center gap-2" onClick={()=>setMessage("")}>{message}<X size={15}/></button>}
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(item=>{
          const ItemIcon=collection==="resources"?FileText:Icon;
          const expired=board && closed(item);
          const download=collection==="resources" && item.link.startsWith("/guides/");
          const external=item.link.startsWith("https:");
          const action=download?"Download":item.link==="/contact"?"Contact the club":item.link==="/join" && board?"Join the club":item.link==="/faculty"?"Browse mentors":item.link.startsWith("/team")?"Meet the team":meta.action;
          return <article id={item.id} key={item.id} className="hub-entry">
            <Cover item={item}/>
            <div className="p-5 sm:p-6 flex flex-col grow">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full text-xs px-3 py-1.5 font-bold" style={{backgroundColor:colors[collection]}}><ItemIcon size={15}/>{item.category}</span>
                <div className="flex gap-1">
                  <button onClick={()=>share(item)} title="Copy link" aria-label={"Copy link to "+item.title}><Link2 size={18}/></button>
                  <button aria-label={"Save "+item.title} aria-pressed={!!saved[item.id]} onClick={()=>{
                    save({...saved,[item.id]:!saved[item.id]});
                    setMessage(saved[item.id]?"Bookmark removed.":"Saved on this device.");
                  }}><Bookmark size={18} fill={saved[item.id]?"#ffcc36":"none"}/></button>
                </div>
              </div>
              {item.featured && <p className="mt-3 flex items-center gap-1 text-xs uppercase text-[#1246b5] font-bold"><Check size={14}/> Featured</p>}
              <h2 className="mt-5 text-[26px] font-extrabold tracking-tight leading-tight">{item.title}</h2>
              {item.credit && <p className="mt-2 text-sm text-[#1246b5] font-bold">{item.credit}</p>}
              <p className="mt-3 mb-6 text-[#43526b] leading-relaxed">{item.description}</p>
              <div className="mt-auto">
                {item.date && <p className="mb-3 text-sm font-bold">{board ? expired?"Closed ":"Apply by ":""}{formatDate(item.date)}</p>}
                <div className="flex flex-wrap items-center gap-4">
                  {item.link && !expired && <a href={item.link} target={external?"_blank":undefined} rel="noopener noreferrer" download={download||undefined}
                    className="inline-flex items-center gap-2 font-extrabold text-sm hover:underline">{action}{download?<Download size={17}/>:<ArrowUpRight size={17}/>}</a>}
                  {item.source && !expired && <a href={item.source} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-[#1246b5] hover:underline"><Code2 size={17}/> Source</a>}
                </div>
              </div>
            </div>
          </article>;
        })}
      </div>
      {!list.length && <div className="border-2 rounded-2xl bg-white text-center py-12 px-4">
        <h2 className="text-2xl font-bold">{!items.length?"Nothing published yet":showSaved?"No matching bookmarks":"No matching entries"}</h2>
        {(category||query||showSaved||archive) ? <button className="club-button mt-6" onClick={()=>{setCategory("");setQuery("");setShowSaved(false);setArchive(false);}}>Clear filters</button>
          : <Link href="/contact" className="club-button mt-6">Contact the club</Link>}
      </div>}
    </div>
  </div>;
}
