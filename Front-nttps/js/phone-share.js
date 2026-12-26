"use strict";
window.phoneShare=(()=>{
 const slot="tmcam.share",limit=12*1024*1024;
 let promptEvent,waiting=false;
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1;
 const standalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone;
 let ready=false;
 if("serviceWorker" in navigator){
  navigator.serviceWorker.register("/share-worker.js",{scope:"/",updateViaCache:"none"}).then(()=>navigator.serviceWorker.ready).then(()=>{ready=true}).catch(()=>{})
 }
 window.addEventListener("beforeinstallprompt",e=>{promptEvent=e});
 function capture(){
  const hash=location.hash.slice(1);
  if(!["files","pdfs","paste","share-large","share-failed"].includes(hash)&&!(hash.startsWith("inbox-")&&officeTransfer.valid(hash.slice(6))))return;
  history.replaceState(null,"",location.pathname+location.search);
  try{sessionStorage.setItem(slot,hash)}catch{waiting=true}
 }
 if(location.pathname.endsWith("/smart.html")){
  capture();
  window.addEventListener("hashchange",()=>{capture();if(hasLoaded)receive()});
  officeTransfer.cleanup()
 }
 function problem(text){
  modal("Phone sharing",E("p",text),btn("Choose files",()=>{dialog.close();go("Add files")},"primary"))
 }
 async function receive(){
  let action;
  try{action=sessionStorage.getItem(slot);sessionStorage.removeItem(slot)}catch{}
  if(!action&&!waiting)return;
  waiting=false;
  const permitted=canWrite();
  if(action?.startsWith("inbox-")){
   try{
    const files=await officeTransfer.take(action.slice(6),permitted);
    if(permitted&&canWrite())return files.length?review(files):problem("This share expired or was already opened. Share again from the original app.")
   }catch{if(permitted)return problem("The files could not be recovered. Share them again or choose them from your device.")}
  }
  if(!permitted)return modal("Upload access needed",E("p","Ask the owner for record editing access in your division. No files were uploaded."));
  if(action==="share-large")return problem("Share up to 20 files and 48 MB at a time. Each file must be 12 MB or smaller.");
  if(action==="files"||action==="pdfs")return go(action==="files"?"Add files":"PDF import");
  if(action==="paste")return paste();
  problem("No files were received. Save the document to Files or Downloads, then choose it here.")
 }
 function review(files,fromPaste=false){
  const list=box("share-list"),usable=[];
  for(const file of files){
   const item=stagedFile(file);
   if(item.state==="Ready")usable.push(file);
   list.append(box("share-item",E("b",file.name),E("small",fileSize(file.size)+(item.note?" · "+item.note:""),item.note?"bad":"")))
  }
  const actions=row(),message=E("p","","bad");
  function stage(asPdf){
   if(!canWrite()||!usable.length)return;
   if(asPdf?pdfImport.isBusy():running||scanning){message.textContent="Another import is running. Wait for it to finish, then try again.";return}
   dialog.close();
   if(asPdf){pdfImport.add(usable);go("PDF import")}
   else{for(const file of usable)stageFile(file);go("Add files")}
   notify(asPdf?"Check the list, then select Read & save new records.":"Check the division and list, then choose Upload & sort.")
  }
  if(usable.length){
   actions.append(btn("Add to upload list",()=>stage(false),"primary"));
   if(usable.every(file=>/\.pdf$/i.test(file.name)))actions.append(btn("PR / PO / Estimate import",()=>stage(true)))
  }
  actions.append(btn("Discard",()=>dialog.close()));
  const intro=E("p","Review before uploading. Only supported files will be added to the list. Nothing has been sent.");
  const parts=[intro,list];
  if(fromPaste){
   const rename=input(usable[0].name);
   rename.setAttribute("autocomplete","off");
   const ext=usable[0].name.split(".").pop();
   rename.onchange=()=>{
    const base=rename.value.trim().replace(/[\\/]/g,"-").replace(/\.[^.]+$/,"").slice(0,150);
    if(base&&!base.startsWith("."))usable[0]=new File([usable[0]],base+"."+ext,{type:usable[0].type});
    rename.value=usable[0].name
   };
   parts.push(label("Save as",rename),btn("Clear phone clipboard",async e=>{
    const button=e.currentTarget;
    try{await navigator.clipboard.writeText("");button.textContent="Clipboard cleared";button.disabled=true}
    catch{message.textContent="Copy some harmless text on your phone to replace the file on the clipboard."}
   }))
  }
  modal("Shared files",...parts,message,actions)
 }
 function decode(text){
  if(!text||text.length>18*1024*1024)throw Error("Use a single document up to 12 MB.");
  let raw;
  try{raw=atob(text.replace(/\s/g,""))}catch{throw Error("Run your TM&CAM shortcut on a file first.")}
  if(!raw.length||raw.length>limit)throw Error("Use one non-empty document up to 12 MB.");
  let ext;
  if(raw.startsWith("%PDF-"))ext="pdf";
  else if(raw.startsWith("\x89PNG\r\n\x1a\n"))ext="png";
  else if(raw.startsWith("\xff\xd8\xff"))ext="jpg";
  else if(raw.startsWith("PK\x03\x04")){
   if(raw.includes("word/document.xml"))ext="docx";
   else if(raw.includes("xl/workbook.xml"))ext="xlsx";
   else if(raw.includes("ppt/presentation.xml"))ext="pptx";
  }
  if(!ext)throw Error("Paste a PDF, DOCX, XLSX, PPTX, JPEG or PNG from the shortcut. Use Upload files for other formats.");
  const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return new File([bytes],"Shared-"+Date.now()+"."+ext,{type:ext==="pdf"?"application/pdf":"application/octet-stream"})
 }
 function paste(){
  const note=E("p","","bad"),fallback=input("","area");
  fallback.placeholder="Touch and hold here, then tap Paste";fallback.setAttribute("aria-label","Paste shortcut output");
  fallback.spellcheck=false;fallback.autocomplete="off";fallback.rows=2;fallback.hidden=true;
  function accept(text){
   if(!dialog.open||!note.isConnected||!canWrite())return;
   try{review([decode(text)],true)}catch(e){note.textContent=e.message}
  }
  fallback.onpaste=e=>{e.preventDefault();accept(e.clipboardData.getData("text/plain"))};
  const read=btn("Paste shortcut file",async()=>{
   try{accept(await navigator.clipboard.readText())}catch{fallback.hidden=false;fallback.focus();note.textContent="Use Paste in the box below or choose the file manually."}
  },"primary");
  modal("Receive from iPhone",E("p","Only paste if you just ran your TM&CAM shortcut. This reads one encoded document from your clipboard for local review."),row(read,btn("Choose files instead",()=>{dialog.close();go("Add files")})),note,fallback)
 }
 function guide(){
  const guide=box("share-guide"),address=location.origin+"/smart.html#paste";
  const step=(name,text)=>guide.append(box("share-step",E("b",name),E("p",text)));
  if(ios||!/Android/i.test(navigator.userAgent)){
   step("iPhone · Save to Files","In WhatsApp, open the document and tap Share → Save to Files. Return here and select Upload files → Choose Files.");
   step("Optional iPhone action","In Shortcuts, tap + and name it Send to TM&CAM. Open Details, enable Show in Share Sheet and select Files and PDFs as input types.");
   step("1 · Base64 Encode","Encode Shortcut Input. Set Line Breaks to None. Use one PDF, DOCX, XLSX, PPTX, PNG or JPEG up to 12 MB.");
   step("2 · Copy to Clipboard","Copy the encoded result. Turn on Local Only. This replaces the clipboard. Avoid clipboard sharing apps and clear the clipboard after pasting.");
   step("3 · Open URLs","Add a URL action with this address, followed by Open URLs. Save the shortcut.");
   const url=input(address);url.readOnly=true;url.setAttribute("aria-label","Shortcut address");url.onclick=()=>url.select();
   guide.append(url,btn("Copy address",async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(address);b.textContent="Copied"}catch{url.focus();url.select()}}));
   step("Share one document","Tap WhatsApp → Share → Send to TM&CAM in the actions below the apps. Tap Paste shortcut file, rename the document and clear the clipboard. Review before upload.")
  }
  if(!ios){
   step("Android · Install the app",standalone()?"Open the file in WhatsApp, tap Share and select TM&CAM.":"Use Chrome → Menu → Add to Home screen → Install. A shortcut alone cannot receive files. Open the installed app once, then select TM&CAM from the phone’s Share menu.");
   if(!ready)guide.append(E("p","The share receiver is not ready in this browser. Use Upload files if sharing is unavailable."));
   if(ready&&promptEvent&&!standalone())guide.append(btn("Install TM&CAM",async()=>{const e=promptEvent;promptEvent=null;await e.prompt()},"primary"));
   step("Other phones","Save the document to Downloads or Files. Choose Upload files to select it here.")
  }
  modal("Sharing from your phone",guide)
 }
 function controls(){
  const block=box("phone-sharing",E("b","From WhatsApp or Files"),E("small","Bring documents here from your phone. Review the list before uploading."),row(btn("Phone setup",guide),...(ios?[btn("Paste shortcut file",paste)]:[])));
  return block
 }
 return {receive,controls}
})();
