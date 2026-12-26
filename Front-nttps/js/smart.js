"use strict";
const lists=[["Stations","Stages","Units","Divisions","Sub-Divisions","Sections","Equipment groups","Responsible engineers","Employees","Financial years","Approval authorities"],[],[],[],["Unique Work ID","Work description","Work category","Division","Sub-Division","Section","Equipment","Location","Priority","Date of identification","Requirement date","Responsible officer","Assigned employee","Estimated amount","Financial year","Budget head","Indent number","Estimate number","PR number","PO/WO number","Vendor","Current stage","Pending with","Pending since","Expected completion","Actual completion","Latest remarks","Next action","Next follow-up date","Attachments","Overall progress percentage"],["Material procurement","Service works","Maintenance works","Emergency works","AMC","Rate contracts","Temporary advances","Shutdown works","Capital works","Revenue works","Repair works","Fabrication works","Transportation works","Civil-related requirements","Other miscellaneous works"],["Current status","Responsible officer","Received date","Forwarded date","Pending duration","Remarks","Reference number","Supporting documents","Approval details","Returned objections","Resubmission details"],["Indent number","Indent date","Material description","Material code","Equipment name","Make","Model","Part number","Drawing number","Specification","Required quantity","Unit of measurement","Available stock","Pending order quantity","Previous consumption","Previous purchase rate","Estimated rate","Total estimated value","Purpose","Necessity","Justification","Required delivery date","Stock verification","Indent status","Approval status","Linked PR","Attachments"],["Material estimate","Service estimate","Labour estimate","Emergency estimate","AMC estimate","Repair estimate","Fabrication estimate","Transportation estimate","Temporary advance estimate","Shutdown estimate","Revised estimate"],["Estimate number and date","Name of work","Detailed scope of work","Necessity of work","Brief description","Basis of estimate","Previous rates","Reference PO","Schedule of rates","Quantity","Unit rate","Labour charges","Material charges","Transportation","Applicable taxes","Other charges","Total estimated amount","Budget provision","Administrative approval","Technical sanction","Sanctioned amount","Revised amount","Variation percentage","Supporting documents"],["PR number","PR date","PR type","Material or service","SAP item number","Material code","Description","Quantity","Unit","Estimated amount","Purchasing group","Cost centre","Budget head","Plant","Storage location","Tracking number","Release strategy","Release status","Released by","Release date","Current pending authority","Tender reference","Linked PO","Remarks","Follow-up date"],["Draft","Created","Awaiting Release","Partially Released","Fully Released","Returned","Under Tender","PO Issued","Partially Completed","Completed","Cancelled","On Hold"],["PO/WO number","Date","PR reference","Vendor name","Vendor code","Description","Material details","Ordered quantity","Received quantity","Balance quantity","Basic value","Taxes","Freight","Total order value","Delivery period","Scheduled delivery date","Revised delivery date","Actual delivery date","Payment terms","Warranty period","Guarantee period","Security deposit","Performance bank guarantee","Inspection requirements","Dispatch details","Transport details","Invoice status","Payment status","Completion status","Amendments","Extension details","Attachments"],["All Financial Years","2025-26","2026-27","2027-28","Automatically support future financial years"],["AMC number","Contract number","Name of work","Equipment","Contractor","Agreement date","Commencement date","Expiry date","Contract value","Monthly expenditure","Work completed","Bills submitted","Bills paid","Balance amount","Contract utilization percentage","Security deposit","Bank guarantee validity","Extension details","Renewal status","Next renewal initiation date","Contract documents"],["Contract validity","Available quantities","Utilized quantities","Balance quantities","Item-wise rates","Release orders","Cumulative expenditure","Remaining contract value"],["Temporary advance reference","Purpose","Equipment","Requested amount","Sanctioned amount","Advance holder","Opening date","Approval reference","Amount received","Purchase details","Vendor","Voucher details","Actual expenditure","Unspent balance","Refund details","Adjustment submission date","Adjustment due date","Adjustment status","Accounts remarks","Closure date"],[],["Opening of temporary advance","Extension of temporary advance","Adjustment of temporary advance","Submission of vouchers","Refund of balance amount"],["Vendor","PO/WO number","Invoice number","Invoice date","Invoice received date","Invoice amount","Tax breakup","Applicable deductions","Retention amount","Net payable amount","GRN number","SES number","SAP document number","MIR7 reference","Service certificate","Measurement book reference","Forwarded to Accounts date","Accounts objections","Resubmission date","Payment due date","Payment date","Payment reference","Pending days","Current status"],["Tender number","Tender description","Estimated value","Tender type","Publication date","Submission deadline","Opening date","Participating vendors","Technical evaluation","Commercial evaluation","Quoted rates","Negotiated rates","Comparative statement","Recommended vendor","Approval status","Final order reference","Cancellation and retender details"],["Basic price","Taxes","Freight","Total landed cost","Delivery period","Warranty","Payment terms","Technical compliance","Previous purchase price"],["DM Plant","UF System","RO System","UF Membranes","RO Membranes","Acid Unloading Tanks","Acid Storage Tanks","Alkali Storage Tanks","Rubber Lining Works","HCl Fume Absorbers","Service Water Pipelines","Chemical Dosing Pumps","Dosing Systems","DM Water Transfer Pumps","Sludge Disposal Pumps","Chlorination System","Filters","Pressure Vessels","Heat Exchangers","Valves","Pipelines","Gaskets","Mechanical Seals","Bearings","Motors","Other Water System Equipment"],["Main Steam Turbine","Vacuum Pumps","Condensate Extraction Pumps","Plate Heat Exchangers","HPSU/HPU Systems","Deaerator","Feed Storage Tank","Condenser","Auxiliary Systems","Pumps and Valves"],["Equipment ID","Tag number","System","Location","Make","Model","Serial number","Capacity","Technical specifications","Commissioning date","OEM details","Installed quantity","Drawing references","Spare parts list","Warranty details","Maintenance history","Failure history","Previous procurements","Previous repair costs","Related PRs and POs","Related letters","Manuals","Photographs","Upcoming maintenance","Responsible engineer"],["Breakdown maintenance","Preventive maintenance","Predictive maintenance","Corrective maintenance","Emergency maintenance","Planned maintenance","Shutdown maintenance"],["Failure ID","Equipment","Failure date and time","Complaint description","Observations","Nature of failure","Severity","Root cause","Temporary corrective action","Permanent corrective action","Spare parts consumed","Manpower utilized","Contractor","Downtime","Restoration date","Maintenance cost","Recurrence status","Engineer remarks","Before and after photographs"],[],["Annual overhaul","Planned shutdown","Opportunity shutdown","Emergency shutdown","Short-duration shutdown"],["Work description","Equipment","Area","Priority","Responsible engineer","Material readiness","Tools readiness","Contractor readiness","Manpower requirement","Required duration","Planned start","Planned completion","Actual start","Actual completion","Progress percentage","Dependencies","Pending constraints","Inspection status","Completion remarks"],[],["SAP material code","Material description","Equipment","Make","Model","Part number","Drawing number","Unit","Opening balance","Received quantity","Issued quantity","Available balance","Reserved quantity","Minimum stock","Reorder level","Criticality","Storage location","Rack number","Last purchase rate","Last purchase date","Previous vendor","Pending PR","Pending PO","Expected receipt date"],[],["Letter number","D.No.","Letter date","Received date","From","To","Subject","Reference","Related work","Priority","Assigned officer","Reply required","Reply due date","Reply status","Dispatch details","Acknowledgement","Attachments"],["Chief Engineer","Superintending Engineer","Executive Engineer","Deputy Executive Engineer","Accounts","Stores","Purchase","Contractors","Vendors","Other divisions"],["File number","eOffice reference","Subject","File category","Created date","Initiated by","Current officer","Current designation","Forwarded date","Received date","Pending days","Previous remarks","Objections","Compliance submitted","Approval date","Next follow-up","Final disposal"],["Where the file is pending","With whom it is pending","Since when it is pending","Previous movements","Next expected action"],["Meeting title","Meeting date","Chaired by","Participants","Agenda","Discussion points","Decisions","Action items","Responsible officer","Target date","Compliance status","Completion evidence","Latest remarks"],["PR Creation","PR Display","PR Release","PO Display","Purchase Order History","Inbound Delivery","Goods Receipt","Material Stock","Service Entry Sheet","Invoice Parking","MIR7","Material Reservation","Vendor Details","Budget Verification","Temporary Advance","Bill Processing"],["Purpose","Transaction code","Required documents","Step-by-step approved procedure","Required fields","Common errors","Verified solutions","Screenshots","Related forms","Last verified date","Verified by"],[],[],[],[],[],["Drawing number","Drawing title","Equipment","System","Division","Sub-Division","Manufacturer","Drawing category","Revision number","Revision date","Approval status","Submitted by","Approved by","Document location","Attached drawing","Remarks"],["Material justification","Necessity of work","Brief description of work","Emergency procurement note","Administrative approval","Technical sanction","Estimate submission","Indent submission","PR release request","Procurement proposal","Quotation invitation","Vendor reminder","Delivery extension","PO amendment","Drawing approval","Material inspection","Material acceptance","Service certificate","Work completion certificate","Bill forwarding letter","Freight payment proposal","Temporary advance opening","Temporary advance adjustment","AMC renewal","Contract extension","Security deposit refund","Bank guarantee release","Shutdown work proposal","MOM compliance","Office memorandum","Circular","Joining report","Relieving report","Leave forwarding letter","General official correspondence"],[],[],[],[],[],[],[],["Budget head","Cost centre","Original allocation","Revised allocation","Proposed expenditure","Approved expenditure","Committed expenditure","Actual expenditure","Available balance","Pending liabilities","Expected expenditure","Savings","Utilization percentage"]];
const groups={
"Daily desk":["Overview","PDF import","Add files","Master work","Workflow","Actions","Meetings","Notes"],
"Procurement":["Indents","Estimates","PR","Tender","Quotation","PO","Deliveries","Material rates","WO","AMC","Rate contracts"],
"Accounts":["Advances","Invoices","Budget"],
"Engineering":["Equipment","Maintenance","Failures","Shutdown","Spares","Drawings"],
"Office":["Inward","Outward","eOffice","SAP notes","Documents","Others","Templates","Excel import","History","Recycle bin","Settings","Access"]};
const schema={"Master work":4,Workflow:6,Actions:"Action item|Completion evidence|Meeting",Meetings:37,Indents:7,Estimates:9,PR:10,Tender:20,Quotation:21,PO:12,WO:12,AMC:14,"Rate contracts":15,Advances:16,Invoices:19,Budget:54,Equipment:24,Maintenance:"Interval days|Start date|Completion date|Maintenance cost|Findings|Spare parts consumed|Contractor|Next maintenance date",Failures:26,Shutdown:29,Spares:31,Drawings:45,Inward:33,Outward:33,eOffice:35,"SAP notes":39,Documents:"Folder|Tags|Revision|Document type|Location",Settings:"Parent|Options",Access:"Email"};
const types=Object.keys(schema),categories={"Master work":lists[5],Estimates:lists[8],Equipment:[...lists[22],...lists[23]],Maintenance:lists[25],Shutdown:lists[28],Inward:lists[34],Outward:lists[34],"SAP notes":lists[38],Budget:["Capital","Revenue"],Settings:[...lists[0],"Systems","Components","Workflow","Abbreviation","Budget alert"],Documents:["Folder","File"]};
const flows={Material:"Requirement|Justification|Indent|Estimate|Budget check|Administrative approval|Technical sanction|PR creation|PR release|Tender|Technical evaluation|Commercial evaluation|Purchase order|Dispatch|Inbound delivery|Receipt|Inspection|GRN|Invoice|Payment|Closure",Service:"Identification|Necessity|Estimate|Approval|Service PR|Tender|Work order|Commencement|Measurement|Completion|SES|Service certificate|Invoice|Bill processing|Payment|Closure",Emergency:"Requirement|Emergency note|Approval|PR|Order|Receipt|Payment|Closure",Advance:"Opening|Sanction|Receipt|Purchase|Vouchers|Adjustment|Refund|Closure",AMC:"Estimate|Approval|Agreement|Work|Bills|Renewal|Closure","Rate contract":"Proposal|Approval|Contract|Release orders|Settlement|Closure"};
const base=["Title","Ref","Date","Status","Category","Priority","Division","Sub-division","Section","Unit","Equipment","Work ID","PR number","PO number","Vendor","Owner","Due date","Follow-up date","FY","Amount","Stage","Pending with","Pending since","Next action","Remarks"];
const extra={Workflow:["Route","Reason"],Failures:["Operating hours","Failure mode"],Budget:["Alert thresholds"],PR:["PO references"],PO:["PR references"],AMC:["Amount paid"],Equipment:["System"],Shutdown:["Clearance reference"],Invoices:["Tax amount"],Quotation:["Tender number"],Spares:["SAP verified balance","SAP report date"],Documents:["Linked reference"]};
const skip=/^(Unique Work ID|Work description|Name of work|Work category|Financial year|Assigned employee|Responsible officer|Description|Current stage|Latest remarks|Overall progress percentage|Next follow-up date|Attachments|Current status|Indent number|Indent date|Indent status|Estimate number and date|PR date|PO\/WO number|Vendor name|PO\/WO|AMC number|Temporary advance reference|Invoice number|Tender number|Equipment ID|Failure ID|Letter number|File number|Meeting title|Drawing title|Drawing number$NEVER)$/;
const fields=t=>t==="Access"?["Email","Division","Status"]:t==="Settings"?["Title","Category","Parent","Options"]:Array.from(new Set([...base,...(extra[t]||[]),...(typeof schema[t]==="number"?lists[schema[t]]:schema[t].split("|")).filter(k=>!skip.test(k)),"Progress %"]));
const $=s=>document.querySelector(s), E=(s,t,c)=>{const e=document.createElement(s);if(t!=null)e.textContent=t;if(c)e.className=c;return e},box=(c,...a)=>{let d=E("div",null,c);d.append(...a);return d},row=(...a)=>box("row",...a),btn=(label,f,c)=>{let b=E("button",label,c);b.type="button";b.onclick=f;return b},opt=(a,v="",label="Select")=>{let s=E("select");s.add(new Option(label,""));for(let x of uniq([...a,v]))s.add(new Option(x,x));s.value=v||"";return s},uniq=a=>[...new Set(a.filter(Boolean))],input=(v="",t="text")=>{let e=E(t==="area"?"textarea":"input");if(t!=="area")e.type=t;e.value=v??"";return e},label=(k,e)=>{let l=E("label",k);l.append(e);return l};
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10),fy=d=>{let y=+d.slice(0,4)-(Number(d.slice(5,7))<4?1:0);return y+"-"+String(y+1).slice(-2)},days=(a,b=today())=>a&&b?Math.floor((Date.parse(b)-Date.parse(a))/86400000):NaN,plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
const num=v=>Number(String(v??"").replace(/[₹,\s]/g,""))||0, money=v=>"₹"+num(v).toLocaleString("en-IN",{maximumFractionDigits:2}),sum=(a,k)=>a.reduce((n,x)=>n+num(x[k]),0),norm=v=>String(v??"").trim().toLowerCase(),done=x=>/^(closed|paid|completed|cancelled|adjusted|disposed)$/i.test(x.Status),due=x=>x.type==="PO"?(procurement.delivery(x).open?procurement.delivery(x).d||undefined:undefined):x["Due date"]||x["Revised delivery date"]||x["Scheduled delivery date"]||x["Expiry date"]||x["Adjustment due date"]||x["Payment due date"]||x["Reply due date"]||x["Target date"]||x["Planned completion"]||x["Next maintenance date"]||x["Submission deadline"]||x["Required delivery date"]||x["Expected completion"],late=x=>!done(x)&&days(due(x))>0,name=x=>x.Title||x.Email||x.Ref||x.type;
let deskAliases=[],all=[],live=[],admin=false,person="",view="Overview",f={},query="",mode="Table",picked=new Set(),focus=null,sort="Date",dir=-1,timeout,busy=false;
let recordDivisions=[],readDivisions=[],selectedDivision="";
const canWrite=()=>admin||recordDivisions.length>0;
const canEditRecord=x=>admin||!!(x&&!x.bin&&recordDivisions.includes(x.Division)&&types.includes(x.type)&&business(x));
const canCreate=()=>admin||(f.Division?recordDivisions.includes(f.Division):canWrite());
const writeDivision=()=>admin?f.Division||"TM&CAM":[f.Division,selectedDivision].find(d=>recordDivisions.includes(d))||recordDivisions[0];
const importTabs=["Add files","PDF import","Excel import"];
function divisionPicker(){
 const s=opt(recordDivisions,writeDivision());s.remove(0);s.disabled=recordDivisions.length===1;
 s.onchange=()=>{selectedDivision=s.value};
 return label("Save to division",s)
}
const content=$("#content"),dialog=$("dialog"),article=$("article"),smart=(url="",params={})=>tmRequest("/smart"+url,params).then(r=>r.json()),post=(url,data)=>smart(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
function notify(t){if(dialog.open){const issue=$("#top small");issue.setAttribute("role","alert");issue.textContent=t;return}clearTimeout(timeout);$("#toast").textContent=t;timeout=setTimeout(()=>$("#toast").textContent="",5500)}
function modal(title,...parts){dialog.oncancel=null;dialog.onkeydown=null;$("#top").replaceChildren(E("h2",title),E("small","","bad"),btn("Close",()=>dialog.close()));article.replaceChildren(...parts);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;return article}
function table(headers,rows){let t=E("table"),h=t.createTHead().insertRow();for(let v of headers){let th=E("th");th.append(v);h.append(th)}let b=t.createTBody();for(let a of rows){let r=b.insertRow();for(let v of a)r.insertCell().append(v??"—")}return box("scroll",t)}
function download(filename,data){let a=E("a");a.download=filename;a.href=URL.createObjectURL(data);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function csv(a,title=view){const keys=uniq(a.flatMap(x=>Object.keys(x).filter(k=>!k.startsWith("_")))),quote=v=>{let s=typeof v==="object"?JSON.stringify(v):String(v??"");return '"'+(/^[\s]*[=+@-]/.test(s)?"'":"")+s.replaceAll('"','""')+'"'};download(title+".csv",new Blob(["\ufeff"+[keys,...a.map(x=>keys.map(k=>x[k]))].map(r=>r.map(quote).join(",")).join("\r\n")],{type:"text/csv"}))}
const entry=x=>({id:x._id||crypto.randomUUID(),version:x._v||0,body:Object.fromEntries(Object.entries(x).filter(([k])=>!k.startsWith("_")))}),unpack=r=>({...r.body,_id:r.id,_v:r.version,_at:r.changed,_by:r.actor,_batch:r.batch});
async function commitChanges(label,write,saved,button){
 if(busy){notify("A save is already running. Wait for confirmation.");return false}
 if(!navigator.onLine){notify("You’re offline. Reconnect and save again.");return false}
 busy=true;
 const wasOpen=dialog.open,task=officeActivity.begin(label,{write:true,freeze:wasOpen,button});
 if(wasOpen)$("#top small").textContent="";
 let confirmed=false;
 try{
  await write(task);confirmed=true
 }catch(e){notify(officeActivity.problem(e,true))}
 finally{busy=false;task.end(confirmed?saved:null)}
 if(!confirmed)return false;
 if(wasOpen&&dialog.open)dialog.close();
 picked.clear();
 await refresh({afterSave:true});
 return true
}
function save(a,prepare,button){
 const count=a.length;
 return commitChanges(count===1?"Saving record…":"Saving "+count+" records…",async task=>{
  if(prepare)await prepare(task);
  task.change(count===1?"Saving record…":"Saving "+count+" records…");
  await post("",a.map(entry))
 },count===1?"Record saved":count+" records saved",button)
}
const settings=k=>live.filter(x=>x.type==="Settings"&&x.Category===k),values=k=>uniq(live.map(x=>x[k])).sort(),refKey=t=>({"PR":"PR number","PO":"PO number",Drawings:"Drawing number",Spares:"SAP material code","Master work":"Work ID"})[t];
function recordId(t,n){return t+"-"+encodeURIComponent(norm(n))}
function legacy(data){
 const rows=[];
 for(const [i,a] of data.slice(0,3).entries())for(let r of a){
 const type=["Indents","Estimates","Actions"][i],date=String(r.prDate||r.created_at||"").slice(0,10);
 rows.push({_id:"register-"+i+"-"+r.id,type,Title:r.workName||r.description||r.title,Owner:r.responsibleOfficer||"",Unit:"Unit 8","Technical specifications":r.tspec,"Gross amount":r.grossAmount,"Net amount":r.netAmount,"Estimate amount":r.estimateAmount,"PO amount":r.poAmount,"PO date":r.prDate2,"eOffice reference":r.eOfficeRef,"Register page":r.pageNo||r.regPg,Ref:r.estimateNo||"",Date:date,FY:date?fy(date):"",Division:r.divisionLabel||r.division||"","Sub-division":r.subDivision||"",Section:r.owner_section,"PR number":r.prNo||r.pr_no,"PO number":r.poNo,Vendor:r.firmName||r.contractor,Amount:r.amount||r.estimateAmount||r.grossAmount,Status:r.completed?"Completed":r.status||r.prStatus||"Pending",Stage:r.prStatus,"Due date":r.due_date,Remarks:r.notes||r.remarks,"Budget head":r.budgetHead,"Pending with":r.pendingWith,_source:"Classic"});
 }
 for(let [sheet,items] of data[3])for(let r of items){let v=r.fields||{},year=sheet.name.match(/20\d\d/);rows.push({_id:"amc-"+sheet.name+"-"+r.target_kind+"-"+r.target_id,type:"AMC",Title:v.description||v.work_name,FY:year?fy(year[0]+"-04-01"):"",Division:v.division||v.division_label,"PR number":v.prNo||v.pr_no,"PO number":v.poNo||v.po_no,Vendor:v.contractor||v.firm_name,Amount:Object.entries(r.source_values||{}).find(([k])=>/^(?:amc )?amount$/i.test(k.trim()))?.[1]||v.estimateAmount||v.grossAmount,Status:v.status||"Pending",_source:"Classic"})}

 return rows
}
let refreshId=0,hasLoaded=false,loading=false,currentRead;
async function refresh({background=false,afterSave=false}={}){
 if(background&&(loading||busy||document.querySelector("dialog[open], input:focus,textarea:focus,[contenteditable=true]:focus")))return;
 const id=++refreshId;
 currentRead?.end();loading=true;
 const task=currentRead=officeActivity.begin(!hasLoaded?"Opening Smart Office…":afterSave?"Updating registers…":"Refreshing records…",{delay:background?2000:afterSave?300:0});
 const notice=$("#notice");
 function warning(text){
  notice.replaceChildren(E("span",text),btn("Retry",()=>refresh(),"retry-sync"))
 }
 try{
 const s=await smart();if(id!==refreshId)return;
 let rows=s.rows.map(unpack),ids=new Set(rows.map(x=>x._id));
 const failed=[];
 if(s.admin){const read=async p=>{try{let result=await (await tmRequest(p)).json();if(Array.isArray(result))return result}catch{}failed.push(p);return []};
 const data=await Promise.all(["/records","/estimates","/work-actions","/excel-register"].map(read));
 data[3]=await Promise.all(data[3].filter(x=>/amc/i.test(x.name)).map(async x=>[x,await read("/excel-register/"+encodeURIComponent(x.name))]));
 if(id!==refreshId)return;
 rows.push(...legacy(data).filter(x=>!ids.has(x._id)))}
 admin=s.admin;person=s.name;plans.setup(s);readDivisions=s.allowed||[];
 if(!canWrite()&&importTabs.includes(view))view="Master work";
 notice.replaceChildren();
 if(failed.length)warning("Some registers are unavailable. Totals may be incomplete.");
 content.classList.remove("starting");
 projectRegisters(rows);all=rows;live=all.filter(x=>!x.bin);deskAliases=settings("Abbreviation");render()
 hasLoaded=true;
 if(!failed.length)officeActivity.synced();
 void phoneShare.receive().catch(()=>notify("Could not open the share. Choose Upload files to try again."));
 return !failed.length
 }catch(e){
  if(id!==refreshId)return;
  content.classList.remove("starting");
  const blocked=e.status===401||e.status===403;
  if(blocked){all=live=[];hasLoaded=false;admin=false;if(dialog.open)dialog.close()}
  if(!hasLoaded)content.replaceChildren(E("p",officeActivity.problem(e)),btn("Retry",()=>refresh()));
  else warning(afterSave?"Your changes were saved. Retry to update the register.":"Refresh failed. Showing previous data.");
  return false
 }finally{task.end();if(id===refreshId)loading=false}
}

const business=x=>!["Access","Settings"].includes(x.type),find=id=>all.find(x=>x._id===id),matches=(x,q)=>{if(!q)return true;let text=norm(JSON.stringify(x));return q.split("|").some(group=>norm(group).split(/\s+/).every(w=>text.includes(w)||deskAliases.some(a=>norm(a.Title)===w&&a.Options&&text.includes(norm(a.Options)))))};
let searchDelay;
function go(t,fn=null){if(searchDelay)clearTimeout(searchDelay);resetDesk();chosenFolder="";favoriteOnly=false;selectedUpload=null;if(importTabs.includes(t)&&canCreate())selectedDivision=writeDivision();
 if(["Notes","Access","Documents","Others",...importTabs].includes(t))f={};view=t;focus=fn;mode=matchMedia("(max-width:760px)").matches?"Cards":"Table";query="";$("#search").value="";globalThis.officePhone?.closeDrawer();picked.clear();for(let k of ["Status","Equipment","Owner","Vendor","PR number","PO number"])delete f[k];render();globalThis.officePhone?.animateView();scrollTo(0,0);if(t==="Notes"&&!admin)refresh()}
function filtered(){return sortRows((view==="Recycle bin"?all.filter(x=>x.bin):live).filter(x=>{
 if(view==="Access"||view==="Settings")return x.type===view&&matches(x,query);
 if(!query&&view==="Others"&&!inFolder(x,"Others"))return false;
 if(filesOnly()&&(chosenFolder&&!inFolder(x,chosenFolder)||favoriteOnly&&x.Favorite!=="Yes"||selectedUpload&&!selectedUpload.has(x._id)))return false;
 if(!business(x)||!matches(x,query)||focus&&!focus(x))return false;
 if(!query&&!focus&&types.includes(view)&&view!=="Master work"&&view!=="Workflow"&&x.type!==view&&!fileBelongs(x,view))return false;
 if(!query&&!focus&&view==="Workflow"&&!(["Indents","Estimates","PO","WO","AMC","Advances","Invoices"].includes(x.type)||x.Stage||x.type==="Workflow"||x["Work ID"]||x["PR number"]))return false;
 return Object.entries(f).every(([k,v])=>!v||(k==="From"?x.Date>=v:k==="To"?x.Date<=v:k==="Sub-division"&&v==="Unassigned"?!x[k]:x[k]===v))
}))}
function render(){
 const nav=$("nav"),scroll=nav.scrollTop;nav.replaceChildren();
 for(const [g,ts] of Object.entries(groups)){nav.append(E("small",g));for(let t of ts)if(t==="Access"?plans.owner():admin||(!["Recycle bin","History","Settings"].includes(t)&&(!importTabs.includes(t)||canWrite()))){const b=btn(t,()=>go(t),view===t?"active":"");b.setAttribute("data-tab",t);if(view===t)b.setAttribute("aria-current","page");nav.append(b)}}fileSections(nav);nav.scrollTop=scroll;
 const title=query?"Search results":view==="Documents"&&chosenFolder?chosenFolder:view,h=$("#heading");h.replaceChildren(box("",E("div",view==="Access"?"Owner only":(f.Division||"All divisions")+"   /   "+(f["Sub-division"]||"All sub-divisions"),"cap"),E("h1",title)),btn("Refresh",refresh));
 if(view==="Overview"&&!query)h.append(btn("Print summary",summaryReport));if(!["Access","Notes","Templates","Add files","PDF import","Settings","History","Excel import"].includes(view))h.append(btn("Filters",e=>e.currentTarget.setAttribute("aria-expanded",String(document.body.classList.toggle("filter-open"))),"mobile-filters"));
 if(view!=="Access")fileHeader(h);
 if(canCreate()&&![...procurement.tabs,"Access","Notes","Templates","Others","Add files","Documents","PDF import"].includes(view))h.append(btn("+ New "+({Indents:"indent",Estimates:"estimate","Master work":"work",Actions:"action",Invoices:"invoice",Meetings:"meeting",Documents:"document"}[view]||(types.includes(view)?view:"work")),()=>edit({type:types.includes(view)?view:"Master work"}),"primary"));
 const filters=$("#filters");filters.replaceChildren();if(!["Notes","Settings","Access","History","Templates","Excel import","Add files","PDF import"].includes(view)){
 for(let k of ["Division","Sub-division","FY"]){
 let s=opt([...({"Division":admin?["TM&CAM"]:uniq([...recordDivisions,...readDivisions]),"Sub-division":["Water System","Unassigned","SD-I","SD-II","SD-III","SD-IV"],FY:Array.from({length:6},(_,i)=>fy((+today().slice(0,4)-2+i)+"-04-01"))})[k],...values(k)],f[k],"All "+(k==="FY"?"financial years":k.toLowerCase()+"s"));s.title=k;s.setAttribute("aria-label",k);s.onchange=()=>{deskPosition=0;f[k]=s.value;render()};filters.append(s)}
 filters.append(btn("More filters",()=>{let controls={};let g=box("fields");for(let k of ["Section","Unit","Equipment","Owner","PR number","PO number","Vendor","Status","From","To"]){let s=controls[k]=["From","To"].includes(k)?input(f[k],"date"):opt(values(k),f[k],"Any");g.append(label(k,s))}modal("Filter work",g,btn("Apply filters",()=>{for(let k in controls)f[k]=controls[k].value;dialog.close();deskPosition=0;render()},"primary"))}),btn("Reset all",()=>{f={};go(view==="Overview"?"Overview":types.includes(view)||procurement.tabs.includes(view)?view:"Master work")}),btn("Saved views",saved));for(let [k,v] of Object.entries(f))if(v&&!["Division","Sub-division","FY"].includes(k))filters.append(btn(k+" · "+v+" ×",()=>{delete f[k];render()},"chip"))
 }
 globalThis.officePhone?.heading(h);
 draw()
}
function draw(keepSearch=false){
 const searchBar=keepSearch===true?$(".desk-top"):null;
 cleanDesk();let a=filtered();
 if(searchBar){for(const child of Array.from(content.children))if(child!==searchBar)child.remove()}else content.replaceChildren();
 if(!query&&!focus){
 if(view==="Notes")return plans.board();
 if(view==="Access")return plans.users();
 if(procurement.tabs.includes(view))return procurement.screen(a);
 if(view==="PDF import"&&canWrite())return pdfImport.screen();
 if(view==="Add files"&&canWrite())return fileIntake();
 if(view==="Drawings")drawingBar(a);
 if(view==="Shutdown"||view==="Spares"||view==="Advances"||view==="Budget"||view==="Invoices"||view==="AMC"||view==="Actions")reportBar(a.filter(x=>!isDoc(x)));
 if(view==="Overview"){
 if(admin&&f["Sub-division"]==="Water System"){
 let p=box("panel division-panel",E("b","Division registers"),E("small","All areas · Older entries keep their existing classifications. Select a register to show all areas.")),r=row();
 for(let t of ["Indents","Estimates","PR","PO","AMC"]){let n=live.filter(x=>x.type===t).length;r.append(btn(t+" · "+n,()=>{f={};go(t)}))}
 p.append(r);let candidates=waterCandidates();if(candidates.length)p.append(row(btn("Review Water System matches · "+candidates.length,classify,"primary"),E("small","Suggestions only · ownership requires confirmation")));content.append(p)}
 return dashboard(a)
 }
 if(view==="Templates")return templates();
 if(view==="Excel import"&&canWrite())return excel();
 if(view==="History")return batches();
 }
 if(!prepareGrid(a,row(),searchBar))return;
 a=deskRows;
 if(mode==="Kanban"||mode==="Calendar"){let board=box("board");for(let [k,items] of Object.entries(Object.groupBy(a,x=>mode==="Kanban"?x.Stage||x.Status||"Pending":due(x)||x.Date||"Unscheduled")).sort()){let c=box("col",E("b",k+" · "+items.length));items.forEach(x=>c.append(btn(name(x),()=>detail(x),late(x)?"bad":"")));board.append(c)}content.append(board);return}
 if(mode==="Timeline"){let times=a.flatMap(x=>[x["Planned start"]||x.Date,due(x)]).filter(d=>Number.isFinite(Date.parse(d))).sort(),start=times[0],span=days(times.at(-1),start)+1;let d=box("panel",E("h2",(start||"No dates")+" — "+(times.at(-1)||"")));for(let x of a){let l=x["Planned start"]||x.Date,r=due(x),b=btn(name(x)+" · "+(l||"?")+" → "+(r||"?"),()=>detail(x),"plain"),bar=box("");bar.style.cssText="height:8px;border-radius:8px;background:#229688;margin-left:"+100*days(l,start)/span+"%;width:"+100*(days(r,l)+1)/span+"%";d.append(b);if(days(r,l)>=0)d.append(bar)}content.append(d);return}
}
function saved(){let key="smart-filters-"+person,items=JSON.parse(localStorage.getItem(key)||"{}");modal("Saved filters",...Object.entries(items).map(([k,v])=>row(btn(k,()=>{dialog.close();go(v.view);f={...v.f};query=v.query||"";deskFilter=v.status||"";deskTerm=v.term||"";mode=v.mode||mode;sort=v.sort||"Date";dir=v.dir===1?1:-1;chosenFolder=v.folder||"";favoriteOnly=!!v.favorites;$("#search").value=query;render()}),btn("Remove",()=>{delete items[k];localStorage.setItem(key,JSON.stringify(items));saved()}))),btn("Save this view on this device",()=>{let k=prompt("Filter name");if(k){items[k]={view,query,f,status:deskFilter,term:deskTerm,mode,sort,dir,folder:chosenFolder,favorites:favoriteOnly};localStorage.setItem(key,JSON.stringify(items));saved()}}))}
function dashboard(a){
 let pending=x=>!done(x),expired=n=>x=>pending(x)&&days(x["Expiry date"])<=0&&days(x["Expiry date"])>=-n,drill=fn=>go("Matching records",fn);
 let now=(new Date().getUTCHours()+5+Number(new Date().getUTCMinutes()>=30))%24;
 content.append(box("station-hero",E("div","STAGE V   /   UNIT 8   /   800 MW","cap"),E("h2","Good "+(now<12?"morning":now<17?"afternoon":"evening")+", "+person.split(/[ @]/)[0]),E("small",today().split("-").reverse().join(".")+" · "+a.length.toLocaleString("en-IN")+" records in scope"),row(btn("Open planner",()=>go("Notes")),btn("Deliveries",()=>go("Deliveries")))));
 function tiles(set){let c=box("cards");for(let [label,fn] of Object.entries(set)){let b=btn(label,()=>drill(fn),"tile "+(label==="Overdue"?"bad":label==="Completed"?"good":""));b.append(E("b",a.filter(fn).length.toLocaleString("en-IN")));c.append(b)}content.append(c)}
 let active=x=>pending(x)&&!["Equipment","Drawings","Documents","SAP notes","Budget","Spares"].includes(x.type);
 tiles({"Open work":active,Overdue:x=>active(x)&&late(x),"Due today":x=>pending(x)&&due(x)===today(),"Follow up":x=>pending(x)&&days(x["Follow-up date"])>=0,Completed:x=>done(x)&&x.Status!=="Cancelled","Expiring · 30d":expired(30)});
 let pair=box("pair"),brief=box("panel",E("h2","Attention today")),chart=box("panel bars",E("h2","Pending by register"));pair.append(brief,chart);content.append(pair);
 let tasks=a.filter(x=>active(x)&&(days(due(x))>=0||days(x["Follow-up date"])>=0)).sort((x,y)=>String(due(x)).localeCompare(String(due(y))));
 if(!tasks.length)brief.append(E("p","No overdue work or follow-ups due in this view."));
 for(let x of tasks.slice(0,5))brief.append(box("",btn(name(x),()=>detail(x),"plain"),E("small",[due(x)||x["Follow-up date"],x.Owner||x["Pending with"],x["Next action"]].filter(Boolean).join(" · "))));
 function bars(el,arr,key,val){let sets=Object.entries(Object.groupBy(arr,key)).map(([k,v])=>[k,v,val?sum(v,val):v.length]).sort((a,b)=>b[2]-a[2]);let max=Math.max(1,...sets.map(x=>x[2]));for(let [k,v,n] of sets.slice(0,8)){let b=btn(k+"   ·   "+(val?money(n):n),()=>{let ids=new Set(v.map(x=>x._id));drill(x=>ids.has(x._id))});b.style.setProperty("--w",100*n/max+"%");el.append(b)}if(!sets.length)el.append(E("small","No matching data"))}
 bars(chart,a.filter(active),x=>x.type);
 const metrics={"Awaiting approval":x=>pending(x)&&/approval|sanction/i.test([x.Stage,x.Status].join(" ")),"Recent edits":x=>days(x._at)>=-1&&days(x._at)<7,"PR release":x=>x.type==="PR"&&pending(x)&&!/fully released|po issued/i.test(x.Status),"Released PR":x=>x.type==="PR"&&/fully released/i.test(x.Status),"PR without PO":x=>x.type==="PR"&&!x["PO number"]&&pending(x),"Delayed PO":x=>x.type==="PO"&&late(x),"Critical spares":x=>suggestedStock(x)&&num(x["Available balance"])<=num(x["Reorder level"]),"Repeat failures":x=>x.type==="Failures"&&x.Equipment&&a.filter(y=>y.type==="Failures"&&y.Equipment===x.Equipment).length>1};
 for(let n of [7,15,30,60,90])metrics["Expiry · "+n+"d"]=expired(n);
 for(let t of ["Indents","Estimates","PR","PO","Invoices","AMC","Advances","Inward","eOffice","Meetings","Maintenance","Shutdown","Failures"])metrics[t+" · open"]=x=>x.type===t&&pending(x);
 for(let k of ["GRN number","SES number","Payment date"])metrics["Missing "+k]=x=>x.type==="Invoices"&&!x[k]&&pending(x);
 tiles(metrics);
 let charts=box("pair");content.append(charts);
 for(let [title,t,k,v] of [["Monthly PR","PR","Month"],["Order value","PO","Month","Amount"],["Failure trend","Failures","Month"],["Delayed orders by vendor","PO","Vendor"],["Workload","","Section"],["Completion","","Month"],["Ageing","","Age"],["Annual payments","Invoices","FY","Net payable amount"],["AMC spend","AMC","FY","Amount paid"],["Budget allocation","Budget","FY","Original allocation"],["Actual spend","Budget","FY","Actual expenditure"]]){
 let el=box("panel bars",E("h2",title));charts.append(el);bars(el,a.filter(x=>(!t||x.type===t)&&(k==="Vendor"?late(x):title==="Completion"?done(x):title==="Annual payments"?!!x["Payment date"]:t||active(x))),x=>k==="Month"?(title==="Completion"?x["Actual completion"]||x["Completion date"]||x["Payment date"]:x.Date)?.slice(0,7)||"Undated":k==="Age"?[7,15,30,60,90].find(n=>days(x["Pending since"]||x.Date)<=n)||"90+ / unknown":x[k]||"Unassigned",v)}
 globalThis.officePhone?.overview();
}

const lineKeys=["Item","Code","Description","Make","Model","Part","Drawing","Specification","Quantity","Unit","Rate","Received","Stock","Pending order","Previous rate"];
const dateField=k=>/date$|^Date$|since$|^(planned|actual) (start|completion)$/i.test(k);
function calculate(x){
 const printedPO=x.Source==="PDF import"&&x.type==="PO"?x.Amount:null;
 const n=k=>num(x[k]),set=(k,v)=>x[k]=Math.round(v*100)/100,ratio=(k,a,b)=>{if(b)set(k,100*a/b);else delete x[k]};
 if(x.lines?.length){let seen=new Set();for(let r of x.lines){if(r.Item&&seen.has(norm(r.Item)))throw Error("Repeated line item "+r.Item);seen.add(norm(r.Item));if(["Quantity","Received","Rate"].some(k=>r[k]!=null&&!Number.isFinite(Number(String(r[k]).replace(/[₹,\s]/g,""))))||num(r.Quantity)<0||num(r.Received)<0||num(r.Received)>num(r.Quantity))throw Error("Check ordered and received quantities.");r.Balance=procurement.remaining(r);if(x.type==="PO"&&r.Rate!==""&&r.Rate!=null&&r["Unit price"]!=null&&Math.abs(num(r["Unit price"])-num(r.Rate)*(num(r.Per)||1))>1e-8)r["Unit price"]=Number((num(r.Rate)*(num(r.Per)||1)).toFixed(8));r.Value=r.Rate!==""&&r.Rate!=null?Math.round(num(r.Quantity)*num(r.Rate)*100)/100:num(r.Value)}if(x.lines.every(r=>r.Rate!==""&&r.Rate!=null||r.Value))set("Amount",sum(x.lines,"Value"));if(["PO","WO"].includes(x.type)){if(x.Amount)set("Basic value",x.Amount);set("Ordered quantity",sum(x.lines,"Quantity"));set("Received quantity",sum(x.lines,"Received"))}}
 switch(x.type){
 case "Indents":if(!x.lines?.length&&x["Required quantity"]&&x["Estimated rate"])set("Amount",n("Required quantity")*n("Estimated rate"));if(x.Amount!=="")x["Total estimated value"]=x.Amount;break;
 case "Estimates":if(x.lines?.length||x.Quantity||x["Labour charges"]||x["Material charges"]){set("Amount",(x.lines?.length?n("Amount"):n("Quantity")*n("Unit rate"))+["Labour charges","Material charges","Transportation","Applicable taxes","Other charges"].reduce((s,k)=>s+n(k),0));x["Total estimated amount"]=x.Amount}
 if(x["Revised amount"])ratio("Variation percentage",n("Revised amount")-n("Amount"),n("Amount"));break;
 case "Quotation":if(x["Basic price"]){set("Total landed cost",n("Basic price")+n("Taxes")+n("Freight"));x.Amount=x["Total landed cost"]}break;
 case "PO":case "WO":if(printedPO!=null){x.Amount=printedPO;x["Total order value"]=printedPO;x["PO date"]=x.Date;if(x.lines?.length){x["Material total"]=Number(sum(x.lines,"Value").toFixed(2))}else if(x["Ordered quantity"]!==""&&x["Ordered quantity"]!=null)set("Balance quantity",n("Ordered quantity")-n("Received quantity"));break}if(x["Ordered quantity"]!=="")set("Balance quantity",n("Ordered quantity")-n("Received quantity"));if(x["Basic value"]!==""&&x["Basic value"]!=null){set("Amount",n("Basic value")+n("Taxes")+n("Freight"));x["Total order value"]=x.Amount}break;
 case "AMC":if(x["Contract value"])x.Amount=x["Contract value"];if(x.Amount&&x["Amount paid"]!==""){set("Balance amount",n("Amount")-n("Amount paid"));ratio("Contract utilization percentage",n("Amount paid"),n("Amount"))}break;
 case "Rate contracts":set("Balance quantities",n("Available quantities")-n("Utilized quantities"));set("Remaining contract value",n("Amount")-n("Cumulative expenditure"));break;
 case "Advances":{let bal=n("Amount received")-n("Actual expenditure");set("Unspent balance",Math.max(0,bal));set("Excess expenditure",Math.max(0,-bal));set("Outstanding",done(x)?0:Math.max(0,n("Amount received")-n("Refund amount")));break}
 case "Invoices":if(x["Invoice amount"])x.Amount=x["Invoice amount"];if(x.Amount)set("Net payable amount",n("Amount")-n("Applicable deductions")-n("Retention amount"));break;
 case "Spares":{let bal=n("Opening balance")+n("Received quantity")-n("Issued quantity");if(x["Opening balance"]||x["Received quantity"]||x["Issued quantity"])set("Available balance",bal);set("Replenish",Math.max(0,n("Reorder level")+n("Reserved quantity")-n("Available balance")));set("Stock value",n("Available balance")*n("Last purchase rate"));break}
 case "Budget":{let total=x["Revised allocation"]!==""&&x["Revised allocation"]!=null?n("Revised allocation"):n("Original allocation");set("Available balance",total-n("Actual expenditure")-n("Committed expenditure"));ratio("Utilization percentage",n("Actual expenditure"),total);x.Amount=total;break}
 case "Failures":if(x["Failure date and time"]&&x["Restoration date"]){let h=(Date.parse(x["Restoration date"])-Date.parse(x["Failure date and time"]))/3600000;if(h<0||!Number.isFinite(h))throw Error("Check restoration timestamp");set("Downtime",h)}break;
 case "Maintenance":if(x["Completion date"]&&n("Interval days")>0)x["Next maintenance date"]=plus(x["Completion date"],n("Interval days"));break
 }
 if(["PO","WO"].includes(x.type))procurement.quantities(x);
 if(x["Progress %"]&&(n("Progress %")>100||n("Progress %")<0))throw Error("Progress must be 0–100");
 if(x.Email)x.Email=norm(x.Email);
 return x
}
extra.Advances=["Refund amount"];extra.Workflow.push("Resubmitted on");extra.Spares.push("Last issue date");extra.Documents.push("Favorite");extra["SAP notes"]=["Bookmark"];
function keyOf(x){let t=x.type,r=x[refKey(t)]||x.Ref;if(t==="AMC"&&r)return norm(r)+"|"+norm(x.FY);if(t==="Invoices")return r&&x.Vendor&&x.FY?[x.Vendor,r,x.FY].map(norm).join("|"):"";if(t==="Drawings")return r?norm(r)+"|"+norm(x["Revision number"]):"";return norm(r)}
function validate(x){
 if(x.type==="Documents"&&x.Category==="Folder"&&x.Title.includes("/"))throw Error("Enter one folder name");if(!name(x)||!x.Title&&!x.Email)throw Error("Enter a title.");
 if(x.type==="Access"&&(!x.Division||!x.Email||!x.Email.includes("@")))throw Error("Division and email required");
 if(["PR","PO","Invoices"].includes(x.type)&&!keyOf(x))throw Error("Enter a reference, plus vendor and FY for invoices.");
 if(keyOf(x)&&live.some(y=>x._id!==y._id&&y.type===x.type&&keyOf(x)===keyOf(y)))throw Error("Existing reference. Edit the existing record or add line items.");
 if(x.Amount&&!Number.isFinite(Number(String(x.Amount).replace(/[₹,\s]/g,""))))throw Error("Enter a numeric amount.");
 return calculate(x)
}
const upload=async(file,url="/attachment",division=writeDivision())=>{let data=new FormData();if(!admin){data.append("division",division);data.append("filename",file.name)}data.append("file",file);return smart(url,{method:"POST",body:data})};
function edit(seed){
 if(seed.type==="Access")return plans.grant(seed);
 if(!admin&&(!canWrite()||seed._id&&!canEditRecord(seed)||!types.includes(seed.type)||!business(seed)))return notify("You have read-only access here.");
 const x=structuredClone(seed),t=x.type,isNew=!x._id,routeMap={...flows};for(let r of settings("Workflow"))if(r.Title&&r.Options)routeMap[r.Title]=r.Options;
 const opts={Category:categories[t],Status:uniq([...lists[11],"Pending","Active","Approved","Closed","Paid","Adjusted","Awaiting approval","Awaiting sanction","In progress","Disposed","Expired","Inactive"]),Priority:["Normal","High","Critical","Low"],Unit:["Unit 8"],Division:["TM&CAM"],"Sub-division":["Water System","SD-I","SD-II","SD-III","SD-IV"],Equipment:[...categories.Equipment,...live.filter(a=>a.type==="Equipment").map(name)],Route:Object.keys(routeMap),Stage:Object.values(routeMap).flatMap(s=>s.split("|")),FY:values("FY"),"Technical compliance":["Yes","No"],"Budget head":values("Budget head")};
 let defaults={Division:writeDivision(),"Sub-division":f["Sub-division"]==="Unassigned"?"":f["Sub-division"]||"Water System",Unit:"Unit 8",Date:today(),FY:f.FY||fy(today()),Status:t==="Access"?"Inactive":"Pending","Pending since":today(),Owner:f.Owner,Section:f.Section};
 let form=E("form"),g=box("fields"),more=box("fields"),controls={},keys=fields(t);
 form.append(g);
 if(t==="Settings")form.append(E("p","Use Parent for hierarchy. Workflow options use | between stages. Abbreviation options contain the expanded phrase."));
 if(t==="Documents")form.append(E("p","Use Folder for the parent path. To upload a new version, edit the document and attach its replacement."));
 

 if(t==="Access")form.append(E("p","Active grants this signed-in account read access to every Smart Office record and attachment in the exact division. Classic permissions are separate."));
 if(t==="Shutdown")form.append(E("p","Record clearance references only. This register does not issue operational permits."));
 if(t==="Budget")form.append(E("p","Enter outstanding commitments only. Actual spend is recorded separately. Linked PRs and invoices are not added again."));
 if(t==="Invoices")form.append(E("p","Enter invoice value including tax. Deductions and retention are amounts in ₹."));
 if(t==="Spares")form.append(E("p","Local balances are separate from the verified SAP report."));
 for(let k of keys){
 let value=x[k]??(isNew?defaults[k]:"")??"",multi=/description|scope|remarks|details|evidence|specification|justification|necessity|observations|action items|procedure|discussion|decisions|solutions|errors|agenda|reason|purpose/i.test(k),e=input(value,multi?"area":t==="Failures"&&["Failure date and time","Restoration date"].includes(k)?"datetime-local":dateField(k)?"date":k==="Email"?"email":"text");
 if(e.type==="date"&&value&&!e.value)e=input(value);
 if(!admin&&k==="Division"){
  e=opt(recordDivisions,recordDivisions.includes(value)?value:writeDivision());e.remove(0);e.disabled=!isNew||recordDivisions.length===1;e.required=true
 }
 controls[k]=e;let display=k==="Ref"?t+" number / reference":k==="Amount"?"Amount (₹)":k==="Options"?"Options / stages":k;
 let l=label(display,e);
 let a=uniq([...(opts[k]||[]),...settings(({Division:"Divisions",Unit:"Units","Sub-division":"Sub-Divisions",Section:"Sections",Owner:"Employees",FY:"Financial years",Equipment:"Equipment groups","Pending with":"Approval authorities"})[k]).map(name),...(["Owner","Section","Work ID","Vendor","PR number","PO number","Equipment","Division","Sub-division","Folder","Pending with"].includes(k)?values(k):[])]);
 if(a.length&&(admin||k!=="Division")){let dl=E("datalist");dl.id="options"+keys.indexOf(k);for(let v of a)dl.append(new Option(v,v));l.append(dl);e.setAttribute("list",dl.id)}
 if(k==="Title"||k==="Email")e.required=true;if(x._v&&["PR","PO"].includes(t)&&["Ref",refKey(t)].includes(k))e.readOnly=true;if(multi||k==="Title")l.className="wide";
 (base.includes(k)?g:more).append(l)}
 if(refKey(t)&&controls.Ref&&controls[refKey(t)]){let k=refKey(t);controls.Ref.onchange=()=>controls[k].value=controls.Ref.value;controls[k].onchange=()=>controls.Ref.value=controls[k].value}
 if(t==="Outward"&&x.Document&&controls.Remarks){controls.Remarks.readOnly=true;form.append(E("p","Use Open draft to change letter content. This form edits the register details."))}
 if(controls.Date)controls.Date.onchange=()=>{if(controls.Date.value)controls.FY.value=fy(controls.Date.value)};
 if(controls.Route)controls.Route.onchange=()=>{let stages=routeMap[controls.Route.value]?.split("|");if(stages){controls.Stage.value=stages[0];controls.Stage.list.replaceChildren(...stages.map(s=>new Option(s,s)))}};
 let lines=structuredClone(x.lines||[]),grid=box(""),totals=E("p"),files=input("","file");files.multiple=true;
 function collect(){for(let k in controls)x[k]=controls[k].value.trim();let rk=refKey(t);if(rk){x[rk]=x[rk]||x.Ref;x.Ref=x[rk]}if(t==="Equipment"&&!x.Equipment)x.Equipment=x.Title;if(lines.length||x.lines)x.lines=lines;return x}
 function update(){try{let v=calculate(structuredClone(collect()));totals.textContent=Object.entries(v).filter(([k,val])=>typeof val==="number"||k==="Amount"&&val).map(([k,val])=>k+"  "+(k==="Amount"?money(val):val)).join("    ·    ")}catch(e){totals.textContent=e.message}}
 function showLines(){grid.replaceChildren(table([...lineKeys,"Value",""],lines.map((r,i)=>{let cost=E("b",money(num(r.Quantity)*num(r.Rate)));return [...lineKeys.map(k=>{let e=input(r[k]);e.oninput=()=>{r[k]=e.value;cost.textContent=money(num(r.Quantity)*num(r.Rate));update()};return e}),cost,btn("Remove",()=>{lines.splice(i,1);showLines();update()})]})));update()}
 if(["Indents","Estimates","PR","PO","WO","Rate contracts","Quotation"].includes(t)){form.append(row(E("h3","Items · rates in ₹"),btn("+ Line",()=>{lines.push({});showLines()})),grid);if(lines.length)showLines()}
 form.append(E("h3",t+" details"),more);
 if(business(x))form.append(label("Attach documents · 12 MB each",files));
 const uploadCache=new Map(),draftId=crypto.randomUUID();
 let submit=E("button","Save record","primary");submit.type="submit";form.append(totals,submit);
 form.onsubmit=async e=>{e.preventDefault();if(submit.disabled)return;if(busy)return notify("Please wait for the previous save to finish.");submit.disabled=true;try{
 collect();if(t==="Master work"&&!x["Work ID"])x.Ref=x["Work ID"]="W-"+crypto.randomUUID().slice(0,8).toUpperCase();validate(x);
 if(t==="Workflow"&&["Returned","On Hold","Cancelled","Reopened","Resubmitted"].includes(x.Status)&&!x.Reason)throw Error("Record the reason for this movement.");
 if(isNew&&["PR","PO"].includes(t))x._id=recordId(t,keyOf(x));
 if(t==="Indents"&&live.some(y=>["Indents","PO"].includes(y.type)&&!done(y)&&x._id!==y._id&&((x["Material code"]&&x["Material code"]===y["Material code"])||norm(name(y))===norm(x.Title)))&&!confirm("Similar pending requirement or order found. Continue?"))return;
 if(seed.Stage!==x.Stage&&seed._id&&x.Stage)x["Pending since"]=today();
 const chosen=Array.from(files.files),replace=chosen.length&&admin&&t==="Documents"&&x.files?.length&&confirm("Replace the current files? Previous versions remain in History.");
 const record={...x,_id:x._id||draftId};
 await save([record],async task=>{
  if(!chosen.length)return;
  const attached=replace?[]:[...(x.files||[])];
  for(const [index,file] of chosen.entries()){
   task.change("Uploading attachment "+(index+1)+" of "+chosen.length+"…");
   const prior=uploadCache.get(file);
   if(!prior||prior.division!==x.Division)uploadCache.set(file,{division:x.Division,item:await upload(file,"/attachment",x.Division)});
   attached.push(uploadCache.get(file).item)
  }
  record.files=attached
 },submit)
 }catch(e){notify(e.message)}finally{submit.disabled=false}};
 modal((isNew?"New ":"Edit ")+t,form);update();
 const dirty=()=>{form.dataset.dirty="true"};
 form.oninput=()=>{dirty();update()};
 form.onclick=e=>{if(e.target.matches("button[type=button]")&&["+ Line","Remove"].includes(e.target.textContent))dirty()};
 const canLeave=()=>!form.dataset.dirty||confirm("Discard your unsaved changes?");
 dialog.oncancel=e=>{if(busy||!canLeave())e.preventDefault()};
 $("#top button").onclick=()=>{if(!busy&&canLeave())dialog.close()};
 submit.title="Save record (Ctrl or Command + S)";
 submit.setAttribute("aria-keyshortcuts","Control+s Meta+s");
 dialog.onkeydown=e=>{
  if(form.isConnected&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){
   e.preventDefault();if(!submit.disabled&&!busy&&!e.repeat)form.requestSubmit(submit)
  }
 }
}
function linked(x,y){if(x._id===y._id)return false;if(x.parent===y._id||y.parent===x._id)return true;return ["Work ID","PR number","PO number","Equipment","Tender number","Drawing number"].some(k=>{let vals=z=>[z[k],z[k.replace(" number"," references")]].filter(Boolean).flatMap(s=>String(s).split(/[,;\n]/).map(norm)).filter(Boolean);return vals(x).some(a=>vals(y).includes(a))})}
function child(x,type){let a={type,parent:x._id,Title:name(x)};for(let k of ["Division","Sub-division","Unit","Section","PR number","PO number","Work ID","Equipment","Vendor","Owner","Budget head","FY"])if(x[k])a[k]=x[k];if(type==="Workflow")a.Stage=x.Stage;if(type==="Quotation")a["Tender number"]=x.Ref;return a}
function detail(x){
 if(!x.bin&&x.type==="Notes")return plans.editor(x);
 if(!x.bin&&x.type==="Access")return plans.grant(x);
 const links=live.filter(y=>linked(x,y)),tools=row(),panel=modal(x.type+" · "+name(x),tools);
 if(x._source==="Classic")panel.append(E("p","Classic register · Saving creates a version in Smart Office. It takes precedence here and does not modify the original."));
 if(admin&&x.bin){tools.append(btn("Restore",()=>{try{save([validate({...x,bin:false})])}catch(e){notify(e.message)}}));return}
 if(canEditRecord(x)){
 tools.append(btn("Edit",()=>edit(x),"primary"),btn("Copy",()=>{let y={...x,_id:null,_v:0,Ref:"",Date:today(),Status:"Draft",FY:fy(today()),files:[]};if(refKey(x.type))y[refKey(x.type)]="";if(x.type==="AMC")Object.assign(y,{"Amount paid":"","Bills paid":"","Expiry date":"","Commencement date":"","Contract number":"","Balance amount":"","Contract utilization percentage":""});edit(y)}));
 if(admin)tools.append(btn("History",()=>historyFor(x)),btn("Recycle",()=>{if(confirm("Move to recycle bin?"))save([{...x,bin:true}])}));
 if(business(x)){let s=opt(types.filter(t=>!["Access","Settings"].includes(t)),"","Create linked…");s.onchange=()=>{if(s.value)edit(child(x,s.value))};tools.append(s)}
 if(admin&&x.type==="Documents"&&x.Category!=="Folder")tools.append(btn("Duplicate document",()=>edit({...x,_id:null,_v:0,Ref:"",Title:"Copy of "+x.Title})));
 if(x.type==="Meetings"){tools.append(btn("Assign points",()=>{let tasks=uniq((x["Action items"]||"").split("\n").map(v=>v.trim())).filter(v=>!links.some(y=>y.parent===x._id&&y.Title===v)).map(Title=>({...child(x,"Actions"),Title,Status:"Pending","Due date":x["Target date"]}));if(tasks.length&&confirm("Create "+tasks.length+" assigned actions?"))save(tasks);else if(!tasks.length)notify("No new points. Use one action per line.")}),btn("Next meeting",()=>edit({...child(x,"Meetings"),"Action items":links.filter(y=>y.type==="Actions"&&!done(y)).map(name).join("\n")})))}
 if(x.type==="Maintenance"&&x["Next maintenance date"])tools.append(btn("Schedule next",()=>edit({...child(x,"Maintenance"),Category:x.Category,"Due date":x["Next maintenance date"],"Interval days":x["Interval days"]})));
 }
 if(x.type==="PO"&&!x.bin&&canEditRecord(x)&&x._source!=="Linked")tools.append(btn("Update delivery",()=>procurement.update(x),"ink"));
 if(x.type==="Workflow")workflowBar(x,panel);
 if(business(x)){let printAction=btn("Print / PDF",()=>recordReport(x,links),"ink");printAction.setAttribute("data-print","");if(x.type==="Outward"&&x.Status==="Draft")tools.append(btn("Open draft",()=>templates(x,true),"primary"));tools.append(btn("Draft letter",()=>templates(x)),printAction)}
 if(x["Pending since"]&&!done(x))panel.append(E("p",days(x["Pending since"])+" days pending · "+(x["Pending with"]||x.Owner||"Unassigned")));
 if(x["Progress %"]){let p=E("progress");p.max=100;p.value=num(x["Progress %"]);panel.append(p)}
 if(isDoc(x)&&canEditRecord(x))tools.append(btn("Move file",()=>moveDocuments([x])));
 if(x.type==="Documents"&&canEditRecord(x))tools.append(btn(x.Favorite==="Yes"?"Unfavorite":"Favorite",()=>save([{...x,Favorite:x.Favorite==="Yes"?"No":"Yes"}])));if(["PR","PO","Indents","Spares","Estimates"].includes(x.type)){let peers=similar(x);if(peers.length)panel.append(btn("Compare matching purchases · "+peers.length,()=>compare([x,...peers])))}
 if(x.type==="Equipment"){let failures=links.filter(y=>y.type==="Failures");panel.append(E("h3","Equipment passport"),E("p",failures.length+" failures · Repair costs "+money(sum(links.filter(y=>["Failures","Maintenance"].includes(y.type)),"Maintenance cost"))),E("p",failures.length&&failures.every(y=>Number.isFinite(y.Downtime)&&num(y["Operating hours"])>0)?"MTTR "+(sum(failures,"Downtime")/failures.length).toFixed(2)+" h · MTBF "+(sum(failures,"Operating hours")/failures.length).toFixed(2)+" h":"Reliability unavailable. Record downtime and operating hours since the prior failure for each incident."))}
 if(x.type==="Budget")panel.append(E("b","Utilization "+(x["Utilization percentage"]??"—")+"%",num(x["Utilization percentage"])>=num((x["Alert thresholds"]||"75,90,100").split(",")[0])?"bad":"good"));
 if(x.type==="Estimates")panel.append(E("p",words(num(x.Amount))));
 if(x.lines?.length){
  const cols=x.type==="PO"?["Item","Code","Description","Part","HSN/SAC","Unit","Quantity","Unit price","Per","Value","Received","Balance"]: [...lineKeys,"Balance","Value"];
  panel.append(table(cols,x.lines.map(r=>cols.map(k=>k==="Unit price"?r[k]??r.Rate:k==="Per"?r[k]??1:r[k]))))
 }
 for(let file of x.files||[]){
 const actions=row();
 if(canView(file))actions.append(btn(file.archived?"View previous version":"View file",()=>viewFile(x,file),"primary"));
 panel.append(actions);actions.append(btn((file.archived?"Previous · ":"Download ")+file.name,async()=>{try{download(file.name,await officeActivity.during("Preparing download…",async()=>(await tmRequest("/smart/attachment/"+encodeURIComponent(x._id)+"/"+file.key)).blob()))}catch(e){notify(e.message)}}))}
 panel.append(box("grid",...Object.entries(x).filter(([k,v])=>!k.startsWith("_")&&k!=="parent"&&v!=null&&v!==""&&typeof v!=="object").map(([k,v])=>box("panel",E("small",k),E("b",v)))));
 if(links.length){panel.append(E("h2","Related history"),btn("Compare linked records",()=>compare([x,...links])),table(["Date","Register","Title","Status","Amount"],links.sort((a,b)=>String(b.Date).localeCompare(String(a.Date))).map(y=>[y.Date,y.type,btn(name(y),()=>detail(y)),y.Status,y.Amount?money(y.Amount):"—"])))}
}
async function historyFor(x){try{let a=await officeActivity.during("Loading history…",()=>smart("/history/"+encodeURIComponent(x._id)));modal("Version history",table(["Revision","Saved","Editor","Stage","Status","Days",""],a.map((r,i)=>[r.version,new Date(r.changed).toLocaleString("en-IN"),r.actor,r.body.Stage,r.body.Status,days(r.changed,a[i-1]?.changed||new Date().toISOString()),btn("Inspect",()=>modal("Revision "+r.version,E("pre",JSON.stringify(r.body,null,2)),btn("Restore as new version",()=>{if(confirm("Restore this revision?"))save([{...r.body,_id:x._id,_v:x._v}])})))]))) }catch(e){notify(e.message)}}
function batches(){let a=Object.values(Object.groupBy(all.filter(x=>x._batch),x=>x._batch)).sort((a,b)=>b[0]._at.localeCompare(a[0]._at));content.append(E("p","Latest batches by current record. Rollback is atomic and stops if a record changed later."),table(["Time","Editor","Source","Current records",""],a.map(arr=>{let x=arr[0];return [x._at,x._by,x.Source||"Manual",arr.length,btn("Undo batch",async()=>{if(confirm("Reverse the entire batch including linked changes?"))try{await commitChanges("Reversing batch…",()=>post("/undo/"+x._batch,{}),"Batch reversed")}catch(e){notify(e.message)}})]})))}
function compare(a){
 if(a.length<2)return notify("Select at least two records.");
 let keys=uniq(a.flatMap(x=>Object.keys(x))).filter(k=>!k.startsWith("_")&&a.some(x=>x[k]!=null&&x[k]!==""&&typeof x[k]!=="object")),v=a.map(x=>num(x.Amount)),quotes=a.filter(x=>x.type==="Quotation"&&/^(yes|compliant)$/i.test(x["Technical compliance"])&&x["Total landed cost"]!=null).sort((a,b)=>num(a["Total landed cost"])-num(b["Total landed cost"]));
 let data=a.map((x,i)=>({...x,Difference:x.Amount!==""&&x.Amount!=null&&a[0].Amount!=null?v[i]-v[0]:"",Variation:v[0]&&x.Amount?((v[i]/v[0]-1)*100).toFixed(2)+"%":"—"}));modal("Compare records",E("p",quotes.length?"Lowest compliant landed cost · "+quotes[0].Vendor+" "+money(quotes[0]["Total landed cost"])+". For review only.":"Differences use the first selected amount as the baseline."),btn("Export comparison",()=>csv(data,"Comparison")),btn("Print comparison",()=>comparisonReport(data,[...keys,"Difference","Variation"]),"ink"),table(["Field",...a.map(name)],[...keys,"Difference","Variation"].map(k=>[k,...data.map(x=>E("span",x[k]??"—",x[k]!==data[0][k]?"good":""))])))
}

function words(amount){
 if(!Number.isFinite(amount)||amount<0||amount>1e13)return "Check amount";
 let a="Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen".split(" "),b="0 1 Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety".split(" ");
 function say(n){if(n<20)return a[n];for(let [v,k] of [[1e7,"Crore"],[1e5,"Lakh"],[1e3,"Thousand"],[100,"Hundred"]])if(n>=v)return say(Math.floor(n/v))+" "+k+(n%v?" "+say(n%v):"");return b[Math.floor(n/10)]+(n%10?" "+a[n%10]:"")}
 let p=Math.round(amount*100);return "Rupees "+say(Math.floor(p/100))+(p%100?" and "+say(p%100)+" Paise":"")+" Only"
}
function templates(x={},resume=false,initial=""){
 if(view==="Templates"&&!x.type&&!initial){
  const types=uniq(["Blank letter",...lists[46],...lists[18],"Cover letter","Follow-up note","Estimate abstract"]);
  const panel=box("panel",E("h2","Letter studio"),E("p","Create an A4 letter here, or open a register record and choose Draft letter to fill in its details."));
  const q=input("","search"),choices=box("grid");
  q.placeholder="Find a letter template";
  const list=()=>choices.replaceChildren(...types.filter(k=>norm(k).includes(norm(q.value))).map(k=>btn(k,()=>templates({},false,k),k==="Blank letter"?"primary":"")));
  q.oninput=list;list();panel.append(row(q,btn("Open saved drafts",()=>{f={};go("Saved drafts",r=>r.type==="Outward"&&r.Status==="Draft")})),choices);
  content.append(panel);return
 }
 let s=opt(["Blank letter",...lists[46],...lists[18],"Cover letter","Follow-up note","Estimate abstract"],initial||(x.type==="PO"?"Vendor reminder":"Material justification"));s.remove(0);
 function draft(){
 const title=x.Title||"[Name of work]",eq=x.Equipment||"[Equipment]",ref=[!["PR","PO"].includes(x.type)&&x.Ref,x["PR number"]&&"PR "+x["PR number"],x["PO number"]&&"PO "+x["PO number"],x.Date].filter(Boolean).join(" · ")||"[Verified reference and date]",cost=x.Amount?money(x.Amount)+" ("+words(num(x.Amount))+")":"[Verified amount]",reason=x.Necessity||x["Necessity of work"]||x.Justification||x.Purpose||"[Necessity and supporting facts]";
 let body="The proposal relating to "+title+" is submitted for kind consideration and necessary action.\n\n"+reason+"\n\n[Specific request and supporting details]";
 if(/reminder|follow-up/i.test(s.value))body="Kindly refer to the correspondence cited above regarding "+title+". Please furnish the present status and confirm the expected completion date."+(due(x)?" The recorded due date is "+due(x)+".":"")+"\n\n"+(x["Next action"]||"[Required action]");
 if(x.type==="PO"&&s.value==="Vendor reminder"){
  const pending=(x.lines||[]).filter(r=>procurement.remaining(r)>0).map(r=>[r.Code,r.Description,procurement.remaining(r),r.Unit].filter(Boolean).join(" · "));
  body="With reference to the purchase order cited above for "+title+", please confirm the present supply status and expected delivery date."+(due(x)?" The recorded delivery date is "+due(x).split("-").reverse().join(".")+".":"")+(pending.length?"\n\nOutstanding quantities as per our records\n"+pending.join("\n"):"")+"\n\nIf already dispatched, please share the dispatch particulars and supporting documents."
 }
 if(/justification|necessity|brief|procurement|indent|estimate|sanction|administrative/i.test(s.value))body="The following requirement is submitted for consideration in respect of "+eq+".\n\nScope of work\n"+(x["Detailed scope of work"]||title)+"\n\nNecessity\n"+reason+"\n\nEstimated value  "+cost+"\n"+(x.lines||[]).map(r=>[r.Description,r.Quantity,r.Unit,money(r.Value)].join("  ")).join("\n")+"\n\nIt is requested that the proposal may kindly be examined for further necessary action.";
 if(/certificate/i.test(s.value))body="DRAFT FOR VERIFICATION\n\nWork  "+title+"\nAgency  "+(x.Vendor||"[Agency]")+"\nPeriod  [From] to [To]\nMeasurement / SES reference  "+(x["Measurement book reference"]||x["SES number"]||"[Reference]")+"\n\n[Insert the finding of the authorized officer after verification of scope, measurements and supporting records.]";
 if(/advance|voucher|refund/i.test(s.value))body=title+"\n\n"+reason+"\n\nAmount received  "+(x["Amount received"]||"[Amount]")+"\nActual expenditure  "+(x["Actual expenditure"]||"[Amount]")+"\nUnspent balance  "+(x["Unspent balance"]??"[Balance]")+"\n\nThe particulars are submitted for consideration of the requested action.";
 return ["ANDHRA PRADESH POWER GENERATION CORPORATION LIMITED","Dr. Narla Tata Rao Thermal Power Station, Ibrahimpatnam","Stage V · "+(x.Unit||"Unit 8")+" · "+(x.Division||"TM&CAM")+" Division",x["Sub-division"]||"[Sub-division]","","Lr. No. [To be allotted]                                  Date  "+today(),"From  [Designation]","To  "+(/vendor|quotation/i.test(s.value)&&x.Vendor?x.Vendor:"[Addressee]"),"","Sir / Madam,","","Sub  Dr. NTTPS – "+title+" – "+s.value+" – Reg.","Ref  "+ref,"",body,"","Enclosures  [List]","","[Signature designation]","Copy submitted to  [Authority]"].join("\n")}
 openLetter(x,s,()=>s.value==="Blank letter"?"":draft(),resume)
}
const clean=s=>norm(s).replace(/[^a-z0-9]/g,""),aliases={prno:"PR number",pr:"PR number",pono:"PO number",po:"PO number",ponowono:"PO number",prdate:"Date",podate:"Date",indentdate:"Date",workname:"Title",description:"Title",materialdescription:"Title",descriptionofthework:"Title",nameofwork:"Title",workdescription:"Title",subject:"Title",material:"Title",equipmentname:"Equipment",subdivision:"Sub-division",firm:"Vendor",nameofthefirm:"Vendor",vendorname:"Vendor",contractor:"Vendor",financialyear:"FY",amount:"Amount",estimateamount:"Amount",grossamount:"Amount",invoiceno:"Ref",estimateno:"Ref",estimatesanctionno:"Ref",indentno:"Ref",amcno:"Ref",advance:"Ref",referenceno:"Ref",invoicenumber:"Ref",amcnumber:"Ref",indentnumber:"Ref",estimatenumber:"Ref",temporaryadvancereference:"Ref",workid:"Work ID",drawingtitle:"Title",materialcode:"Material code",sapitemno:"SAP item number",itemno:"SAP item number",qty:"Quantity",uom:"Unit of measurement",duedate:"Due date",responsibleofficer:"Owner",slno:"",sno:""};
const destinations=types.filter(t=>!["Settings","Access"].includes(t)),keys=uniq([...destinations.flatMap(fields),"Quantity","Rate"]),lookup=new Map(keys.map(k=>[clean(k),k]));
function headerKey(v){let key=clean(v);return Object.hasOwn(aliases,key)?aliases[key]:lookup.get(key)||""}
function guess(sheet){
 let names=sheet.name.toLowerCase(),type=destinations.find(t=>names===t.toLowerCase())||Object.entries({amc:"AMC",temp:"Advances",advance:"Advances",estimate:"Estimates",indent:"Indents",invoice:"Invoices",bill:"Invoices",stock:"Spares",material:"Spares",drawing:"Drawings",pending:"Actions",purchaseorder:"PO",requisition:"PR"}).find(([k])=>clean(names).includes(k))?.[1]||(/^pr\b/i.test(names)?"PR":/^po\b/i.test(names)?"PO":"Master work");
 let best=-1,index=0,map=[];
 for(let [i,r] of sheet.rows.slice(0,60).entries()){
 let m=r.cells.map((v,j)=>{let prev=sheet.rows[i-1]?.cells[j];return (prev&&headerKey(prev+" "+v))||headerKey(v)}),score=uniq(m).length;
 if(score>best){best=score;map=m;index=i}}
 return {sheet,type,index,map}
}
function dateValue(v){let m=v.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/);if(m)v=(m[3].length===2?"20":"")+m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");if(!/^\d{4}-\d\d-\d\d$/.test(v)||!Number.isFinite(Date.parse(v))||plus(v,0)!==v)throw Error("Invalid date "+v);return v}
function prepare(plans,source){
 let review=[],pending=new Map();
 for(let {sheet,type,index,map} of plans){if(!type)continue;
 for(let {line,cells} of sheet.rows.slice(index+1)){
 let r={Sheet:sheet.name,Row:line,type},x={type},item;
 review.push(r);
 try{
 cells.forEach((v,j)=>{let k=map[j];if(!v||!k)return;if(x[k]&&x[k]!==v)throw Error("Multiple values for "+k);x[k]=dateField(k)?dateValue(v):v.trim()});
 if(!x.FY){let y=sheet.name.match(/20\d\d/);if(y||x.Date)x.FY=fy(y?y[0]+"-04-01":x.Date)}
 if(type==="Spares"&&x["Material code"])x["SAP material code"]=x["Material code"];
 let rk=refKey(type);if(rk){x[rk]=x[rk]||x.Ref||"";x.Ref=x[rk]}
 let id=keyOf(x);
 if(!id&&["Indents","Estimates","AMC"].includes(type)&&x["PR number"])id="pr:"+norm(x["PR number"])+(type==="AMC"?x.FY||"":"");
 if(!id)throw Error("Missing reference or matching fields");
 let batchKey=type+":"+id,prior=pending.get(batchKey),candidates=live.filter(y=>y.type===type&&(id.startsWith("pr:")?norm(y["PR number"])===norm(x["PR number"])&&(type!=="AMC"||x.FY===y.FY):keyOf(y)===id));
 if(candidates.length>1)throw Error("Ambiguous reference");
 let old=prior?.record||candidates[0],lineKey=x["SAP item number"];
 if(lineKey&&["PR","PO","Indents"].includes(type)){
 item={Item:lineKey,Code:x["Material code"],Description:x.Title,Quantity:x.Quantity,Rate:x.Rate||x["Unit rate"],Unit:x["Unit of measurement"]};
 for(let k of ["SAP item number","Material code","Quantity","Rate","Unit rate","Unit of measurement"])delete x[k];
 if(old?.Title)delete x.Title
 }
 if(!old&&!x.Title)x.Title=x.Equipment||x.Purpose||x["Material description"]||x.Ref;
 if(!old&&!x.Title)throw Error("Missing title");
 if(old&&x.Division&&old.Division&&norm(old.Division)!==norm(x.Division))throw Error("Division conflict · edit separately");
 if(!admin){
  if(old&&!canEditRecord(old))throw Error("Read-only division");
  x.Division=x.Division||old?.Division||writeDivision();
  if(!recordDivisions.includes(x.Division))throw Error("No edit access for "+x.Division)
 }
 let result={...old,...x};if(x["Sub-division"]&&old?.["Sub-division"]&&norm(old["Sub-division"])!==norm(x["Sub-division"]))throw Error("Sub-division conflict");
 if(item){result.lines=structuredClone(old?.lines||[]);let existing=result.lines.find(y=>norm(y.Item)===norm(lineKey));if(!existing)result.lines.push(existing={});Object.assign(existing,Object.fromEntries(Object.entries(item).filter(([k,v])=>v)))}
 validate(result);
 let changes=Object.keys(result).filter(k=>!k.startsWith("_")&&JSON.stringify(result[k])!==JSON.stringify(old?.[k])&&result[k]!==undefined);
 if(!changes.length){r.Result="Duplicate";continue}
 if(prior&&!item)throw Error("Conflicting rows for same reference");
 if(prior&&item&&old.lines?.some(y=>norm(y.Item)===norm(lineKey)))throw Error("Conflicting SAP item");
 r.Result=old?"Update":"New";r.Reference=id;r.Changes=changes.map(k=>k+" · "+JSON.stringify(old?.[k]??"")+" → "+JSON.stringify(result[k])).join("\n");
 result.Source=source;if(!result._id&&["PR","PO"].includes(type))result._id=recordId(type,id);
 if(prior){prior.record=result;prior.Changes+="\nRow "+line+" · "+r.Changes;r.Result="Grouped item"}else{r.record=result;pending.set(batchKey,r)}
 }catch(e){r.Result="Review";r.Error=e.message}
 }}
 return review
}
function excel(){
 let file=input("","file");file.accept=".xlsx";let area=box("");content.append(box("panel",E("h2","Review workbook"),...(admin?[]:[divisionPicker()]),E("p","Choose an authorized .xlsx file up to 12 MB and 10,000 rows. Review each sheet, mapped columns and changes before saving. Blank cells never replace saved values."),file),area);
 file.onchange=async()=>{if(!file.files[0])return;area.textContent="Reading workbook…";try{
 const source=file.files[0].name,plans=(await officeActivity.during("Reading workbook…",()=>upload(file.files[0],"/preview"))).map(guess);area.replaceChildren();
 for(let plan of plans){
 let {sheet}=plan,s=opt(destinations,plan.type,"Skip sheet"),h=opt(sheet.rows.slice(0,60).map(r=>String(r.line)),String(sheet.rows[plan.index]?.line||""),"Heading row"),d=E("details");d.append(E("summary",sheet.name+" · "+sheet.rows.length+" rows"));let mapping=box("fields");function map(){mapping.replaceChildren();sheet.rows[plan.index]?.cells.forEach((v,j)=>{let e=opt(keys,plan.map[j],"Ignore");e.onchange=()=>plan.map[j]=e.value;mapping.append(label((j+1)+". "+v,e))})}
 s.onchange=()=>plan.type=s.value;h.onchange=()=>{plan.index=Math.max(0,sheet.rows.findIndex(r=>String(r.line)===h.value));plan.map=sheet.rows[plan.index].cells.map(headerKey);map()};map();d.append(mapping);area.append(box("panel",row(E("b",sheet.name),label("Register",s),label("Heading row",h)),d))
 }
 area.append(btn("Preview changes",()=>{
 let a=prepare(plans,source),valid=a.filter(r=>r.record),errors=a.filter(r=>r.Error),checks=new Map(),summary=Object.entries(Object.groupBy(a,r=>r.Result)).map(([k,v])=>k+" "+v.length).join("  ·  ");
 let panel=modal("Workbook review",E("p",plans.length+" sheets · "+a.length+" rows · "+summary),row(btn("Select new records",()=>checks.forEach((e,r)=>e.checked=r.Result==="New")),btn("Download issues",()=>csv(errors,"Import issues")),btn("Import selected",async()=>{let selected=valid.filter(r=>checks.get(r).checked);if(!selected.length)return notify("Select rows first");if(confirm("Save "+selected.length+" records to Smart Office?"))await save(selected.map(r=>r.record))},"primary")));
 panel.append(table(["Save","Sheet","Row","Register","Result","Proposed changes"],a.map(r=>{let c="";if(r.record){c=input("","checkbox");checks.set(r,c)}return [c,r.Sheet,r.Row,r.type,r.Result,E("pre",r.Error||r.Changes||"—")]})))
 },"primary"))
 }catch(e){area.textContent=e.message}}
}


function projectRegisters(rows){
 for(let t of ["PR","PO"]){
 const key=refKey(t),seen=new Set(rows.filter(x=>x.type===t).map(keyOf));
 for(let x of rows.slice().sort((a,b)=>Number(!!b._v)-Number(!!a._v))){
 if(x.bin||!["Indents","Estimates","PR","AMC","PO"].includes(x.type)||!x[key]||seen.has(norm(x[key])))continue;
 let date="";
 try{date=dateValue(String(x[t+" date"]||(t==="PR"&&x.type!=="PO"?x.Date:"")).slice(0,10))}catch{}
 seen.add(norm(x[key]));rows.push({...child(x,t),_id:recordId(t,x[key]),_source:"Linked",Date:date,FY:date?fy(date):"",Ref:x[key],Amount:t==="PR"?(x.type==="PO"?"":x.Amount):x["PO amount"]??"",Stage:t==="PR"?x.Stage:"",Status:t==="PR"?x.Stage||x.Status||"Pending":"Pending"})
 }}
 for(let x of rows)if(x.type==="Documents")x.Size=sum(x.files||[],"size");
}
function workflowBar(x,panel){
 let path=settings("Workflow").find(r=>r.Title===x.Route)?.Options||flows[x.Route];
 if(!path)return;
 let steps=path.split("|"),i=steps.indexOf(x.Stage),p=E("progress");p.max=steps.length;p.value=i+1;
 panel.append(E("h3",x.Route+" · "+(i+1)+" of "+steps.length),p,E("p",steps.join(" → ")));
 if(canEditRecord(x)){
 let move=row();for(let action of ["Next stage","Returned","Resubmitted","On Hold","Reopened","Cancelled"]){
 if(action==="Next stage"&&i+1>=steps.length)continue;
 move.append(btn(action,()=>edit({...x,Stage:action==="Next stage"?steps[i+1]:x.Stage,Status:action==="Next stage"?"In progress":action,Reason:"","Pending since":today(),"Received date":today(),"Forwarded date":""})))
 }panel.append(move)}
}
function reportBar(a){
 function drill(k,fn){return btn(k+" · "+a.filter(fn).length,()=>go(k,fn))}
 let p=row();
 if(view==="Budget"){p.append(E("b","Allocated "+money(sum(a,"Amount"))+"   ·   Actual "+money(sum(a,"Actual expenditure"))+"   ·   Available "+money(sum(a,"Available balance"))));for(let k of [75,90,100])p.append(drill(k+"% used",x=>x.type==="Budget"&&num(x["Utilization percentage"])>=k))}
 if(view==="Shutdown"){p.append(drill("Readiness incomplete",x=>x.type==="Shutdown"&&["Material readiness","Tools readiness","Contractor readiness"].some(k=>!/^(yes|ready|complete)$/i.test(x[k]))),drill("Critical pending",x=>x.type==="Shutdown"&&!done(x)&&x.Priority==="Critical"),btn("Print report",registerReport))}
 if(view==="Spares"){p.append(E("b","Local valuation "+money(sum(a,"Stock value"))),drill("Zero stock",x=>x.type==="Spares"&&String(x["Available balance"])==="0"),drill("Reorder",x=>x.type==="Spares"&&num(x.Replenish)>0),drill("No issue in 180d",x=>x.type==="Spares"&&days(x["Last issue date"])>180))}
 if(view==="Advances")p.append(E("b","Outstanding "+money(sum(a,"Outstanding"))),drill("Awaiting adjustment",x=>x.type==="Advances"&&!done(x)));
 if(view==="Actions")p.append(drill("Pending compliance",x=>x.type==="Actions"&&!done(x)),btn("Action taken report",()=>csv(a,"Action taken")));
 if(view==="AMC")for(let n of [7,15,30,60,90])p.append(drill("Expires in "+n+"d",x=>x.type==="AMC"&&!done(x)&&days(x["Expiry date"])>=0&&days(x["Expiry date"])<=n));
 if(view==="Invoices")for(let k of ["Vendor","PO number"])p.append(btn("Monthly by "+k,()=>{let rows=Object.entries(Object.groupBy(a,x=>(x["Invoice date"]||x.Date||"Undated").slice(0,7)+" · "+(x[k]||"Unknown"))).map(([Group,v])=>({Group,Count:v.length,Gross:sum(v,"Amount"),Net:sum(v,"Net payable amount")}));modal("Monthly bills",btn("CSV",()=>csv(rows,"Bills")),table(["Group","Count","Gross","Net"],rows.map(r=>[r.Group,r.Count,money(r.Gross),money(r.Net)])))}));
 content.append(p)
}
function drawingBar(a){
 let latest=new Map();for(let x of a.filter(x=>norm(x["Approval status"])==="approved"&&x["Revision date"]&&x["Drawing number"])){let k=x["Drawing number"];if(!latest.has(k)||latest.get(k)["Revision date"]<x["Revision date"])latest.set(k,x)}
 content.append(row(btn("Latest approved · "+latest.size,()=>go("Approved drawings",x=>latest.get(x["Drawing number"])?._id===x._id)),E("small","Based on approval status and revision date.")))
}
function waterCandidates(){
 return live.filter(x=>["Indents","Estimates","AMC","Drawings","Equipment"].includes(x.type)&&x["Sub-division"]!=="Water System"&&/\b(dm\s*(plant|water)|u[.]?f[.]?\s*(membrane|system)|ro\s+membrane|acid\s+(unloading|storage)|alkali\s+storage|sludge\s+disposal|HCl\s+fume|dosing\s+pump|chlorination|rubber\s+lining|water\s+system)/i.test([x.Title,x.Equipment,x.System].join(" ")))
}
function classify(){
 let a=waterCandidates(),checks=[],total=E("b","0 selected");
 let rows=a.map(x=>{let c=input("","checkbox");checks.push(c);c.onchange=()=>total.textContent=checks.filter(e=>e.checked).length+" selected";return [c,x.type,name(x),x["PR number"],x.Division||"Unassigned",x["Sub-division"]||"Unassigned"]});
 modal("Review possible Water System work",E("p","These suggestions use equipment names and descriptions from all areas. Check ownership before selecting. Only the Smart Office sub-division will change. Existing division labels, including CAM, and Classic source rows stay unchanged."),row(total,btn("Assign selected to Water System",()=>{
 let updates=a.filter((x,i)=>checks[i].checked).map(x=>({...x,"Sub-division":"Water System","Previous sub-division":x["Sub-division"]||"Unassigned",Source:"Classification review"}));
 if(!updates.length)return notify("Select records after checking ownership.");
 if(confirm("Assign "+updates.length+" records to Water System in Smart Office? This includes any selected records with a previous sub-division."))save(updates)
 },"primary")),table(["Assign","Register","Title","PR","Division","Current sub-division"],rows))
}
function suggestedStock(x){return x.type==="Spares"&&x["Available balance"]!=null&&x["Available balance"]!==""}
function similar(x){
 let m=norm(x["Material code"]||x["SAP material code"]),title=norm(x.Title);
 return live.filter(y=>y._id!==x._id&&["Indents","PR","PO","Estimates"].includes(y.type)&&(m&&norm(y["Material code"])===m||title&&norm(y.Title)===title||m&&y.lines?.some(r=>norm(r.Code)===m)))
}


function assistant(){
 let q=input(),out=box(""),suggestions=["Pending PRs","Delayed POs over 30 days","AMC expiry in 90 days","Bills pending Accounts","Unadjusted advances","Repeated failures","Latest drawings","Due today"];
 function ask(){let s=norm(q.value),a=live.filter(business).filter(x=>Object.entries(f).every(([k,v])=>!v||(k==="From"?x.Date>=v:k==="To"?x.Date<=v:x[k]===v)));
 let fn=x=>matches(x,s),n=Number(s.match(/\d+/)?.[0]||0);
 if(/pending pr/.test(s))fn=x=>x.type==="PR"&&!done(x);
 if(/delayed po|po.*delayed/.test(s))fn=x=>x.type==="PO"&&late(x)&&days(due(x))>n;
 if(/amc.*exp/.test(s))fn=x=>x.type==="AMC"&&days(x["Expiry date"])>=0&&days(x["Expiry date"])<=(n||90);
 if(/bill.*account/.test(s))fn=x=>x.type==="Invoices"&&!done(x)&&/accounts/i.test(x["Pending with"]);
 if(/advance/.test(s))fn=x=>x.type==="Advances"&&!done(x);
 if(/repeat.*fail/.test(s))fn=x=>x.type==="Failures"&&x.Equipment&&a.filter(y=>y.type==="Failures"&&y.Equipment===x.Equipment).length>1;
 if(/latest drawing/.test(s))fn=x=>x.type==="Drawings"&&norm(x["Approval status"])==="approved"&&!a.some(y=>y.type==="Drawings"&&y["Drawing number"]===x["Drawing number"]&&norm(y["Approval status"])==="approved"&&y["Revision date"]>x["Revision date"]);
 if(s==="due today")fn=x=>due(x)===today()&&!done(x);
 let results=a.filter(fn);out.replaceChildren(E("p",results.length+" sources · current filters apply"),...results.map(x=>box("",btn(name(x),()=>detail(x),"plain"),E("small",[x.type,x.Ref,x.Equipment,x.Status,due(x)].filter(Boolean).join(" · ")))))}
 q.onkeydown=e=>{if(e.key==="Enter")ask()};modal("Ask office",E("p","Rule-based shortcuts and keyword search · No external AI, live SAP or eOffice connection."),row(...suggestions.map(v=>btn(v,()=>{q.value=v;ask()}))),row(q,btn("Search",ask,"primary")),out);q.focus()
}
$("#assist").onclick=assistant;$("#exit").onclick=()=>{for(let k of ["adminToken","loggedUser","isAdmin","rememberToken"])localStorage.removeItem(k);location.assign("login.html")};
function runSearch(){
 clearTimeout(searchDelay);
 const next=$("#search").value;
 if(next===query)return;
 resetDesk();if(!query&&matchMedia("(max-width:760px)").matches)mode="Cards";
 query=next;focus=null;picked.clear();
 if(query&&["Settings","Access","Recycle bin","Notes"].includes(view))view="Master work";
 render()
}
$("#search").oninput=e=>{
 clearTimeout(searchDelay);
 if(!e.isComposing){if(!e.target.value||live.length<500)runSearch();else searchDelay=setTimeout(runSearch,160)}
};
$("#search").oncompositionend=runSearch;
$("#search").onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)runSearch()};
deskStart();
window.addEventListener("beforeunload",protectQueue);
window.addEventListener("beforeunload",e=>{
 if(dialog.open&&article.querySelector("form[data-dirty]")){e.preventDefault();e.returnValue=""}
});
window.addEventListener("focus",()=>{if(!admin&&!importTabs.includes(view)&&!busy&&!query&&!document.querySelector("dialog[open]"))refresh({background:true})});
if(!localStorage.getItem("adminToken"))location.replace("login.html?redirect=smart.html");
else{
 content.classList.add("starting");
 for(let i=0;i<4;i++)content.append(box("placeholder-line"));
 refresh()
}
setInterval(()=>{if(!document.hidden&&!dialog.open&&!document.querySelector(".writer[open]")&&!busy&&view==="Overview"&&!query)refresh({background:true})},60000);
