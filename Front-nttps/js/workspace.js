"use strict";
const el = id => document.getElementById(id);
const views = {overview:["Overview","◈"],indents:["Indents","▤"],estimates:["Estimates","▧"],amc:["AMC","◷"],workflow:["Workflow","⇄"],excel:["Import Excel","▦"],actions:["Office actions","☷"],templates:["Templates","▣"],tools:["Office tools","⊞"]};
const stages = ["PR Created","Sent","Under review","Completed"];
const kinds = ["Follow-up","PO / invoice","Maintenance / MOM","Letter / approval","SAP process note"];
const indentFields = {prNo:"PR number",workName:"Work / material description",amount:"Indent amount",subDivision:"Sub-division",divisionLabel:"Division",recordType:"Record type",prDate:"PR date",budgetHead:"Budget head",poNo:"PO number",prDate2:"PO date",firmName:"Firm",pageNo:"Register page",highValueSpares:"High-value spares",remarks:"Remarks"};
const estimateFields = {estimateNo:"Estimate number",description:"Description",prNo:"PR number",division:"Division",poNo:"PO number",grossAmount:"Gross amount",netAmount:"Net amount",tspec:"Technical specification",contractor:"Contractor",loaNo:"LOA number",loa2:"Additional LOA",billingDoc:"SAP billing document",mbookNo:"Measurement book",regPg:"Register page",backCharging:"Back charging",dates:"Dates",estimateAmount:"Estimate amount",poAmount:"PO amount",eOfficeRef:"E-Office reference",status:"Status"};
const actionFields = {kind:"Type",title:"Title",pr_no:"Linked PR number",owner_section:"Responsible section",due_date:"Due date",notes:"Details"};
const data = {indents:[],estimates:[],actions:[]};
let registerSheets=[];
let requestedAmcYear="";
let errors={}, page=1, view="overview", busy=false, loaded=false;
const signedIn=!!localStorage.getItem("adminToken");
let profile={};try { profile=JSON.parse(localStorage.getItem("loggedUser") || "{}") || {}; } catch {}
const canEdit=profile.role==="admin";
function node(tag,text,cls) {const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
function button(label,action,cls) {const b=node("button",label,cls);b.type="button";b.onclick=action;return b;}
function link(label,href,cls="button"){const a=node("a",label,cls);a.href=href;return a;}
function statusOf(r,type){if(type==="actions")return r.completed?"Completed":r.due_date&&r.due_date<today()?"Overdue":"Pending";if(type==="estimates")return r.status||"Pending";return /^(completed|closed)$/i.test((r.status||"").trim())?"Completed":r.prStatus||"PR Created";}
function today(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
const money=v=>v==null||v===""?"—":Number.isFinite(Number(String(v).replaceAll(",","")))?"₹"+Number(String(v).replaceAll(",","")).toLocaleString("en-IN"):String(v);
function selectedType(){return view==="actions"||view==="estimates"?view:"indents";}
function jump(v){location.hash=v;}
function openDialog(title){el("dialogTitle").textContent=title;el("dialogBody").replaceChildren();el("dialogStatus").textContent="";if(!el("dialog").open)el("dialog").showModal();return el("dialogBody");}
el("close").onclick=()=>el("dialog").close();
function message(text){el("dialogStatus").textContent=text;}
function selectOptions(select,items){select.replaceChildren(...items.map(([label,value])=>new Option(label,value)));}
async function api(path,method="GET",body){const response=await window.tmRequest(path,{method,...(body?{headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});return response.json();}
let queuedRead=false;
async function refresh(){
  if(!signedIn)return;
  if(busy){queuedRead=true;return}
  busy=true;
  const progress=officeActivity.begin("Loading division records…",{delay:loaded?220:0});
  try{
  el("refresh").disabled=true;el("notice").textContent="Loading division records…";
  const keys=Object.keys(data), paths=["/records","/estimates","/work-actions"];
  const requests=keys.map(async(key,i)=>{
    try {
      const rows=await api(paths[i]);
      if(!Array.isArray(rows)) throw Error();
      data[key]=rows;
      delete errors[key];
    } catch {errors[key]=true;}
  });
  requests.push(api("/excel-register").then(sheets=>{registerSheets=sheets;delete errors.registers;}).catch(()=>{errors.registers=true;}));
  await Promise.all(requests);
  loaded=true;
  }finally{
    busy=false;el("refresh").disabled=false;progress.end()
  }
  render();
  if(!Object.keys(errors).length)officeActivity.synced();
  if(queuedRead){queuedRead=false;return refresh()}
}
const sheetRoute = sheet => "register/"+encodeURIComponent(sheet.name);
function currentSheet() { return registerSheets.find(sheet=>sheetRoute(sheet)===view); }
function nav(){
  const navLink=(key,title,glyph)=>{
    const a=link("", "#"+key,"");
    const icon=node("span",glyph,"glyph");
    icon.setAttribute("aria-hidden","true");
    a.append(icon,node("span",title));
    if(view===key)a.setAttribute("aria-current","page");
    return a;
  };
  const divider=label=>node("span",label,"nav-group-label");
  const primary=["overview","indents","estimates","amc","workflow"];
  const office=["actions","templates","tools",...(canEdit?["excel"]:[])];
  const links=[divider("Workspace"),...primary.map(key=>navLink(key,...views[key]))];
  const standard=new Set(["Indents","Estimates Pos"]);
  const sheetLinks=registerSheets.filter(sheet=>!standard.has(sheet.name)&&!amcSheetYear(sheet.name))
    .map(sheet=>navLink(sheetRoute(sheet),sheet.label,"▤"));
  links.push(divider("Office"),...office.map(key=>navLink(key,...views[key])));
  if(sheetLinks.length){
    const other=node("details",null,"register-group");
    other.open=view.startsWith("register/")||el("nav").querySelector(".register-group")?.open||false;
    other.append(node("summary","Other registers"),...sheetLinks);
    links.push(other);
  }
  el("nav").replaceChildren(...links);
}
function showView(){
  const [path,query]=location.hash.slice(1).split("?");
  const params=new URLSearchParams(query||"");
  view=path;
  requestedAmcYear="";
  if(path.startsWith("amc/")){view="amc";requestedAmcYear=path.slice(4);}
  if(path.startsWith("register/")){
    let year="";
    try{year=amcSheetYear(decodeURIComponent(path.slice(9)));}catch{}
    if(year){view="amc";requestedAmcYear=year;}
  }
  if(!Object.hasOwn(views,view)&&!view.startsWith("register/"))view="overview";
  page=1;
  el("search").value="";
  el("filter").replaceChildren();
  const division=params.get("division")||"";
  selectOptions(el("divisionFilter"),[[division,division]]);
  officePhone.closeDrawer();
  render();officeActivity.enter(el("main"));
}
function render(){
  nav();el("heading").textContent=views[view]?.[0]||currentSheet()?.label||"Register";el("extra").replaceChildren();el("metrics").replaceChildren();el("insights").replaceChildren();el("register").hidden=true;el("refresh").hidden=!signedIn;el("lookup").hidden=!signedIn;
  if(!signedIn){el("notice").textContent="";const b=node("div",null,"banner");b.append(node("h2","TM&CAM Smart Office"),node("p","This private workspace helps invited staff track indents, estimates, purchase orders and maintenance for Stage V. It uses separate Smart Office accounts. Never use your APGENCO, SAP or email password here."),link("Sign in to workspace","login.html"));el("extra").append(b);return;}
  if(!busy)el("notice").textContent=Object.keys(errors).length?"Could not refresh "+Object.keys(errors).join(", ")+". Select Refresh to retry.":"";
  if(view==="templates")return templates();
  if(view==="tools")return officeTools();
  if(view==="amc"){if(window.showAmc)return window.showAmc(requestedAmcYear);return;}
  if(view==="excel" && window.showExcelImport)return window.showExcelImport();
  if(view.startsWith("register/")) {
    if(window.showSheetRegister && currentSheet()) return window.showSheetRegister(currentSheet());
    el("extra").append(node("p",loaded?"This register is unavailable.":"Loading register…","empty"));
    return;
  }
  if(view==="overview"||view==="workflow"){
    const items=view==="overview"?[["Indents","indents",data.indents.length],["Estimates","estimates",data.estimates.length],["Sent for review","workflow",data.indents.filter(r=>["Sent","Under review"].includes(statusOf(r))).length],["Open actions","actions",data.actions.filter(r=>!r.completed).length]]:stages.map(s=>[s,"workflow",data.indents.filter(r=>statusOf(r)===s).length]);
    items.forEach(([label,target,count],i)=>{const b=button("",()=>{if(view==="workflow"){el("filter").value=label;page=1;rows();}else {jump(target);if(i===2)setTimeout(()=>{el("filter").value="In review queue";rows();},0);if(i===3)setTimeout(()=>{el("filter").value="Open";rows();},0);}},"metric");const source=view==="workflow"||target==="workflow"?"indents":target;b.append(node("span",label),node("b",loaded&&!errors[source]?String(count):"—"));el("metrics").append(b);});
  }
  if(view==="overview"&&loaded) renderDivisionOverview();
  const type=selectedType();el("register").hidden=false;el("listTitle").textContent=({overview:"Recent indents",workflow:"Indent routing",indents:"Indent register",estimates:"Estimate register",actions:"Action register"})[view];
  el("create").hidden=!canEdit;el("create").textContent=type==="actions"?"Add action":type==="estimates"?"Add estimate":"Add indent";el("create").onclick=()=>edit(type);
  el("search").placeholder=type==="actions"?"Title, PR, section or type":"PR, description, PO or division";
  el("divisionLabel").hidden=!["indents","estimates","workflow"].includes(view);
  const division=el("divisionFilter").value;
  const divisions=divisionOptions(data[type],r=>divisionOf(r,type));
  selectOptions(el("divisionFilter"),[["All divisions",""],...divisions.map(([label,count])=>[label+" ("+count+")",label])]);
  if(divisions.some(([label])=>label===division))el("divisionFilter").value=division;
  else if(!loaded&&division)selectOptions(el("divisionFilter"),[[division,division]]);
  const selected=el("filter").value;const opts=Array.from(new Set([...((type==="indents")?stages:type==="actions"?["Open","Pending","Overdue","Completed"]:[]),...data[type].map(r=>statusOf(r,type))]));if(view==="workflow")opts.push("In review queue");
  selectOptions(el("filter"),[["All statuses",""],...opts.map(s=>[s,s])]);if(opts.includes(selected))el("filter").value=selected;
  rows();
}
function rows(){
  const type=selectedType(),term=el("search").value.trim().toLowerCase(),filter=el("filter").value;
  const division=el("divisionLabel").hidden?"":el("divisionFilter").value;
  const list=data[type].filter(r=>{const s=statusOf(r,type);return (!division||divisionOf(r,type)===division) && (!filter||s===filter||(filter==="Open"&&!r.completed)||(filter==="In review queue"&&["Sent","Under review"].includes(s))) && (!term||Object.values(r).some(v=>v!=null&&String(v).toLowerCase().includes(term)));});
  const exportButton=el("exportRegister");
  exportButton.hidden=!["indents","estimates","workflow"].includes(view);
  exportButton.disabled=!list.length;
  exportButton.onclick=()=>{
    const headings=type==="indents"?{...indentFields,prStatus:"Workflow stage",pendingWith:"Pending with"}:estimateFields;
    const keys=Object.keys(headings);
    downloadRegisterCsv(view+".csv",Object.values(headings),list.map(record=>keys.map(key=>record[key])));
  };
  const max=Math.max(1,Math.ceil(list.length/12));page=Math.max(1,Math.min(max,page));const result=el("results");result.replaceChildren();el("pager").replaceChildren();
  if(!list.length){result.append(node("p",!loaded?"Loading…":errors[type]?"Register unavailable.":"No matching records.","empty"));return;}
  const visible=list.slice((page-1)*12,page*12);
  if(["indents","estimates"].includes(view) && window.showOfficeRegister) window.showOfficeRegister(result,type,visible);
  else visible.forEach(r=>{const b=button("",()=>detail(type,r),"entry"),summary=node("span");const title=r.workName||r.description||r.title||"Untitled record";
    const refs=type==="indents"?[r.prNo&&"PR "+r.prNo,r.subDivision||r.divisionLabel,r.pendingWith]:type==="estimates"?[r.estimateNo&&"Estimate "+r.estimateNo,r.prNo&&"PR "+r.prNo,r.division]:[r.kind,r.owner_section,r.due_date];
    summary.append(node("strong",title),node("span",refs.filter(Boolean).join(" · ")||"Record "+r.id,"meta"));b.append(summary,node("span",statusOf(r,type),"tag"),node("span","›","arrow"));result.append(b);});
  const prev=button("Previous",()=>{page--;rows();}),next=button("Next",()=>{page++;rows();});prev.disabled=page===1;next.disabled=page===max;
  el("pager").append(prev,node("span",`${(page-1)*12+1}–${Math.min(page*12,list.length)} of ${list.length}`),next);
}
function renderDivisionOverview(){
  const panel=node("section",null,"division-overview");
  const title=node("div",null,"section-head");
  title.append(node("h2","Division workload"),link("Open AMC","#amc"));
  panel.append(title);
  const totals=new Map();
  for(const [type,rows] of [["indents",data.indents],["estimates",data.estimates]]){
    for(const record of rows){
      const division=divisionOf(record,type);
      const counts=totals.get(division)||{indents:0,estimates:0};
      counts[type]++;
      totals.set(division,counts);
    }
  }
  const ledger=node("div",null,"division-ledger");
  const leading=[...totals].sort(([,a],[,b])=>b.indents+b.estimates-a.indents-a.estimates).slice(0,8);
  for(const [division,{indents,estimates}] of leading){
    const row=node("div",null,"division-row");
    const byDivision=encodeURIComponent(division);
    row.append(node("strong",division),
      link(indents.toLocaleString("en-IN")+" indents","#indents?division="+byDivision),
      link(estimates.toLocaleString("en-IN")+" estimates","#estimates?division="+byDivision));
    ledger.append(row);
  }
  panel.append(ledger);
  el("insights").append(panel);
}

function openLookup(){
  const body=openDialog("Find a PR or PO");
  const label=node("label","PR, PO number or work description");
  const search=node("input");
  search.type="search";search.placeholder="Search indents and estimates";
  label.append(search);
  const results=node("div");
  body.append(label,results);
  function searchRecords(){
    results.replaceChildren();
    const phrase=search.value.trim().toLowerCase();
    if(phrase.length<2){results.append(node("p","Enter at least two characters.","empty"));return;}
    const matches=[];
    for(const type of ["indents","estimates"]){
      for(const row of data[type]){
        const title=row.workName||row.description||"Untitled work";
        const exact=[row.prNo,row.poNo].some(value=>String(value??"").trim().toLowerCase()===phrase);
        if(exact||[row.prNo,row.poNo,row.estimateNo,title].some(value=>String(value??"").toLowerCase().includes(phrase)))matches.push({row,type,title,exact});
      }
    }
    matches.sort((a,b)=>Number(b.exact)-Number(a.exact));
    for(const {row,type,title} of matches.slice(0,18)){
      const result=button("",()=>detail(type,row),"entry lookup-entry");
      const text=node("span");
      const label=[type==="indents"?"Indent":"Estimate",row.prNo&&"PR "+row.prNo,row.poNo&&"PO "+row.poNo,divisionOf(row,type)].filter(Boolean).join(" · ");
      text.append(node("strong",title),node("span",label,"meta"));
      result.append(text,node("span","›","arrow"));results.append(result);
    }
    if(!matches.length)results.append(node("p","No matching records.","empty"));
    if(matches.length>18)results.append(node("p","Showing 18 matches. Refine your search.","meta"));
  }
  search.oninput=searchRecords;
  searchRecords();search.focus();
}
function detailsList(parent,fields,r){const dl=node("dl",null,"details");for(const [key,label] of Object.entries(fields)){const d=node("div");d.append(node("dt",label),node("dd",["amount","grossAmount","netAmount","estimateAmount","poAmount"].includes(key)?money(r[key]):String(r[key]??"").trim()||"—"));dl.append(d);}parent.append(dl);}
function matching(pr,rows,key){const ref=String(pr||"").trim().toLowerCase();return ref?rows.filter(r=>String(r[key]||"").trim().toLowerCase()===ref):[];}
function detail(type,r){
  const body=openDialog(type==="indents"?"Indent "+(r.prNo||r.id):type==="estimates"?"Estimate "+(r.estimateNo||r.id):r.title);
  detailsList(body,type==="indents"?{...indentFields,status:"Work status",prStatus:"Workflow stage",sendTo:"Sent to",pendingWith:"Pending with",responsibleOfficer:"Responsible officer",lastUpdatedBy:"Updated by",lastUpdatedAt:"Updated at"}:type==="estimates"?estimateFields:actionFields,r);
  const bar=node("div",null,"row-actions");body.append(bar);
  if(canEdit&&type!=="actions")bar.append(button("Edit "+(type==="indents"?"indent":"estimate"),()=>edit(type,r)));
  if(type==="indents"&&r.pdfPath)bar.append(button("Open attached PDF",async()=>{try{const url=new URL(r.pdfPath,window.API);if(!["http:","https:"].includes(url.protocol))throw Error();if(url.origin!==new URL(window.API).origin){const a=link("Open document",url.href);a.target="_blank";a.rel="noopener noreferrer";bar.replaceChildren(a);return;}const response=await window.tmRequest(url.pathname);const href=URL.createObjectURL(await response.blob());const a=link("View PDF",href);a.target="_blank";a.rel="noopener";bar.append(a);a.click();setTimeout(()=>URL.revokeObjectURL(href),120000);}catch{message("The attached file could not be loaded.");}}));
  if(canEdit&&type==="actions"&&!r.record_id)bar.append(button(r.completed?"Reopen action":"Mark completed",async e=>{const button=e.currentTarget;if(button.disabled)return;button.disabled=true;const job=officeActivity.begin("Saving action…",{write:true,freeze:true,button});try{await api("/work-actions/"+r.id,"PUT",{completed:!r.completed});job.end("Action saved");el("dialog").close();await refresh();}catch(e){message(officeActivity.problem(e,true));}finally{button.disabled=false;job.end()}}));
  if(type==="indents"&&canEdit){const i=stages.indexOf(statusOf(r));if(i>=0&&i<3){const next=stages[i+1];const f=node("form",null,"form-grid");const dest=field(f,"Receiving section","destination",r.pendingWith||"",{required:next!=="Completed"});if(next==="Completed")dest.closest("label").hidden=true;const submit=node("button",["Mark as sent","Start review","Complete indent"][i],"primary");f.append(submit);f.onsubmit=async ev=>{ev.preventDefault();if(submit.disabled)return;submit.disabled=true;const job=officeActivity.begin("Saving workflow…",{write:true,freeze:true,button:submit});try{const updated=await api("/workflow/"+r.id,"POST",{stage:next,previous:r.prStatus??null,previousStatus:r.status??null,destination:dest.value});data.indents=data.indents.map(x=>x.id===r.id?updated:x);job.end("Workflow saved");await refresh();if(f.isConnected&&el("dialog").open)detail(type,updated);}catch(e){message(officeActivity.problem(e,true));}finally{job.end();submit.disabled=false}};body.append(f);}}
  if(type==="actions"&&r.record_id){const source=data.indents.find(x=>x.id===r.record_id);if(source)bar.append(button("Open workflow indent",()=>detail("indents",source)));}
  const pr=r.prNo||r.pr_no;
  for(const [other,rows,key,label] of [["indents",data.indents,"prNo","Linked indent"],["estimates",data.estimates,"prNo","Linked estimate"],["actions",data.actions,"pr_no","Linked action"]]){
    if(other===type)continue;for(const hit of matching(pr,rows,key)){const b=button(label+" · "+(hit.estimateNo||hit.title||hit.prNo||hit.id),()=>detail(other,hit));bar.append(b);}
  }
  if(type==="indents"){const history=node("div");body.append(history);api("/workflow/"+r.id+"/history").then(list=>{if(!history.isConnected)return;history.append(node("h3","Routing history"));if(!list.length)history.append(node("p","No routing changes recorded yet.","meta"));for(const h of list)history.append(node("p",[h.stage,h.destination,h.actor,new Date(h.changed_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})].filter(Boolean).join(" · ")));}).catch(()=>history.append(node("p","Routing history is unavailable.","meta")));}
}
function field(form,label,key,value="",options={}){const l=node("label",label);let input;if(options.choices){input=node("select");selectOptions(input,options.choices.map(x=>[x,x]));}else{input=node(options.long?"textarea":"input");if(options.type)input.type=options.type;}input.name=key;input.value=value??"";input.required=!!options.required;if(options.long)l.className="full";l.append(input);form.append(l);return input;}
function edit(type,r={}){
  const fields=type==="indents"?indentFields:type==="estimates"?estimateFields:actionFields;
  const title=type==="actions"?"action":type==="estimates"?"estimate":"indent";
  const body=openDialog((r.id?"Edit ":"Add ")+title);const f=node("form",null,"form-grid");body.append(f);
  for(const [key,label] of Object.entries(fields))field(f,label,key,r[key]??(key==="kind"?kinds[0]:key==="status"?"Pending":""),{required:(type==="indents"?["workName","prNo"]:type==="actions"?["title","kind"]:["estimateNo","description"]).includes(key),long:["description","workName","remarks","notes"].includes(key),choices:key==="kind"?kinds:null,type:key==="due_date"?"date":null});
  if(type==="indents"){const file=field(f,"PDF attachment","pdfs","");file.type="file";file.accept="application/pdf";}
  const b=node("button","Save "+title,"primary");f.append(b);const requestId=crypto.randomUUID();
  f.onsubmit=async e=>{e.preventDefault();if(b.disabled)return;b.disabled=true;message("");const fd=new FormData(f);
    const job=officeActivity.begin(fd.get("pdfs")?.size?"Uploading and saving…":"Saving record…",{write:true,freeze:true,button:b});
    try{
    if(type==="indents"){if(!fd.get("pdfs")?.size)fd.delete("pdfs");if(r.id)fd.set("id",r.id);fd.set("recordType",fd.get("recordType")||"PR");fd.set("status",r.status||"Pending");fd.set("sendTo",r.sendTo||"");await window.tmRequest("/upload",{method:"POST",body:fd});}
    else if(type==="estimates"){await api("/estimates"+(r.id?"/"+r.id:""),r.id?"PUT":"POST",Object.fromEntries(fd));}
    else await api("/work-actions","POST",{...Object.fromEntries(fd),id:requestId});
    job.end("Record saved");el("dialog").close();await refresh();
  }catch(err){message(officeActivity.problem(err,true))}finally{job.end();b.disabled=false}};
}
function officeTools(){const p=node("section");p.append(node("h2","Division tools"));const links=node("div",null,"link-list");
  links.append(link("Records, daily progress and reports","reports.html"),link("Portal settings","settings.html"));
  if(canEdit)for(const [key,label] of [["daily","Daily work entry"],["cl","CL biodata"],["ai","Smart assistant"],["pdf","Bulk indent entry"]])links.append(link(label,"add-product.html#"+key));
  if(canEdit)links.append(link("Manage Smart Office access","smart.html#access"));
  p.append(links);el("extra").append(p);}
function templates(){const texts={"Material justification":"Procurement of [material] is required for [equipment / system] of Unit 8, Stage V, Dr. NTTPS. During [inspection / maintenance], [condition] was observed. The material is required to [purpose]. Quantity required: [quantity and basis].","Emergency work note":"Work: [scope and location]\nObserved condition: [defect and date]\nNecessity: [effect on operation]\nProposed work: [replacement / repair and extent]\nReference: [PR number / inspection note]","Drawing approval":"Subject: Approval of [drawing title / revision] against PO [number].\nThe drawing submitted by [firm] has been reviewed. [Approval / observations]. Kindly [required action] and confirm by [date].","Service certificate":"Certified that [firm] carried out [work] against [PO / work order] at [location] from [date] to [date]. The measured quantity and observations are recorded in [MB / page].","Follow-up note":"With reference to PR [number] dated [date] for [work], the indent was sent to [section] on [date]. Kindly communicate the present status and the action required from this division."};
  for(const [title,text] of Object.entries(texts)){const p=node("section");p.append(node("h2",title),node("p",text,"template"),button("Copy text",async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(text);b.textContent="Copied";}catch{b.textContent="Select the text above to copy";}}));el("extra").append(p);}
}
if(signedIn){el("account").textContent="Sign out";el("account").onclick=()=>{["adminToken","loggedUser","isAdmin","rememberToken","savedToken"].forEach(k=>localStorage.removeItem(k));};}
officePhone.classic();
el("lookup").onclick=openLookup;
el("search").oninput=el("filter").onchange=el("divisionFilter").onchange=()=>{page=1;rows();};el("refresh").onclick=refresh;window.onhashchange=showView;showView();if(signedIn)refresh();

if(signedIn){document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!["excel","amc"].includes(view)&&!view.startsWith("register/"))refresh();});setInterval(()=>{if(!document.hidden&&!["excel","amc"].includes(view)&&!view.startsWith("register/")&&!el("dialog").open)refresh();},60000);}
