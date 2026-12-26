"use strict";
// Only handle the dedicated incoming share. Never cache pages, sessions or API traffic.
importScripts("/js/transfer.js");
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil(Promise.all([self.clients.claim(),officeTransfer.cleanup()])));
self.addEventListener("fetch",event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=="POST"||url.origin!==self.location.origin||url.pathname!=="/receive-files")return;
 event.respondWith(receive(req))
});
async function receive(req){
 const back=hash=>Response.redirect(new URL("/smart.html#"+hash,self.location.origin),303);
 try{
  if(req.mode!=="navigate"||!req.headers.get("Content-Type")?.startsWith("multipart/form-data"))return back("share-failed");
  if(Number(req.headers.get("Content-Length"))>52*1024*1024)return back("share-large");
  const files=(await req.formData()).getAll("documents").filter(f=>f instanceof File);
  if(!files.length)return back("share-failed");
  if(files.length>20||files.reduce((size,f)=>size+f.size,0)>48*1024*1024)return back("share-large");
  return back("inbox-"+await officeTransfer.store(files))
 }catch{return back("share-failed")}
}
