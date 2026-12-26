"use strict";
const filingRoutes={Advances:"Temporary Advances",Drawings:"Drawings",Equipment:"Equipment",PR:"PR",PO:"PO",WO:"WO",Invoices:"Invoices",AMC:"AMC","Rate contracts":"Rate contracts",Indents:"Indents",Estimates:"Estimates",Tender:"Tenders",Quotation:"Tenders",Shutdown:"Shutdown",Maintenance:"Maintenance",Failures:"Maintenance",Spares:"Spares",Budget:"Budget",Inward:"Correspondence",Outward:"Correspondence",Meetings:"Meetings"};
const filingFolders=[...new Set([...Object.values(filingRoutes),"Emergency notes","Certificates","Others"])];
const filesOnly=()=>!query&&(view==="Documents"||view==="Others");
const isDoc=x=>x.type==="Documents"&&x.Category!=="Folder";
const inFolder=(x,k)=>isDoc(x)&&(x.Folder===k||x.Folder?.startsWith(k+"/"));
const fileSize=n=>n>=1048576?(n/1048576).toFixed(1)+" MB":Math.ceil(n/1024)+" KB";
let chosenFolder="",favoriteOnly=false,selectedUpload=null;
function openFiles(folder="",ids=null){
 f={};go(folder==="Others"?"Others":"Documents");chosenFolder=folder==="Others"?"":folder;selectedUpload=ids;render()
}
function fileHeader(h){
 if(canCreate()&&["PR","PO","Estimates","Add files"].includes(view))h.append(btn("PDF import",()=>go("PDF import"),"ink"));
 if(canCreate()&&view!=="Add files"&&view!=="PDF import")h.append(btn("↑ Add files",()=>go("Add files"),"ink"));
 const where=filingRoutes[view];
 if(where&&!query){
  const count=live.filter(x=>inFolder(x,where)).length;
  h.append(btn("Files ("+count+")",()=>openFiles(where)))
 }
}
function fileTabs(tabs){
 const docs=live.filter(isDoc);
 const show=(labelText,k)=>tabs.append(btn(labelText+" · "+docs.filter(x=>!k||inFolder(x,k)).length,()=>openFiles(k),!favoriteOnly&&!selectedUpload&&(view==="Others"?"Others":chosenFolder)===k?"chosen":""));
 show("All files","");show("Advances","Temporary Advances");show("Equipment","Equipment");show("Drawings","Drawings");show("Others","Others");
 const folders=uniq([...filingFolders,...docs.map(x=>x.Folder),...live.filter(x=>x.type==="Documents"&&x.Category==="Folder").map(x=>[x.Folder,x.Title].filter(Boolean).join("/"))]).sort();
 const s=opt(folders,chosenFolder,"Browse folders");s.setAttribute("aria-label","Browse folders");s.onchange=()=>openFiles(s.value);tabs.append(s);
 tabs.append(btn("★ Favorites",()=>{openFiles();favoriteOnly=true;draw()},favoriteOnly?"chosen":""));
 if(selectedUpload)tabs.append(btn("Latest upload ×",()=>openFiles(),"chosen"))
}
function moveDocuments(items){
 const a=items.filter(isDoc);if(!a.every(canEditRecord))return notify("Select only files in divisions you can edit.");if(!a.length)return notify("Select one or more files.");
 const destination=opt(uniq([...filingFolders,...live.filter(isDoc).map(x=>x.Folder)]),a.length===1?a[0].Folder:"","Choose destination"),sub=input();
 sub.placeholder="Optional subfolder or equipment";
 modal("Move "+a.length+" file"+(a.length===1?"":"s"),label("Destination",destination),label("Subfolder",sub),E("p","Only the filing location changes. Original files, references and access remain unchanged."),btn("Move files",async()=>{
  if(!destination.value)return notify("Choose a destination.");
  let folder=[destination.value,sub.value.trim().replace(/[\\/]+/g," ")].filter(Boolean).join("/");
  await save(a.map(x=>({...x,Folder:folder,Tags:uniq([folder,x.Equipment]).join(", "),"Filed by":"Manual review"})))
 },"primary"))
}
function fileEmpty(){
 content.append(box("panel empty",E("h2",view==="Others"?"No files awaiting review":"No matching files"),E("p",view==="Others"?"Files without a clear destination appear here.":"Check the folder and filters or add documents to sort them."),row(btn("Show all files",()=>openFiles()),...(canCreate()?[btn("Add files",()=>go("Add files"),"primary")]:[]))))
}
let queue=[],running=false,stopAfter=false,scanning=false,queueRender=null;
function stagedFile(file,path){
 const relative=(path||file.webkitRelativePath||file.name).replaceAll("\\","/").replace(/^\/+/,""),folder=relative.split("/").slice(0,-1).join("/");
 let issue="";
 if(/^(~\$|\.|desktop\.ini$|thumbs\.db$)/i.test(file.name))issue="Hidden or temporary file";
 else if(!/\.(pdf|docx?|xlsx?|pptx?|png|jpe?g|webp|zip|dwg|dxf|txt|csv)$/i.test(file.name))issue="Unsupported type";
 else if(!file.size)issue="Empty file";
 else if(file.size>12582912)issue="Larger than 12 MB";
 return {file,folder,name:file.name,size:file.size,state:issue?"Skipped":"Ready",note:issue}
}
function stageFile(file,path){queue.push(stagedFile(file,path))}
async function readDrop(data,stage){
 const items=Array.from(data.items||[]).filter(i=>i.kind==="file").map(i=>({entry:i.webkitGetAsEntry?.(),file:i.getAsFile?.()}));
 const plain=Array.from(data.files||[]);
 async function traverseEntry(e,base=""){
 if(e.isFile){const file=await new Promise((ok,fail)=>e.file(ok,fail));stage(stagedFile(file,base+e.name));return}
 if(!e.isDirectory)return;
 const reader=e.createReader();
 for(;;){
  const entries=await new Promise((ok,fail)=>reader.readEntries(ok,fail));
  if(!entries.length)break;
  for(const next of entries)try{await traverseEntry(next,base+e.name+"/")}catch{stage({name:next.name,folder:base+e.name,size:0,state:"Skipped",note:"Could not read this item"})}
 }
}
 if(!items.length)plain.forEach(file=>stage(stagedFile(file)));
 for(const item of items){
  try{if(item.entry)await traverseEntry(item.entry);else if(item.file)stage(stagedFile(item.file));else throw Error()}
  catch{stage({name:item.entry?.name||"Folder",size:0,state:"Skipped",note:"Read failed. Use the folder picker."})}
 }
}
async function dropInput(e){
 e.preventDefault();e.currentTarget.classList.remove("dragging");
 if(scanning||running)return;
 scanning=true;queueRender?.();
 try{await readDrop(e.dataTransfer,item=>queue.push(item))}
 finally{scanning=false;queueRender?.()}
}
async function sendQueue(){
 if(running||scanning)return;
 const destinationDivision=writeDivision();
 running=true;stopAfter=false;
 const total=queue.filter(item=>item.state==="Ready").length;
 const task=officeActivity.begin("Preparing files…",{write:true,delay:250});
 let index=0;
 try{
  for(let item of queue){
   if(stopAfter)break;if(item.state!=="Ready")continue;
   task.change("Filing "+(++index)+" of "+total+"…");
   item.state="Reading";queueRender?.();
   try{
    const data=new FormData();if(!admin)data.append("division",destinationDivision);data.append("folder",item.folder);data.append("filename",item.name);data.append("file",item.file);
    const r=await smart("/intake",{method:"POST",body:data});
    item.state=r.result;item.destination=r.folder;item.id=r.id;item.note=[r.reason,r.method].filter(Boolean).join(" · ");item.file=null
   }catch(err){item.state="Failed";item.note=err.message}
   queueRender?.()
  }
 }finally{task.end();running=false;queueRender?.();await refresh()}
}
function fileIntake(){
 let choose=input("","file"),folder=input("","file");choose.multiple=folder.multiple=true;
 choose.hidden=folder.hidden=true;folder.setAttribute("webkitdirectory","");folder.setAttribute("directory","");
 choose.setAttribute("aria-label","File picker");folder.setAttribute("aria-label","Folder picker");
 const add=btn("Upload files",()=>choose.click(),"primary"),dirs=btn("Upload folder",()=>folder.click());
 const zone=box("drop-files",E("div","↑","upload-symbol"),E("h2","Drop files or folders here"),E("p","Subfolders are included. Smart Office reads each file and files it in the matching register or a new section."),row(add,dirs),choose,folder,E("small","PDF, Word, Excel, PowerPoint, images, CSV, TXT, ZIP, DWG and DXF · 12 MB per file"));
 const help=box("panel route-note",E("div","AUTOMATIC FILING","cap"),E("h2","Where files go"),E("p","Invoices, advances, PRs, POs, equipment and drawings appear under Files in their registers. Unclear or sensitive matches go to Others."),E("small","Only upload documents that can be shared with your division. Text extraction runs on the office app server. Legacy Office, CAD and ZIP files use names and paths. Your Windows originals stay unchanged."),row(btn("Documents",()=>openFiles()),btn("Others",()=>openFiles("Others"))));
 const division=admin?null:divisionPicker();if(division)zone.prepend(division);
 if(globalThis.phoneShare)zone.append(phoneShare.controls());
 const stats=E("b"),meter=E("progress"),list=box("file-list"),info=E("small"),summary=box("file-overview"),filter=opt(["Ready","Reading","Filed","Failed","Skipped","Duplicate","In recycle bin"],"","All statuses");
 const start=btn("Upload & sort",sendQueue,"primary"),stop=btn("Pause after this file",()=>{stopAfter=true;stop.disabled=true}),retry=btn("Retry failed",()=>{for(let i of queue)if(i.state==="Failed"){i.state="Ready";i.note=""}sendQueue()}),clear=btn("Clear list",()=>{if(queue.some(i=>["Ready","Failed"].includes(i.state))&&!confirm("Remove unfinished files from this list?"))return;queue=[];filter.value="";paint()}),see=btn("View filed documents",()=>openFiles("",new Set(queue.filter(i=>i.state==="Filed").map(i=>i.id))),"ink");
 const work=box("panel file-work",row(stats,filter),meter,info,summary,row(start,stop,retry,see,clear),list);
 content.append(box("file-split",zone,help),work);
 let startIndex=0;
 function paint(){
  if(!work.isConnected)return;
  const ready=queue.filter(i=>i.state==="Ready"),filed=queue.filter(i=>i.state==="Filed"),failed=queue.filter(i=>i.state==="Failed"),active=queue.find(i=>i.state==="Reading");
  const counts=Object.entries(Object.groupBy(queue,i=>i.state));
  stats.textContent=scanning?"Reading folders…":queue.length?queue.length+" files · "+fileSize(sum(queue,"size")):"No files selected";
  info.textContent=active?"Reading "+active.name+" · Keep this page open.":queue.length?counts.map(([k,v])=>v.length+" "+k.toLowerCase()).join("   ·   "):"Select files, review the list, then choose Upload & sort.";
  meter.max=queue.length||1;meter.value=queue.length-ready.length-(active?1:0);meter.hidden=!queue.length;
  if(division)division.querySelector("select").disabled=running||recordDivisions.length===1;
  start.disabled=!ready.length||running||scanning;clear.disabled=running||scanning||!queue.length;add.disabled=dirs.disabled=running||scanning;stop.hidden=!running;stop.disabled=stopAfter;
  retry.hidden=!failed.length||running;see.hidden=!filed.length||running;
  summary.replaceChildren(...Object.entries(Object.groupBy(filed,i=>i.destination)).map(([k,v])=>btn(k+" · "+v.length+" ↗",()=>openDestination(k),"chip")));
  const shown=queue.filter(i=>!filter.value||i.state===filter.value);
  if(active&&shown.includes(active))startIndex=Math.floor(shown.indexOf(active)/100)*100;
  if(startIndex>=shown.length)startIndex=0;
  list.replaceChildren();
  if(!shown.length)return;
  for(const item of shown.slice(startIndex,startIndex+100)){
   let a=box("file-item",box("",E("b",item.name),E("small",item.folder||"Selected file")),E("span",fileSize(item.size)),box("",E("b",item.destination||item.state),E("small",item.note)),E("span",item.state,"tag "+(item.state==="Filed"?"completed":item.state==="Failed"?"overdue":"")));
   if(!running&&item.id&&find(item.id)&&!find(item.id).bin)a.append(btn("View",()=>openRecord(find(item.id))));
   if(!running&&item.file)a.append(btn("Remove",()=>{queue.splice(queue.indexOf(item),1);paint()},"plain"));
   list.append(a)
  }
  if(shown.length>100&&!running)list.append(row(...(startIndex?[btn("Earlier",()=>{startIndex-=100;paint()})]:[]),E("small",(startIndex+1)+"–"+Math.min(startIndex+100,shown.length)+" of "+shown.length),...(startIndex+100<shown.length?[btn("More",()=>{startIndex+=100;paint()})]:[])))
 }
 queueRender=paint;filter.onchange=()=>{startIndex=0;paint()};
 for(let e of [choose,folder])e.onchange=()=>{for(let file of e.files)stageFile(file);e.value="";paint()};
 zone.ondragover=e=>{e.preventDefault();zone.classList.add("dragging")};zone.ondragleave=()=>zone.classList.remove("dragging");zone.ondrop=dropInput;paint()
}
function protectQueue(e){if(running||scanning||queue.some(i=>["Ready","Failed"].includes(i.state))){e.preventDefault();e.returnValue=""}}


function fileBelongs(x,t){return !!filingRoutes[t]&&inFolder(x,filingRoutes[t])}
function openDestination(k){
 if(k.includes("/"))return openFiles(k);
 const tab=Object.keys(filingRoutes).find(t=>filingRoutes[t]===k.split("/")[0]);
 if(!tab)return openFiles(k);
 f={};go(tab);deskFilter="Files";draw()
}
function fileSections(nav){
 const extra=uniq(live.filter(isDoc).map(x=>x.Folder?.split("/")[0])).filter(k=>k!=="Others"&&!Object.values(filingRoutes).includes(k)).sort();
 if(extra.length)nav.append(E("small","Document sections"));
 for(let k of extra)nav.append(btn(k,()=>openFiles(k),view==="Documents"&&chosenFolder===k?"active":""))
}
