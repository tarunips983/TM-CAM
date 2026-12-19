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
 p.on("pageerror",e=>console.error(e.message));
 await p.route("**/*",async r=>{
  const url=new URL(r.request().url());
  if(url.hostname!=="desk.test")return r.abort();
  let path=url.pathname;
  if(path==="/js/config.js")return r.fulfill({contentType:"text/javascript",body:'localStorage.setItem("adminToken","mock");window.tmRequest=async path=>path.startsWith("/smart/attachment/")?new Response(window.example):Response.json(path==="/smart"?{admin:true,rows:[],name:"Test"}:[])'});
  try{await r.fulfill({body:await readFile("dist"+path),contentType:path.endsWith("js")?"text/javascript":path.endsWith("css")?"text/css":path.endsWith("html")?"text/html":"application/octet-stream"})}catch{await r.abort()}
 });
 await p.goto("https://desk.test/smart.html");
 await p.waitForFunction(()=>typeof admin!=="undefined"&&admin);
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
 await p.waitForFunction(()=>window.version?.body.files[1].archived);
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
 await p.waitForFunction(()=>window.version?.body.files[1].archived);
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
