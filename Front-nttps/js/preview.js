"use strict";
const fileLoaders=new Map();
function reader(name){
 if(!fileLoaders.has(name))fileLoaders.set(name,new Promise((resolve,reject)=>{
  const script=E("script");script.src="/office/"+name+".js";script.onload=resolve;
  script.onerror=()=>{fileLoaders.delete(name);reject(Error("Reader unavailable. Retry when connected."))};
  document.head.append(script)
 }));
 return fileLoaders.get(name)
}
const canView=file=>/\.(docx|xlsx?|pdf|csv|txt|png|jpe?g|webp)$/i.test(file.name);
function openRecord(x){
 const file=isDoc(x)&&!x.bin&&x.files?.find(a=>!a.archived&&canView(a));
 if(file)viewFile(x,file);else detail(x)
}
function versionWriter(file,filename){
 let key=file.key;
 return async(x,blob)=>{
  const original=x.files.find(f=>f.key===key&&!f.archived);
  if(!original||!canEditRecord(x)||x.bin||find(x._id)?._v!==x._v)throw Error("This record changed. Reopen it before saving.");
  if(!blob.size||blob.size>12582912)throw Error("A saved version must be between 1 byte and 12 MB.");
  const task=officeActivity.begin("Uploading new version…",{write:true});
  let saved=false;
  try{
  const next=await upload(new File([blob],filename),"/attachment",x.Division);if(admin)next.name=filename;
  const changed={...x,files:[...x.files.map(f=>f===original?next:f),{...original,archived:true,revision:x._v}]};
  if(isDoc(x)&&original===x.files[0]){
   if(x.Title===original.name)changed.Title=filename;
   changed.Size=next.size;changed["Document type"]=filename.split(".").pop().toUpperCase()
  }
  task.change("Saving file version…");
  await post("",[entry(changed)]);key=next.key;saved=true;
  task.end("File version saved");
  await refresh({afterSave:true});
  return {...changed,_v:x._v+1}
  }catch(e){throw Error(saved?"Saved. Refresh to see the latest version.":officeActivity.problem(e,true))}finally{task.end()}
 }
}
async function viewFile(x,file,localFile=null){
 const pop=E("dialog",null,"file-viewer"),stage=box("file-stage"),bar=box("file-bar"),note=E("small","Opening private file…"),heading=E("b",file.name);
 let state={dirty:false,saving:false},dispose=()=>{},source=x;
 const editable=!localFile&&canEditRecord(x)&&!x.bin&&!file.archived;
 function close(){if(state.saving||state.dirty&&!confirm("Discard unsaved changes?"))return false;pop.close();return true}
 const protect=e=>{if(state.dirty||state.saving){e.preventDefault();e.returnValue=""}};
 window.addEventListener("beforeunload",protect);
 pop.oncancel=e=>{e.preventDefault();close()};
 pop.onclose=()=>{dispose();window.removeEventListener("beforeunload",protect);pop.remove();if(dialog.open&&source!==x)detail(find(x._id)||source)};
 const actions=row(btn("Details",()=>{if(close())detail(find(x._id)||source)}),btn("Close",close));
 const top=box("file-heading",box("",E("small",[x.Folder||x.type,file.archived?"Previous version "+file.revision:"Version "+x._v].join("  /  ")),heading),actions);
 pop.append(top,bar,stage,note);document.body.append(pop);pop.showModal();
 const opening=officeActivity.begin("Opening preview…",{delay:160});
 pop.addEventListener("close",()=>opening.end(),{once:true});
 const ext=file.name.split(".").pop().toLowerCase();
 try{
  if(localFile)actions.firstElementChild.remove();
  const blob=localFile||await(await tmRequest("/smart/attachment/"+encodeURIComponent(x._id)+"/"+encodeURIComponent(file.key))).blob();
  if(!pop.open)return;
  const expand=btn("Expand",()=>{expand.textContent=pop.classList.toggle("viewer-wide")?"Restore":"Expand"});
  actions.prepend(expand,btn("Download",()=>download(file.name,blob)));
  if(editable&&["docx","xlsx"].includes(ext)){
   const replacement=input("","file");replacement.accept="."+ext;replacement.hidden=true;
   const replace=btn("Upload edited copy",()=>replacement.click());
   replace.title="Download, edit in Microsoft Office, then select the saved file here.";
   replacement.onchange=async()=>{
    const next=replacement.files[0];replacement.value="";
    if(!next||state.saving)return;
    if(state.dirty){note.textContent="Save or discard your in-browser edits before uploading a different copy.";return}
    if(!next.name.toLowerCase().endsWith("."+ext)||next.size>12582912)return note.textContent="Choose a ."+ext+" file up to 12 MB.";
    if(!confirm("Save "+next.name+" as the next version of "+file.name+"? The previous version will remain in Details."))return;
    state.saving=true;pop.classList.add("uploading-copy");
    try{
     await reader("zip");const zip=await JSZip.loadAsync(await next.arrayBuffer());
     if(!zip.file(ext==="docx"?"word/document.xml":"xl/workbook.xml")||zip.file(/vbaProject\.bin$/i).length)throw Error("Choose a valid, macro-free Office document.");
     source=await versionWriter(file,file.name)(x,next);state.saving=false;close();notify("Edited copy saved. Previous version kept.")
    }catch(e){note.textContent=e.message}finally{state.saving=false;pop.classList.remove("uploading-copy")}
   };
   actions.prepend(replace,replacement)
  }
  note.textContent="Rendering…";
  const ui={pop,stage,bar,note,state,editable,file,x,ext,close,cleanup:fn=>dispose=fn,saved:updated=>source=updated};
  if(ext==="pdf")await openPDF(ui,blob);
  else if(ext==="docx")await wordView(ui,await blob.arrayBuffer());
  else if(["xls","xlsx","csv"].includes(ext))await excelView(ui,await blob.arrayBuffer());
  else if(ext==="txt"){stage.append(E("pre",await blob.text()));note.textContent="Text preview"}
  else{
   let img=E("img");img.src=URL.createObjectURL(blob.slice(0,blob.size,"image/"+(ext==="jpg"?"jpeg":ext)));
   dispose=()=>URL.revokeObjectURL(img.src);img.alt=file.name;stage.append(img);note.textContent="Image preview"
  }
 }catch(error){note.textContent="Cannot open this preview. "+error.message;note.classList.add("bad")}finally{opening.end()}
}
async function openPDF(ui,blob){
 const {stage,bar,note,cleanup,file}=ui;
 const desktop=!matchMedia("(max-width:760px)").matches&&!/Android|iPhone|iPad/i.test(navigator.userAgent);
 if(!desktop||!navigator.pdfViewerEnabled)return pdfView(ui,await blob.arrayBuffer());
 const url=URL.createObjectURL(new File([blob],file.name,{type:"application/pdf"}));
 cleanup(()=>URL.revokeObjectURL(url));
 const frame=E("iframe");frame.title="Browser PDF viewer";frame.src=url+"#view=FitH";
 stage.classList.add("native-pdf");stage.replaceChildren(frame);
 const external=E("a","Open in new tab");external.href=url;external.target="_blank";external.rel="noopener noreferrer";
 const fallback=btn("Use alternate viewer",async()=>{
  fallback.disabled=true;
  try{
   const data=await blob.arrayBuffer();if(!ui.pop.open)return;
   stage.classList.remove("native-pdf");stage.replaceChildren();bar.replaceChildren(external);
   await pdfView({...ui,cleanup:fn=>cleanup(()=>{fn();URL.revokeObjectURL(url)})},data)
  }catch(e){note.textContent=e.message}
 });
 bar.append(external,fallback);
 note.textContent="Browser PDF viewer · Use its toolbar for zoom, search and printing. If blank, choose the alternate viewer."
}
async function pdfView({pop,stage,bar,note,cleanup},data){
 const pdf=await import("/office/pdf.mjs");
 pdf.GlobalWorkerOptions.workerSrc="/office/pdf.worker.mjs";
 if(!pop.open)return;
 const task=pdf.getDocument({data,isEvalSupported:false,standardFontDataUrl:"/office/standard_fonts/",cMapUrl:"/office/cmaps/",cMapPacked:true,wasmUrl:"/office/wasm/"});
 let active,zoom=1,index=1,revision=0;
 cleanup(()=>{active?.cancel();task.destroy()});
 const doc=await task.promise,field=input(1,"number"),scale=E("b");
 field.min=1;field.max=doc.numPages;field.setAttribute("aria-label","Page number");
 async function show(n){
  let id=++revision;
  index=Math.min(doc.numPages,Math.max(1,Math.floor(n)||1));field.value=index;
  prev.disabled=index===1;next.disabled=index===doc.numPages;scale.textContent=Math.round(zoom*100)+"%";
  active?.cancel();
  try{
   const page=await doc.getPage(index);
   if(id!==revision||!pop.open)return;
   const base=page.getViewport({scale:1}),width=Math.max(260,stage.clientWidth-40)*zoom;
   const v=page.getViewport({scale:Math.min(width/base.width*Math.max(1.5,devicePixelRatio),Math.sqrt(12000000/(base.width*base.height)))});
   const c=E("canvas");c.width=v.width;c.height=v.height;c.style.width=width+"px";
   active=page.render({canvasContext:c.getContext("2d"),viewport:v});
   await active.promise;if(id!==revision)return;
   stage.replaceChildren(c);stage.scrollTo(0,0);note.textContent="Page "+index+" of "+doc.numPages;page.cleanup()
  }catch(e){if(id===revision&&pop.open)note.textContent="Page unavailable. "+e.message}
 }
 const prev=btn("← Previous",()=>show(index-1)),next=btn("Next →",()=>show(index+1));
 field.onchange=()=>show(+field.value);
 const size=v=>{zoom=Math.max(.5,Math.min(4,v));show(index)};
 bar.append(prev,field,E("span","of "+doc.numPages),next,btn("−",()=>size(zoom-.25)),scale,btn("+",()=>size(zoom+.25)),btn("Fit width",()=>size(1)));
 await show(1)
}
async function wordView({pop,stage,bar,note,editable,file,x,close},data){
 await reader("zip");await reader("word");
 if(!pop.open)return;
 const frame=E("iframe");frame.title="Word document preview";frame.setAttribute("sandbox","allow-same-origin allow-modals");
 const ready=new Promise(ok=>frame.onload=ok);
 frame.srcdoc='<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src blob: data:; font-src blob: data:"><style>body{margin:0;background:#e5ebf2}section.docx{margin:16px auto;background:white;box-shadow:0 3px 12px #24385b20}</style><main></main>';
 stage.append(frame);await ready;if(!pop.open)return;
 const d=frame.contentDocument,target=d.querySelector("main");
 await window.docx.renderAsync(data,target,d.head,{inWrapper:false,ignoreFonts:true,renderAltChunks:false,useBase64URL:true});
 if(!pop.open)return;
 d.querySelectorAll("a").forEach(a=>a.removeAttribute("href"));
 const pages=[...target.querySelectorAll("section")],body=[...target.querySelectorAll("article")];
 let zoom=1;const value=E("span");
 function size(v){zoom=Math.max(.25,Math.min(3,v));target.style.zoom=zoom;value.textContent=Math.round(zoom*100)+"%"}
 const fit=()=>size(Math.min(1,(frame.clientWidth-14)/Math.max(1,...pages.map(p=>p.offsetWidth))));
 bar.append(btn("−",()=>size(zoom-.1)),value,btn("+",()=>size(zoom+.1)),btn("Fit page width",fit));fit();
 const page=input(1,"number"),search=input("","search"),status=E("small");
 page.min=1;page.max=pages.length;page.setAttribute("aria-label","Word section");
 page.onchange=()=>{page.value=Math.min(pages.length,Math.max(1,Math.trunc(+page.value)||1));pages[page.value-1]?.scrollIntoView()};
 search.placeholder="Find in document";search.setAttribute("aria-label","Find in document");
 let hits=[],at=-1;
 function locate(step){
  if(!hits.length)return;
  at=(at+step+hits.length)%hits.length;
  const r=hits[at],sel=d.getSelection();sel.removeAllRanges();sel.addRange(r);
  const rect=r.getBoundingClientRect();frame.contentWindow.scrollBy(0,rect.top-frame.clientHeight/3);
  status.textContent=(at+1)+" / "+hits.length;
 }
 search.oninput=()=>{
  hits=[];at=-1;d.getSelection().removeAllRanges();const q=norm(search.value);
  if(!q){status.textContent="";return}
  for(const p of target.querySelectorAll("p")){
   const walker=d.createTreeWalker(p,NodeFilter.SHOW_TEXT),nodes=[];let node,text="";
   while((node=walker.nextNode())){if(!node.length)continue;nodes.push([node,text.length]);text+=node.data}
   text=text.toLowerCase();
   for(let i=text.indexOf(q);i>=0&&hits.length<3000;i=text.indexOf(q,i+q.length)){
    const start=nodes.find(([n,k])=>i<k+n.length),end=nodes.find(([n,k])=>i+q.length<=k+n.length);
    if(!start||!end)continue;
    const r=d.createRange();r.setStart(start[0],i-start[1]);r.setEnd(end[0],i+q.length-end[1]);hits.push(r)
   }
  }
  if(!hits.length)status.textContent="No match";else locate(1)
 };
 search.onkeydown=e=>{if(e.key==="Enter")locate(e.shiftKey?-1:1)};
 const print=btn("Print",()=>{const z=target.style.zoom;target.style.zoom="1";frame.contentWindow.print();target.style.zoom=z});
 d.head.append(E("style","@media print{body{background:white;margin:0}section.docx{margin:0 auto;box-shadow:none;break-after:page}section.docx:last-child{break-after:auto}}"));
 bar.append(E("span","Section"),page,search,btn("Previous",()=>locate(-1)),btn("Next",()=>locate(1)),status,print);
 note.textContent="Word · "+pages.length+" sections · "+(editable?"Edit text in Letter studio or download, edit in Word and upload the saved copy to preserve layout.":"Read only.");
 if(editable&&body.length)bar.prepend(btn("Edit in Letter studio",()=>{
  if(!confirm("Edit the text and tables as a converted DOCX? Images, headers, numbering and complex layouts may change or be omitted. The original stays in Details."))return;
  const content=body.flatMap(a=>Array.from(a.childNodes,letterTree));
  close();openLetter(x,opt(["Uploaded document"],"Uploaded document"),()=>"",false,{content,name:file.name.replace(/\.docx$/i,""),save:versionWriter(file,file.name)})
 },"primary"))
}

function applyCell(sheet,addr,value){
 const old=sheet[addr]||{},cell={...old};
 if(old.F)throw Error("Array formulas must be edited in Excel.");
 for(let k of ["w","f","h","r","v"])delete cell[k];
 if(value.startsWith("=")&&value.length>1){cell.t="n";cell.f=value.slice(1)}
 else if(value==="")cell.t="z";
 else if(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)&&value.replace(/\D/g,"").length<=15&&old.z!=="@"){cell.t="n";cell.v=Number(value)}
 else{cell.t="s";cell.v=value.startsWith("'")?value.slice(1):value}
 sheet[addr]=cell;
 const u=XLSX.utils,point=u.decode_cell(addr),area=u.decode_range(sheet["!ref"]||addr);
 area.s.c=Math.min(point.c,area.s.c);area.s.r=Math.min(point.r,area.s.r);area.e.c=Math.max(point.c,area.e.c);area.e.r=Math.max(point.r,area.e.r);
 sheet["!ref"]=u.encode_range(area)
}
async function excelView({pop,stage,bar,note,state,editable,file,x,close,saved,ext},data){
 await reader("sheet");if(!pop.open)return;
 const book=XLSX.read(data,{type:"array",cellStyles:true,cellHTML:false,cellFormula:true,cellNF:true,cellText:true}),u=XLSX.utils;
 const sheets=book.SheetNames.filter((n,i)=>!book.Workbook?.Sheets?.[i]?.Hidden);
 if(!sheets.length)throw Error("No visible sheets.");
 const select=opt(sheets,sheets[0]);select.remove(0);select.setAttribute("aria-label","Worksheet");
 const address=input("A1"),formula=input(""),range=E("small"),line=box("formula-line",address,formula);
 formula.placeholder="Select a cell to see or edit its contents";address.setAttribute("aria-label","Cell address");formula.setAttribute("aria-label","Cell value or formula");
 let top=0,left=0,current="A1",editing=false,tab=select.value,original="",pending=false;
 const rowCount=150,colCount=24;
 stage.classList.add("spreadsheet");stage.before(line);
 const change=btn("Edit workbook",()=>{editing=true;change.hidden=true;save.hidden=undoBtn.hidden=redoBtn.hidden=false;const pos=u.decode_cell(current);draw();jump(pos.r,pos.c)},"primary");
 const save=btn("Save version",async()=>{
  if(state.saving||!commit())return;
  if(!state.dirty){note.textContent="No changes to save.";return}
  state.saving=true;save.disabled=true;formula.disabled=true;select.disabled=true;
  try{
   note.textContent="Saving new version…";
   book.Workbook??={};book.Workbook.CalcPr={calcMode:"auto",fullCalcOnLoad:true};
   const bytes=XLSX.write(book,{bookType:"xlsx",type:"array",compression:true});
   const updated=await versionWriter(file,file.name.replace(/\.(xls|csv)$/i,".xlsx"))(x,new Blob([bytes]));
   state.dirty=false;saved(updated);closeAfterSave=true
  }catch(e){note.textContent=e.message}
  finally{state.saving=false;save.disabled=false;formula.disabled=false;select.disabled=false}
  if(closeAfterSave){close();notify("Excel version saved · Original available in Details")}
 },"primary");
 let closeAfterSave=false;
 save.hidden=true;
 const undo=[],redo=[],undoBtn=btn("↶ Undo",()=>travel(undo,redo)),redoBtn=btn("↷ Redo",()=>travel(redo,undo));
 const hint=E("small"),search=input("","search"),tabs=box("sheet-tabs");
 search.setAttribute("aria-label","Find in workbook");search.placeholder="Find in all sheets";
 let results=[],match=-1,lastQuery="",zoom=100;
 const formatted=c=>c?.w??c?.v??(c?.f?"="+c.f:"");
 function revise(changes){
  const ws=book.Sheets[tab],oldRef=ws["!ref"],old=changes.map(([a])=>[a,ws[a]]);
  if(old.some(([,c])=>c?.F))throw Error("This selection includes an array formula. Use Excel to change it.");
  if(changes.some(([a])=>{const pt=u.decode_cell(a);return (ws["!merges"]||[]).some(m=>pt.r>=m.s.r&&pt.r<=m.e.r&&pt.c>=m.s.c&&pt.c<=m.e.c&&(pt.r!==m.s.r||pt.c!==m.s.c))}))throw Error("Edit only the first cell of a merged range.");
  for(const [a,v] of changes){
   applyCell(ws,a,v);
   const td=stage.querySelector('[data-cell="'+a+'"]');if(td){td.title=td.textContent=formatted(ws[a]);td.classList.add("cell-edited")}
  }
  undo.push({tab,items:old,ref:oldRef});if(undo.length>50)undo.shift();
  redo.length=0;lastQuery="";state.dirty=true;syncTools()
 }
 function syncTools(){
  undoBtn.disabled=!undo.length&&!pending;redoBtn.disabled=!redo.length;
  for(const b of tabs.children)b.classList.toggle("chosen",b.textContent===tab)
 }
 function travel(stack,inverse){
  if(!editing||state.saving||!commit()||!stack.length)return;
  const action=stack.pop();tab=select.value=action.tab;
  const ws=book.Sheets[tab];inverse.push({tab,ref:ws["!ref"],items:action.items.map(([a])=>[a,ws[a]])});
  for(const [a,c] of action.items){if(c)ws[a]=c;else delete ws[a]}
  if(action.ref)ws["!ref"]=action.ref;else delete ws["!ref"];
  current=action.items[0][0];const {r,c}=u.decode_cell(current);
  top=Math.floor(r/rowCount)*rowCount;left=Math.floor(c/colCount)*colCount;
  lastQuery="";draw();jump(r,c);state.dirty=true
 }
 function paste(e){
  if(!editing||state.saving||formula.readOnly)return;
  const raw=e.clipboardData?.getData("text/plain")||"";
  if(!/[\t\n\r]/.test(raw))return;
  e.preventDefault();
  if(!commit())return;
  const origin=u.decode_cell(current),changes=[];
  try{
   const rows=raw.replace(/\r\n?/g,"\n").replace(/\n$/,"").split("\n");
   if(rows.length>5000)throw Error("Paste at most 5,000 cells at a time.");
   const width=rows[0].split("\t").length;
   if(width*rows.length>5000)throw Error("Paste at most 5,000 cells at a time.");
   for(const [i,line] of rows.entries()){
    const cells=line.split("\t");
    if(cells.length!==width)throw Error("Paste a rectangular selection without embedded line breaks.");
    for(const [j,v] of cells.entries()){
     const r=origin.r+i,c=origin.c+j;
     if(r>=1048576||c>=16384)throw Error("Paste exceeds worksheet bounds.");
     changes.push([u.encode_cell({r,c}),v])
    }
   }
   if(changes.some(([,v])=>v.startsWith("="))&&!confirm("This selection includes formulas. Paste only if you trust the source."))return;
   revise(changes);pick(current);note.textContent=changes.length+" cells pasted. Undo is available."
  }catch(err){note.textContent=err.message}
 }
 function inline(td,a){
  if(!editing||state.saving||td.querySelector("input"))return;
  pick(a);if(current!==a||formula.readOnly)return;
  const field=input(formula.value);field.className="inline-cell";field.setAttribute("aria-label","Edit "+a);
  td.replaceChildren(field);field.focus();field.select();
  field.oninput=()=>{formula.value=field.value;pending=true;state.dirty=true;syncTools()};
  field.onpaste=e=>{paste(e);if(e.defaultPrevented)field.blur()};
  field.onblur=()=>{if(current===a&&!commit())return;td.title=td.textContent=formatted(book.Sheets[tab][a])};
  field.onkeydown=e=>{
   if(e.key==="Escape"){e.preventDefault();e.stopPropagation();pending=false;formula.value=original;field.blur();td.focus()}
   if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();field.blur();const p=u.decode_cell(a),n=e.shiftKey?-1:1;jump(p.r+(e.key==="Enter"?n:0),p.c+(e.key==="Tab"?n:0));stage.querySelector(".chosen-cell")?.focus()}
  }
 }
 function locate(delta){
  if(state.saving||!commit())return;
  const q=norm(search.value);if(!q){hint.textContent="";return}
  if(q!==lastQuery){
   lastQuery=q;results=[];match=-1;
   outer:for(const sheet of sheets){
    const ws=book.Sheets[sheet];
    for(const a of Object.keys(ws)){
     if(!/^[A-Z]{1,3}[1-9]\d*$/.test(a))continue;
     if(norm([formatted(ws[a]),ws[a]?.f].join(" ")).includes(q))results.push([sheet,a]);
     if(results.length>=5000)break outer
    }
   }
  }
  if(!results.length){hint.textContent="No match";return}
  match=match<0?(delta>0?0:results.length-1):(match+delta+results.length)%results.length;
  const [sheet,a]=results[match],p=u.decode_cell(a);
  if(sheet!==tab){tab=select.value=sheet;top=left=0;current="A1";draw()}
  jump(p.r,p.c);hint.textContent=(match+1)+" of "+results.length+(results.length===5000?"+":"")
 }
 function scale(n){
  zoom=Math.min(160,Math.max(60,zoom+n));stage.style.setProperty("--sheet-zoom",zoom+"%");scaleText.textContent=zoom+"%"
 }
 const scaleText=E("span","100%");
 function printSheet(){
  if(!commit())return;
  const ws=book.Sheets[tab],a=u.decode_range(ws["!ref"]||"A1");
  if((a.e.r-a.s.r+1)*(a.e.c-a.s.c+1)>60000){note.textContent="Large print range. Download this workbook to print selected cells in Excel.";return}
  reportPreview(tab,page=>{
   for(let start=a.s.c;start<=a.e.c;start+=8){
    const cols=Array.from({length:Math.min(8,a.e.c-start+1)},(_,i)=>start+i);
    const rows=[];
    for(let r=a.s.r;r<=a.e.r;r++)rows.push([r+1,...cols.map(c=>formatted(ws[u.encode_cell({r,c})]))]);
    page(tab).append(printableTable(["#",...cols.map(c=>u.encode_col(c))],rows))
   }
  },{landscape:true})
 }
 search.onkeydown=e=>{if(e.key==="Enter")locate(e.shiftKey?-1:1)};
 search.oninput=()=>{hint.textContent=""};
 formula.onpaste=paste;
 const tools=box("sheet-tools",search,btn("Find",()=>locate(1)),btn("Previous",()=>locate(-1)),hint,btn("Wrap text",e=>e.currentTarget.classList.toggle("chosen",stage.classList.toggle("wrap-text"))),btn("−",()=>scale(-10)),scaleText,btn("+",()=>scale(10)),btn("Print sheet",printSheet));
 for(const n of sheets)tabs.append(btn(n,()=>{if(!state.saving){select.value=n;select.onchange()}}));
 stage.after(tabs);line.before(tools);
 pop.addEventListener("keydown",e=>{
  if(!pop.open||reportOpen)return;
  if(e.ctrlKey||e.metaKey){
   const k=e.key.toLowerCase();
   if(k==="f"){e.preventDefault();search.focus();search.select()}
   if(k==="p"){e.preventDefault();printSheet()}
   if(editing&&["z","y"].includes(k)&&![address,search].includes(e.target)){
    e.preventDefault();if(k==="z"&&!e.shiftKey)travel(undo,redo);else travel(redo,undo)
   }
   return
  }
  if(e.target.dataset.cell&&["ArrowUp","ArrowDown","ArrowRight","ArrowLeft","Enter","F2"].includes(e.key)){
   e.preventDefault();const p=u.decode_cell(current);
   if(e.key==="F2"||e.key==="Enter")return inline(e.target,current);
   jump(p.r+(e.key==="ArrowDown")-(e.key==="ArrowUp"),p.c+(e.key==="ArrowRight")-(e.key==="ArrowLeft"));stage.querySelector(".chosen-cell")?.focus()
  }
 });

 function commit(){
  if(!pending)return true;
  try{
   if(formula.value!==original){revise([[current,formula.value]]);original=formula.value}
   pending=false;return true
  }catch(e){note.textContent=e.message;return false}
 }
 function pick(a,focus=false){
  if(state.saving||!commit())return;
  current=address.value=a;
  const c=book.Sheets[tab][a];
  formula.readOnly=!editing||!!c?.F;
  original=formula.value=c?.f?"="+c.f:String(c?.v??"");
  stage.querySelector(".chosen-cell")?.classList.remove("chosen-cell");
  stage.querySelector('[data-cell="'+a+'"]')?.classList.add("chosen-cell");
  if(focus&&editing){formula.focus();formula.select()}
 }
 function draw(){
  if(state.saving||!commit())return;
  const ws=book.Sheets[tab],area=u.decode_range(ws["!ref"]||"A1");
  const t=E("table"),head=t.createTHead().insertRow(),body=t.createTBody();head.append(E("th","#"));
  const end=Math.min(1048576,top+rowCount),right=Math.min(16384,left+colCount);
  for(let c=left;c<right;c++)head.append(E("th",u.encode_col(c)));
  for(let r=top;r<end;r++){
   const tr=body.insertRow();tr.append(E("th",r+1));
   for(let c=left;c<right;c++){
    const a=u.encode_cell({r,c}),cell=ws[a],td=tr.insertCell();
    td.dataset.cell=a;td.textContent=cell?.w??cell?.v??(cell?.f?"="+cell.f:"");td.title=td.textContent;
    if(cell?.t==="n")td.style.textAlign="right";
    td.tabIndex=-1;
    td.onclick=()=>{if(!td.querySelector("input")){pick(a);td.focus({preventScroll:true})}};
    td.ondblclick=()=>inline(td,a);td.onpaste=e=>{if(e.target===td)paste(e)};
    td.onkeydown=e=>{if(e.target===td&&editing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.length===1&&!e.isComposing){e.preventDefault();inline(td,a);const field=td.querySelector("input");if(field){field.value=e.key;field.oninput()}}}
   }
  }
  range.textContent=u.encode_cell({r:top,c:left})+" – "+u.encode_cell({r:end-1,c:right-1})+" · Used "+(ws["!ref"]||"empty");
  stage.replaceChildren(t);stage.scrollTo(0,0);pick(current);syncTools();
  note.textContent=editing?"Double-click to edit or use the formula bar. Enter moves down, Tab moves right. Recalculate formulas and check formatting in Excel. Original retained.":"Select a cell to inspect its value or formula. Enter a cell address to jump.";
 }
 function jump(r,c,focus=false){
  if(!commit()||state.saving)return;
  r=Math.min(1048575,Math.max(0,r));c=Math.min(16383,Math.max(0,c));
  current=u.encode_cell({r,c});
  if(r<top||r>=top+rowCount||c<left||c>=left+colCount){top=r;left=c;draw()}
  pick(current,focus);stage.querySelector(".chosen-cell")?.scrollIntoView({block:"nearest",inline:"nearest"})
 }
 address.onchange=()=>{const a=address.value.trim().toUpperCase();if(!/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(a)){address.value=current;return}const p=u.decode_cell(a);jump(p.r,p.c)};
 address.onkeydown=e=>{if(e.key==="Enter")address.blur()};
 formula.oninput=()=>{pending=true;state.dirty=true;syncTools();const td=stage.querySelector(".chosen-cell");if(td)td.textContent=formula.value};
 formula.onkeydown=e=>{if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();const p=u.decode_cell(current),step=e.shiftKey?-1:1;jump(p.r+(e.key==="Enter"?step:0),p.c+(e.key==="Tab"?step:0),true)}};
 select.onchange=()=>{if(!commit()){select.value=tab;return}tab=select.value;top=left=0;current="A1";draw()};
 bar.append(select,btn("← Columns",()=>jump(top,Math.max(0,left-colCount))),btn("Columns →",()=>jump(top,left+colCount)),btn("↑ Rows",()=>jump(Math.max(0,top-rowCount),left)),btn("Rows ↓",()=>jump(top+rowCount,left)),range);
 if(editable){undoBtn.hidden=redoBtn.hidden=true;bar.prepend(change,save,undoBtn,redoBtn)}
 pop.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();if(editing)save.click()}});
 draw()
}
