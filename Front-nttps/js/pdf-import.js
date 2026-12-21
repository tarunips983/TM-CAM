"use strict";
const pdfImport=(()=>{
 let jobs=[],active=false,paint=()=>{},pause=false,filter="",page=0;
 const queueState=["Queued","Reading","Checking","Saving"];
 const id=x=>x.type==="PO"?["PO",x["PO number"]]:x.type==="Estimates"&&!x["PR number"]?["Estimate",x.Ref]:["PR",x["PR number"]];
 const key=x=>id(x).map(v=>String(v||"").trim().toUpperCase()).join("|");
 function problem(x){
  if(!["PR","PO","Estimates"].includes(x.type))return "Select PR, PO or Estimates.";
  const [kind,no]=id(x);
  if(kind==="Estimate"?!/^[A-Za-z0-9][A-Za-z0-9./_-]{0,79}$/.test(no||""):!/^\d{6,14}$/.test(no||""))return "Check the "+kind+" number.";
  if(x.type==="Estimates"&&x.Ref&&!/^[A-Za-z0-9][A-Za-z0-9./_-]{0,79}$/.test(x.Ref))return "Check the estimate number.";
  if(!x.Title?.trim())return "Enter a work description.";
  if(x.Amount!=null&&x.Amount!==""&&(!Number.isFinite(Number(x.Amount))||Number(x.Amount)<0))return "Check the total.";
  return ""
 }
 function existing(x){
  const [kind,number]=id(x);
  if(!number)return;
  return all.find(y=>["PR","PO","Indents","Estimates","AMC"].includes(y.type)&&
   (kind!=="Estimate"&&norm(y[kind+" number"]||(y.type===kind?y.Ref:""))===norm(number)||
   kind==="Estimate"&&x.Ref&&y.type==="Estimates"&&norm(y.Ref)===norm(x.Ref)))
 }
 function status(j,state,message=""){j.state=state;j.message=message;paint()}
 async function process(j){
  try{
   if(!j.record){
    status(j,"Reading");
    const parsed=await sapPDF.read(j.file,(n,m)=>status(j,"Reading","Page "+n+" / "+m));
    j.record=parsed.record;j.warnings=parsed.warnings
   }
   const x=j.record;
   status(j,"Checking");
   if(!j.confirmed&&j.warnings?.some(w=>/Multiple|Select the register|Confirm the document type/.test(w)))return status(j,"Review",j.warnings.join(" "));
   const prior=existing(x),same=jobs.find(y=>y!==j&&y.state==="Saved"&&key(y.record)===key(x));
   if(prior||same){
    j.id=prior?._id||same?.id;
    return status(j,"Already exists",prior?.bin?"In recycle bin":"Skipped · "+(prior?.type||"Already saved in this batch"))
   }
   const issue=problem(x);
   if(issue||!j.confirmed&&j.warnings?.length)return status(j,"Review",issue||j.warnings.join(" "));
   if(x.type!=="Estimates")x.Ref=id(x)[1];
   if(x.Date)x.FY=fy(x.Date);
   const form=new FormData();
   form.append("record",JSON.stringify({...x,extractedPages:undefined}));form.append("filename",j.file.name);form.append("file",j.file);
   status(j,"Saving","Checking the live register and attaching PDF");
   const result=await smart("/pdf-register",{method:"POST",body:form});
   if(result.result==="Already exists")return status(j,"Already exists","Skipped · "+result.register);
   if(result.result!=="Saved")throw Error("Save could not be confirmed.");
   j.id=result.id;status(j,"Saved",x.type+" · PDF attached");
  }catch(e){status(j,"Failed",e.message||"This PDF could not be read.")}
 }
 async function start(){
  if(active)return;
  active=true;pause=false;paint();
  try{
   for(const j of jobs){if(pause)break;if(j.state==="Queued")await process(j)}
  }finally{
   if(jobs.some(j=>j.state==="Saved"))await refresh();
   active=false;paint()
  }
 }
 function add(files){
  if(active)return;
  for(const file of files){
   const issue=!/\.pdf$/i.test(file.name)?"Only PDF files are supported.":!file.size?"Empty file.":file.size>12582912?"Larger than 12 MB.":"";
   jobs.push({file,state:issue?"Skipped":"Queued",message:issue})
  }
  filter="";page=0;paint()
 }
 function review(j){
  const x=j.record,form=box("fields"),controls={},error=E("p",j.message,"bad");
  const type=opt(["PR","PO","Estimates"],x.type,"Select register");
  form.append(label("Register",type));
  for(let k of ["PR number","PO number","Estimate number","Title","Date","Amount","Division","Sub-division","Unit","Equipment","Status","Vendor","Budget head","Necessity of work","Brief description"]){
   const c=controls[k]=input(x[k]??"",k==="Date"?"date":k==="Amount"?"number":["Title","Necessity of work","Brief description"].includes(k)?"area":"text");
   const l=label(({Title:"Name of work",Date:"Document date",Amount:"Amount (₹)"})[k]||k,c);
   if(c.tagName==="TEXTAREA")l.className="wide";form.append(l)
  }
  const extracted=E("details");extracted.append(E("summary","Read extracted text"),E("pre",x.extractedPages?.join("\n\n"),"pdf-raw"));
  modal("Review · "+j.file.name,error,form,extracted,row(btn("View PDF",()=>viewFile({type:"PDF import",_v:"Preview"},{name:j.file.name},j.file)),btn("Download original",()=>download(j.file.name,j.file)),btn("Check number and save",()=>{
   const copy={...x,type:type.value};
   for(const [k,c] of Object.entries(controls))copy[k]=c.value.trim();
   copy.Ref=copy.type==="Estimates"?copy["Estimate number"]:copy[copy.type+" number"];
   if(copy.type==="PR")delete copy["PO number"];
   if(copy.type==="PO"&&copy["PR number"]&&!/^\d{6,14}$/.test(copy["PR number"])){error.textContent="Check the linked PR number.";return}
   if(copy.Amount!=="")copy.Amount=Number(copy.Amount);
   const reason=problem(copy);if(reason){error.textContent=reason;dialog.scrollTop=0;return}
   const kind=copy.type;
   copy[kind==="PR"?"Estimated value":kind==="PO"?"Total order value":"Total estimated amount"]=copy.Amount;
   copy[kind==="PR"?"PR date":kind==="PO"?"PO date":"Estimate date"]=copy.Date;
   j.record=copy;j.confirmed=true;dialog.close();filter="";status(j,"Queued");start()
  },"primary")))
 }
 function screen(){
  const picker=input("","file"),folder=input("","file");
  picker.accept=folder.accept="application/pdf,.pdf";picker.multiple=folder.multiple=true;
  picker.hidden=folder.hidden=true;folder.setAttribute("webkitdirectory","");
  for(const el of [picker,folder])el.onchange=()=>{add(el.files);el.value=""};
  const choose=btn("Choose PDFs",()=>picker.click(),"primary"),directory=btn("Choose folder",()=>folder.click());
  const drop=box("drop-files",E("div","PDF","pdf-symbol"),E("h2","Drop PR, estimate or PO PDFs here"),E("p","Select multiple system-generated PDFs at once. One document number per file."),row(choose,directory),picker,folder,E("small","Up to 12 MB per PDF · All pages are read"));
  drop.ondragover=e=>{e.preventDefault();drop.classList.add("dragging")};drop.ondragleave=()=>drop.classList.remove("dragging");
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove("dragging");add(e.dataTransfer.files)};
  const help=box("panel route-note",E("div","REGISTER RULES","cap"),E("h2","Only new numbers are saved"),E("p","PRs and POs use the exact printed number. Estimates use their PR or their own estimate number. Existing entries stay unchanged."),E("p","Check unclear files under Review. Each saved record includes the original PDF."),row(...["PR","Estimates","PO"].map(k=>btn(k+" ↗",()=>{f={};go(k)}))));
  const totals=row(),summary=E("b"),meter=E("progress"),list=box("pdf-jobs");
  const submit=btn("Read & save new records",start,"primary"),stop=btn("Pause after current file",()=>{pause=true;paint()}),retry=btn("Retry failed",()=>{filter="";for(let j of jobs)if(j.state==="Failed")status(j,"Queued");start()}),clear=btn("Clear list",()=>{if(jobs.some(j=>["Review","Queued","Failed"].includes(j.state))&&!confirm("Remove unfinished files from this list?"))return;jobs=[];page=0;filter="";paint()});
  const panel=box("panel file-work",row(summary,submit,stop,retry,clear),meter,totals,list);
  content.append(box("file-split",drop,help),panel);
  paint=()=>{
   if(!panel.isConnected)return;
   const done=jobs.filter(j=>!queueState.includes(j.state)).length;
   summary.textContent=jobs.length?done+" of "+jobs.length+" processed":"No PDFs selected";
   choose.disabled=directory.disabled=clear.disabled=active;submit.disabled=active||!jobs.some(j=>j.state==="Queued");
   retry.hidden=active||!jobs.some(j=>j.state==="Failed");stop.hidden=!active;stop.disabled=pause;
   meter.max=jobs.length||1;meter.value=done;
   totals.replaceChildren();
   for(const k of ["","In progress","Saved","Already exists","Review","Failed","Skipped"]){
    const n=jobs.filter(j=>!k||(k==="In progress"?queueState.includes(j.state):j.state===k)).length;
    if(k&&!n&&filter!==k)continue;
    totals.append(btn((k||"All")+" · "+n,()=>{filter=k;page=0;paint()},filter===k?"primary":""))
   }
   const visible=jobs.filter(j=>!filter||(filter==="In progress"?queueState.includes(j.state):j.state===filter));
   const now=visible.findIndex(j=>["Saving","Reading","Checking"].includes(j.state));
   if(active&&now>=0)page=Math.floor(now/50);
   page=Math.min(page,Math.max(0,Math.ceil(visible.length/50)-1));
   list.replaceChildren();
   for(const j of visible.slice(page*50,page*50+50)){
    const x=j.record,info=x&&id(x)[1]?id(x).join(" "):"";
    let actions=row();
    if(j.id&&find(j.id))actions.append(btn("Open",()=>detail(find(j.id))));
    if(!active&&j.state==="Review")actions.append(btn("Review",()=>review(j),"primary"));
    if(!active&&j.state==="Queued")actions.append(btn("Remove",()=>{jobs.splice(jobs.indexOf(j),1);paint()}));
    list.append(box("pdf-item",box("",E("b",j.file.name),E("small",x?.Title||fileSize(j.file.size))),box("",E("b",info),E("small",[x?.Date,x?.Amount!=null?money(x.Amount):""].filter(Boolean).join(" · "))),box("",E("b",j.state,j.state==="Saved"?"good":j.state==="Failed"?"bad":""),E("small",j.message)),actions))
   }
   if(visible.length>50)list.append(row(btn("Previous",()=>{page=Math.max(0,page-1);paint()}),E("small","Page "+(page+1)+" of "+Math.ceil(visible.length/50)),btn("Next",()=>{page++;paint()})))
  };
  paint()
 }
 window.addEventListener("beforeunload",e=>{if(active){e.preventDefault();e.returnValue=""}});
 return {screen}
})();
