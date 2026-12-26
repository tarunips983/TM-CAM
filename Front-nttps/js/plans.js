"use strict";
const plans=(()=>{
 let owner=false,allowed=[],editDivisions=[],members=null;
 const stages=["Planned","In progress","Completed"];
 const enabled=x=>admin||editDivisions.includes(x.Division);
 const divisions=()=>admin?uniq(["TM&CAM",...values("Division"),...settings("Divisions").map(name)]):allowed;
 const select=(options,value)=>{const c=opt(options,value);c.remove(0);return c};
 function setup(s){
  recordDivisions=uniq(s.recordDivisions||[]);
  owner=!!(s.admin&&s.owner);allowed=s.allowed||[];editDivisions=s.noteDivisions||[];members=null;
  const classic=$("header a");if(classic)classic.hidden=!!s.smartOnly;
  if(owner&&location.hash==="#access"){history.replaceState(null,"",location.pathname);view="Access"}
 }
 function linkButton(email){
  const create=btn("Setup link",async()=>{
   if(!owner||create.disabled||busy)return;
   create.disabled=true;
   try{
    const {token,expires}=await officeActivity.during("Creating setup link…",()=>post("/member-link",{email}),{button:create,write:true});
    if(view!=="Access"||!owner||!token)return;
    const url=new URL("/login.html",location.origin);url.hash="setup="+token;
    const field=input(url.href);field.readOnly=true;field.setAttribute("aria-label","Private setup link");
    field.onclick=()=>field.select();
    const copy=btn("Copy private link",async()=>{
     try{await navigator.clipboard.writeText(url.href);copy.textContent="Copied"}catch{field.focus();field.select();notify("Select Copy to share the link privately.")}
    },"primary");
    const cancel=btn("Invalidate link",async()=>{
     try{await officeActivity.during("Cancelling setup link…",()=>post("/member-link",{email,cancel:true}),{freeze:true,write:true});dialog.close();notify("Setup link cancelled")}catch(e){notify(e.message)}
    });
    const panel=modal("Set password · "+email,E("p","Give this link privately to the person you approved. They enter this email, a new password and its confirmation. No email code is needed."),
     E("p","This link works once, until "+new Date(expires).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})+". Creating another link or changing access invalidates it. Anyone with this link and the email can set the member’s Smart Office password.","bad"),
     label("Private link",field),row(copy,cancel));
    dialog.addEventListener("close",()=>{field.value="";if(panel.contains(field))panel.replaceChildren()},{once:true})
   }catch(e){notify(e.message)}finally{create.disabled=false}
  });return create
 }
 const accessRoles=[
  {id:"View",name:"View only",detail:"Read division records, attachments and shared plans."},
  {id:"Edit",name:"Edit notes",detail:"Edit plans and checklists. Registers and files stay read-only."},
  {id:"Records",name:"Edit records & files",detail:"Add and edit work, PRs, POs and other registers. Upload files, import PDFs and Excel, save drafts and edit notes."}
 ];
 const roleOf=x=>accessRoles.find(r=>r.id===x.Notes)||accessRoles[0];
 const grantRows=()=>live.filter(y=>y.type==="Access");
 const isActive=x=>x.Status==="Active";
 const stamp=v=>v?new Date(v).toLocaleString("en-IN",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Kolkata"}):"";
 let accessFilter="",accessSearch="",accessDivision="",confirmed=null;
 function audit(x){
  const records=box("access-audit",E("small","Loading history…"));
  modal("Access history",E("b",x.Email),E("small",x.Division+" · Times in IST"),records,btn("Manage",()=>grant(x)));
  smart("/history/"+encodeURIComponent(x._id)).then(rows=>{
   if(!records.isConnected)return;
   records.replaceChildren(...rows.map(r=>box("audit-row",E("b","v"+r.version),box("",E("b",r.body.bin?"Removed":isActive(r.body)?roleOf(r.body).name:"Revoked"),E("small",r.actor)),E("small",stamp(r.changed)))))
  }).catch(()=>records.replaceChildren(E("p","Unable to load history. Close and try again.","bad")))
 }
 function grant(x={}){
  if(!owner||!admin)return;
  const editing=!!x._id,active=editing&&isActive(x),mail=input(x.Email||"","email"),division=select(divisions(),x.Division||accessDivision||"TM&CAM");
  mail.required=true;mail.maxLength=254;mail.readOnly=division.disabled=editing;
  mail.placeholder="name@example.com";mail.autocomplete="off";
  const options=E("fieldset",null,"access-options"),message=E("p","","access-error"),actions=box("access-actions");
  message.setAttribute("role","alert");options.append(E("legend","Division permission"));
  const radios=accessRoles.map(r=>{
   const radio=input(r.id,"radio");radio.name="grant-rights";radio.checked=roleOf(x).id===r.id;radio.setAttribute("aria-label",r.name);
   const card=E("label");card.append(radio,box("",E("b",r.name),E("small",r.detail)));options.append(card);return radio
  });
  const selected=()=>radios.find(r=>r.checked)?.value;
  const fail=msg=>{message.textContent=msg};
  function update(){
   commit.disabled=busy||active&&selected()===x.Notes;
   if(active)commit.title=commit.disabled?"Choose a different permission to save a change.":"";
   message.textContent=""
  }
  async function persist(revoke){
   if(busy||!admin||!owner)return;
   const email=norm(mail.value),right=selected();
   if(!mail.reportValidity()||!email.includes(".")||!division.value||!right)return fail("Choose a valid email, division and permission.");
   const previous=grantRows().find(y=>norm(y.Email)===email&&y.Division===division.value);
   if(!editing&&previous){
    fail(isActive(previous)?"This member already has access.":"A revoked grant already exists.");
    message.append(" ",btn(isActive(previous)?"Manage existing grant":"Review and restore",()=>grant(previous),"plain"));return
   }
   if(editing&&(!previous||previous._id!==x._id||previous._v!==x._v))return fail("Access has changed. Refresh before editing.");
   if(revoke&&!confirm("Revoke "+division.value+" access for "+email+"? Other divisions remain unchanged."))return;
   const record={...x,_id:x._id||"access-"+crypto.randomUUID(),type:"Access",Email:email,Division:division.value,Status:revoke?"Inactive":"Active",Notes:revoke?roleOf(x).id:right};
   const submitted=entry(record);
   busy=true;commit.disabled=true;revokeBtn.disabled=true;options.disabled=true;mail.disabled=division.disabled=true;
   message.textContent="Saving and checking permissions…";
   const job=officeActivity.begin(revoke?"Revoking access…":"Saving access…",{write:true,freeze:true,button:revoke?revokeBtn:commit});
   let written=false;
   try{
    await post("",[submitted]);written=true;job.change("Checking permissions…");
    const rows=await smart("/history/"+encodeURIComponent(record._id));
    const latest=rows[0],b=latest?.body;
    if(!b||latest.version!==submitted.version+1||b.type!=="Access"||b.bin||b.Email!==email||b.Division!==record.Division||b.Status!==record.Status||b.Notes!==record.Notes){
     throw Error("The latest permission differs from your selection. Refresh and review the current grant.")
    }
    const saved=unpack(latest);
    all=[saved,...all.filter(y=>y._id!==saved._id)];live=all.filter(y=>!y.bin);
    confirmed={id:saved._id,version:saved._v};
    accessFilter=accessSearch=accessDivision="";
    if(options.isConnected&&dialog.open)dialog.close();
    render();notify((revoke?"Access revoked":roleOf(saved).name+" saved")+" · "+email+" · "+saved.Division)
   }catch(e){
    const msg=written?"Could not confirm the saved permission. Refresh to check before retrying.":e.message;
    if(options.isConnected&&dialog.open)fail(msg);else notify(msg)
   }finally{
    job.end();busy=false;options.disabled=false;mail.disabled=false;division.disabled=editing;
    commit.disabled=written||active&&selected()===x.Notes;revokeBtn.disabled=written
   }
  }
  const commit=btn(!editing?"Grant access":active?"Save access":"Restore access",()=>persist(false),"primary");
  const revokeBtn=btn("Revoke division access",()=>persist(true),"danger-action");
  for(const r of radios)r.onchange=update;
  update();
  if(active)actions.append(revokeBtn);
  actions.append(btn("Cancel",()=>dialog.close()),commit);
  const card=box("access-editor",box("access-ident",label("Approved email",mail),label("Division",division)),options,
   E("small",editing?"Changing a grant invalidates unused setup links. Existing passwords stay unchanged.":"After saving, share a private setup link with the approved member."),
   message,actions);
  modal(!editing?"Add user":active?"Manage access":"Restore division access",card);
  if(!editing)mail.focus()
 }
 function users(){
  if(!owner||!admin)return;
  const grants=grantRows(),search=input(accessSearch,"search"),list=box("access-list"),status=E("small"),summary=box("access-stats"),division=opt(uniq(grants.map(x=>x.Division)).sort(),accessDivision,"All divisions");
  search.placeholder="Search email or division";search.setAttribute("aria-label","Find a member");
  division.setAttribute("aria-label","Filter by division");
  const clear=btn("Reset",()=>{accessSearch=accessFilter=accessDivision=search.value=division.value="";paint()});
  const intro=box("access-intro",box("",E("b","Division access"),E("small","Choose what each member can do in a division. Only you can manage access, settings and the recycle bin.")),btn("+ Add user",()=>grant(),"primary"));
  const panel=box("access-panel",intro,summary,box("access-tools",search,division,clear),status,list);
  content.append(panel);
  let failed=false;
  function paint(){
   const local=grants.filter(x=>(!accessDivision||x.Division===accessDivision)&&norm(x.Email+" "+x.Division).includes(norm(accessSearch)));
   const filters=[["","All grants",()=>true],["Records","Edit records & files",x=>isActive(x)&&roleOf(x).id==="Records"],["Edit","Edit notes",x=>isActive(x)&&roleOf(x).id==="Edit"],["View","View only",x=>isActive(x)&&roleOf(x).id==="View"],["Off","Revoked",x=>!isActive(x)]];
   summary.replaceChildren();
   for(const [id,title,test] of filters){
    const b=btn(title,()=>{accessFilter=id;paint()},accessFilter===id?"chosen":"");
    b.setAttribute("aria-pressed",String(accessFilter===id));b.append(E("b",local.filter(test).length));summary.append(b)
   }
   const entries=local.filter(filters.find(([key])=>key===accessFilter)[2]).sort((a,b)=>Number(isActive(b))-Number(isActive(a))||String(a.Email).localeCompare(String(b.Email)));
   status.textContent=entries.length+" of "+grants.length+" grants · "+(failed?"Account status unavailable. Refresh to retry.":members?"Setup links expire after 30 minutes.":"Checking account status…");
   list.replaceChildren();
   for(const x of entries){
    const account=members?.find(m=>norm(m.email)===norm(x.Email)),active=isActive(x),role=roleOf(x),checked=confirmed?.id===x._id&&confirmed.version===x._v;
    const avatar=E("span",String(x.Email||"?").slice(0,2).toUpperCase(),"access-avatar");
    avatar.setAttribute("aria-hidden","true");
    const identity=box("member-id",avatar,box("",E("b",x.Email),E("small",x.Division)));
    const badge=E("span",active?role.name:"Revoked","access-role "+(active?role.id:"Off"));
    const accountText=!members?failed?"Unavailable":"Checking…":account?.setup?"Password set":account?"Classic account":"Awaiting setup";
    const accountInfo=box("member-account",E("b",accountText),E("small",(checked?"Verified · ":"")+stamp(x._at)));
    const tools=box("access-tools-small",btn("History",()=>audit(x),"plain"),...(active?[linkButton(x.Email)]:[]),btn(active?"Manage":"Restore access",()=>grant(x),"manage-access"));
    list.append(box("member-row"+(checked?" access-verified":""),identity,badge,accountInfo,tools))
   }
   if(!entries.length)list.append(box("access-empty",E("b",grants.length?"No matches":"No division grants yet"),E("small",grants.length?"Reset the filters to see everyone.":"Choose Add user to approve an email.")))
  }
  search.oninput=()=>{accessSearch=search.value;paint()};division.onchange=()=>{accessDivision=division.value;paint()};paint();
  smart("/members").then(rows=>{if(!list.isConnected)return;members=rows;paint()}).catch(()=>{if(list.isConnected){failed=true;members=null;paint()}})
 }

 async function storePlan(x){
  return commitChanges("Saving plan…",()=>post("/plan",entry(x)),"Plan saved")
 }
 function editor(x={}){
  const draftId=x._id||"plan-"+crypto.randomUUID();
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
   const y={type:"Notes",_id:draftId,_v:x._v||0,Date:x.Date||today(),steps:steps.filter(s=>s.text.trim())};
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
  const head=box("panel plan-header",row(box("push",E("b","Division planner"),counter,...(admin?[]:[E("small","","plan-rights")])),...(admin||editDivisions.length?[btn("+ New plan",()=>editor({Division:filter.value||undefined}),"primary new-plan")]:[])),row(search,filter,scope));
  content.append(head,lanes);
  function paint(){
   deskTerm=search.value;deskFilter=scope.value;f.Division=filter.value;
   const canPlan=admin||editDivisions.some(d=>!filter.value||d===filter.value);
   const create=head.querySelector(".new-plan");if(create)create.hidden=!canPlan;
   const hint=head.querySelector(".plan-rights");if(hint)hint.textContent=canPlan?"Edit notes · "+(filter.value||editDivisions.join(", ")):"View only";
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
