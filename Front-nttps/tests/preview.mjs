// Browser integration with synthetic files and a fully mocked API.
// Use the bundled Amazon Linux libraries on minimal build images.
process.env.AWS_EXECUTION_ENV="AWS_Lambda_nodejs20.x";
const {default:chromium}=await import("@sparticuz/chromium");
import {chromium as engine} from "playwright-core";
import {readFile} from "node:fs/promises";
const browser=await engine.launch({args:[...chromium.args,"--disable-gpu"],executablePath:await chromium.executablePath(),headless:true});
try{
 const p=await browser.newPage({serviceWorkers:"block"});
 p.setDefaultTimeout(45000);
 // Rasterize the workspace's own mark at the sizes required for installation.
 const mark=await readFile("dist/workspace-mark.svg","utf8");
 for(const size of [192,512]){
  await p.setViewportSize({width:size,height:size});
  await p.setContent('<style>body{margin:0;background:#103752}svg{width:100%;height:100%}</style>'+mark);
  await p.screenshot({path:"dist/office-"+size+".png"})
 }
 async function waitForState(check){
  const until=Date.now()+35000;
  while(!await p.evaluate(check)){
   if(Date.now()>until)throw Error("State not reached: "+check.toString());
   await new Promise(ok=>setTimeout(ok,75));
  }
 }
 p.on("pageerror",e=>console.error(e.message));
 await p.route("**/*",async r=>{
  const url=new URL(r.request().url());
  if(url.hostname!=="desk.test")return r.abort();
  let path=url.pathname;
  if(path==="/js/config.js")return r.fulfill({contentType:"text/javascript",body:'localStorage.setItem("adminToken","mock");window.tmRequest=async path=>path.startsWith("/smart/attachment/")?new Response(window.example):Response.json(path==="/smart"?{admin:true,rows:[],name:"Test"}:[])'});
  try{await r.fulfill({body:await readFile("dist"+path),contentType:path.endsWith("js")?"text/javascript":path.endsWith("css")?"text/css":path.endsWith("html")?"text/html":"application/octet-stream"})}catch{await r.abort()}
 });
 // Check the actual login UI at phone width. No real account or network request.
 await p.setViewportSize({width:390,height:820});
 await p.goto("https://desk.test/login.html?redirect=https%3A%2F%2Fexample.invalid");
 await p.evaluate(()=>{
  const form=document.querySelector("#auth");
  if(!form||form.method!=="post"||form.querySelector("#submit").disabled||document.documentElement.scrollWidth>innerWidth)throw Error("Phone sign-in layout or initialization failed");
  if(target!=="index.html")throw Error("Invalid return path accepted");
  if(form.elements.code.disabled!==true||form.elements.confirmPassword.disabled!==true)throw Error("Inactive inputs enabled");
  document.querySelector("#register").click();
  if(!document.querySelector("#status").textContent.includes("Setup link")||!form.elements.code.disabled)throw Error("Invitation flow failed");
  document.querySelector("#reset").click();
  if(!form.elements.password.disabled||!form.elements.code.disabled)throw Error("Reset page state failed");
 });
 await p.goto("https://desk.test/login.html#setup="+"x".repeat(43));
 await p.evaluate(async()=>{
  if(location.hash||mode!=="setup"||fields.password.disabled||fields.confirmPassword.disabled||!fields.code.disabled||!get("codeLabel").hidden||!get("resend").hidden)throw Error("Unexpected setup fields");
  let saved=false;
  window.fetch=async(url,options)=>{
   const payload=JSON.parse(options.body);
   if(!url.endsWith("/member-setup")||"otp" in payload||payload.token!=="x".repeat(43)||payload.confirmPassword!==payload.newPassword)throw Error("Wrong setup endpoint");
   saved=true;return Response.json({message:"Test saved"})
  };
  fields.email.value="person@example.invalid";fields.password.value=crypto.randomUUID()+"aZ!7";
  await submit();if(saved)throw Error("Mismatch accepted");
  fields.confirmPassword.value=fields.password.value;await submit();
  if(!saved||mode!=="login"||setupToken||fields.password.value||fields.confirmPassword.value)throw Error("Account setup failed")
 });
 console.log("Private setup passed on phone, no verification code or email request.");
 const reports=await readFile("dist/reports.html","utf8");
 if(/fake-username|fake-password|passwordInput|type=["']password|verifyPassword\(/i.test(reports))throw Error("Unexpected credential fields in reports");
 await p.setViewportSize({width:1280,height:820});
 console.log("Verified phone sign-in, invitation, reset, return paths and removal of legacy credential inputs.");

 const cases=[
  ["PR 7777777777.pdf",["PURCHASE REQUISITION FOR SERVICE","PR No. : 0000000801","PR Date : 01.04.2026","Estimated Value : 349.00","Name of the Work Maintenance"]],
  ["Again.pdf",["PURCHASE REQUISITION FOR SERVICE","PR No. : 0000000801","PR Date : 01.04.2026","Estimated Value : 349.00","Name of the Work Maintenance"]],
  ["PO.pdf",["PURCHASE ORDER","PO No. : 4500000002","PO Date : 12.04.2026","PR No. : 0000000801","Vendor : Supplier","Subject : Supply of parts","Total Order Value : 1,200.00"]],
  ["Estimate.pdf",["DETAILED ESTIMATE","Estimate No. : SD-IV/0003","Estimate Date : 12.04.2026","Estimated Value : 1,111.00","Name of the Work : Pump maintenance"]],
  ["Parts.pdf",["To : M/s Sample Supply","PO No: 4500000198 / PROC / V04 / 2025 - 26 DT. 21.02.2026","Sub : Stage V - TM - Supply of test seals for Main Turbine of 800MW - Detailed Purchase Order - Issued - Reg.","Ref : Offer dt. 18.04.2025","Gross PO Amount : INR 150.00","Annexure - I","S.No. Material Code / Description HSN / UOM Qty Unit Price Per Total Value","1 100000012 8481 NO 3 50.00 INR 1 150.00","ACTUATOR LIP SEAL","Total Amount : Rs. 150.00","ChiefEngineer/O&M"]],
  ["Sheet.pdf",["DRAWING NO: A-500 REV 2","PO No: 4500000198","Scale 1:1"]],
  ["MissingDate.pdf",["PURCHASE ORDER","PO No. : 4500000199","Subject : Supply of test rings","Gross PO Amount : INR 300.00"]],
  ["Unknown.pdf",["No readable labels"]],
  ["Renamed.pdf",["PURCHASE REQUISITION FOR MATERIAL","PR No. : 0000000999","PR Date : 02.04.2026","Estimated Value : 50.00","Name of the Work : Existing work"]]
 ],batch=[];
 for(const [name,lines] of cases){
  await p.setContent(lines.map(l=>"<p>"+l+"</p>").join(""));
  batch.push({name,mimeType:"application/pdf",buffer:await p.pdf()})
 }

 await p.setViewportSize({width:390,height:844});
 async function checkDismiss(toggle){
  await p.click(toggle);
  await waitForState(()=>document.body.classList.contains("drawer-open"));
  await p.mouse.click(378,205);
  await waitForState(()=>!document.body.classList.contains("drawer-open")&&!document.querySelector("main").inert);
  if(await p.getAttribute(toggle,"aria-expanded")!=="false")throw Error("Drawer state did not reset")
 }
 await p.goto("https://desk.test/index.html?classic");
 await checkDismiss("#menuToggle");
 await p.goto("https://desk.test/smart.html");
 await waitForState(()=>typeof admin!=="undefined"&&admin);
 await checkDismiss("#menu");
 await p.evaluate(async()=>{
  const data=new File(["%PDF-1.7 sample"],"Manual.pdf",{type:"application/pdf"});
  const ticket=await officeTransfer.store([data]);
  sessionStorage.setItem("tmcam.share","inbox-"+ticket);
  await phoneShare.receive();
  if(!dialog.open||dialog.querySelector(".share-item b")?.textContent!=="Manual.pdf"||queue.length)throw Error("Share not held for review");
  if((await officeTransfer.take(ticket,true)).length)throw Error("Share received twice");
  dialog.close();
  const blocked=await officeTransfer.store([data]);
  if((await officeTransfer.take(blocked,false)).length||(await officeTransfer.take(blocked,true)).length)throw Error("Restricted file retained");
  sessionStorage.setItem("tmcam.share","paste");
  await phoneShare.receive();
  const paste=new Event("paste",{cancelable:true});
  Object.defineProperty(paste,"clipboardData",{value:{getData:()=>btoa("%PDF-1.7 sample")}});
  dialog.querySelector("textarea").dispatchEvent(paste);
  if(!dialog.querySelector(".share-item b")?.textContent.endsWith(".pdf")||queue.length)throw Error("iPhone PDF handoff failed");
  dialog.close()
 });
 console.log("Phone handoff, single use, restricted account and shortcut PDF passed.");
 await p.evaluate(()=>{
  all=live=Array.from({length:120},(_,i)=>({_id:String(i),type:"PR",Title:"Materials for condensate extraction pumps and valves at Unit 8",Date:"2026-12-26","PR number":String(1000000000+i),Status:"Pending"}));
  go("Overview");
  if(document.querySelectorAll(".metric-group").length!==2)throw Error("Missing dashboard controls")
 });
 await p.click('.phone-dock [data-page="PR"]');
 await p.evaluate(()=>{document.querySelector(".viewport").scrollTop=144*65});
 await waitForState(()=>deskPosition===65);
 await p.evaluate(()=>{
  const rows=document.querySelectorAll(".card-view .data-row");
  if(Math.abs(rows[1].offsetTop-rows[0].offsetTop-144)>1)throw Error("Mobile virtual rows misaligned");
  for(const el of document.querySelectorAll('input[type="search"]'))if(parseFloat(getComputedStyle(el).fontSize)<16)throw Error("Phone input too small");
 });
 await p.fill(".desk-top input","1000000003");
 await waitForState(()=>deskRows.length===1);
 await p.evaluate(()=>{if(!document.activeElement.matches(".desk-top input"))throw Error("Typing lost focus")});
 await p.keyboard.press("Enter");
 await p.click(".phone-tools");
 await p.selectOption(".phone-sheet select[aria-label='Register view']","Table");
 await waitForState(()=>mode==="Table"&&!document.querySelector(".phone-sheet[open]"));
 await p.fill("#search","pumps");
 await p.keyboard.press("Enter");
 await p.setViewportSize({width:320,height:640});
 await p.evaluate(()=>{
  if(document.activeElement.id==="search"||document.documentElement.scrollWidth>innerWidth||deskRows.length!==120)throw Error("Narrow screen search failed")
 });
 await p.setViewportSize({width:1280,height:820});
 await p.evaluate(()=>{mode="Table";f={};all=live=[];go("Overview")});
 console.log("Phone drawer dismissal, search focus, card alignment, navigation and view switch passed.");
 // Slow writes, failed saves and stale refreshes use synthetic responses only.
 await p.setViewportSize({width:390,height:844});
 await p.evaluate(()=>{
  window.priorApi=window.tmRequest;
  window.submissions=[];
  window.tmRequest=async (path,options)=>{
   if(path==="/smart"&&options?.method==="POST"){
    submissions.push(JSON.parse(options.body)[0]);
    return new Promise((resolve,reject)=>{
     window.finishSave=()=>resolve(Response.json({batch:"ok"}));
     window.failSave=()=>reject(Error("Review the reference."))
    })
   }
   if(path==="/smart")throw TypeError("Network failure");
   return priorApi(path,options)
  };
  edit({type:"Master work"})
 });
 const titleInput=p.locator("dialog[open] form input[required]").first();
 await titleInput.fill("Test recovery");
 await p.keyboard.press("Control+s");
 await waitForState(()=>window.submissions.length===1);
 await p.keyboard.press("Escape");
 await p.evaluate(()=>{
  if(!dialog.open||!dialog.matches('[aria-busy="true"]')||!dialog.querySelector(".work-spinner")||!article.inert)throw Error("No save progress or lock");
  article.querySelector("form").requestSubmit();
  if(submissions.length!==1)throw Error("Duplicate save");
  failSave()
 });
 await waitForState(()=>!busy&&!article.inert);
 if(await titleInput.inputValue()!=="Test recovery"||!await p.getByText("Review the reference.",{exact:true}).isVisible())throw Error("Failed save discarded edits");
 await p.locator("dialog[open] form button[type=submit]").click();
 await waitForState(()=>submissions.length===2);
 await p.evaluate(()=>finishSave());
 await waitForState(()=>!busy&&!loading&&!dialog.open);
 await p.evaluate(()=>{
  if(submissions[0].id!==submissions[1].id)throw Error("Retry changed record ID");
  if(!document.querySelector(".work-status.is-saved")||!document.querySelector("#notice .retry-sync"))throw Error("Missing separate confirmation and refresh warning");
  window.tmRequest=priorApi
 });
 await p.click(".retry-sync");
 await waitForState(()=>!loading);
 await p.evaluate(async()=>{
  if(submissions.length!==2||document.querySelector("#notice").textContent)throw Error("Refresh retried a write or kept stale warning");
  let release;
  window.tmRequest=()=>new Promise(ok=>{release=ok});
  const earlier=refresh();
  window.tmRequest=priorApi;
  await refresh();
  release(Response.json({rows:[],name:"Stale",admin:false}));
  await earlier;
  if(!admin||person==="Stale")throw Error("Old refresh replaced current results")
 });
 await p.setViewportSize({width:1280,height:820});
 console.log("Verified save feedback, duplicate prevention, retained edits, refresh-only retry and response order.");
 await p.evaluate(()=>{
  const fallback=window.tmRequest;
  window.received=[];
  window.tmRequest=async (url,opts)=>{
   if(url==="/smart/intake"){
    if(opts.body.get("destination")!=="Drawings")throw Error("Wrong drawing destination");
    return Response.json({result:"Filed",folder:"Drawings",id:"test-sheet"})
   }
   if(url!=="/smart/pdf-register")return fallback(url,opts);
   const data=JSON.parse(opts.body.get("record"));
   if(!opts.body.get("file").size)throw Error("Missing PDF");
   window.received.push(data);
   return Response.json({result:"Saved",id:"import-"+window.received.length})
  };
  all=live=[{type:"PR","PR number":"0000000999",Title:"mentions 0000000801 in title",_id:"prior"}];go("PDF import")
 });
 await p.locator(".drop-files input[type=file]").first().setInputFiles(batch);
 await p.getByText("Read & save new records",{exact:true}).click();
 await waitForState(()=>document.querySelector(".file-work").innerText.includes("9 of 9 processed"));
 await p.evaluate(()=>{
  const counts=document.querySelector(".file-work").innerText;
  const order=received[3];
  if(order?.Date!=="2026-02-21"||order?.lines[0]?.Quantity!==3||order?.lines[0]?.Rate!==50||order?.lines[0]?.Description!=="ACTUATOR LIP SEAL"||order?.Amount!==150||order?.Division!=="TM&CAM"||"Necessity of work" in order||"Brief description" in order)throw Error("Invalid PO "+JSON.stringify(order));
  if(received.length!==4||received[0].Ref!=="0000000801"||received[1].Ref!=="4500000002"||received[2].Ref!=="SD-IV/0003"||!counts.includes("Already exists · 2")||!counts.includes("Review · 2")||!counts.includes("Filed · 1"))throw Error(counts);
 });
 await p.locator(".pdf-item").filter({hasText:"MissingDate.pdf"}).getByRole("button",{name:"Review",exact:true}).click();
 const review=await p.locator("dialog[open] article").innerText();
 if(!review.includes("PO date")||!review.includes("PO value")||!review.includes("Material details")||/Necessity of work|Brief description/.test(review))throw Error("PO form fields incorrect");
 await p.evaluate(()=>Object.defineProperty(navigator,"pdfViewerEnabled",{configurable:true,value:true}));
 await p.getByRole("button",{name:"View PDF",exact:true}).click();
 await p.locator(".native-pdf iframe").waitFor();
 if(!((await p.locator(".native-pdf iframe").getAttribute("src"))||"").startsWith("blob:"))throw Error("PDF not opened locally");
 await p.getByText("Use alternate viewer",{exact:true}).click();
 await p.locator(".file-viewer[open] canvas").waitFor();
 await p.locator(".file-viewer[open]").getByText("Close",{exact:true}).click();
 await p.evaluate(()=>dialog.close());
 console.log("Mixed PDF import verified: 4 saves, 2 duplicates, 2 reviews and 1 drawing. PO date, fields and items passed.");

 await p.getByLabel("Search imports").fill("0198");
 if(await p.locator(".pdf-item").count()!==1)throw Error("Import search should match one PO");
 await p.evaluate(async()=>{
  const result=[];
  const dir=(name,...items)=>({name,isDirectory:true,createReader(){return {readEntries(cb){cb(items.splice(0,1))}}}});
  const leaf=name=>({name,isFile:true,file(cb){cb(new File(["example"],name))}});
  const tree=dir("Source",dir("Pumps",leaf("Drawing.pdf"),leaf("~$temp.xlsx")),leaf("A.docx"));
  await readDrop({items:[{kind:"file",webkitGetAsEntry:()=>tree}]},item=>result.push(item));
  if(result.length!==3||result[0].folder!=="Source/Pumps"||result[1].state!=="Skipped"||result[2].folder!=="Source")throw Error("Nested folder import failed");
  window.baseRequest=window.tmRequest;
  const order={...received[3],Source:"PDF import",_v:1,_id:"PO-4500000198","Delivery period":"Within 20 weeks from the date of Purchase Order.",Vendor:"Test vendor",files:[{name:"Order.pdf",key:"A"}]};
  all=live=[order,{...order,Ref:"4500000190","PO number":"4500000190",_id:"prior",Date:"2025-01-01",Status:"Completed",lines:[{...order.lines[0],Rate:40}]}];
  go("Material rates");
  if(!document.querySelector(".po-list").innerText.includes("+25.00%"))throw Error("Price history comparison failed");
  window.tmRequest=async(path,opts)=>{
   if(path==="/smart"&&opts?.method==="POST"){window.deliverySave=JSON.parse(opts.body)[0];return Response.json({})}
   return baseRequest(path,opts)
  }
 });
 await p.locator(".po-list").getByText("History",{exact:true}).first().click();
 if(await p.locator("dialog[open] tbody tr").count()!==2)throw Error("Missing price history");
 await p.evaluate(()=>dialog.close());
 await p.locator(".po-desk").getByText("Print / PDF").click();
 await p.locator(".print-dialog[open] iframe").contentFrame().locator("tbody tr").first().waitFor();
 await p.getByText("Close preview",{exact:true}).click();
 await p.setViewportSize({width:390,height:820});
 await p.evaluate(()=>{
  go("Deliveries");
  if(document.documentElement.scrollWidth>innerWidth)throw Error("Delivery screen overflows on mobile");
  f.Vendor="Test vendor";deskFilter="No date";deskTerm="0198";draw();
  window.prompt=()=>"Test view";saved()
 });
 await p.getByText("Save this view on this device",{exact:true}).click();
 await p.evaluate(()=>{dialog.close();go("PR");saved()});
 await p.getByText("Test view",{exact:true}).click();
 await p.evaluate(()=>{
  if(f.Vendor!=="Test vendor"||deskFilter!=="No date"||deskTerm!=="0198"||document.querySelectorAll(".po-row").length!==1)throw Error("Saved PO filters lost")
 });
 await p.locator(".po-list").getByText("Reminder",{exact:true}).click();
 if(!(await p.locator(".writer[open] .letter-body").innerText()).includes("ACTUATOR LIP SEAL"))throw Error("Missing material in reminder");
 await p.evaluate(()=>document.querySelector(".writer").close());
 await p.locator(".po-list").getByText("Update",{exact:true}).click();
 await p.getByText(/Use suggested date/).click();
 await p.getByLabel("Received 1",{exact:true}).fill("4");
 await p.getByText("Save delivery",{exact:true}).click();
 await p.getByText("Item 1 · Enter a received quantity between 0 and 3 NO.",{exact:true}).waitFor();
 if(await p.evaluate(()=>!!window.deliverySave))throw Error("Excess receipt was submitted");
 await p.getByLabel("Received 1",{exact:true}).fill("2");
 await p.getByText("Save delivery",{exact:true}).click();
 await waitForState(()=>window.deliverySave&&!busy);
 await p.evaluate(()=>{
  const v=deliverySave.body;
  if(!v["Scheduled delivery date"]||v["Balance quantity"]!==1||v.lines[0].Balance!==1||v.Amount!==150||v.files[0].key!=="A")throw Error("Delivery update invalid");
  window.tmRequest=baseRequest;f={};admin=false;all=live=[v];go("Deliveries");
  if(document.querySelector(".po-list").innerText.includes("Update"))throw Error("Read-only user can edit a receipt");
  admin=true;go("Overview")
 });
 await p.setViewportSize({width:1280,height:820});
 console.log("Nested import, search, rate history, print, saved filters, reminder, phone receipts and read-only view verified.");

 await p.evaluate(()=>{
  const original=window.tmRequest;
  window.testRows=[];
  window.tmRequest=async(path,opts)=>{
   if(path==="/smart/members")return Response.json([]);
   if(path.startsWith("/smart/history/"))return Response.json(testRows.filter(x=>x.id===decodeURIComponent(path.split("/").pop())));
   if(path==="/smart/intake"&&window.mockViewer){
    window.testUpload=opts.body.get("division");
    return Response.json({id:"testfile",result:"Filed",folder:"Drawings"})
   }
   if(path==="/smart"&&window.mockViewer&&!opts?.method){
    const g=testRows.find(r=>r.body.type==="Access")?.body;
    return Response.json({admin:false,owner:false,smartOnly:true,name:"Staff",allowed:["TM&CAM","Other"],recordDivisions:g?.Status==="Active"&&g.Notes==="Records"?["TM&CAM"]:[],noteDivisions:g?.Status==="Active"&&["Edit","Records"].includes(g.Notes)?["TM&CAM"]:[],rows:testRows.filter(r=>r.body.type!=="Access")})
   }
   if(path==="/smart/member-link")return Response.json({token:"x".repeat(43),expires:new Date(Date.now()+1800000).toISOString()});
   if(opts?.method==="POST"){
    const obj=JSON.parse(opts.body),e=Array.isArray(obj)?obj[0]:obj;
    testRows=testRows.filter(r=>r.id!==e.id);testRows.push({...e,version:e.version+1});
    return Response.json({})
   }
   if(path==="/smart")return Response.json({name:"Test",admin:true,owner:true,rows:testRows});
   return original(path,opts)
  };
  plans.setup({owner:true,admin:true});go("Access")
 });
 await p.getByText("+ Add user",{exact:true}).click();
 await p.getByLabel("Approved email").fill("test@example.invalid");
 await p.getByText("Grant access",{exact:true}).click();
 await waitForState(()=>!busy&&window.testRows[0]?.body.Status==="Active");
 await p.locator(".member-row").getByText("View only",{exact:true}).waitFor();
 await p.getByText("Manage",{exact:true}).click();
 await p.getByRole("radio",{name:"Edit notes",exact:true}).check();
 await p.getByText("Save access",{exact:true}).click();
 await waitForState(()=>!busy&&window.testRows[0]?.body.Notes==="Edit");
 await p.evaluate(async()=>{await refresh();if(!document.querySelector(".member-row .access-role.Edit"))throw Error("Edit notes missing after reload")});
 await p.getByText("Manage",{exact:true}).click();
 if(!(await p.getByRole("radio",{name:"Edit notes",exact:true}).isChecked())||!(await p.getByText("Save access",{exact:true}).isDisabled()))throw Error("Wrong permission after reopening");
 await p.getByRole("radio",{name:"View only",exact:true}).check();
 await p.getByText("Save access",{exact:true}).click();
 await waitForState(()=>!busy&&testRows[0].body.Notes==="View");
 await p.setViewportSize({width:390,height:820});
 await p.evaluate(()=>{if(document.documentElement.scrollWidth>innerWidth)throw Error("Member list overflow")});
 await p.getByText("Manage",{exact:true}).click();
 await p.getByRole("radio",{name:"Edit notes",exact:true}).check();
 await p.getByText("Save access",{exact:true}).click();
 await waitForState(()=>!busy&&testRows[0].body.Notes==="Edit");
 await p.evaluate(async()=>{window.mockViewer=true;view="Notes";await refresh()});
 await p.getByText("+ New plan",{exact:true}).click();
 await p.getByLabel("Plan title",{exact:true}).fill("Staff plan");
 await p.getByText("Save plan",{exact:true}).click();
 await waitForState(()=>!busy&&testRows.some(r=>r.body.Title==="Staff plan"));
 await p.evaluate(async()=>{
  if(document.querySelector('nav [data-tab="Access"],nav [data-tab="Add files"]'))throw Error("Notes editor has extra rights");
  window.testRows=testRows.filter(r=>r.body.type==="Access");
  window.mockViewer=false;view="Access";await refresh()
 });
 await p.setViewportSize({width:1280,height:820});
 console.log("Edit notes persisted through refresh. Verified downgrade, phone access and staff plan save.");
 await p.getByText("Manage",{exact:true}).click();
 await p.getByRole("radio",{name:"Edit records & files",exact:true}).check();
 await p.getByText("Save access",{exact:true}).click();
 await waitForState(()=>!busy&&testRows[0].body.Notes==="Records");
 await p.evaluate(async()=>{
  window.mockViewer=true;view="Master work";await refresh();
  for(const tab of ["PDF import","Add files","Excel import"])if(!document.querySelector('nav [data-tab="'+tab+'"]'))throw Error("Missing "+tab);
  if(admin||document.querySelector('nav [data-tab="Settings"],nav [data-tab="Access"],nav [data-tab="Recycle bin"]'))throw Error("Editor has owner rights")
 });
 await p.getByText("+ New work",{exact:true}).click();
 await p.locator("dialog[open] form input[required]").first().fill("Test pump work");
 await p.getByText("Save record",{exact:true}).click();
 await waitForState(()=>!busy&&testRows.some(r=>r.body.Title==="Test pump work"&&r.body.Division==="TM&CAM"));
 await p.locator('nav [data-tab="PR"]').click();
 await p.getByText("+ New PR",{exact:true}).click();
 await p.locator("dialog[open] form input[required]").first().fill("Pump requisition");
 await p.locator("dialog[open] form label").filter({hasText:/^PR number/}).first().locator("input").fill("1001234567");
 await p.getByText("Save record",{exact:true}).click();
 await waitForState(()=>!busy&&testRows.some(r=>r.id==="PR-1001234567"&&r.body.Division==="TM&CAM"));
 await p.evaluate(()=>detail(find("PR-1001234567")));
 await p.locator("dialog[open]").getByText("Edit",{exact:true}).click();
 await p.locator("dialog[open] form input[required]").first().fill("Revised pump requisition");
 await p.getByText("Save record",{exact:true}).click();
 await waitForState(()=>!busy&&testRows.some(r=>r.version===2&&r.body.Title==="Revised pump requisition"));
 await p.locator('nav [data-tab="Add files"]').click();
 await p.locator('input[aria-label="File picker"]').setInputFiles({name:"drawing.dwg",mimeType:"application/octet-stream",buffer:Buffer.from("sample")});
 await p.getByText("Upload & sort",{exact:true}).click();
 await waitForState(()=>!running&&window.testUpload==="TM&CAM");
 await p.evaluate(async()=>{
  f={Division:"Other"};go("PR");
  if(document.querySelector("#heading").textContent.includes("New PR")||canEditRecord({Division:"Other",type:"PR"}))throw Error("Read-only division");
  f={};window.mockViewer=false;testRows=testRows.filter(r=>r.body.type==="Access");view="Access";await refresh()
 });
 await p.getByText("Manage",{exact:true}).click();
 await p.getByRole("radio",{name:"Edit notes",exact:true}).check();
 await p.getByText("Save access",{exact:true}).click();
 await waitForState(()=>!busy&&testRows[0].body.Notes==="Edit");
 console.log("Division editor created work, added and edited PR, uploaded a file and respected view-only scope.");
 await p.locator(".member-row").getByText("Setup link",{exact:true}).click();
 const privateURL=await p.locator("dialog[open] input[readonly]").inputValue();
 if(privateURL!=="https://desk.test/login.html#setup="+"x".repeat(43))throw Error("Invalid member setup URL");
 await p.locator("dialog[open]").getByText("Close",{exact:true}).click();
 await p.getByText("Manage",{exact:true}).click();
 await p.evaluate(()=>window.confirm=()=>true);
 await p.getByText("Revoke division access",{exact:true}).click();
 await waitForState(()=>!busy&&window.testRows[0]?.body.Status==="Inactive");
 await p.getByText("Restore access",{exact:true}).click();
 if(!(await p.getByRole("radio",{name:"Edit notes",exact:true}).isChecked()))throw Error("Restore lost permission");
 await p.locator(".access-actions").getByText("Restore access",{exact:true}).click();
 await waitForState(()=>!busy&&testRows[0].body.Notes==="Edit"&&testRows[0].body.Status==="Active");
 await p.evaluate(()=>go("Notes"));
 await p.getByText("+ New plan",{exact:true}).click();
 await p.getByLabel("Plan title",{exact:true}).fill("Test plan");
 await p.getByText("+ Step",{exact:true}).click();
 await p.getByLabel("Step 1",{exact:true}).fill("Review delivery");
 await p.getByText("Save plan",{exact:true}).click();
 await waitForState(()=>!busy&&window.testRows.some(r=>r.body.Status==="Planned"));
 await p.getByText("Start work",{exact:true}).click();
 await waitForState(()=>!busy&&window.testRows.some(r=>r.body.Status==="In progress"));
 await p.getByText("Complete",{exact:true}).click();
 await p.getByLabel("Complete step 1",{exact:true}).check();
 await p.locator("dialog[open] select").nth(1).selectOption("Completed");
 await p.getByText("Save plan",{exact:true}).click();
 await waitForState(()=>!busy&&window.testRows.some(r=>r.body.Status==="Completed"));
 await p.evaluate(()=>{
  admin=false;plans.setup({admin:false,allowed:["TM&CAM"],smartOnly:true});view="Notes";render();
  if(document.querySelector("nav [data-tab=Access]")||document.querySelector(".plan-header button")||!document.querySelector("header a").hidden)throw Error("Viewer permissions incorrect");
  window.tmRequest=baseRequest;admin=true;plans.setup({admin:true,owner:true});f={}
 });
 console.log("Owner grants, revocation, note creation, execution, completion and viewer restrictions passed.");
 await p.evaluate(async()=>{
  window.example=letterPackage("<w:p><w:r><w:t>Testing</w:t></w:r></w:p>",false,20);
  window.startFile=async ext=>{
   const file={key:"test",name:"test."+ext};
   live=all=[{_id:"test",_v:1,type:"Documents",Category:"File",Folder:"Drawings/Test",Title:file.name,files:[file]}];
   go("Drawings");if(deskRows.length!==1)throw Error("Missing file");
   await viewFile(all[0],file);
   console.log(document.querySelector(".file-viewer[open]>small").textContent)
  };
  await startFile("docx");
  if(!document.querySelector(".file-stage iframe")?.contentDocument?.body.innerText.includes("Testing"))throw Error(document.querySelector(".file-viewer>small").textContent);
  window.confirm=()=>true;
  window.tmRequest=async (path,opts)=>{
   if(path.startsWith("/smart/attachment/"))return new Response(window.example);
   if(path==="/smart/attachment"){window.output=opts.body.get("file");return Response.json({key:"updated",size:output.size})}
   if(opts?.method==="POST"){window.version=JSON.parse(opts.body)[0];return Response.json({})}
   return Response.json(path==="/smart"?{admin:true,rows:[],name:"Test"}:[])
  }
 });
 await p.getByLabel("Find in document").fill("testing");
 if(!(await p.locator(".file-bar").innerText()).includes("1 / 1"))throw Error("Word search failed");
 await p.getByText("Edit in Letter studio",{exact:true}).click();
 await p.locator(".letter-body").fill("Edited");
 await p.getByText("Save version",{exact:true}).click();
 await waitForState(()=>window.version?.body.files[1].archived);
 await p.evaluate(async()=>{
  if(!(await (await JSZip.loadAsync(output)).file("word/document.xml").async("string")).includes("Edited"))throw Error("Word save failed");
  document.querySelector(".writer").close();window.version=null;
  await reader("sheet");
  const b=XLSX.utils.book_new();XLSX.utils.book_append_sheet(b,XLSX.utils.aoa_to_sheet([[1,2]]),"Sheet1");
  window.example=XLSX.write(b,{type:"array",bookType:"xlsx"});
  await startFile("xlsx")
  if(document.querySelector(".chosen-cell")?.textContent!=="1")throw Error("Workbook input failed")
 });
 await p.getByText("Edit workbook",{exact:true}).click();
 await p.locator("[data-cell=B1]").dblclick();
 await p.getByLabel("Edit B1",{exact:true}).fill("29");
 await p.getByLabel("Edit B1",{exact:true}).press("Enter");
 await p.getByText("↶ Undo",{exact:true}).click();
 if(await p.locator("[data-cell=B1]").innerText()!=="2")throw Error("Undo failed");
 await p.getByText("↷ Redo",{exact:true}).click();
 if(await p.locator("[data-cell=B1]").innerText()!=="29")throw Error("Redo failed");
 await p.getByText("↶ Undo",{exact:true}).click();
 await p.getByLabel("Find in workbook").fill("1");
 await p.getByLabel("Find in workbook").press("Enter");
 if(await p.getByLabel("Cell address",{exact:true}).inputValue()!=="A1")throw Error("Find failed");
 await p.locator(".formula-line input").last().fill("27");
 await p.locator(".formula-line input").last().press("Enter");
 await p.locator(".formula-line input").last().fill("00127");
 await p.locator(".file-viewer[open]").getByText("Save version",{exact:true}).click();
 await waitForState(()=>window.version?.body.files[1].archived);
 await p.evaluate(data=>{window.example=Uint8Array.from(atob(data),c=>c.charCodeAt(0))},"JVBERi0xLjcKJcK1wrYKCjEgMCBvYmoKPDwvVHlwZS9DYXRhbG9nL1BhZ2VzIDIgMCBSPj4KZW5kb2JqCgoyIDAgb2JqCjw8L1R5cGUvUGFnZXMvQ291bnQgMS9LaWRzWzQgMCBSXT4+CmVuZG9iagoKMyAwIG9iago8PD4+CmVuZG9iagoKNCAwIG9iago8PC9UeXBlL1BhZ2UvTWVkaWFCb3hbMCAwIDU5NSA4NDJdL1JvdGF0ZSAwL1Jlc291cmNlcyAzIDAgUi9QYXJlbnQgMiAwIFIvQ29udGVudHNbNSAwIFJdPj4KZW5kb2JqCgo1IDAgb2JqCjw8L0xlbmd0aCAzOT4+CnN0cmVhbQoKcQoxMDAgNjkyIDUwIDUwIHJlCmgKMCBHIDAgMSAwIHJnIEIKUQoKZW5kc3RyZWFtCmVuZG9iagoKeHJlZgowIDYKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDE2IDAwMDAwIG4gCjAwMDAwMDAwNjIgMDAwMDAgbiAKMDAwMDAwMDExNCAwMDAwMCBuIAowMDAwMDAwMTM1IDAwMDAwIG4gCjAwMDAwMDAyNDIgMDAwMDAgbiAKCnRyYWlsZXIKPDwvU2l6ZSA2L1Jvb3QgMSAwIFIvSURbPEMzOEVDMkEwNkE3MTMwQzM5MkMzODlDMjhFMUFDMjk0PjxFMzYxMjhGNUIyOTk4OTVEOUE1REJBQjRDMzA5RUJGRT5dPj4Kc3RhcnR4cmVmCjMzMAolJUVPRgo=");
 await p.setViewportSize({width:390,height:820});
 await p.evaluate(async()=>{
  const cell=XLSX.read(await output.arrayBuffer(),{type:"array"}).Sheets.Sheet1.A1; if(cell.v!==27)throw Error("Cell save failed "+JSON.stringify(cell)+" "+output.name);
  const ref=XLSX.read(await output.arrayBuffer(),{type:"array"}).Sheets.Sheet1.A2;
  if(XLSX.read(await output.arrayBuffer(),{type:"array"}).Sheets.Sheet1.B1.v!==2)throw Error("Second cell changed");if(ref.v!=="00127")throw Error("Leading zeros lost");
  await startFile("pdf");
  if(!document.querySelector(".file-viewer[open] canvas"))throw Error(document.querySelector(".file-viewer[open]>small").textContent)
 });
 console.log("Passed Word and Excel round trips, Drawings register and mobile PDF rendering.")
}finally{await browser.close()}
