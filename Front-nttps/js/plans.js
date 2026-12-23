"use strict";
const plans=(()=>{
 let owner=false,allowed=[],editDivisions=[],members=null;
 const stages=["Planned","In progress","Completed"];
 const enabled=x=>admin||editDivisions.includes(x.Division);
 const divisions=()=>admin?uniq(["TM&CAM",...values("Division"),...settings("Divisions").map(name)]):allowed;
 const select=(options,value)=>{const c=opt(options,value);c.remove(0);return c};
 function setup(s){
  owner=!!(s.admin&&s.owner);allowed=s.allowed||[];editDivisions=s.noteDivisions||[];members=null;
  const classic=$("header a");if(classic)classic.hidden=!!s.smartOnly;
  if(owner&&location.hash==="#access"){history.replaceState(null,"",location.pathname);view="Access"}
 }
 function linkButton(email){
  const create=btn("Setup link",async()=>{
   if(!owner||create.disabled)return;
   create.disabled=true;
   try{
    const {token,expires}=await post("/member-link",{email});
    if(!create.isConnected||!token)return;
    const url=new URL("/login.html",location.origin);url.hash="setup="+token;
    const field=input(url.href);field.readOnly=true;field.setAttribute("aria-label","Private setup link");
    field.onclick=()=>field.select();
    const copy=btn("Copy private link",async()=>{
     try{await navigator.clipboard.writeText(url.href);copy.textContent="Copied"}catch{field.focus();field.select();notify("Select Copy to share the link privately.")}
    },"primary");
    const cancel=btn("Invalidate link",async()=>{
     try{await post("/member-link",{email,cancel:true});dialog.close();notify("Setup link cancelled")}catch(e){notify(e.message)}
    });
    const panel=modal("Set password · "+email,E("p","Give this link privately to the person you approved. They enter this email, a new password and its confirmation. No email code is needed."),
     E("p","This link works once, until "+new Date(expires).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})+". Creating another link or changing access invalidates it. Anyone with this link and the email can set the member’s Smart Office password.","bad"),
     label("Private link",field),row(copy,cancel));
    dialog.addEventListener("close",()=>{field.value="";if(panel.contains(field))panel.replaceChildren()},{once:true})
   }catch(e){notify(e.message)}finally{create.disabled=false}
  });return create
 }
 function grant(x={}){
  if(!owner)return;
  const mail=input(x.Email||"","email"),division=select(divisions(),x.Division||"TM&CAM"),rights=select(["View only","Edit notes"],x.Notes==="Edit"?"Edit notes":"View only");
  mail.required=true;mail.maxLength=254;mail.readOnly=division.disabled=!!x._id;
  const commit=btn(x._id?"Save access":"Grant access",async()=>{
   const email=norm(mail.value);
   if(!mail.reportValidity()||!email.includes(".")||!division.value)return notify("Enter a valid email and division.");
   const prior=live.find(y=>y.type==="Access"&&norm(y.Email)===email&&y.Division===division.value);
   if(!x._id&&prior?.Status==="Active")return notify("Already active. Use Manage to change permissions.");
   const body={...(prior||x),type:"Access",Email:email,Division:division.value,Status:"Active",Notes:rights.value==="Edit"?"Edit":"View"};
   if(!body._id)body._id="access-"+crypto.randomUUID();
   commit.disabled=true;try{await save([body])}finally{commit.disabled=false}
  },"primary");
  modal(x._id?"Manage division access":"Add user",box("fields",label("Approved email",mail),label("Division",division),label("Permissions",rights)),
   E("p","Members can read all Smart Office records and attachments in the selected division. Edit notes also allows shared plans and checklists. Only you can manage access."),
   E("p","After granting access, choose Setup link beside this member. Their private link lets them set a Smart Office password without an email code. Classic passwords stay unchanged."),
   row(commit,...(x._id&&x.Status==="Active"?[linkButton(x.Email),btn("Revoke division access",()=>{if(confirm("Remove access to "+x.Division+" for "+x.Email+"?"))save([{...x,Status:"Inactive"}])},"bad")]:[])));
 }
 function users(){
  if(!owner)return;
  const search=input("","search"),list=box("member-list"),hint=E("small","Loading account status…");
  search.placeholder="Find a member or division";search.setAttribute("aria-label","Find a member");
  content.append(box("panel member-panel",row(box("push",E("div","OWNER ONLY","cap"),E("h2","User access")),btn("+ Add user",()=>grant(),"primary")),E("p","Grant access, then share the member’s single-use Setup link privately. No email code is needed. Links expire after 30 minutes. Existing Classic accounts stay unchanged."),row(search,hint),list));
  function paint(){
   const entries=live.filter(y=>y.type==="Access").filter(x=>norm([x.Email,x.Division].join(" ")).includes(norm(search.value)));
   list.replaceChildren();
   for(const x of entries){
    const account=members?.find(m=>m.email===x.Email),active=x.Status==="Active";
    list.append(box("member-row",box("",E("b",x.Email),E("small",x.Division+" · "+(x.Notes==="Edit"?"Edit notes":"View only"))),E("span",!active?"Inactive":!members?"Active":account?.setup?"Password set":account?"Classic account":"Awaiting setup","pill "+(active&&account?"done":"")),...(active?[linkButton(x.Email)]:[]),btn(active?"Manage":"Restore access",()=>grant(x))))
   }
   if(!entries.length)list.append(E("p","No matching access grants."))
  }
  search.oninput=paint;paint();
  smart("/members").then(rows=>{if(!list.isConnected)return;members=rows;hint.textContent=live.filter(y=>y.type==="Access"&&y.Status==="Active").length+" active division grants";paint()}).catch(()=>{hint.textContent="Account status unavailable. Refresh to retry."})
 }
 async function storePlan(x){
  if(busy)return;
  busy=true;
  try{await post("/plan",entry(x));dialog.close();await refresh();notify("Plan saved")}
  catch(e){notify(e.message)}finally{busy=false}
 }
 function editor(x={}){
  const creating=!x._id,canEdit=creating?admin||editDivisions.length:enabled(x);
  const fields={},grid=box("fields"),checks=box("checklist"),steps=structuredClone(x.steps||[]);
  const add=(k,c,caption=k)=>{fields[k]=c;c.disabled=!canEdit;const l=label(caption,c);if(k==="Title"||k==="Remarks")l.className="wide";grid.append(l)};
  add("Title",input(x.Title),"Plan title");
  add("Division",select(admin?divisions():editDivisions,x.Division||(admin?"TM&CAM":editDivisions[0])));
  if(!admin&&!creating)fields.Division.disabled=true;
  add("Status",select(stages,x.Status||stages[0]));
  add("Priority",select(["Normal","High","Critical"],x.Priority||"Normal"));
  add("Owner",input(x.Owner??person),"Responsible person");
  add("Due date",input(x["Due date"],"date"));add("PR number",input(x["PR number"]));add("PO number",input(x["PO number"]));
  add("Remarks",input(x.Remarks,"area"),"Notes and next steps");
  function paint(){
   checks.replaceChildren();
   for(const [i,step] of steps.entries()){
    let c=input("","checkbox"),t=input(step.text);c.checked=step.done;t.maxLength=500;
    c.disabled=t.disabled=!canEdit;c.setAttribute("aria-label","Complete step "+(i+1));t.setAttribute("aria-label","Step "+(i+1));
    c.onchange=()=>{step.done=c.checked;if(!c.checked&&fields.Status.value==="Completed")fields.Status.value="In progress"};
    t.oninput=()=>step.text=t.value;
    checks.append(row(c,t,...(canEdit?[btn("Remove",()=>{steps.splice(i,1);paint()})]:[])))
   }
  }
  const buttons=row();
  if(canEdit)buttons.append(btn("Save plan",()=>{
   const y={type:"Notes",_id:x._id||"plan-"+crypto.randomUUID(),_v:x._v||0,Date:x.Date||today(),steps:steps.filter(s=>s.text.trim())};
   for(const [k,c] of Object.entries(fields))y[k]=c.value.trim();
   if(!y.Title||!y.Division)return notify("Enter a title and division.");
   if(y.Status==="Completed"&&y.steps.some(s=>!s.done))return notify("Complete all steps before closing this plan.");
   storePlan(y)
  },"primary"));
  if(!creating&&admin)buttons.append(btn("Create linked action",()=>edit({...child(x,"Actions"),Status:"Pending","Due date":x["Due date"],Remarks:x.Remarks})),btn("History",()=>historyFor(x)),btn("Recycle",()=>{if(confirm("Move this plan to the recycle bin?"))save([{...x,bin:true}])}));
  if(!creating)for(const k of ["PR","PO"]){
   const ref=x[k+" number"],match=ref&&live.find(y=>y.type===k&&norm(y[k+" number"]||y.Ref)===norm(ref));
   if(match)buttons.append(btn("Open "+k,()=>detail(match)))
  }
  modal(creating?"New plan":"Plan · "+x.Title,E("small","Shared with members of the selected division."),grid,row(E("h3","Checklist"),...(canEdit?[btn("+ Step",()=>{if(steps.length>=100)return;steps.push({text:"",done:false});paint();checks.lastChild.querySelector('input[type="text"]').focus()})]:[])),checks,buttons);paint()
 }
 function board(){
  const search=input(deskTerm,"search"),filter=opt(divisions(),f.Division||"","All divisions"),scope=opt(["Overdue","Due today","High priority"],deskFilter,"All plans"),lanes=box("plan-lanes"),counter=E("small");
  search.placeholder="Search notes, PR, PO or person";search.setAttribute("aria-label","Search notes");
  filter.setAttribute("aria-label","Plan division");scope.setAttribute("aria-label","Plan filter");
  const head=box("panel plan-header",row(box("push",E("b","Division planner"),counter),...(admin||editDivisions.length?[btn("+ New plan",()=>editor(),"primary")]:[])),row(search,filter,scope));
  content.append(head,lanes);
  function paint(){
   deskTerm=search.value;deskFilter=scope.value;f.Division=filter.value;
   const notes=live.filter(x=>x.type==="Notes"&&(!filter.value||filter.value===x.Division)&&matches(x,deskTerm)&&(!deskFilter||(deskFilter==="Overdue"?late(x):deskFilter==="Due today"?!done(x)&&due(x)===today():["High","Critical"].includes(x.Priority))));
   counter.textContent=notes.length+" plans · "+notes.filter(late).length+" overdue · "+notes.filter(done).length+" completed";
   lanes.replaceChildren();
   for(const [i,status] of stages.entries()){
    const items=notes.filter(x=>x.Status===status).sort((a,b)=>String(due(a)||"9999").localeCompare(due(b)||"9999"));
    const lane=box("plan-lane",row(E("b",status),E("span",items.length,"pill")));
    for(const x of items){
     const steps=x.steps||[],complete=steps.filter(s=>s.done).length,meter=E("progress");meter.max=steps.length||1;meter.value=steps.length?complete:Number(done(x));
     const card=box("panel plan-card",E("small",[x.Division,x.Priority].join(" · ")),btn(x.Title,()=>editor(x),"po-name"),E("p",x.Remarks),E("small",[x.Owner,due(x),late(x)?"Overdue":""].filter(Boolean).join(" · "),late(x)?"bad":""));
     if(steps.length)card.append(meter,E("small",complete+" / "+steps.length+" steps · "+(steps.find(s=>!s.done)?.text||"Checklist complete")));
     if(enabled(x))card.append(btn(["Start work","Complete","Reopen"][i],()=>{
      if(i===1&&complete!==steps.length)return editor(x);
      storePlan({...x,Status:i===0?"In progress":i===1?"Completed":"In progress"})
     },"plain"));
     lane.append(card)
    }
    if(!items.length)lane.append(E("small","No plans here yet."));
    lanes.append(lane)
   }
  }
  search.oninput=filter.onchange=scope.onchange=paint;paint()
 }
 return {board,users,editor,setup,grant,owner:()=>owner}
})();
