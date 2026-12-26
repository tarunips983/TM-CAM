"use strict";
// The drawer and input handling are shared with the Classic dashboard.
window.officePhone=(()=>{
 const phone=matchMedia("(max-width:760px)");
 const paths={
  Home:"M3 10 12 3l9 7v10H15v-6H9v6H3Z",
  Work:"M3 7h18v13H3ZM8 7V4h8v3M3 12h18M11 12v2h2v-2",
  PR:"M5 3h11l3 3v15H5ZM14 3v5h5M9 12h6M9 16h4",
  Files:"M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v10H2ZM2 10h20",
  Notes:"M5 5h9M19 13v7H4V5h2M9 15l1-4L19 2l3 3-9 9Z",
  close:"M6 6l12 12M6 18 18 6", menu:"M3 6h18M3 12h13M3 18h18",
  filters:"M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7ZM13 15h4v4h-4Z",
  tools:"M5 6h14M5 12h10M5 18h6M19 10v10m-3-3 3 3 3-3",
  more:"M5 12h.1m6.9 0h.1m6.9 0h.1",
  account:"M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2",
  assist:"m10 3 2.2 6.8L19 12l-6.8 2.2L10 21l-2.2-6.8L1 12l6.8-2.2ZM19 2v6M16 5h6",
  arrow:"m9 6 6 6-6 6",search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  Indents:"M5 5h14v16H5ZM9 3h6v4H9ZM9 12h6M9 16h4",
  Estimates:"M5 3h14v18H5ZM8 7h8M9 12h.5m5 0h.5M9 16h.5m5 0h.5",
  PO:"M4 4h2l3 12h10l2-9H7M11 20h.1M18 20h.1",AMC:"M3 6h18v15H3ZM7 3v6M17 3v6M3 11h18m-13 5 3 2 5-4"
 };
 const by=id=>document.getElementById(id);
 function icon(id){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");
  for(const [k,v] of Object.entries({viewBox:"0 0 24 24",width:22,height:22,fill:"none",stroke:"currentColor","stroke-width":id==="more"?3.6:1.8,"stroke-linejoin":"round","stroke-linecap":"round","aria-hidden":"true"}))svg.setAttribute(k,v);
  p.setAttribute("d",paths[id]);svg.append(p);return svg
 }
 function action(title,id,fn,cls=""){
  const b=document.createElement("button");b.type="button";b.className=cls;b.setAttribute("aria-label",title);b.title=title;b.append(icon(id));b.onclick=fn;return b
 }
 let close=()=>{},dock;
 function setupDrawer(panel,toggle,limit,background){
  const mobile=matchMedia(limit),veil=document.createElement("div");
  veil.className="nav-veil";veil.setAttribute("aria-hidden","true");document.body.append(veil);
  const bar=panel.querySelector(".brand")||document.createElement("div");
  if(!bar.parentNode){bar.className="drawer-title";bar.textContent="TM&CAM";panel.prepend(bar)}
  const exit=action("Close navigation","close",()=>close(),"close-nav");bar.append(exit);
  let open=false;
  function update(show,restore=true){
   const was=open;open=show&&mobile.matches;
   document.body.classList.toggle("drawer-open",open);
   panel.classList.toggle("is-shown",open);panel.inert=mobile.matches&&!open;
   for(const item of background)item.inert=open;
   toggle.setAttribute("aria-expanded",String(mobile.matches?open:!document.body.classList.contains("folded")));
   if(open){
    exit.focus({preventScroll:true});
    const active=panel.querySelector('[aria-current="page"]');
    panel.scrollTop=active&&active.offsetTop+active.offsetHeight>panel.clientHeight-32?Math.max(0,active.offsetTop-panel.clientHeight*.42):0;
   }else if(was&&restore)toggle.focus({preventScroll:true})
  }
  close=()=>update(false);
  toggle.onclick=()=>{
   if(mobile.matches)update(!open);
   else {document.body.classList.toggle("folded");update(false)}
  };
  mobile.addEventListener("change",()=>update(false,false));
  veil.onclick=()=>close();
  panel.addEventListener("click",e=>{if(open&&e.target.closest("nav a,nav button"))close()},true);
  document.addEventListener("keydown",e=>{if(open&&e.key==="Escape"){e.preventDefault();close()}});
  let swipe=null;
  panel.addEventListener("touchstart",e=>{swipe=open&&e.touches.length===1?e.touches[0]:null},{passive:true});
  panel.addEventListener("touchend",e=>{
   const t=e.changedTouches[0];
   if(open&&swipe&&t&&swipe.clientX-t.clientX>70&&Math.abs(t.clientY-swipe.clientY)<38)close();
   swipe=null
  },{passive:true});
  update(false)
 }
 function searchKeys(){
  document.addEventListener("keydown",e=>{
   if(e.key==="Enter"&&!e.isComposing&&e.target.matches('input[type="search"]')&&!e.defaultPrevented){e.preventDefault();e.target.blur()}
  });
 }
 function classic(){
  setupDrawer(by("classic-pages"),by("menuToggle"),"(max-width:700px)",[document.querySelector("main"),document.querySelector("header"),document.querySelector(".skip")]);
  searchKeys()
 }
 function sheet(title,buttons,withSort=false){
  const d=E("dialog",null,"phone-sheet"),heading=E("h2",title);
  d.setAttribute("aria-label",title);
  d.append(box("sheet-caption",heading,action("Close actions","close",()=>d.close())));
  if(title==="More actions"&&officeActivity.syncText())d.append(E("p",officeActivity.syncText(),"sync-time"));
  if(withSort){
   const layout=by("content").querySelector(".desk-tools select").cloneNode(true);layout.value=mode;layout.onchange=()=>{mode=layout.value;d.close();draw()};d.append(label("Register view",layout));
   const sortBy=opt(["Date","_at","Title","Amount","Status","Due date","PR number","PO number"],sort);
   sortBy.remove(0);for(const o of sortBy.options)o.textContent=headingFor(o.value);
   const direction=btn(dir===1?"Ascending":"Descending",()=>{dir=-dir;deskPosition=0;d.close();draw()});
   sortBy.onchange=()=>{sort=sortBy.value;deskPosition=0;d.close();draw()};
   d.append(box("sort-phone",label("Sort by",sortBy),direction));
  }
  for(const source of buttons){
   if(source.hidden)continue;
   const link=btn(source.textContent,()=>{d.close();source.click()});
   link.disabled=!!source.disabled;link.append(icon("arrow"));d.append(link)
  }
  d.onclick=e=>{if(e.target===d&&e.clientY<d.getBoundingClientRect().top)d.close()};
  d.onclose=()=>d.remove();document.body.append(d);d.showModal()
 }
 function start(){
  dock=box("phone-dock");dock.setAttribute("role","navigation");dock.setAttribute("aria-label","Quick access");
  for(const [tab,title] of [["Overview","Home"],["Master work","Work"],["PR","PR"],["Documents","Files"],["Notes","Notes"]]){
   const b=action(title,title,()=>go(tab));b.dataset.page=tab;b.append(E("span",title));dock.append(b)
  }
  document.body.append(dock);
  setupDrawer(by("office-pages"),by("menu"),"(max-width:960px)",[document.querySelector("main"),dock]);
  searchKeys();
  const header=document.querySelector("header"),search=by("search"),assist=by("assist");
  by("menu").replaceChildren(icon("menu"));
  assist.setAttribute("aria-label","Ask office");assist.replaceChildren(icon("assist"),E("span","Ask office"));
  const user=action("Account options","account",()=>sheet("Workspace",[header.querySelector("a"),by("exit")]),"phone-only");
  header.append(user);
  const lens=icon("search");lens.classList.add("search-lens");
  const field=box("global-field",lens);search.before(field);field.append(search);
  const desktopHint=search.placeholder;
  const size=()=>{search.placeholder=phone.matches?"Search all registers":desktopHint};
  size();if(phone.matches)mode="Cards";
  phone.addEventListener("change",()=>{
   size();
   if(mode==="Table"&&phone.matches)mode="Cards";
   if(!phone.matches&&mode==="Cards")mode="Table";
   document.querySelector(".phone-sheet[open]")?.close();
   if(!document.querySelector("dialog[open]")&&!importTabs.includes(view))render()
  });
 }
 function heading(h){
  const meta=h.querySelector("h1")?.parentElement;
  if(meta)meta.append(E("span",officeActivity.syncText(),"sync-time"));
  for(const item of dock.children){
   if(item.dataset.page===view&&!query)item.setAttribute("aria-current","page");else item.removeAttribute("aria-current")
  }
  const filter=h.querySelector(".mobile-filters");
  if(filter){
   filter.setAttribute("aria-label","Filters");filter.setAttribute("aria-expanded",String(document.body.classList.contains("filter-open")));
   filter.setAttribute("aria-controls","filters");filter.replaceChildren(icon("filters"));
   filter.classList.toggle("has-filters",Object.values(f).some(Boolean))
  }
  if(["Documents","Others"].includes(view)&&canCreate()){
   const upload=Array.from(h.children).find(el=>el.textContent==="↑ Add files");
   if(upload)upload.classList.add("phone-upload")
  }
  const secondary=Array.from(h.querySelectorAll("button:not(.primary):not(.mobile-filters):not(.phone-upload)"));
  for(const b of secondary)b.classList.add("secondary-phone");
  officeActivity.syncLabel();
  if(secondary.length)h.append(action("More actions","more",()=>sheet("More actions",secondary),"phone-only"));
 }
 function tools(top,bar){
  const more=top.querySelector(".phone-tools")||action("Register tools","tools",null,"phone-only phone-tools");
  more.onclick=()=>sheet("Register tools",Array.from(bar.querySelectorAll("button")),true);
  if(!more.parentNode)top.insertBefore(more,top.querySelector("input").nextSibling);
  more.setAttribute("aria-haspopup","dialog");
 }
 function overview(){
  const first=content.querySelector(".cards");
  const links=box("quick-registers");
  for(const t of ["Indents","Estimates","PO","AMC"]){
   const b=action(t,t,()=>go(t));b.append(E("span",t));links.append(b)
  }
  first.after(links);
  const extra=content.querySelectorAll(".cards")[1];
  function group(panel,title,id){
   panel.id=id;
   const toggle=btn(title,()=>toggle.setAttribute("aria-expanded",String(toggle.getAttribute("aria-expanded")!=="true")),"phone-only metric-group");
   toggle.append(icon("arrow"));toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-controls",id);panel.before(toggle)
  }
  if(extra&&extra!==first){
   extra.classList.add("extra-metrics");
   group(extra,"All work counts","work-counts");
   group(content.lastElementChild,"Trends and spending","work-trends")
  }
 }
 function animateView(){
  officeActivity.enter(by("content"))
 }
 return {classic,start,heading,tools,overview,animateView,closeDrawer:()=>close()}
})();
