// Browser integration with synthetic files and a fully mocked API.
// Use the bundled Amazon Linux libraries on minimal build images.
process.env.AWS_EXECUTION_ENV="AWS_Lambda_nodejs20.x";
const {default:chromium}=await import("@sparticuz/chromium");
import {chromium as engine} from "playwright-core";
import {readFile} from "node:fs/promises";
const browser=await engine.launch({args:chromium.args,executablePath:await chromium.executablePath(),headless:true});
try{
 const p=await browser.newPage();
 p.setDefaultTimeout(9000);
 async function waitForState(check){
  const until=Date.now()+12000;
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
  if(form.elements.code.disabled!==true||form.elements.invite.disabled!==true)throw Error("Inactive inputs enabled");
  document.querySelector("#register").click();
  if(form.elements.invite.disabled||!form.elements.code.disabled)throw Error("Invitation flow failed");
  document.querySelector("#back").click();document.querySelector("#reset").click();
  if(!form.elements.password.disabled||!form.elements.code.disabled)throw Error("Reset page state failed");
 });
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

 await p.goto("https://desk.test/smart.html");
 await waitForState(()=>typeof admin!=="undefined"&&admin);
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
 await p.getByRole("button",{name:"View PDF",exact:true}).click();
 await p.locator(".file-viewer[open] canvas").waitFor();
 await p.locator(".file-viewer[open]").getByText("Close",{exact:true}).click();
 await p.evaluate(()=>dialog.close());
 console.log("Mixed PDF import verified: 4 saves, 2 duplicates, 2 reviews and 1 drawing. PO date, fields and items passed.");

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
