"use strict";
let deskFilter="",deskTerm="",deskResize=null,deskCleanup=null,reportOpen=false,deskRows=[],deskCols=[],deskPosition=0,deskLeft=0,visibleRows=[];
const statusGroup=x=>isDoc(x)?"Files":norm(x.Status)==="cancelled"?"Cancelled":done(x)?"Completed":late(x)?"Overdue":"Open";
function displayValue(x,k){
 if(k==="Title"||k==="Email")return name(x);
 if(k==="Size"&&x.type==="Documents")return fileSize(x.Size||0);
 if(k==="Due date")return due(x)||"";
 if(k==="Status")return x.Status||"Pending";
 if(k==="Amount"&&x.Amount!==""&&x.Amount!=null)return money(x.Amount);
 if(k==="_at"&&x._at)return new Date(x._at).toLocaleString("en-IN");
 return x[k]??"";
}
const headingFor=k=>({Title:"Work / description",Ref:"Reference",_at:"Modified",type:"Register","PR number":"PR No.","PO number":"PO No."})[k]||k;
function sortRows(a){
 const key=x=>sort==="Amount"?num(x.Amount):displayValue(x,sort),cmp=new Intl.Collator("en-IN",{numeric:true,sensitivity:"base"});
 return a.sort((a,b)=>{const x=key(a),y=key(b);if(x===""||y==="")return (x==="")-(y==="");return dir*(typeof x==="number"&&typeof y==="number"?x-y:cmp.compare(x,y))});
}
function resetDesk(){
 deskFilter=deskTerm="";deskPosition=deskLeft=0;
 document.body.classList.remove("expanded","filter-open");
}
function cleanDesk(){
 deskResize?.disconnect();deskCleanup?.();deskCleanup=null;
 document.body.classList.remove("register-screen");
 deskRows=[];deskCols=[];visibleRows=[];
}
function deskKey(){return "tmcam.layout.v3."+encodeURIComponent(person)+"."+(query?"Search":view)}
function deskPrefs(){try{return JSON.parse(localStorage.getItem(deskKey()))||{}}catch{return {}}}
function setLayout(delta){
 localStorage.setItem(deskKey(),JSON.stringify({...deskPrefs(),...delta}));
 draw()
}
function standardCols(){
 if(view==="Access")return ["Email","Division","Status"];
 if(view==="Settings")return ["Title","Category","Parent","Options"];
 if(filesOnly())return ["Title","Folder","Equipment","Document type","Size","Read method","Filed by","Source folder","PR number","PO number","_at","FY"];
 const specific={AMC:["Expiry date","Vendor","FY"],Invoices:["Vendor","PO number","Payment date"],Equipment:["Tag number","System","Location"],Spares:["SAP material code","Available balance","Reorder level"],Workflow:["Stage","Pending with","Pending since"],Drawings:["Drawing number","Revision number","Approval status"],Failures:["Equipment","Severity","Downtime"],Advances:["Advance holder","Outstanding"],Estimates:["Ref"],Shutdown:["Progress %","Planned start"],"SAP notes":["Transaction code","Last verified date"],Actions:["Owner","Due date"]};
 return uniq(["Title","Status",...(specific[view]||[]),"PR number","PO number","Amount","Date","Due date","Owner","Section","Equipment","FY","Division","Sub-division","Vendor","Remarks"]);
}
function deskColumns(a){
 const defaults=standardCols(),choices=uniq([...defaults,...a.flatMap(x=>Object.keys(x).filter(k=>!k.startsWith("_")&&!["parent","bin","files","lines"].includes(k)&&typeof x[k]!=="object"))]);
 const saved=deskPrefs().cols||defaults;
 return {choices,cols:uniq([defaults[0],...saved.filter(k=>choices.includes(k))])}
}
function chooseColumns(a){
 let {choices,cols}=deskColumns(a),keys=uniq([...cols,...choices]),grid=box("fields column-prefs"),q=input("","search");
 q.placeholder="Find a field";
 function list(){grid.replaceChildren();for(let k of keys.filter(k=>norm(headingFor(k)).includes(norm(q.value)))){
 let c=input("","checkbox");c.checked=cols.includes(k);c.disabled=k===keys[0];
 c.onchange=()=>{cols=c.checked?[...cols,k]:cols.filter(v=>v!==k);list()};
 const move=n=>{let i=cols.indexOf(k);if(i<1||i+n<1||i+n>=cols.length)return;[cols[i],cols[i+n]]=[cols[i+n],cols[i]];keys=uniq([...cols,...keys]);list()};
 let l=E("label");l.append(c,headingFor(k));let item=box("checkline",l);if(c.checked&&!c.disabled)item.append(btn("↑",()=>move(-1)),btn("↓",()=>move(1)));grid.append(item)
 }}
 q.oninput=list;list();
 modal("Customize columns",row(q,btn("Restore default layout",()=>{dialog.close();localStorage.removeItem(deskKey());draw()}),btn("Apply columns",()=>{dialog.close();setLayout({cols})},"primary")),E("small","The description stays first. Use the arrows to change column order. Layouts are saved per register on this device."),grid)
}
function gridWidth(k){return deskPrefs().widths?.[k]||({Title:390,Email:270,Status:146,Date:118,Amount:140,"Due date":138,"PR number":142,"PO number":142,Remarks:320,FY:96,Equipment:218,Vendor:230,Section:178,Ref:158})[k]||170}
function accessibleButton(labelText,text,fn,cls){
 let b=btn(text,fn,cls);b.title=labelText;b.setAttribute("aria-label",labelText);return b
}
function prepareGrid(a,tools,searchBar=null){
 const pref=deskPrefs(),selection=()=>deskRows.filter(x=>picked.has(x._id));
 const selectView=opt(["Table","Cards","Kanban","Calendar","Timeline"],mode,"View");
 selectView.setAttribute("aria-label","Register view");selectView.onchange=()=>{mode=selectView.value||"Table";draw()};
 let clear=btn("Clear selection",()=>{picked.clear();draw()}),compareBtn=btn("Compare",()=>compare(selection())),exportBtn=btn("CSV",()=>csv(selection().length?selection():deskRows)),printBtn=btn("Print / PDF",()=>registerReport(),"ink");
 const update=()=>{const n=picked.size;compareBtn.disabled=n<2;compareBtn.textContent=n?"Compare ("+n+")":"Compare";clear.hidden=!n;exportBtn.textContent=n?"CSV ("+n+")":"Export CSV";printBtn.disabled=exportBtn.disabled=!deskRows.length};
 tools.className="desk-tools";tools.append(selectView,btn("Columns",()=>chooseColumns(a)),btn(pref.compact?"Comfortable":"Compact",()=>setLayout({compact:!pref.compact})),clear,compareBtn,exportBtn,printBtn,accessibleButton("Toggle focus mode",document.body.classList.contains("expanded")?"Restore":"⛶ Focus",()=>{document.body.classList.toggle("expanded");draw()}));
 if(filesOnly()&&canCreate())tools.append(btn("Move",()=>moveDocuments(selection())),btn("New folder",()=>edit({type:"Documents",Category:"Folder",Folder:chosenFolder})));
 let top=searchBar||box("desk-top"),tabs=box("status-tabs"),term=searchBar?.querySelector("input")||input(deskTerm,"search");term.placeholder="Find in this register";term.setAttribute("aria-label","Find in this register");
 let local=deskTerm?a.filter(x=>matches(x,deskTerm)):a;
 if(filesOnly()){tabs.className="status-tabs file-tabs";fileTabs(tabs)}else for(let tag of ["","Open","Overdue","Completed","Cancelled",...(local.some(isDoc)?["Files"]:[])]){
 let n=tag?local.filter(x=>statusGroup(x)===tag).length:local.length;
 if(!n&&tag==="Cancelled"&&deskFilter!==tag)continue;
 let b=btn(tag||"All",()=>{deskFilter=tag;deskPosition=0;draw()},tag===deskFilter?"chosen":"");b.append(E("span",n.toLocaleString("en-IN")));tabs.append(b)
 }
 if(!searchBar){
  let delay;
  function apply(){
   clearTimeout(delay);if(!term.isConnected||deskTerm===term.value)return;
   deskTerm=term.value;deskPosition=0;draw(true)
  }
  term.enterKeyHint="search";
  term.oninput=()=>{clearTimeout(delay);delay=setTimeout(apply,180)};
  term.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();apply();term.blur()}};
  top.append(tabs,term);
  if(focus)top.append(btn("Clear drill-down",()=>go("Master work")))
 }else top.querySelector(".status-tabs").replaceWith(tabs);
 deskRows=deskFilter?local.filter(x=>statusGroup(x)===deskFilter):local;
 deskCols=deskColumns(a).cols;
 const available=new Set(deskRows.map(x=>x._id));
 for(let id of picked)if(!available.has(id))picked.delete(id);
 update();
 if(mode==="Table"||mode==="Cards"){
 document.body.classList.add("register-screen");
 const extras=Array.from(content.children).filter(c=>c!==searchBar);
 if(extras.length){let d=E("details",null,"register-extras");d.append(E("summary",view+" reports & tools"),...extras);if(searchBar)content.prepend(d);else content.append(d)}
 }
 if(!searchBar)content.append(top);
 content.append(tools);
 globalThis.officePhone?.tools(top,tools);
 if(!deskRows.length){
 if(filesOnly()){fileEmpty();return false}
 content.append(box("panel empty",E("h2","No matching records"),E("p","Try another status, search term or working area."),btn("Clear filters and search",()=>{f={};go(types.includes(view)?view:"Master work")})));return false
 }
 if(mode==="Cards"||mode==="Table"){renderWindow(deskRows,deskCols,update);return false}
 return true
}
function renderWindow(a,cols,update){
 const p=deskPrefs(),card=mode==="Cards",height=card?144:p.compact?44:68,head=card?0:41;
 const shell=box("data-grid"+(p.compact?" dense":"")+(card?" card-view":"")),port=box("viewport"),footer=box("grid-foot"),range=input("0","range"),position=E("span"),jump=input("","number");
 port.tabIndex=0;port.setAttribute("aria-label","Scrollable records");port.setAttribute("role","region");range.min=0;range.setAttribute("aria-label","Scroll columns horizontally");
 shell.style.setProperty("--row",height+"px");
 const checkAll=input("","checkbox");checkAll.setAttribute("aria-label","Select all filtered rows");
 const rowKeys=["#",...cols],widths=[72,...cols.map(gridWidth)];
 let header=box("grid-line grid-head"),sheet=box("sheet"),space=box("space"),slice=box("window-rows"),last=-1;
 space.style.height=a.length*height+"px";space.append(slice);
 function measure(){shell.style.setProperty("--tracks",widths.map(n=>n+"px").join(" "));sheet.style.width=card?"100%":widths.reduce((n,w)=>n+w,0)+"px"}
 function mark(){checkAll.checked=picked.size===a.length;checkAll.indeterminate=!!picked.size&&!checkAll.checked;update()}
 checkAll.onchange=()=>{picked=checkAll.checked?new Set(a.map(x=>x._id)):new Set();last=-1;paint();mark()};
 header.append(box("cell lead",checkAll,E("span","#")));
 for(let [j,k] of cols.entries()){
 let b=btn(headingFor(k)+(sort===k?(dir>0?" ↑":" ↓"):""),()=>{dir=k===sort?-dir:1;sort=k;deskPosition=0;draw()});
 let grip=E("span",null,"grip");grip.title="Drag to resize · double-click to reset";
 grip.onpointerdown=e=>{e.preventDefault();grip.setPointerCapture(e.pointerId);const w=widths[j+1],origin=e.clientX;
 grip.onpointermove=ev=>{widths[j+1]=Math.min(700,Math.max(j?100:230,w+ev.clientX-origin));measure();sync()};
 grip.onlostpointercapture=()=>{grip.onpointermove=null;let widthsSaved={...p.widths,[k]:widths[j+1]};p.widths=widthsSaved;localStorage.setItem(deskKey(),JSON.stringify(p))}};
 grip.ondblclick=()=>{let copy={...p.widths};delete copy[k];setLayout({widths:copy})};
 header.append(box("cell"+(j?"":" pinned"),b,grip))}
 if(!card)sheet.append(header);sheet.append(space);port.append(sheet);
 function drawRow(x,i){
 const line=box("grid-line data-row"+(picked.has(x._id)?" selected":"")+(i%2?" stripe":""));
 let check=input("","checkbox");check.checked=picked.has(x._id);check.setAttribute("aria-label","Select row "+(i+1));
 check.onchange=()=>{if(check.checked)picked.add(x._id);else picked.delete(x._id);line.classList.toggle("selected",check.checked);mark()};
 line.append(box("cell lead",check,E("span",i+1)));
 let title=btn(name(x),()=>openRecord(x),"work-title");title.title=name(x);
 const meta=E("small",uniq(isDoc(x)?[x["Document type"],x.Folder]:[x.type,x.Ref,x._source]).join("  ·  "));
 line.append(box("cell pinned",title,meta));
 const badge=E("span",displayValue(x,"Status"),"tag "+statusGroup(x).toLowerCase());
 if(card){line.onclick=e=>{if(!e.target.closest?.("button,input,.lead"))openRecord(x)};line.append(box("card-info",badge,E("b",displayValue(x,"Amount")),E("small",[x["PR number"]&&"PR "+x["PR number"],x["PO number"]&&"PO "+x["PO number"],due(x)||x.Date].filter(Boolean).join("  ·  "))));return line}
 for(let k of cols.slice(1)){
 let v=displayValue(x,k),cell=box("cell"+(k==="Amount"?" amount":""));
 if(k==="Status"){cell.append(badge);if(!p.compact&&x.Stage&&x.Stage!==v)cell.append(E("small",x.Stage))}
 else{let text=E("span",v===""?"—":v,v===""?"muted":"value");cell.append(text);if(k==="Due date"&&late(x)){text.className="bad";if(!p.compact)cell.append(E("small",days(due(x))+" days late","bad"))}}
 cell.title=String(v);line.append(cell)
 }
 line.ondblclick=e=>{if(!e.target.closest("button,input"))openRecord(x)};
 return line
 }
 function paint(){
 const start=Math.max(0,Math.floor((port.scrollTop+0.8)/height)-7),visible=Math.ceil((port.clientHeight-head)/height);
 let first=Math.floor((port.scrollTop+0.8)/height);
 position.textContent=(first+1).toLocaleString("en-IN")+"–"+Math.min(a.length,first+Math.max(1,visible)).toLocaleString("en-IN")+" of "+a.length.toLocaleString("en-IN");
 deskPosition=first;if(!card)deskLeft=port.scrollLeft;visibleRows=a.slice(first,first+Math.max(1,visible));
 if(start===last)return;last=start;
 slice.style.top=start*height+"px";slice.replaceChildren(...a.slice(start,start+Math.max(18,visible+16)).map((x,i)=>drawRow(x,i+start)))
 }
 function step(n){port.scrollBy({left:n*Math.max(210,port.clientWidth*.52),behavior:"smooth"})}
 const left=accessibleButton("Scroll left","←",()=>step(-1)),right=accessibleButton("Scroll right","→",()=>step(1)),hbar=box("rail",left,range,right);
 jump.min=1;jump.max=a.length;jump.placeholder="Row";jump.setAttribute("aria-label","Jump to row");
 function jumpTo(){if(!jump.value)return;port.scrollTop=Math.max(0,Math.min(a.length-1,Math.floor(+jump.value)-1))*height;jump.value="";port.focus()}
 jump.onkeydown=e=>{if(e.key==="Enter")jumpTo()};
 footer.append(position,hbar,box("jump",accessibleButton("First row","⇡",()=>port.scrollTop=0),jump,btn("Go",jumpTo),accessibleButton("Last row","⇣",()=>port.scrollTop=port.scrollHeight)));
 shell.append(port,footer);content.append(shell);
 function sync(){let max=Math.max(0,port.scrollWidth-port.clientWidth);range.max=max;range.value=port.scrollLeft;hbar.hidden=card||max<2;left.disabled=port.scrollLeft<1;right.disabled=port.scrollLeft>=max-1;shell.classList.toggle("shifted",port.scrollLeft>0);shell.classList.toggle("unpin",port.clientWidth-widths[1]<300)}
 range.oninput=()=>port.scrollLeft=+range.value;
 let frame=0;port.onscroll=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;sync();paint()})};
 measure();port.scrollTop=deskPosition*height;if(!card)port.scrollLeft=deskLeft;sync();paint();mark();
 deskResize=new ResizeObserver(()=>{last=-1;sync();paint()});deskResize.observe(port);
 deskCleanup=()=>{cancelAnimationFrame(frame);port.onscroll=null};
}


function printableTable(head,rows){
 let t=E("table"),h=t.createTHead().insertRow();
 for(let k of head)h.append(E("th",k));
 const b=t.createTBody();
 for(let values of rows){let r=b.insertRow();for(let v of values)r.insertCell().textContent=String(v??"")||"—"}
 return t
}
function reportPreview(title,renderReport,{landscape=false,letter=false,controls=[]}={}){
 if(reportOpen)return;
 reportOpen=true;
 const pop=E("dialog",null,"print-dialog"),frame=E("iframe"),orientation=opt(["Landscape","Portrait"],landscape?"Landscape":"Portrait","Orientation");
 frame.title="Printable report";orientation.setAttribute("aria-label","Paper orientation");
 let msg=E("small","Building preview…"),printBtn=btn("Print / Save PDF",()=>{frame.contentWindow.focus();frame.contentWindow.print()},"primary"),saveHtml=btn("Save HTML",()=>download("TM-CAM-report.html",new Blob(["<!doctype html>"+frame.contentDocument.documentElement.outerHTML],{type:"text/html;charset=utf-8"})));
 const actions=box("print-actions",E("b",title),...controls,orientation,printBtn,saveHtml,btn("Close preview",()=>pop.close()));
 pop.append(actions,msg,frame);document.body.append(pop);
 pop.onclose=()=>{pop.remove();reportOpen=false};
 pop.showModal();
 function build(){
 const wide=orientation.value==="Landscape",doc=frame.contentDocument;
 const style=E("style","@page{size:A4 "+(wide?"landscape":"portrait")+";margin:12mm}*{box-sizing:border-box}body{font:10pt/1.45 Arial,sans-serif;color:#102638;margin:0}section{margin:0 auto 12mm;break-before:page}section:first-child{break-before:auto}h1{font-size:16pt;margin:4px 0 2mm}h2{font-size:11pt;margin:4mm 0 1mm;break-after:avoid}small{font-size:9pt}p{margin:0 0 3mm}table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:9pt}th,td{border:1px solid #a7b3be;padding:1.5mm;text-align:left;vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap}th{background:#eaf0f5}thead{display:table-header-group}tr{break-inside:avoid}th:first-child{width:9mm}th:nth-child(2){width:31%}.record th:first-child{width:30%}.record th:nth-child(2){width:auto}pre{font:12pt/1.58 Georgia,serif;white-space:pre-wrap;overflow-wrap:anywhere}b{color:#174c64} @media screen{html{background:#dde4ed}body{width:"+(wide?297:210)+"mm;margin:15px auto;padding:12mm;background:white;box-shadow:0 3px 18px #18355021;min-height:"+(wide?210:297)+"mm}}");
 let meta=E("meta");meta.charset="utf-8";doc.head.replaceChildren(meta,E("title","TM&CAM · "+title),style);
 const page=(subtitle=title)=>{let el=E("section");if(!letter)el.append(E("b","APGENCO   /   Dr. NTTPS   /   Stage V   /   TM&CAM"),E("h1",subtitle),E("p","Generated "+today()+"  ·  "+(wide?"A4 landscape":"A4 portrait")));doc.body.append(el);return el};
 doc.body.replaceChildren();
 try{let result=renderReport(page,wide);msg.textContent=result||"Review the preview, then select your printer or Save as PDF.";printBtn.disabled=saveHtml.disabled=!doc.body.children.length}
 catch(e){msg.textContent=e.message;printBtn.disabled=saveHtml.disabled=true}
 frame.contentWindow.scrollTo(0,0)
 }
 actions.onchange=build;build()
}
function registerReport(){
 if(!deskRows.length)return notify("No visible records to print.");
 const selected=deskRows.filter(x=>picked.has(x._id)),scope=opt(["All filtered",...(visibleRows.length?["On screen"]:[]),...(selected.length?["Selected only"]:[])],selected.length?"Selected only":"All filtered","Rows");
 const layout=opt(["Summary","Visible columns"],"Summary","Layout");
 scope.setAttribute("aria-label","Print rows");layout.setAttribute("aria-label","Print columns");
 const scopeText=Object.entries(f).filter(([,v])=>v).map(([k,v])=>k+"  "+v).concat([deskFilter,query,deskTerm].filter(Boolean)).join("   ·   ");
 reportPreview(query?"Search results":view,(page,wide)=>{
 let a=scope.value==="Selected only"?selected:scope.value==="On screen"?visibleRows:deskRows;
 const first=deskCols[0],others=layout.value==="Summary"?deskCols.slice(1,wide?7:5):deskCols.slice(1);
 const size=wide?6:4,count=Math.max(1,Math.ceil(others.length/size));
 for(let i=0;i<count;i++){
 const fields=[first,...others.slice(i*size,(i+1)*size)];
 const el=page();el.append(E("p",a.length+" records  ·  "+(scopeText||"All areas")+(count>1?"  ·  Column set "+(i+1)+" of "+count:"")),printableTable(["#",...fields.map(headingFor)],a.map((x,j)=>[j+1,...fields.map(k=>displayValue(x,k))])))
 }
 return a.length.toLocaleString("en-IN")+(a.length===1?" row · ":" rows · ")+(others.length+1)+" fields · "+count+" column set(s). "+(layout.value==="Summary"?"Summary uses the first columns. Choose Visible columns to include the rest.":"Wide tables repeat the description on each set.")
 },{landscape:true,controls:[scope,layout]})
}
function recordReport(x,links){
 reportPreview(x.type+" record",page=>{
 let el=page(),t=printableTable(["Field","Details"],Object.entries(x).filter(([k,v])=>!k.startsWith("_")&&k!=="parent"&&v!=null&&v!==""&&typeof v!=="object").map(([k])=>[headingFor(k),displayValue(x,k)]));
 t.className="record";el.append(t);
 if(x.lines?.length){
  const po=x.type==="PO";
  el.append(E("h2","Line items"),printableTable(["#","Description","Code","Qty","Unit","Rate","Value",...(po?["Received","Balance"]:[])],x.lines.map((r,i)=>[i+1,r.Description,r.Code,r.Quantity,r.Unit,r.Rate,r.Value,...(po?[r.Received??"",r.Quantity!=null?procurement.remaining(r):""]:[])])))
 }
 if(x.files?.length)el.append(E("h2","Enclosures"),E("p",x.files.map(y=>y.name).join(", ")));
 if(links.length)el.append(E("h2","Related records"),printableTable(["#","Description","Register","Reference","Status"],links.map((y,i)=>[i+1,name(y),y.type,y.Ref||y["PR number"],y.Status])))
 })
}
function letterReport(text){reportPreview("Letter draft",page=>{page().append(E("pre",text))},{letter:true})}
function comparisonReport(a,keys){
 reportPreview("Comparison statement",page=>{
 for(let i=0;i<a.length;i+=4){
 const section=a.slice(i,i+4),t=printableTable(["Field",...section.map(name)],keys.map(k=>[headingFor(k),...section.map(x=>displayValue(x,k))]));t.className="record";page().append(t)
 }},{landscape:true})
}
function summaryReport(){
 const a=filtered();
 reportPreview("Work overview",page=>{
 let counts=Object.entries(Object.groupBy(a,x=>x.type)).map(([k,v],i)=>[i+1,k,v.length,...["Open","Overdue","Completed","Cancelled"].map(s=>v.filter(x=>statusGroup(x)===s).length)]);
 let el=page();el.append(E("p",Object.entries(f).filter(([,v])=>v).map(([k,v])=>k+"  "+v).join("   ·   ")||"All areas"),printableTable(["#","Register","Total","Open","Overdue","Completed","Cancelled"],counts))
 },{landscape:true})
}
function deskStart(){
 const side=$("aside"),toggle=$("#menu");
 toggle.title="Toggle navigation";toggle.setAttribute("aria-label","Toggle navigation");
 officePhone.start();
 document.addEventListener("keydown",ev=>{
 if(reportOpen){if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="p"){ev.preventDefault();document.querySelector(".print-actions .primary")?.click()}return}
 if(document.querySelector(".writer[open],.file-viewer[open]"))return;
 if(ev.key==="Escape"&&!dialog.open){officePhone.closeDrawer();document.body.classList.remove("expanded","filter-open")}
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="k"&&!dialog.open){ev.preventDefault();$("#search").focus();$("#search").select()}
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="p"){
 const draft=document.querySelector("dialog[open] .draft")||(!dialog.open&&document.querySelector("#content .draft"));
 const active=dialog.open&&(article.querySelector("[data-print]")||Array.from(article.querySelectorAll("button")).find(b=>b.textContent==="Print comparison"));
 if(draft){ev.preventDefault();letterReport(draft.value)}
 else if(active){ev.preventDefault();active.click()}
 else if(!dialog.open&&document.querySelector(".po-desk [data-print]")){ev.preventDefault();document.querySelector(".po-desk [data-print]").click()}
 else if(!dialog.open&&deskRows.length){ev.preventDefault();registerReport()}
 else if(!dialog.open&&view==="Overview"){ev.preventDefault();summaryReport()}
 }
 });
}
