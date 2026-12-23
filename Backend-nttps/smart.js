import {attachPDFRegister} from "./pdf-register.mjs";
import {attachIntake} from "./intake.mjs";
import multer from "multer";
import Excel from "exceljs";
import yauzl from "yauzl";
import {randomUUID} from "node:crypto";
export function smartOffice(app,db){
 const bucket=db.storage.from("tmcam-smart-private");
 const current=()=>db.from("tmcam_smart_current").select("*");
 const history=()=>db.from("tmcam_smart_versions").select("*");
 const route=(method,path,fn)=>app[method]("/smart"+path,async(req,res)=>{
  try{
   const admin=req.user.role==="admin"&&req.isOwner===true;
   if(!admin&&method!=="get"&&path!=="/plan")return res.sendStatus(403);
   let allowed=[];
   if(!admin){
    const {data,error}=await current().eq("body->>type","Access").eq("body->>Email",req.user.email.toLowerCase());
    if(error)throw error;
    req.noteDivisions=data.filter(x=>!x.body.bin&&x.body.Status==="Active"&&x.body.Notes==="Edit").map(x=>x.body.Division).filter(Boolean);
    allowed=data.filter(x=>!x.body.bin&&x.body.Status==="Active").map(x=>x.body.Division).filter(Boolean);
    if(!allowed.length)return res.status(403).json({message:"Ask your administrator for division access."});
   }
   await fn(req,res,admin,allowed);
  }catch(e){res.status(422).json({message:"Unable to process request. Check the file or refresh and retry."})}
 });
 route("get","",async(req,res,admin,allowed)=>{
  const rows=[];
  for(let offset=0;;offset+=250){
   let q=current().order("id").range(offset,offset+249);
   if(!admin)q=q.in("body->>Division",allowed).neq("body->>type","Access");
   const {data,error}=await q;if(error)throw error;
   rows.push(...data.filter(x=>admin||!x.body.bin).map(x=>admin?x:{id:x.id,body:x.body,version:x.version,changed:x.changed}));
   if(data.length<250)break;
  }
  res.json({rows,admin,owner:admin,smartOnly:!!req.user.smartOnly,allowed,noteDivisions:req.noteDivisions||[],name:req.user.name});
 });
 route("get","/members",async(req,res,admin)=>{
  if(!admin)return res.sendStatus(403);
  const {data,error}=await db.from("users").select("id,email,smart_only").neq("role","admin").order("email");
  if(error)throw error;
  const {data:linked,error:failed}=await db.from("tmcam_member_passwords").select("user_id");
  if(failed)throw failed;
  const ids=new Set(linked.map(m=>String(m.user_id)));
  res.json(data.map(m=>({email:m.email,smart_only:m.smart_only,setup:!!m.smart_only||ids.has(String(m.id))})))
 });
 route("post","/plan",async(req,res,admin)=>{
  const {id,version,body:b}=req.body;
  if(!/^plan-[0-9a-f-]{36}$/.test(id)||!Number.isInteger(version)||version<0||!b?.Title?.trim()||!b.Division||!["Planned","In progress","Completed"].includes(b.Status))return res.sendStatus(400);
  if(!admin&&!req.noteDivisions.includes(b.Division))return res.sendStatus(403);
  if(version){
   const {data,error}=await current().eq("id",id).maybeSingle();
   if(error)throw error;
   if(!data||data.body.type!=="Notes"||data.body.bin||(!admin&&data.body.Division!==b.Division))return res.sendStatus(403)
  }
  const fields={type:"Notes"};
  for(const k of ["Title","Division","Owner","Status","Due date","Priority","Remarks","PR number","PO number","Date"]){
   if(typeof b[k]!=="string"||b[k].length>(k==="Remarks"?12000:300))return res.sendStatus(400);
   fields[k]=b[k].trim()
  }
  if(!Array.isArray(b.steps)||b.steps.length>100||b.steps.some(s=>typeof s.text!=="string"||s.text.length>500))return res.sendStatus(400);
  fields.steps=b.steps.map(s=>({text:s.text.trim(),done:s.done===true}));
  if(fields.Status==="Completed"&&fields.steps.some(s=>!s.done))return res.status(400).json({message:"Complete every checklist item first."});
  const {error}=await db.rpc("tmcam_save_batch",{entries:[{id,version,body:fields}],editor:req.user.email});
  if(error)return res.status(409).json({message:"This plan could not be saved. Refresh to check for newer changes."});
  res.json({id})
 });
 route("post","",async(req,res)=>{
  const entries=req.body;
  if(!Array.isArray(entries)||!entries.length||entries.some(x=>!x?.body?.type||!x.id||!Number.isInteger(x.version)))return res.sendStatus(400);
  const {data,error}=await db.rpc("tmcam_save_batch",{entries,editor:req.user.email});
  if(error)return res.status(409).json({message:"Nothing saved. Check for duplicates or newer changes and refresh."});
  res.json({batch:data});
 });
 route("get","/history/:id",async(req,res,admin)=>{
  if(!admin)return res.sendStatus(403);
  const {data,error}=await history().eq("id",req.params.id).order("version",{ascending:false});
  if(error)throw error;res.json(data);
 });
 route("post","/undo/:batch",async(req,res)=>{
  const entries=[];
  for(let i=0;;i+=250){
   const {data,error}=await history().eq("batch",req.params.batch).order("id").range(i,i+249);
   if(error)throw error;
   for(const x of data){
    let body={...x.body,bin:true};
    if(x.version>1){
     const old=await history().eq("id",x.id).eq("version",x.version-1).single();
     if(!old.data)throw Error();body=old.data.body;
    }
    entries.push({id:x.id,version:x.version,body});
   }
   if(data.length<250)break;
  }
  const {data,error}=await db.rpc("tmcam_save_batch",{entries,editor:req.user.email});
  if(error)return res.status(409).json({message:"Rollback blocked. Check later changes."});
  res.json({batch:data});
 });
 const read=(req,res)=>new Promise((ok,fail)=>multer({storage:multer.memoryStorage(),limits:{fileSize:12582912,files:1}}).single("file")(req,res,e=>e||!req.file?fail(Error()):ok(req.file)));
 attachIntake(route,db,bucket,read);
 attachPDFRegister(route,db,bucket,read);
 route("post","/attachment",async(req,res)=>{
  const file=await read(req,res),key=randomUUID();
  if(!/\.(pdf|docx?|xlsx?|pptx?|png|jpe?g|webp|zip|dwg|dxf)$/i.test(file.originalname))return res.sendStatus(415);
  const {error}=await bucket.upload(key,file.buffer,{contentType:"application/octet-stream"});
  if(error)throw error;res.json({key,name:file.originalname,size:file.size});
 });
 route("get","/attachment/:id/:key",async(req,res,admin,allowed)=>{
  const {data}=await current().eq("id",req.params.id).single(),b=data?.body;
  if(!b||(!admin&&(b.bin||b.type==="Access"||!allowed.includes(b.Division)))||!b.files?.some(f=>f.key===req.params.key))return res.sendStatus(403);
  const file=await bucket.download(req.params.key);if(file.error)throw file.error;
  res.set({"Content-Disposition":"attachment","X-Content-Type-Options":"nosniff"}).type("application/octet-stream").send(Buffer.from(await file.data.arrayBuffer()));
 });
 route("post","/preview",async(req,res)=>{
  const {buffer}=await read(req,res);
  await checkZip(buffer);
  const wb=new Excel.Workbook();await wb.xlsx.load(buffer);
  let n=0;
  res.json(wb.worksheets.map(sheet=>{
   const rows=[];
   sheet.eachRow(row=>{
    if(++n>10000||row.cellCount>256)throw Error();
    rows.push({line:row.number,cells:Array.from({length:row.cellCount},(_,i)=>{
     const c=row.getCell(i+1),v=c.isMerged?c.master:c;
     const a=v.value?.result??v.value;
     if(a instanceof Date)return a.toISOString().slice(0,10);
     if(typeof a==="number"&&/^0+$/.test(v.numFmt||""))return String(a).padStart(v.numFmt.length,"0");
     return v.text.trim();
    })});
   });return {name:sheet.name,rows};
  }));
 });
}
function checkZip(buffer) {
  return new Promise((resolve,reject)=>{
    yauzl.fromBuffer(buffer,{lazyEntries:true},(error,zip)=>{
      if(error) return reject(new Error("Choose a valid Excel .xlsx file."));
      let expanded = 0;
      zip.on("error",reject).on("end",resolve).on("entry",entry=>{
        expanded += entry.uncompressedSize;
        if (expanded > 28 * 1024 ** 2 || zip.entryCount > 300 || entry.isEncrypted()) {
          zip.close();
          return reject(new Error("This workbook is too large or password protected."));
        }
        zip.readEntry();
      });
      zip.readEntry();
    });
  });
}
