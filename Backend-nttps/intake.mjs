import {Worker} from "node:worker_threads";
import {createHash,randomUUID} from "node:crypto";
import {classify} from "./filing.mjs";

let readers=0;
function inspect(bytes,ext){
 if(!/^(pdf|docx|xlsx|pptx|txt|csv|jpg|jpeg|png)$/.test(ext))return Promise.resolve({});
 return new Promise((resolve)=>{
  const worker=new Worker(new URL("./file-reader.mjs",import.meta.url),{workerData:{bytes,ext},resourceLimits:{maxOldGenerationSizeMb:145}});
  let finished=false;
  function finish(result){
   if(finished)return;finished=true;clearTimeout(timer);
   worker.terminate().catch(()=>{});resolve(result)
  }
  const timer=setTimeout(()=>finish({}),35000);
  worker.once("message",finish).once("error",()=>finish({})).once("exit",()=>finish({}))
 })
}
export function attachIntake(route,db,bucket,read){
 route("post","/intake",async(req,res,admin)=>{
  if(readers>=2)return res.status(429).json({message:"File reader busy. Retry shortly."});
  readers++;
  try{
   let file;
   try{file=await read(req,res)}catch{return res.status(413).json({message:"Choose a file up to 12 MB."})}
   const division=admin?"":req.body.division;
   if(!admin&&!req.recordDivisions?.includes(division))return res.sendStatus(403);
   if(!file?.size)return res.status(400).json({message:"Empty file."});
   const name=String(req.body.filename||file.originalname).normalize("NFC").split(/[\\/]/).pop().replace(/[\x00-\x1f]/g,"").trim();
   if(!/\.(pdf|docx?|xlsx?|pptx?|png|jpe?g|webp|zip|dwg|dxf|txt|csv)$/i.test(name)||name.length>255)return res.status(415).json({message:"Unsupported file type or name."});
   const folder=String(req.body.folder||"").replace(/\\/g,"/").split("/").filter(x=>x&&x!=="."&&x!=="..").join("/").slice(0,1200);
   const ext=name.split(".").pop().toLowerCase();
   const id="file-"+createHash("sha256").update(file.buffer).digest("hex");
   const lookup=()=>db.from("tmcam_smart_current").select("body").eq("id",id).maybeSingle();
   const {data:old,error}=await lookup();
   if(error)throw error;
   const duplicate=b=>!admin&&(b.bin||b.Division!==division)?{result:"Duplicate"}:{id,result:b.bin?"In recycle bin":"Duplicate",folder:b.Folder};
   if(old)return res.json(duplicate(old.body));
   const {text="",method="Name and path only"}=await inspect(file.buffer,ext);
   const fields=classify(name,folder,text,req.body.destination);
   if(!admin&&/administrator review/i.test(fields["Filed by"]))return res.status(422).json({message:"Possible private document. Ask the owner to review this file."});
   const date=new Date(Date.now()+19800000).toISOString().slice(0,10);
   const key=randomUUID();
   const body={type:"Documents",Category:"File",Title:name,Date:date,Status:"Filed",Division:division,"Sub-division":"","Source folder":folder,"Document type":ext.toUpperCase(),"Read method":method,Source:"Add files",...fields,files:[{key,name,size:file.size}]};
   const upload=await bucket.upload(key,file.buffer,{contentType:"application/octet-stream"});
   if(upload.error)return res.status(503).json({message:"Private storage unavailable. Check storage capacity and retry."});
   const saved=await db.rpc("tmcam_save_batch",{entries:[{id,version:0,body}],editor:req.user.email});
   if(saved.error){
    const verify=await lookup();
    if(verify.error)throw verify.error;
    if(verify.data?.body.files?.[0]?.key!==key){
     await bucket.remove([key]);
     if(verify.data)return res.json(duplicate(verify.data.body));
     throw saved.error
    }
   }
   res.json({id,result:"Filed",folder:fields.Folder,reason:fields["Filed by"],method})
  }finally{readers--}
 })
}
