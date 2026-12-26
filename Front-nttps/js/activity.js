"use strict";
// One visible status for overlapping work. User changes take priority over reads.
window.officeActivity=(()=>{
 const jobs=new Set(),locks=new WeakMap(),reduced=matchMedia("(prefers-reduced-motion: reduce)");
 const node=(type,cls,text)=>{const el=document.createElement(type);el.className=cls;if(text)el.textContent=text;return el};
 const panel=node("div","work-status"),dot=node("span","work-spinner"),copy=node("div","work-copy"),title=node("strong",""),hint=node("span","work-hint");
 panel.setAttribute("role","status");panel.setAttribute("aria-live","polite");panel.setAttribute("aria-atomic","true");dot.setAttribute("aria-hidden","true");
 copy.append(title,hint);panel.append(dot,copy);
 let timer,receipt,receivedAt=0,lastSync=0;
 function dialogNow(){return Array.from(document.querySelectorAll("dialog[open]")).at(-1)}
 function display(){
  clearTimeout(timer);
  const pending=[...jobs].filter(x=>x.ready<=Date.now()),write=pending.filter(x=>x.write).at(-1);
  const success=!write&&receipt&&Date.now()-receivedAt<2300;
  const current=write||(success?null:pending.at(-1));
  if(!success&&!current){panel.remove();return}
  const parent=dialogNow()||document.body;
  if(panel.parentNode!==parent)parent.append(panel);
  panel.classList.toggle("is-saved",!!success);
  const elapsed=current?Math.floor((Date.now()-current.start)/1000):0;
  const label=success?receipt:current.label;
  const sub=success?"":elapsed>=8?(current.write?"Still working. No need to submit again.":"Waiting for the server…"):"";
  if(title.textContent!==label)title.textContent=label;
  if(hint.textContent!==sub)hint.textContent=sub;
  if(success)timer=setTimeout(display,Math.max(10,2310-Date.now()+receivedAt));
  else if(elapsed<8)timer=setTimeout(display,Math.max(20,8010-Date.now()+current.start))
 }
 function lock(dialog){
  if(!dialog||locks.has(dialog))return ()=>{};
  const before=document.activeElement;
  const parts=Array.from(dialog.children).filter(x=>x!==panel&&!x.inert);
  for(const part of parts)part.inert=true;
  const stop=e=>e.preventDefault();
  dialog.addEventListener("cancel",stop);dialog.setAttribute("aria-busy","true");dialog.classList.add("is-committing");
  locks.set(dialog,true);
  return ()=>{
   locks.delete(dialog);dialog.removeEventListener("cancel",stop);dialog.removeAttribute("aria-busy");dialog.classList.remove("is-committing");
   for(const part of parts)part.inert=false;
   if(dialog.open&&before?.isConnected&&dialog.contains(before))before.focus({preventScroll:true})
  }
 }
 function begin(label,{write=false,freeze=false,delay=0,button=null}={}){
  const start=Date.now(),job={label,start,ready:start+delay,write};
  const release=freeze?lock(dialogNow()):()=>{};
  if(write)receipt="";
  jobs.add(job);if(button)button.classList.add("is-waiting");
  const kickoff=delay?setTimeout(display,delay):0;
  if(!delay)display();
  return {
   change(next){if(jobs.has(job)){job.label=next;job.start=Date.now();display()}},
   end(saved){
    if(!jobs.delete(job))return;
    clearTimeout(kickoff);release();if(button)button.classList.remove("is-waiting");
    if(saved){receipt=saved;receivedAt=Date.now()}
    display()
   }
  }
 }
 async function during(label,fn,opts){
  const task=begin(label,opts);
  try{return await fn()}finally{task.end()}
 }
 function problem(e,write=false){
  if(["TimeoutError","AbortError","TypeError","SyntaxError"].includes(e?.name)||e?.uncertain)
   return write?"No save confirmation. Refresh and check the register before submitting again.":"Could not load data. Check your connection and retry.";
  return e?.message||"Could not complete the request."
 }
 function syncText(){return lastSync?"Updated "+new Date(lastSync).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",second:"2-digit"}):""}
 function syncLabel(){
  const refresh=document.querySelector("#refresh,#heading .secondary-phone");
  if(refresh&&lastSync)refresh.title=syncText();
  const stamp=document.querySelector("#heading .sync-time");
  if(stamp)stamp.textContent=syncText()
 }
 function enter(el){
  if(!el||reduced.matches)return;
  el.animate([{opacity:.55,translate:"0 7px"},{opacity:1,translate:"0 0"}],{duration:230,easing:"cubic-bezier(.18,.72,.24,1)"})
 }
 // Animate at the touch point without modifying the button's text or layout.
 document.addEventListener("pointerdown",e=>{
  if(reduced.matches||!e.isPrimary||e.button!==0)return;
  const b=e.target.closest?.("button:not(:disabled),nav a");
  if(!b||b.closest(".writer,.file-viewer,.viewport,.print-dialog"))return;
  const box=b.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
  if(box.width<24||box.height<24)return;
  const effect=node("span","touch-wave");effect.setAttribute("aria-hidden","true");
  Object.assign(effect.style,{left:box.left+"px",top:box.top+"px",width:box.width+"px",height:box.height+"px",borderRadius:getComputedStyle(b).borderRadius,background:getComputedStyle(b).color});
  (b.closest("dialog")||document.body).append(effect);
  const point=" at "+x+"px "+y+"px)";
  const wave=effect.animate([{clipPath:"circle(2px"+point,opacity:.18},{clipPath:"circle("+Math.ceil(Math.hypot(box.width,box.height))+"px"+point,opacity:0}],{duration:380,easing:"ease-out"});
  wave.onfinish=wave.oncancel=()=>effect.remove()
 },{passive:true});
 window.addEventListener("beforeunload",e=>{if([...jobs].some(j=>j.write)){e.preventDefault();e.returnValue=""}});
 document.addEventListener("close",()=>{if(panel.isConnected)display()},true);
 function connection(){
  document.body.classList.toggle("office-offline",!navigator.onLine);
  if(!navigator.onLine&&!document.querySelector(".offline-note")){
   const msg=node("div","offline-note","Offline · Reconnect before saving");msg.setAttribute("role","alert");document.body.append(msg)
  }
  if(navigator.onLine)document.querySelector(".offline-note")?.remove()
 }
 window.addEventListener("offline",connection);window.addEventListener("online",connection);connection();
 function synced(){lastSync=Date.now();syncLabel()}
 return {begin,during,problem,synced,syncText,syncLabel,enter}
})();
