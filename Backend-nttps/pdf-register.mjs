import {randomUUID} from "node:crypto";

export function attachPDFRegister(route,db,bucket,read){
 route("post","/pdf-register",async(req,res,admin)=>{
  if(!admin&&!req.recordDivisions?.length)return res.sendStatus(403);
  let file;
  try{file=await read(req,res)}catch{return res.status(413).json({message:"Choose a PDF up to 12 MB."})}
  if(!file.buffer.subarray(0,1024).includes(Buffer.from("%PDF-")))return res.status(415).json({message:"Invalid PDF."});
  const raw=JSON.parse(req.body.record),kind=raw.type;
  if(!admin&&!req.recordDivisions.includes(raw.Division))return res.sendStatus(403);
  const visible=result=>!admin&&result.result==="Already exists"?{result:"Already exists",register:"Number already in use"}:result;
  const name=String(req.body.filename||file.originalname).split(/[\\/]/).pop().replace(/[\x00-\x1f]/g,"").trim();
  if(!/\.pdf$/i.test(name)||name.length>255||!["PR","PO","Estimates"].includes(kind)||!raw.Title?.trim())return res.status(400).json({message:"Check file name, register and description."});
  const refno=String(raw[kind==="PO"?"PO number":"PR number"]||"").trim();
  const estimate_no=kind==="Estimates"?String(raw.Ref||"").trim():"";
  if(!(refno?/^\d{6,14}$/.test(refno):/^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/.test(estimate_no)))return res.status(400).json({message:"Check the document number."});
  const fields=Object.fromEntries(Object.entries(raw).filter(([k,v])=>!/^(_|files$|bin$|parent$|constructor$|prototype$)/i.test(k)&&k.length<=80&&(["string","number"].includes(typeof v)||k==="lines"&&Array.isArray(v))));
  const key=randomUUID();
  const payload={...fields,Ref:kind==="Estimates"?estimate_no:refno,Source:"PDF import",files:[{key,name,size:file.size}]};
  const check=async data=>db.rpc("tmcam_pdf_register",{kind,refno,estimate_no,payload:data,actor_name:req.user.email});
  const before=await check(null);
  if(before.error)throw before.error;
  if(before.data.result!=="New")return res.json(visible(before.data));
  const stored=await bucket.upload(key,file.buffer,{contentType:"application/pdf"});
  if(stored.error)throw stored.error;
  const result=await check(payload);
  if(result.error){
   // A network error may conceal a committed save. Verify before removing any bytes.
   const verify=await db.from("tmcam_smart_versions").select("id").contains("body",{files:[{key}]}).limit(1);
   if(verify.data?.length)return res.json({result:"Saved",id:verify.data[0].id});
   if(!verify.error)await bucket.remove([key]);
   throw result.error
  }
  if(result.data.result!=="Saved")await bucket.remove([key]);
  res.json(visible(result.data))
 })
}
