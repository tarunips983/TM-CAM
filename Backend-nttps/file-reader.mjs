import {parentPort,workerData} from "node:worker_threads";
const limit=60000;
async function office(buffer){
 const {default:yauzl}=await import("yauzl");
 return new Promise((resolve,reject)=>{
  yauzl.fromBuffer(buffer,{lazyEntries:true,validateEntrySizes:true},(err,zip)=>{
   if(err)return reject(err);
   let output="",expanded=0,ended=false;
   const done=(error)=>{if(ended)return;ended=true;zip.close();if(error)reject(error);else resolve(output.slice(0,limit))};
   zip.on("error",done).on("end",()=>done()).on("entry",entry=>{
    if(ended)return;
    if(zip.entryCount>3000||entry.isEncrypted())return done(Error("Unsupported archive"));
    if(!/^(word\/(document|header\d+|footer\d+)|xl\/(sharedStrings|worksheets\/sheet\d+|workbook)|ppt\/slides\/slide\d+)\.xml$/i.test(entry.fileName))return zip.readEntry();
    expanded+=entry.uncompressedSize;
    if(expanded>28*1024**2)return done();
    zip.openReadStream(entry,(error,stream)=>{
     if(error)return done(error);
     let bytes=0,chunks=[];
     stream.on("error",done).on("data",data=>{if(bytes<2*1024**2)chunks.push(data);bytes+=data.length});
     stream.on("end",()=>{
      if(ended)return;
      let xml=Buffer.concat(chunks).toString("utf8");
      let re=/<(?:w:|a:)?t(?:\s[^>]*)?>([^<]*)<\/(?:w:|a:)?t>|<sheet\s[^>]*name="([^"]+)"/g;
      for(let m of xml.matchAll(re)){
       output+=" "+(m[1]||m[2]||"").replaceAll("&amp;","&").replaceAll("&lt;","<").replaceAll("&gt;",">");
       if(output.length>limit)return done()
      }
      zip.readEntry()
     })
    })
   });
   zip.readEntry()
  })
 })
}
async function ocr(buffer){
 const {createWorker}=await import("tesseract.js");
 const worker=await createWorker("eng",1,{logger:()=>{},errorHandler:()=>{}});
 try{return (await worker.recognize(buffer)).data.text.slice(0,limit)}
 finally{await worker.terminate()}
}
async function extract(buffer,ext){
 if(ext==="pdf"){
  const {PDFParse}=await import("pdf-parse");
  const pdf=new PDFParse({data:new Uint8Array(buffer),isEvalSupported:false});
  try{
   const result=await pdf.getText({first:8});
   const text=result.text.replace(/--\s*\d+\s*of\s*\d+\s*--/gi,"").trim();
   if(text.length>=18)return {text:text.slice(0,limit),method:"PDF text · first 8 pages"};
   const shot=await pdf.getScreenshot({first:1,desiredWidth:1300,imageDataUrl:false,imageBuffer:true});
   return {text:await ocr(Buffer.from(shot.pages[0].data)),method:"English OCR · first page"}
  }finally{await pdf.destroy()}
 }
 if(/^(png|jpg|jpeg)$/.test(ext))return {text:await ocr(buffer),method:"English OCR"};
 if(/^(docx|xlsx|pptx)$/.test(ext))return {text:await office(buffer),method:"Office text"};
 if(/^(txt|csv)$/.test(ext))return {text:buffer.subarray(0,limit).toString("utf8"),method:"Text"};
 return {}
}
if(parentPort)extract(Buffer.from(workerData.bytes),workerData.ext).then(({text,method})=>parentPort.postMessage(text?.trim()?{text,method}:{})).catch(()=>parentPort.postMessage({}));

