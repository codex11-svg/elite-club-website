"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Pencil, Plus, Trash2 } from "lucide-react";
import { collections, sections, validateEntry, type Collection, type Entry } from "@/lib/discover";
import type { Board } from "@/lib/discoverStore";

const blank = (collection:Collection):Entry => ({
  id:"",collection,title:"",description:"",date:"",credit:"",category:"",link:"",source:"",image:"",draft:true,featured:false,
});

export default function DiscoverManager() {
  const [collection,setCollection]=useState<Collection>("projects");
  const [board,setBoard]=useState<Board>();
  const [draft,setDraft]=useState<Entry>();
  const [pending,setPending]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const meta=sections[collection];

  useEffect(()=>{
    const controller = new AbortController();
    fetch("/api/discover",{cache:"no-store",signal:controller.signal}).then(async res=>{
      const result=await res.json();
      if (!res.ok) return setError(result.error);
      setBoard(result);
    }).catch(()=>{if(!controller.signal.aborted) setError("Unable to load student hub.");});
    return ()=>controller.abort();
  },[]);

  async function save(item:Entry,action="save") {
    if(!board || pending) return;
    if(action==="delete" && !confirm("Delete “"+item.title+"” from the student hub?")) return;
    const invalid=action==="save" && validateEntry(item);
    if(invalid) return setError(invalid);
    setPending(true);
    setMessage("");
    setError("");
    try {
      const res=await fetch("/api/discover",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action,id:item.id,item,version:board.version}),
      });
      const result=await res.json();
      if(!res.ok) return setError(result.error);
      setBoard(result);
      setDraft(undefined);
      setMessage(action==="delete"?"Entry deleted.":item.draft?"Draft saved.":"Entry published.");
    } catch { setError("Save failed. Your changes are still in the editor."); }
    finally { setPending(false); }
  }

  const list=board?.items.filter(item=>item.collection===collection)??[];
  return <section className="border-2 border-[#091529] shadow-[4px_4px_#091529] rounded-3xl bg-white p-4 sm:p-7 space-y-5">
    <div className="flex flex-wrap justify-between gap-3 items-center">
      <h2 className="text-3xl font-black tracking-tight">Student hub</h2>
      <a href={"/"+collection} target="_blank" rel="noopener noreferrer" className="flex gap-1 text-sm items-center font-bold text-[#1246b5]">
        View {meta.name.toLowerCase()} <ArrowUpRight size={16}/>
      </a>
    </div>
    <div className="flex flex-wrap gap-2">
      {collections.map(key=><button key={key} type="button" aria-pressed={collection===key} disabled={!!draft || pending}
        className="text-sm font-bold rounded-xl px-3 py-2 bg-[#e4ecfa] aria-pressed:bg-[#1246b5] aria-pressed:text-white cursor-pointer disabled:cursor-default"
        onClick={()=>{setCollection(key);setMessage("");setError("");}}>{sections[key].name}</button>)}
    </div>
    {message && <p role="status" className="font-bold text-[#0E705B]">{message}</p>}
    {error && <p role="alert" className="font-bold text-red-700">{error}</p>}
    {!board && !error && <p>Loading collections…</p>}
    {board && (draft ? <form className="hub-form" onSubmit={event=>{event.preventDefault();void save(draft);}}>
      <h3 className="font-black text-xl sm:col-span-2">{draft.id?"Edit entry":"New entry"} · {meta.name}</h3>
      {(["title","category","credit","date","link","image","source"] as const).map(key=>{
        const labels={
          title:"Title",category:"Category",credit:collection==="projects"?"Team or technology":"Credit or organizer",
          date:collection==="opportunities"?"Deadline (India time)":"Date",
          link:collection==="resources"?"Resource link":collection==="opportunities"?"Application or information link":"Main link",
          image:"Public cover image URL",source:"Source code URL",
        };
        if (key==="source" && collection!=="projects") return null;
        return <label key={key} className="grid gap-2">{labels[key]}
          <input type={key==="date"?"date":"text"} value={draft[key]} required={key==="title"||key==="category"}
            placeholder={["link","image","source"].includes(key)?"https://… or /path":""}
            maxLength={key==="category"?40:["title","credit"].includes(key)?90:2000}
            onChange={e=>setDraft({...draft,[key]:e.target.value})}/>
        </label>;
      })}
      <label className="grid gap-2 sm:col-span-2">Description
        <textarea rows={4} required maxLength={650} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/>
      </label>
      <div className="flex gap-5 sm:col-span-2 flex-wrap">
        <label className="flex items-center gap-2"><input type="checkbox" checked={draft.featured} onChange={e=>setDraft({...draft,featured:e.target.checked})}/>Feature first</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={draft.draft} onChange={e=>setDraft({...draft,draft:e.target.checked})}/>Keep as draft</label>
      </div>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button disabled={pending} className="club-button primary">{pending?"Saving…":draft.draft?"Save draft":"Publish"}</button>
        <button type="button" disabled={pending} className="club-button" onClick={()=>{setDraft(undefined);setError("");}}>Cancel</button>
      </div>
    </form> : <>
      <button className="club-button primary" disabled={pending} onClick={()=>{setMessage("");setDraft(blank(collection));}}><Plus size={16}/>Add entry</button>
      {list.length===0 && <p>No entries in this section.</p>}
      {list.map(item=><div className="flex gap-3 py-4 border-t border-slate-200 items-center flex-wrap" key={item.id}>
        <div className="flex-1 min-w-40 break-words">
          <h3 className="text-lg font-bold">{item.title}</h3>
          <p className="text-sm text-[#43526B]">{item.draft?"Draft":"Published"} · {item.category}{item.featured?" · Featured":""}</p>
        </div>
        <button disabled={pending} className="p-2 rounded-lg font-bold flex gap-1.5 items-center cursor-pointer bg-[#e4ecfa]" onClick={()=>{setMessage("");setDraft(item);}}><Pencil size={16}/> Edit</button>
        <button disabled={pending} aria-label={"Delete "+item.title} className="p-3 rounded-lg text-red-700 bg-red-50 cursor-pointer" onClick={()=>save(item,"delete")}><Trash2 size={16}/></button>
      </div>)}
    </>)}
  </section>;
}
