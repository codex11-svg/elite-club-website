import test from "node:test";
import assert from "node:assert/strict";
import { orderEntries, safeLink, validateEntry } from "../src/lib/discover.ts";

const sample = { id:"one",collection:"opportunities",title:"Club workshop",description:"Present a demo",category:"Talk",credit:"Team",date:"2027-03-20",image:"",source:"",link:"/contact",draft:false,featured:false };

test("opportunities remain current on the closing day and expired features sort last",()=>{
  const old = {...sample,id:"old",featured:true,date:"2027-03-19"};
  const next = {...sample,id:"next",date:"2027-03-24"};
  assert.deepEqual(orderEntries([old,next,sample],"2027-03-20").map(x=>x.id),["one","next","old"]);
});

test("publishing requires a usable destination and valid date",()=>{
  assert.equal(validateEntry(sample),"");
  assert.ok(validateEntry({...sample,date:"2027-02-29"}));
  assert.ok(validateEntry({...sample,link:""}));
  assert.equal(validateEntry({...sample,link:"",draft:true}),"");
  for (const url of ["https://example.org/guide","/guides/lab.csv","/join?quiz=1"]) assert.ok(safeLink(url));
  for (const url of ["//example.org","javascript:void(0)","https://","/api/content","/\\foo"]) assert.equal(safeLink(url),false);
});
