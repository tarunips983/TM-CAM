"use strict";
// Short-lived encrypted handoff between the share POST and a single app window.
// The key travels only in the local URL fragment. No document or key in server URLs.
self.officeTransfer=(()=>{
 const name="tmcam-incoming-v1",lifetime=300000;
 const address=id=>new URL("/.incoming/"+id,self.location.origin).href;
 const valid=t=>/^[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(t);
 const expired=r=>!r||!(Number(r.headers.get("X-Expires"))>Date.now());
 async function cleanup(){
  try{
   if(!await caches.has(name))return;
   const cache=await caches.open(name);
   for(const req of await cache.keys())if(expired(await cache.match(req)))await cache.delete(req)
  }catch{}
 }
 async function store(files){
  await cleanup();
  const id=crypto.randomUUID(),iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await crypto.subtle.generateKey({name:"AES-GCM",length:256},true,["encrypt"]);
  const bytes=new Uint8Array(await crypto.subtle.exportKey("raw",key));
  const body=new FormData();for(const f of files)body.append("documents",f,f.name);
  const envelope=new Response(body);
  const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,await envelope.arrayBuffer());
  const cache=await caches.open(name);
  await cache.put(address(id),new Response(new Blob([iv,cipher]),{headers:{"X-Expires":String(Date.now()+lifetime),"X-Form":envelope.headers.get("Content-Type")}}));
  return id+"."+Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("")
 }
 async function take(ticket,permitted){
  if(!valid(ticket))throw Error("Invalid transfer");
  const [id,secret]=ticket.split("."),cache=await caches.open(name),url=address(id);
  const saved=await cache.match(url);
  if(!saved||!await cache.delete(url)||expired(saved)||!permitted)return [];
  const key=await crypto.subtle.importKey("raw",Uint8Array.from(secret.match(/../g),h=>parseInt(h,16)),"AES-GCM",false,["decrypt"]);
  const data=await saved.arrayBuffer();
  const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:data.slice(0,12)},key,data.slice(12));
  const form=await new Response(plain,{headers:{"Content-Type":saved.headers.get("X-Form")}}).formData();
  return form.getAll("documents")
 }
 return {store,take,cleanup,valid}
})();
