// Use the isolated development cluster created by scripts/local-db.sh.
// Start our own app and scratch database. Never use a supplied deployment URL.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import { createServer } from "node:http";
import { Client } from "pg";

const password = (await readFile(homedir() + "/.elite-club-local/password", "utf8")).trim();
const url = "postgresql://elite:" + password + "@127.0.0.1:56648/";
const name = "integration_" + randomBytes(8).toString("hex");
const owner = randomBytes(32).toString("hex");
const cron = randomBytes(32).toString("hex");
const root = new Client({ connectionString: url + "postgres" });
const db = new Client({ connectionString: url + name });
await root.connect();
await root.query("CREATE DATABASE " + name);
// Exercise the installed Blob SDK with an isolated local endpoint and dummy credentials.
const mediaFiles = new Map();
const storage = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const parts = [];
  for await (const part of req) parts.push(part);
  const bytes = Buffer.concat(parts);
  res.setHeader("Content-Type", "application/json");
  if (req.method === "PUT") {
    const pathname = url.searchParams.get("pathname");
    const file = {pathname, url:"https://audit.public.blob.vercel-storage.com/" + pathname,
      size:bytes.length, uploadedAt:new Date(), contentType:"image/jpeg"};
    mediaFiles.set(file.url, file);
    return res.end(JSON.stringify(file));
  }
  if (req.method === "GET") {
    const files = [...mediaFiles.values()].filter(file => file.pathname.startsWith(url.searchParams.get("prefix")));
    const index = Number(url.searchParams.get("cursor"));
    return res.end(JSON.stringify({blobs:files.slice(index,index+1), cursor:String(index+1), hasMore:index+1<files.length}));
  }
  if (url.pathname === "/delete") {
    for (const key of JSON.parse(bytes).urls) mediaFiles.delete(key);
    return res.end("{}");
  }
  res.writeHead(400).end("{}");
});
let server;
try {
  storage.listen(0, "127.0.0.1");
  await once(storage, "listening");
  await db.connect();
  await db.query(await readFile("scripts/private.sql", "utf8"));
  await db.end();
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3191"], {
    env: { ...process.env, BLOB_READ_WRITE_TOKEN:"vercel_blob_rw_audit_localtest",
      VERCEL_BLOB_API_URL:"http://127.0.0.1:" + storage.address().port, DATABASE_URL: url + name, ADMIN_UPLOAD_KEY: owner, CRON_SECRET: cron,
      SESSION_SECRET: randomBytes(32).toString("hex") },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw new Error("Test server stopped. Check build and port 3191.");
    if (await fetch("http://127.0.0.1:3191/api/health").catch(() => null)) break;
    await wait(100);
  }
  await exerciseMembership();
} finally {
  if (server && server.exitCode === null) {
    const exited = once(server, "exit");
    server.kill();
    await exited;
  }
  storage.close();
  await root.query("DROP DATABASE " + name + " WITH (FORCE)");
  await root.end();
}

async function exerciseMembership() {
const base='http://127.0.0.1:3191/api/';
let cookie;
async function request(route, body, authorized=false, method=body?'POST':'GET', expected=200){
 const res=await fetch(base+route,{method, headers:{'Content-Type':'application/json',...(authorized?{cookie}:{}),...(route==='cron/backup'?{authorization:'Bearer '+cron}:{})},body:body?JSON.stringify(body):undefined})
 if(route==='auth/login'){cookie=res.headers.get('set-cookie')?.split(';')[0];assert.ok(res.headers.get('set-cookie')?.includes('HttpOnly'))}
 const data=await res.json()
 assert.equal(res.status,expected,route+' '+(data.error||''));return data
}
await request('auth/login',{password:owner})
await request("admin/setup",null,false,"GET",403)
const setup = await request("admin/setup",null,true)
assert.equal(setup.checks[0][1],true)
assert(!JSON.stringify(setup).includes(owner))
await request("discover",null,false,"GET",403)
const start=await request("discover",null,true)
const item={...start.items[0],title:"Private project marker",draft:true}
const created=await request("discover",{action:"save",version:start.version,item},true)
const id=created.items[0].id
const page=async()=> (await fetch("http://127.0.0.1:3191/projects")).text()
assert(!(await page()).includes(item.title))
await request("discover",{action:"save",id,version:start.version,item},true,"POST",409)
const published=await request("discover",{action:"save",id,version:created.version,item:{...item,draft:false}},true)
assert((await page()).includes(item.title))
await request("discover",{action:"delete",id,version:published.version},true)
assert(!(await page()).includes(item.title))
console.log("Owner publishing, private drafts, stale edits and deletion passed")
async function upload(category, status = 200) {
  const body = new FormData();
  body.append("category", category);
  body.append("file", new Blob([await readFile("public/faculty/dr-geeta-desai.jpg")], {type:"image/jpeg"}), "demo.jpg");
  const res = await fetch(base+"media",{method:"POST",headers:{cookie},body});
  assert.equal(res.status,status);
  return res.json();
}
const poster = await upload("events");
const unused = await upload("events");
for (const folder of ["team","faculty","showcase"]) await upload(folder);
assert.equal(mediaFiles.size,5);
const firstPage = await request("media?category=events&paging=cursor",null,true);
assert(firstPage.cursor);
const nextPage = await request("media?category=events&paging=cursor&cursor="+firstPage.cursor,null,true);
assert.equal(nextPage.blobs[0].url,unused.url);
assert.equal(nextPage.cursor,null);
await request("media",{url:unused.url},true,"DELETE");
assert(!mediaFiles.has(unused.url));
await request("media",{url:"https://example.org/team/demo.jpg"},true,"DELETE",400);
let event={id:41,title:"Campus open lab",date:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date()),time:"10 AM",type:"Workshop",image:poster.url,description:"Test",venue:"Lab",clubRegistration:true,spots:1,registered:0,isPast:false}
await request('content',{section:'events',data:[event,{...event,id:42,isDraft:true,title:"Private draft"}]},true)
await request("media",{url:poster.url},true,"DELETE",409);
assert(mediaFiles.has(poster.url));
const pub=await request('content')
assert.equal(pub.events.length,1);assert(!pub.activityLog);assert.equal((await request('content?editor=1',null,true)).events.length,2)
const ownerCookie = cookie;
const faq = {id:1,question:"When?",answer:"Friday"};
const faqData = {section:"faqs",data:[faq]};
await request("content",faqData,true);
await request("content",{action:"import",data:{faqs:[],events:[null]}},true,"POST",400);
assert.deepEqual((await request("content")).faqs,[faq]);
await request("content",{section:"faqs"},true,"DELETE");
assert.equal((await request("content")).faqs,undefined);
await request("content",{action:"import",data:{faqs:[faq]}},true);
assert.deepEqual((await request("content")).faqs,[faq]);
const pwd = randomBytes(16).toString("hex");
const user = {name:"Test Editor",password:pwd,allowedSections:["faqs","events"],draftOnly:true,canDelete:false};
const added = await request("content",{action:"upsertUser",user},true);
const staffId = added.users[0].id;
assert(!JSON.stringify(added).includes(pwd));
await request("auth/login",{user:user.name,password:pwd});
let staffCookie=cookie;
await request("media?category=team",null,true,"GET",403);
await upload("faculty",403);
await upload("events");
await request("media",{url:poster.url},true,"DELETE",403);
console.log("Media uploads, pagination, permissions and deletion safeguards passed");
await request("content",{section:"faqs",data:[]},true,"POST",403);
await request("content",{action:"clearLog"},true,"POST",403);
await request("content",{section:"mediaGallery",data:[]},true,"POST",403);
const updated=await request("content",{section:"faqs",data:[{...faq,answer:"Monday"}]},true);
assert(!updated.content.activityLog && !updated.content.adminUsers);
const events=(await request("content?editor=1",null,true)).events;
await request("content",{section:"events",data:[...events,{...event,id:43,title:"Needs owner approval"}]},true);
assert.deepEqual((await request("content")).events.map(e=>e.id),[41]);
cookie=ownerCookie;
await request("content",{action:"upsertUser",user:{id:staffId,readOnly:true}},true);
cookie=staffCookie;
await request("content",faqData,true,"POST",403);
await request("workspace",{key:"tasks",value:[]},true,"PUT",403);
cookie=ownerCookie;
const replacementPassword=randomBytes(16).toString("hex");
await request("content",{action:"upsertUser",user:{id:staffId,password:replacementPassword}},true);
cookie=staffCookie;
await request("content?editor=1",null,true,"GET",401);
await request("auth/login",{user:user.name,password:replacementPassword});
staffCookie=cookie;
cookie=ownerCookie;
await request("content",{action:"deleteUser",userId:staffId},true);
cookie=staffCookie;
await request("content?editor=1",null,true,"GET",401);
cookie=ownerCookie;
const task={id:"example",title:"Book a lab",status:"todo"};
await Promise.all([request("workspace",{key:"tasks",value:[task]},true,"PUT"),
 request("workspace",{key:"bookmarks",value:[]},true,"PUT")]);
const ws=(await request("workspace",null,true)).workspace;
assert.deepEqual(ws.tasks,[task]);
assert.deepEqual(ws.bookmarks,[]);
await request("workspace",{patch:{tasks:[]},previous:{tasks:[]}},true,"PUT",409);
await request("workspace",{patch:{tasks:[]},previous:{tasks:[task]}},true,"PUT");
console.log("Admin restore, role changes, draft approvals, workspace updates and stale saves passed");
await request('passes?passId=25EC01',null,false,'GET',410)
await request('passes',null,false,'GET',401)
await request('workspace',null,false,'GET',401)
await request('attendance',null,false,'GET',401)
await request('passes',{action:'lookup',code:'25EC01'},false,'POST',401)
console.log("Private routes, public filtering and cookie login passed")
let codes=[]
for(const detail of ['25EC01','25EC02']){
 let {accessCode}=await request('passes',{detail,name:'Demo '+detail,group:'IoT'})
 codes.push(accessCode)
 let {pass}=await request('passes',{action:'lookup',code:accessCode})
 assert.equal(pass.status,'pending')
 await request('participation',{eventId:41,action:'register',code:accessCode},false,'POST',403)
 await request('passes',{passId:detail,status:'approved'},true,'PATCH')
}
const results=await Promise.all(codes.map(code=>fetch(base+'participation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'register',eventId:41,code})})))
assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
let code=codes[results.findIndex(r=>r.ok)]
console.log("Approval gate and simultaneous last-seat reservation passed")
let scan=await request('participation',{eventId:41,action:'open'},true)
let checkin={eventId:41,action:'checkin',code,token:scan.token}
await request('participation',{...checkin,token:''},false,'POST',403)
await request('participation',checkin)
await request('participation',checkin)
assert.equal((await request('participation',null,true)).stats[0].attended,1)
const {pass}=await request('passes',{action:'lookup',code})
assert.ok(pass.registrations[0].attendedAt)
const rotated=await request('passes',{passId:pass.passId,status:'rotate'},true,'PATCH')
await request('passes',{action:'lookup',code},false,'POST',401)
await request('passes',{action:'lookup',code:rotated.accessCode})
assert.equal((await request('cron/backup')).paths.length,2)
await request('auth/logout',{},true)
console.log('Check-in, attendance, private backup and code replacement passed')
}
