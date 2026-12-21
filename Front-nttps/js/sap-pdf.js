"use strict";
// Preserve page/column order. Do not take a reference from the filename or an arbitrary number in prose.
const sapPDF=(()=>{
 const tidy=s=>String(s||"").normalize("NFKC").replace(/\s+/g," ").trim();
 function rows(page){
  const groups=[];
  for(const [x,y,s] of page.slice().sort((a,b)=>b[1]-a[1])){
   if(!tidy(s))continue;
   let group=groups.at(-1);
   if(!group||Math.abs(group.y-y)>2){group={y,items:[]};groups.push(group)}
   group.items.push({x,s:tidy(s)})
  }
  return groups.map(g=>g.items.sort((a,b)=>a.x-b.x)).map(items=>{
   const text=tidy(items.map(i=>i.s).join(" ")).replace(/\s*Page\s+\d+\s+of\s+\d+$/i,"");
   return {text,items}
  }).filter(g=>g.text)
 }
 const numbers=(text,re)=>[...new Set([...text.matchAll(re)].map(x=>x[1]))];
 const dates=s=>{
  let m=s?.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d\d|19\d\d)\b/);
  let d=m?m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0"):s?.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
  return d&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)?d:""
 };
 const price=s=>{let v=s?.match(/\d[\d,]*(?:\.\d+)?/)?.[0];return v?Number(v.replaceAll(",","")):""};
 function items(lines){
  let reading=false,group="",a=[],groups=[];
  for(const line of lines){
   if(/(?:sl\.?\s*no|s\.?\s*no|item|description).*(?:qty|quantity|uom|unit price)/i.test(line)){reading=true;continue}
   if(!reading)continue;
   if(/^(?:As per Delegation|Justification|Brief Description|Terms|Grand Total|Total Value|Net Total|Sub Total)/i.test(line))break;
   const m=line.match(/^(\d+)\s+(.+?)\s+([\d,.]+)\s+([A-Za-z0-9²³%/-]+)\s+([\d,.]+)(?:\s*\/\s*(\d+))?\s+([\d,.]+)$/);
   if(!m){if(a.length&&line.length<180&&!/^\d|:|GENERATION CORPORATION/i.test(line))a.at(-1).Description+=" "+line;continue}
   if(m[4]==="AU"&&!m[6]&&/charges|provisions|labour|materials|services/i.test(m[2])){group=m[1];groups.push(m[2]+" · "+m[7]);continue}
   let [,number,desc,qty,unit,rate,per,total]=m,code=desc.match(/^(\d{6,18})\s+/)?.[1]||"";
   a.push({Item:group?group+"."+number:number,Code:code,Description:desc.slice(code.length).trim(),Quantity:price(qty),Unit:unit,Rate:price(rate)/Math.max(1,Number(per)||1),Value:price(total)})
  }
  return {lines:a,groups}
 }
 function parse(pages){
  const sections=pages.map(rows),allRows=sections.flat(),lines=allRows.map(r=>r.text),text=lines.join("\n"),head=lines.slice(0,40).join("\n");
  const prs=numbers(text,/\b(?:purchase\s+requisition(?:\s*\(\s*PR\s*\))?|p\.?\s*r\.?)\s*(?:no\.?|number|#)\s*(?:(?:&|and|\/)\s*date)?\s*[:.#-]?\s*(?:PR\s*)?(\d{6,14})\b/gi);
  const pos=numbers(text,/\b(?:purchase\s+order(?:\s*\(\s*PO\s*\))?|p\.?\s*o\.?)\s*(?:no\.?|number|#)\s*(?:(?:&|and|\/)\s*date)?\s*[:.#-]?\s*(?:PO\s*)?(\d{6,14})\b/gi);
  const est=numbers(text,/\b(?:estimate|est\.)\s*(?:no\.?|number|#)\s*[:.#-]?\s*((?=[\w./-]*\d)[A-Z0-9][\w./-]{0,79})/gi);
  const emergency=/office note for emergency work approval/i.test(head);
  const poHeading=/^(?:\d+[.)]?\s*)?(?:purchase order(?:\s+for\b|$|\s*(?:no|number|#))|p\.?\s*o\.?\s*(?:no|number|#))/im.test(head);
  const prHeading=/^purchase requisition (?:for|of)\b/im.test(head);
  const type=emergency||prHeading?"PR":/^purchase order\s*$/im.test(head)?"PO":est.length||/^(?:detailed |cost |service |material )?estimate(?:\s+for\b|\s*$)/im.test(head)?"Estimates":poHeading?"PO":prs.length&&!pos.length?"PR":pos.length&&!prs.length?"PO":"";
  const one=a=>a.length===1?a[0]:"",pr=one(prs),po=one(pos),estimate=one(est);
  let warnings=[];
  if(!text.trim())warnings.push("No selectable PDF text. Check the document manually.");
  if(prs.length&&pos.length&&!poHeading&&!prHeading&&!emergency&&type!=="Estimates")warnings.push("Confirm the document type.");
  if(!type)warnings.push("Select the register.");
  if((type==="PO"?pos:prs).length>1||type==="Estimates"&&est.length>1)warnings.push("Multiple document numbers. Check the original.");
  const get=re=>tidy(head.match(re)?.[1]);
  const field=label=>get(new RegExp("(?:^|\\s)(?:"+label+")\\s*[:：]\\s*([^\\n]*?)(?=\\s+(?:PR Released|PR Date|PO Date|PR No\\.?|PO No\\.?|Budget Head|Status|Estimated Value|Division|Date|Vendor Code)\\b|$)","im"));
  const lineValue=re=>tidy(lines.find(l=>re.test(l))?.replace(re,""));
  const block=(first,last)=>{
   let i=lines.findIndex(s=>first.test(s));
   if(i<0)return "";
   let value=[lines[i].replace(first,"")];
   for(let j=i+1;j<lines.length&&!last.test(lines[j]);j++)value.push(lines[j]);
   return value.join("\n").trim()
  };
  const note={};
  if(emergency){
   let current=0;
   for(const {items,text} of allRows){
    let id=text.match(/^(\d{1,2})\.?\s+[A-Za-z]/);
    if(id&&items[0].x<70)current=+id[1];
    if(!current)continue;
    let rest=items.filter(a=>a.x>=255).map(a=>a.s).join(" ");
    if(!rest&&id&&text.includes(":"))rest=text.slice(text.indexOf(":")+1);
    if(rest)note[current]=tidy([note[current],rest].join(" "))
   }
  }
  const title=note[6]||tidy(block(/^(?:\d+[.)]?\s*)?(?:name of (?:the )?(?:work|material)|work (?:name|description)|subject|description of (?:the )?(?:work|material)|scope of supply|short text)\s*[:–-]?\s*/i,/^(?:sl\.?|s\.?\s*no|sr\.?|item|qty|material code|service code|necessity|brief|estimated|amount|total|terms|date|division|vendor|justification|PR |PO |budget|\d+[.)]?\s|[\w ]{1,35}:)/i)).slice(0,1500);
  const detail=note[8]||block(/^brief description(?: of (?:the )?work)?\s*:?\s*/i,/^(?:Enclosure|DMS No|Justification|Approximate cost|Terms and conditions)/i);
  const why=note[7]||block(/^(?:Justification(?: of PR)?|Necessity(?: of (?:the )?work)?)\s*:?\s*/i,/^(?:Brief Description|Enclosure|DMS No|Terms and conditions)/i);
  const division=note[4]||field("Division|Name of (?:the )?Division"),sd=note[5]||field("Sub[- ]?division|Name of (?:the )?Sub[- ]?division");
  const sub=(sd+" "+title).match(/\b(?:sub[ -]?division|sd)\s*[-:]?\s*(IV|III|II|I|[1-4])\b/i)?.[1]?.toUpperCase();
  const docDate=dates(type==="PO"?field("P\\.?\\s*O\\.? Date|Purchase order date|Order date"):type==="Estimates"?field("Estimate Date"):field("P\\.?\\s*R\\.? Date|Requisition Date"))||dates(lineValue(type==="PO"?/^(?:P\.?\s*O\.?|purchase order)\s*(?:no\.?|number)\s*(?:&|and|\/)\s*date\s*[:.-]?\s*/i:/^(?:PR|purchase requisition)\s*(?:no\.?|number)\s*(?:&|and|\/)\s*date\s*[:.-]?\s*/i))||dates(lineValue(/^Date\s*:\s*/i));
  const cost=note[9]||(type==="PO"?lineValue(/^(?:grand total|total (?:order |po )?value|net order value|order value|total amount|PO value|total price)\s*[:=-]?\s*/i):field("Estimated Value|Estimated Cost|Estimate Amount|Estimated Amount|Total estimated amount|Approximate cost of (?:the )?work")||lineValue(/^(?:Grand total|Total estimate(?:d cost)?|Total amount)\s*[:=-]?\s*/i));
  const amount=price(cost);
  const parsed=items(lines),work=title||parsed.lines[0]?.Description||"";
  const status=field("Status|Release Status");
  const record={type,Ref:type==="PO"?po:type==="PR"?pr:estimate,"PR number":pr,"PO number":type==="PO"?po:"",Title:work,Date:docDate,Amount:amount,Status:status||"Pending",Division:/tm\s*&\s*cam/i.test(division)?"TM&CAM":division,"Division as printed":division,
  "Sub-division":sub?"SD-"+(["","I","II","III","IV"][+sub]||sub):sd,"Sub-division as printed":sd,
  Unit:work.match(/\bunit\s*[-:]?\s*(\d+)\b/i)?.[1]?.replace(/^/,"Unit "),Equipment:work.match(/\b(?:Main (?:steam )?turbine|vacuum pumps?|dosing pumps?|plate heat exchangers?|DM plant|condensate extraction pumps?|HPSU|HPU)\b/i)?.[0],
  "Budget head":field("Budget Head"),"SAP reference":field("Reference"),"Cost centre":field("Cost cent(?:re|er)")||text.match(/cost cent(?:re|er)\s*[-:]\s*(\d+)/i)?.[1],
  "PR type":emergency?"Emergency work approval":field("PR Doc|PR Type"),"Material or service":emergency?"Service":head.match(/PURCHASE REQUISITION FOR (SERVICE|MATERIAL)/i)?.[1],
  "Release status":status,"PR date":dates(field("PR Date")),"PO date":dates(field("PO Date")),"Estimate date":dates(field("Estimate Date")),
  "PR reference":type==="PO"?pr:"","Estimate number":estimate,Vendor:field("Vendor(?: name)?|Supplier(?: name)?|Name of (?:the )?(?:vendor|supplier|firm)|Contractor"),"Vendor code":field("Vendor Code"),"Delivery period":field("Delivery period"),"Payment terms":field("Payment terms"),"Scheduled delivery date":dates(field("Delivery Date|Scheduled delivery date")),
  "Purchasing group":field("Purchasing group"),Plant:field("Plant"),"Storage location":field("Storage location"),"PM Order No.":note[1],Circle:note[3],"Cost basis":note[9],"Probable completion":note[10],"Previous approved rates":note[11],Recommendations:note[12],
  "Work date":emergency?dates(work):"","Necessity of work":why,"Brief description":detail,"Detailed scope of work":type==="Estimates"?detail:"","Estimated value":type==="PR"?amount:"","Total estimated amount":type==="Estimates"?amount:"","Total order value":type==="PO"?amount:"",
  "Service groups":parsed.groups.join("\n"),"Work year":work.match(/\b20\d{2}-\d{2}\b/)?.[0],"PDF pages":pages.length,
  lines:parsed.lines,extractedPages:sections.map(a=>a.map(r=>r.text).join("\n"))};
  if(parsed.lines.length&&new Set(parsed.lines.map(row=>row.Item)).size!==parsed.lines.length)warnings.push("Repeated item numbers. Check the schedule.");
  if(type==="PR"&&parsed.lines.length&&amount!==""&&Math.abs(parsed.lines.reduce((n,r)=>n+r.Value,0)-amount)>.02)warnings.push("Line items and printed total differ. Check taxes or missing rows.");
  if(!work)warnings.push("Check work description.");
  if(amount==="")warnings.push("No confirmed total.");
  if(!docDate&&!emergency)warnings.push("No confirmed document date.");
  if(!emergency&&!prHeading&&!poHeading&&type!=="Estimates")warnings.push("Confirm the document type.");
  if(type==="Estimates"&&!estimate&&!pr)warnings.push("An estimate number or PR number is required.");
  return {record:Object.fromEntries(Object.entries(record).filter(([,v])=>v!=null&&v!=="")),warnings}
 }
 async function read(file,progress){
  const lib=await import("/office/pdf.mjs");lib.GlobalWorkerOptions.workerSrc="/office/pdf.worker.mjs";
  const task=lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,cMapUrl:"/office/cmaps/",cMapPacked:true,standardFontDataUrl:"/office/standard_fonts/"});
  try{
   const pdf=await task.promise,pages=[];let length=0;
   for(let i=1;i<=pdf.numPages;i++){
    progress(i,pdf.numPages);const page=await pdf.getPage(i),data=await page.getTextContent();
    pages.push(data.items.filter(t=>t.str?.trim()).map(t=>[t.transform[4],t.transform[5],t.str]));
    length+=data.items.reduce((n,t)=>n+(t.str?.length||0),0);page.cleanup();
    if(length>360000)throw Error("Very large PDF. Split by document number and retry.")
   }
   return parse(pages)
  }finally{await task.destroy()}
 }
 return {parse,read}
})();
if(typeof module!=="undefined")module.exports=sapPDF;
