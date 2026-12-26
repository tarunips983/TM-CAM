"use strict";
const pdfImport=(()=>{
 let search="",scanningDrop=false,inspectPO=false,jobs=[],active=false,paint=()=>{},pause=false,filter="",page=0;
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
 async function fileOnly(j){
  const form=new FormData();
  if(!admin)form.append("division",j.division);
  form.append("folder",j.folderPath||"");
  form.append("filename",j.file.name);if(j.destination)form.append("destination",j.destination);
  form.append("file",j.file);
  status(j,"Saving","Filing supporting document");
  const r=await smart("/intake",{method:"POST",body:form});
  if(!r.id&&r.result==="Duplicate")return status(j,"Already exists","Skipped · duplicate file");
  if(!r.id||!r.result)throw Error("Filing could not be confirmed.");
  j.id=r.id;j.folder=r.folder||"Others";j.record={type:"Documents",Title:j.folder};
  status(j,r.result==="Filed"?"Filed":"Already exists",r.result==="Filed"?"Attached in "+j.folder:r.result+" · "+j.folder)
 }

 async function process(j){
  try{
   if(j.destination||!/[.]pdf$/i.test(j.file.name))return await fileOnly(j);
   if(!j.record){
    status(j,"Reading");
    const parsed=await sapPDF.read(j.file,(n,m)=>status(j,"Reading","Page "+n+" / "+m));
    j.record=parsed.record;j.warnings=parsed.warnings;
    j.destination=sapPDF.relatedFolder(j.file.name,j.record.extractedPages.join("\n"));
    if(j.destination)return await fileOnly(j)
   }
   const x=j.record;
   if(!admin&&!x.Division)x.Division=j.division;
   status(j,"Checking");
   if(!admin&&!recordDivisions.includes(x.Division))return status(j,"Review","Detected division "+x.Division+" is outside your edit access. Check the document and select the correct division.");
   if(!j.confirmed&&j.warnings?.some(w=>/Multiple|Select the register|Confirm the document type/.test(w)))return status(j,"Review",j.warnings.join(" "));
   const prior=existing(x),same=jobs.find(y=>y!==j&&y.state==="Saved"&&key(y.record)===key(x));
   if(prior||same){
    j.id=prior?._id||same?.id;
    return status(j,"Already exists",prior?.bin?"In recycle bin":"Skipped · "+(prior?.type||"Already saved in this batch"))
   }
   if(x.type==="PO"&&x["PR number"]&&!j.confirmed){
    const linked=live.filter(y=>["PR","Estimates","Indents"].includes(y.type)&&norm(y["PR number"]||(y.type==="PR"?y.Ref:""))===norm(x["PR number"]));
    for(const k of ["Division","Sub-division","Unit","Equipment"]){
     const candidates=uniq(linked.filter(y=>!x.Division||!y.Division||norm(y.Division)===norm(x.Division)).map(y=>y[k])).filter(s=>s&&norm(s)!=="unassigned");
     if(!x[k]&&candidates.length===1){x[k]=candidates[0];x["From linked PR"]=[x["From linked PR"],k].filter(Boolean).join(", ")}
    }
    if(inspectPO&&!j.warnings?.length)return status(j,"Review","Check purchase order before saving.")
   }else if(inspectPO&&x.type==="PO"&&!j.confirmed&&!j.warnings?.length)return status(j,"Review","Check purchase order before saving.");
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
 async function start(single=null){
  if(active||scanningDrop)return;
  active=true;pause=false;paint();
  const batch=(single?[single]:jobs).filter(j=>j.state==="Queued");
  const task=officeActivity.begin("Preparing import…",{write:true,delay:250});
  try{
   const target=writeDivision();
   for(const [index,j] of batch.entries()){
    if(pause)break;
    task.change("Processing "+(index+1)+" of "+batch.length+"…");j.division=target;await process(j)
   }
  }finally{
   task.end();
   if(batch.some(j=>j.state==="Saved"||j.state==="Filed"))await refresh();
   active=false;paint()
  }
 }
 function stage(item){
  jobs.push({file:item.file||{name:item.name,size:item.size},folderPath:item.folder||"",state:item.note?"Skipped":"Queued",message:item.note})
 }
 function add(files){
  if(active||scanningDrop)return;
  for(const file of files)stage(stagedFile(file));
  search=filter="";page=0;paint()
 }
 function report(j){
  const x=j.record||{};
  return {"File":j.file.name,"Source folder":j.folderPath,"Result":j.state,"Explanation":j.message,"Register":j.folder||x.type,"PR number":x["PR number"],"PO number":x["PO number"],"Estimate":x["Estimate number"],"Date":x.Date,"Title":x.Title,"Amount":x.Amount,"Vendor":x.Vendor,"Items":x.lines?.length}
 }
 function review(j){
  const x=j.record,form=box("fields"),controls={},error=E("p",j.message,"bad");
  const type=opt(["PR","PO","Estimates"],x.type,"Select register"),schedule=box("po-schedule"),draft=structuredClone(x.lines||[]);
  const common=["PR number","PO number","Title","Date","Amount","Division","Sub-division","Unit","Equipment","Status","Vendor","Budget head"];
  const poFields=["PO number","Date","Amount","PR number","Title","Division","Sub-division","Unit","Equipment","Vendor","Vendor code","Status","Material details","Delivery period","Scheduled delivery date","Payment terms","GST terms","Warranty","Budget head"];
  const labels={Title:"Order subject",Date:"PO date",Amount:"PO value (₹)","PR number":"Linked PR number"};
  const keys=["Item","Code","Description","HSN/SAC","Quantity","Unit","Unit price","Per","Value"];
  function items(){
   const sum=E("b"),check=()=>{const cost=draft.reduce((n,r)=>n+num(r.Value),0);sum.textContent="Items · "+money(cost);sum.className=Math.abs(cost-num(controls.Amount.value))>.05?"bad":"good"};
   controls.Amount.oninput=check;
   schedule.replaceChildren(row(E("h3","Material schedule"),sum,btn("+ Material",()=>{draft.push({Item:String(draft.length+1),Per:1});items()})));
   if(draft.length)schedule.append(table([...keys,""],draft.map((r,i)=>{const cells=keys.map(k=>{
    let c=input(r[k]??(k==="Unit price"?r.Rate:k==="Per"?1:""),k==="Description"?"area":"text");
    c.setAttribute("aria-label",k+" "+(i+1));c.oninput=()=>{r[k]=c.value.trim();check()};return c
   });return [...cells,btn("Remove",()=>{draft.splice(i,1);items()})]})));
   check()
  }
  function fieldsForType(){
   const po=type.value==="PO";
   form.replaceChildren(label("Register",type));
   for(const k of po?poFields:[...common,"Estimate number","Necessity of work","Brief description"]){
    if(k==="Division"&&!admin&&!controls[k])controls[k]=opt(recordDivisions,recordDivisions.includes(x.Division)?x.Division:"","Choose division");
    const c=controls[k]??=input(x[k]??"",k==="Date"||k==="Scheduled delivery date"?"date":k==="Amount"?"number":["Title","Material details","Delivery period","Payment terms","GST terms","Warranty","Necessity of work","Brief description"].includes(k)?"area":"text");
    if(k==="Amount")c.step="0.01";
    const l=label((po?labels:{Title:"Name of work",Date:"Document date",Amount:"Amount (₹)"})[k]||k,c);
    if(c.tagName==="TEXTAREA")l.className="wide";form.append(l)
   }
   schedule.hidden=!po;if(po)items()
  }
  type.onchange=fieldsForType;fieldsForType();
  const extracted=E("details");extracted.append(E("summary","Read extracted text"),E("pre",x.extractedPages?.join("\n\n"),"pdf-raw"));
  const destination=opt(uniq([...filingFolders,"Others"]),j.destination||"","File as supporting document…");
  const filing=row(destination,btn("File only",()=>{
   if(!destination.value){error.textContent="Select a destination first.";return}
   j.destination=destination.value;dialog.close();filter="";status(j,"Queued");start(j)
  }));
  modal("Review · "+j.file.name,error,form,schedule,extracted,row(btn("View PDF",()=>viewFile({type:"PDF import",_v:"Preview"},{name:j.file.name},j.file)),btn("Download original",()=>download(j.file.name,j.file)),btn("Check number and save",()=>{
   const copy={...x,type:type.value};
   for(const [k,c] of Object.entries(controls))if(form.contains(c))copy[k]=c.value.trim();
   const invalid=msg=>{error.textContent=msg;dialog.scrollTop=0};
   if(!admin&&!recordDivisions.includes(copy.Division))return invalid("Select a division you can edit.");
   copy.Ref=copy.type==="Estimates"?copy["Estimate number"]:copy[copy.type+" number"];
   if(copy.type==="PR")delete copy["PO number"];
   if(copy.type==="PO"){
    delete copy["Necessity of work"];delete copy["Brief description"];delete copy["Estimate number"];delete copy["Estimated value"];
    if(copy["PR number"]&&!/^\d{6,14}$/.test(copy["PR number"]))return invalid("Check the linked PR number.");
    if(!copy.Date||copy.Amount==="")return invalid("Enter the PO date and printed PO value.");
    copy["PR reference"]=copy["PR number"]||x["PR reference"]||"";
    if(draft.some(r=>[r.Quantity,r["Unit price"]??r.Rate,r.Per??1,r.Value].some(v=>!String(v??"").trim()||!Number.isFinite(Number(String(v).replace(/[₹,\s]/g,""))))))return invalid("Enter valid quantities, unit prices, price units and values.");
    if(new Set(draft.map(r=>norm(r.Item))).size!==draft.length||draft.some(r=>!norm(r.Item)))return invalid("Enter a unique item number for every material.");
    copy.lines=draft.map(r=>({...r,Quantity:num(r.Quantity),Balance:num(r.Quantity),Per:num(r.Per??1),"Unit price":num(r["Unit price"]??r.Rate),Rate:num(r["Unit price"]??r.Rate)/(num(r.Per??1)||1),Value:num(r.Value)}));
    if(copy.lines.some(r=>!r.Description||r.Quantity<=0||r.Per<=0||r.Rate<0||Math.abs(r.Rate*r.Quantity-r.Value)>.05))return invalid("Check each material description, quantity, price per unit and line value.");
    if(copy.lines.length){
     copy["Material total"]=Math.round(sum(copy.lines,"Value")*100)/100;
     if(Math.abs(copy["Material total"]-num(copy.Amount))>.05&&!confirm("Items and PO value differ. Have you verified discounts, taxes and the printed total?"))return;
     procurement.quantities(copy);
     if(!copy["Material details"]||copy["Material details"]===x["Material details"])copy["Material details"]=copy.lines.map(r=>r.Code+" · "+r.Description+" · "+r.Quantity+" "+r.Unit).join("\n")
    }else{delete copy["Material total"];delete copy["Ordered quantity"]}
   }
   if(copy.Amount!=="")copy.Amount=Number(copy.Amount);
   const reason=problem(copy);if(reason)return invalid(reason);
   const kind=copy.type;
   copy[kind==="PR"?"Estimated value":kind==="PO"?"Total order value":"Total estimated amount"]=copy.Amount;
   copy[kind==="PR"?"PR date":kind==="PO"?"PO date":"Estimate date"]=copy.Date;
   j.record=copy;j.confirmed=true;dialog.close();filter="";status(j,"Queued");start(j)
  },"primary")),filing)
 }

 function screen(){
  const picker=input("","file"),folder=input("","file");
  picker.accept=".pdf,.dwg,.dxf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.jpg,.jpeg,.webp,.png,.zip";picker.multiple=folder.multiple=true;
  picker.hidden=folder.hidden=true;folder.setAttribute("webkitdirectory","");
  for(const el of [picker,folder])el.onchange=()=>{add(el.files);el.value=""};
  const choose=btn("Choose files",()=>picker.click(),"primary"),directory=btn("Choose folder",()=>folder.click());
  const drop=box("drop-files",E("div","PDF","pdf-symbol"),E("h2","Drop files or folders here"),E("p","PRs, estimates and POs become register entries. Drawings, invoices and other supporting files go to their matching tabs."),row(choose,directory),picker,folder,E("small","12 MB per file · Includes subfolders and every PDF page"));
  const division=admin?null:divisionPicker();if(division)drop.prepend(division);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add("dragging")};drop.ondragleave=()=>drop.classList.remove("dragging");
  drop.ondrop=async e=>{
   e.preventDefault();drop.classList.remove("dragging");
   if(active||scanningDrop)return;
   scanningDrop=true;search=filter="";page=0;paint();
   try{await readDrop(e.dataTransfer,stage)}catch{notify("Could not read the drop. Try Choose folder.")}
   finally{scanningDrop=false;paint()}
  };
  const inspect=input("","checkbox");inspect.checked=inspectPO;inspect.onchange=()=>inspectPO=inspect.checked;
  const reviewLabel=label("Review every new PO before saving",inspect);reviewLabel.className="po-review-option";drop.append(reviewLabel);
  const help=box("panel route-note",E("div","REGISTER RULES","cap"),E("h2","Only new numbers are saved"),E("p","PRs and POs use the exact printed number. Estimates use their PR or their own estimate number. Existing entries stay unchanged."),E("p","Check unclear files under Review. Each saved record includes the original PDF."),row(...["PR","Estimates","PO","Drawings"].map(k=>btn(k+" ↗",()=>{f={};go(k)}))));
  const totals=row(),summary=E("b"),meter=E("progress"),list=box("pdf-jobs");
  const submit=btn("Read & save new records",()=>start(),"primary"),stop=btn("Pause after current file",()=>{pause=true;paint()}),retry=btn("Retry failed",()=>{filter="";for(let j of jobs)if(j.state==="Failed")status(j,"Queued");start()}),clear=btn("Clear list",()=>{if(jobs.some(j=>["Review","Queued","Failed"].includes(j.state))&&!confirm("Remove unfinished files from this list?"))return;jobs=[];page=0;search=filter="";paint()});
  const term=input(search,"search"),found=E("small");
  term.placeholder="Find file, number, vendor or issue";term.setAttribute("aria-label","Search imports");
  term.oninput=()=>{search=term.value;page=0;paint()};
  let visible=[];
  const exportBtn=btn("Export results",()=>csv(visible.map(report),"Import results "+today()));
  const panel=box("panel file-work",row(summary,submit,stop,retry,clear),meter,totals,box("row pdf-tools",term,found,exportBtn),list);
  content.append(box("file-split",drop,help),panel);
  paint=()=>{
   if(!panel.isConnected)return;
   const done=jobs.filter(j=>!queueState.includes(j.state)).length;
   summary.textContent=scanningDrop?"Reading folders…":jobs.length?done+" of "+jobs.length+" processed":"No files selected";
   if(division)division.querySelector("select").disabled=active||recordDivisions.length===1;
   inspect.disabled=choose.disabled=directory.disabled=clear.disabled=active||scanningDrop;submit.disabled=active||scanningDrop||!jobs.some(j=>j.state==="Queued");
   retry.hidden=active||scanningDrop||!jobs.some(j=>j.state==="Failed");stop.hidden=!active;stop.disabled=pause;
   meter.max=jobs.length||1;meter.value=done;
   totals.replaceChildren();
   for(const k of ["","In progress","Saved","Filed","Already exists","Review","Failed","Skipped"]){
    const n=jobs.filter(j=>!k||(k==="In progress"?queueState.includes(j.state):j.state===k)).length;
    if(k&&!n&&filter!==k)continue;
    totals.append(btn((k||"All")+" · "+n,()=>{filter=k;page=0;paint()},filter===k?"primary":""))
   }
   if(term.value!==search)term.value=search;
   const words=norm(search).split(/\s+/);
   visible=jobs.filter(j=>!filter||(filter==="In progress"?queueState.includes(j.state):j.state===filter));
   if(search)visible=visible.filter(j=>{const s=norm(Object.values(report(j)).join(" "));return words.every(w=>s.includes(w))});
   found.textContent=visible.length+" shown";exportBtn.disabled=!visible.length||active||scanningDrop;
   const now=visible.findIndex(j=>["Saving","Reading","Checking"].includes(j.state));
   if(active&&now>=0)page=Math.floor(now/50);
   page=Math.min(page,Math.max(0,Math.ceil(visible.length/50)-1));
   list.replaceChildren();
   for(const j of visible.slice(page*50,page*50+50)){
    const x=j.record,info=x&&id(x)[1]?id(x).join(" "):"";
    let actions=row();
    if(j.folder)actions.append(btn(j.folder+" ↗",()=>openDestination(j.folder)));
    if(j.id&&find(j.id))actions.append(btn("Open",()=>openRecord(find(j.id))));
    if(!active&&!scanningDrop&&j.state==="Review")actions.append(btn("Review",()=>review(j),"primary"));
    if(!active&&!scanningDrop&&j.state==="Queued")actions.append(btn("Remove",()=>{jobs.splice(jobs.indexOf(j),1);paint()}));
    list.append(box("pdf-item",box("",E("b",j.file.name),E("small",(x?.Title||fileSize(j.file.size))+(x?.type==="PO"&&x.lines?.length?" · "+x.lines.length+" material lines":""))),box("",E("b",info),E("small",[x?.Date?.split("-").reverse().join("."),x?.Amount!=null?money(x.Amount):""].filter(Boolean).join(" · "))),box("",E("b",j.state,j.state==="Saved"?"good":j.state==="Failed"?"bad":""),E("small",j.message)),actions))
   }
   if(visible.length>50)list.append(row(btn("Previous",()=>{page=Math.max(0,page-1);paint()}),E("small","Page "+(page+1)+" of "+Math.ceil(visible.length/50)),btn("Next",()=>{page++;paint()})))
  };
  paint()
 }
 window.addEventListener("beforeunload",e=>{if(active||scanningDrop||jobs.some(j=>["Queued","Failed","Review"].includes(j.state))){e.preventDefault();e.returnValue=""}});
 return {screen,add,isBusy:()=>active||scanningDrop}
})();
