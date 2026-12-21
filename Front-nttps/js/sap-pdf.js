"use strict";
// Preserve page/column order. Do not take a reference from the filename or an arbitrary number in prose.
const sapPDF=(()=>{
// Standalone documents can quote a PR or PO. A reference alone does not make them an order.
function relatedFolder(name,text){
 const stem=name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," "),start=text.slice(0,2000);
 if(/purchase requisition for (service|material)|office note for emergency work approval|gross\s+po\s+amount|detailed purchase order|^\s*purchase order\s*$|^PO\s*No[.: ]+\d+.*\bDT[.: ]+\d/im.test(start))return "";
 const labels=[
  ["Invoices",/\b(?:tax invoice|invoice\s*(?:number|no\.?|#)|commercial invoice|bill no\.?)\b/i],
  ["Temporary Advances",/\b(?:temp(?:orary)?\.?\s*adv(?:ance)?s?|imprest)\b/i],
  ["Meetings",/\b(?:minutes of (?:the )?meeting|mom|action taken report)\b/i],
  ["Certificates",/\b(?:(?:work completion|service|test|inspection|fitness|warranty) certificates?|service entry sheet)\b/i],
  ["Drawings",/\b(?:drawing|drg|dwg)\s*(?:number|no\b|title|#)|\bgeneral arrangement drawing\b|\bP\s*&\s*ID\b/i],
  ["WO",/\bwork order\s*(?:no\b|number|#)/i],
  ["AMC",/\bannual maintenance contract\b/i],
  ["Maintenance",/\b(?:breakdown report|failure report|maintenance report|maintenance schedule|root cause analysis)\b/i],
  ["Budget",/\b(?:budget proposal|budget consumption|capital budget)\b/i],
  ["Indents",/\b(?:material indent|material justification|indent no\b)/i],
  ["Equipment",/\b(?:equipment manual|operation and maintenance manual|technical data sheet)\b/i],
  ["Spares",/\b(?:critical spares|spares list|stock statement|stock report)\b/i],
  ["Tenders",/\b(?:notice inviting tender|quotation no\b|request for quotation|comparative statement)\b/i],
  ["Correspondence",/\b(?:office memorandum|covering letter|circular no\b|reminder letter)\b/i]
 ];
 const titled=labels.find(([,re])=>re.test(stem));
 if(titled)return titled[0];
 if(/\b(?:drawings?|drgs?|dwgs?|schematic|blueprint)\b/i.test(stem))return "Drawings";
 if(/\b(?:invoices?|bills?)\b/i.test(stem))return "Invoices";
 const heading=labels.find(([,re])=>re.test(start));
 if(heading)return heading[0];
 if(/\b(?:dwg|drg|drawing)\s*(?:no\b|number|title|#)/i.test(text)&&/\b(?:scale|rev(?:ision)?|sheet no|drawn by)\b/i.test(text))return "Drawings";
 return ""
}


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
 function purchase({lines,text,sections,prs,pos,warnings,field,block}){
  const distinct=a=>[...new Set(a.filter(Boolean))];
  const header=/^(?:purchase\s+order(?:\s*\(PO\))?|P\.?\s*O\.?)\s*(?:No\.?|Number|#)(?:\s*(?:&|and|\/)\s*date)?\s*[:.#-]?\s*(?:PO\s*)?(\d{6,14})\b/i;
  const refs=[],orderDates=[];
  for(const [i,line] of lines.entries()){
   if(!header.test(line))continue;
   let ref=line,next=lines[i+1]||"";
   if(/^(?:DT\.?|Dated?|\/\s*[A-Z0-9]|20\d\d\s*[-/])\s*[:./-]?/i.test(next)&&!/\b(?:DT|Date[d]?)\s*[:.-]?\s*\d/i.test(line))ref+=" "+next;
   if(/\b(?:dt|dated?)\s*[.:-]*$/i.test(ref)&&/^\d{1,2}[./-]\d{1,2}[./-]\d{4}\b/.test(next))ref+=" "+next;
   refs.push(ref);
   const date=dates(ref.match(/\b(?:dt|dated?)\s*[.:-]*\s*(\d{1,4}[./-]\d{1,2}[./-]\d{1,4})/i)?.[1]);
   if(date)orderDates.push(date)
  }
  const ids=distinct(refs.map(l=>l.match(header)[1])),po=ids.length===1?ids[0]:pos.length===1?pos[0]:"";
  if(ids.length===1&&pos.length>1)warnings=warnings.filter(w=>!w.startsWith("Multiple document numbers"));
  if(ids.length>1&&!warnings.length)warnings.push("Multiple purchase orders. Split this file by PO number.");
  if(!po)warnings.push("Check the PO number.");
  const explicit=dates(field("P\\.?\\s*O\\.? Date|Purchase order date|Order date"))||dates(lines.find(l=>/^(?:PO|Order|Purchase order)\s+Date\s+/i.test(l)));
  const dateList=distinct([...orderDates,explicit]);
  const date=dateList[0]||dates(refs.find(l=>/(?:&|and|\/)\s*date/i.test(l)))||dates(lines.slice(0,20).find(l=>/^Date\s*:/i.test(l)));
  if(!date)warnings.push("Check the PO date on the letterhead.");
  if(dateList.length>1)warnings.push("Conflicting PO dates. Check the letterhead.");
  const subject=tidy(block(/^(?:sub(?:ject)?\.?|name of (?:the )?work|scope of supply|order description)\s*[:–-]\s*/i,/^(?:ref(?:erence)?\b|s[.]?\s*no\b|sl[.]?\s*no\b|item\b|material code|total |grand total|gross PO|PO No|vendor|annexure|[0-9]+[.)]?\s|terms|dear|sir\b)/i));
  const stage=subject.match(/\b(?:Stage|Stg)\s*[.\s:-]*([IVX]+|\d+)\b/i)?.[1]?.toUpperCase();
  const printedDivision=field("Division|Name of (?:the )?Division")||subject.match(/\b(?:Stage|Stg)[.\s:-]*(?:[IVX]+|\d+)\s*[-–:/,]\s*([A-Z][A-Z0-9 &/.()-]{0,28}?)\s*[-–:/,]\s*(?=[A-Za-z])/i)?.[1]?.trim()||text.match(/Executive Engineer\s*\/\s*([^/\n]{2,24})\s*\/\s*(?:Stg|Stage)/i)?.[1]?.trim()||"";
  const division=/^(?:S5[-_ ]*)?TM(?:\s*&\s*CAM)?(?:[-_ ]*DIV(?:ISION)?)?$/i.test(printedDivision)?"TM&CAM":printedDivision;
  const sub=field("Sub[- ]?division")||subject.match(/\b(?:sub[ -]?division|SD)\s*[-:]?\s*(IV|III|II|I|[1-4])\b/i)?.[0];
  const unit=subject.match(/\bunit\s*[-:]?\s*(\d+)\b/i)?.[1]||(/^(V|5)$/.test(stage)&&/\b800\s*MW\b/i.test(subject)?"8":"");
  const vendor=field("Vendor(?: name)?|Supplier(?: name)?|Name of (?:the )?(?:vendor|supplier|firm)|Contractor")||tidy(lines.slice(0,24).find(l=>/\bM\s*\/\s*s\.?\s+/i.test(l))?.split(/\bM\s*\/\s*s\.?\s+/i).at(-1));
  const pr=prs.length===1?prs[0]:"";
  const relatedDate=pr?dates(lines.find(l=>l.includes(pr)&&/\bPR\s*(?:No|Number)/i.test(l))?.split(pr).at(-1)):"";
  // Treat numbered conditions as separate blocks. Stop at the next condition or repeated page header.
  function clause(label){
   const start=new RegExp("^\\d{1,2}[.)]?\\s+(?:"+label+")\\s*:*\\s*","i");
   return tidy(block(start,/^(?:\d{1,2}[.)]?\s+[A-Z][A-Z &()/.-]{2,}\s*:|P\.?O\.?\s*No\b|Annexure|Copy to|Enclosures|Chief\s*Engineer|SEAL OF)/i))
  }
  const valuePattern=/(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i;
  const totals=(re)=>lines.filter(l=>re.test(l)).map(l=>price(l.replace(re,"").match(valuePattern)?.[1])).filter(n=>n!=="");
  const gross=totals(/^(?:Gross\s+(?:PO|order)\s+(?:amount|value)|Total (?:PO |order )?value|(?:net )?order value|PO (?:value|amount)|grand total|total price)\s*[:=-]?\s*/i);
  const annex=totals(/^Total Amount(?!\s+in words)\s*[:=-]?\s*/i);
  const amount=gross[0]??annex[0]??"";
  if(amount==="")warnings.push("Check the PO value.");
  if([...gross,...annex].some(v=>Math.abs(v-amount)>.02))warnings.push("Printed totals differ. Check PO value and taxes.");
  const entries=[];
  let current=null,schedule=false,hasTable=false,missed=false;
  for(const line of lines){
   if(/material code.*(?:description|hsn|qty|uom)|(?:uom|qty).*unit price.*(?:per|total)/i.test(line)){
    current=null;schedule=hasTable=true;continue
   }
   if(/^(?:total (?:amount|value)|grand total|in words|chief\s*engineer|superintending\s*engineer|signature|annexure|PO\s*No|Sub\s*:|terms (?:and|&)|note\s*:|page\s+\d)/i.test(line)){current=null;schedule=false;continue}
   const m=line.match(/^(\d{1,5})[.)]?\s+([A-Z0-9-]{5,22})\s+(?:(\d{4,10}|-)\s+)?([A-Z0-9²³./%-]{1,9})\s+([\d,.]+)\s+(?:INR\s*)?([\d,.]+)\s*(INR|Rs\.?|₹)?\s+([\d,.]+)\s+([\d,.]+)(?:\s+INR)?$/i);
   if(m&&(schedule||m[7])){
    const [,Item,Code,hsn,Unit,q,r,,per,val]=m;
    current={Item,Code,"HSN/SAC":hsn||"",Unit,Quantity:price(q),"Unit price":price(r),Per:price(per),Rate:price(r)/(price(per)||1),Value:price(val),Description:""};
    entries.push(current);schedule=true;continue
   }
   if(!schedule)continue;
   if(/^\d{1,5}\s+\d{6,}\s+/.test(line)){missed=true;current=null;continue}
   if(current&&!/^(?:SAC Code|HSN|material code|s\.?no\.?|Sl\.?\s*No|Dr\.\s*NTTPS|ANDHRA PRADESH|authori[sz]ed|for and on behalf)/i.test(line))current.Description=tidy(current.Description+" "+line)
  }
  for(const r of entries){
   r.Part=r.Description.replace(/-\s+(?=\d)/g,"-").match(/\bpart\s*\.?\s*(?:no\.?|number)\s*[:.-]*\s*([A-Z0-9./-]+(?:-\s+[A-Z0-9./-]+)*)/i)?.[1]?.replace(/\s+/g,"")||"";
   r.Balance=r.Quantity;
  }
  if(hasTable&&!entries.length||missed)warnings.push("Check the material schedule. Some rows could not be read.");
  if(entries.some(r=>!r.Description||!r.Per||Math.abs(r.Quantity*r.Rate-r.Value)>.05)||new Set(entries.map(r=>r.Item)).size!==entries.length)warnings.push("Check item descriptions, quantities and prices.");
  const sum=Math.round(entries.reduce((a,r)=>a+r.Value,0)*100)/100;
  if(entries.length&&amount!==""&&Math.abs(amount-sum)>.05)warnings.push("Material total and PO value differ. Check the annexure.");
  const short=subject.replace(/^.*?\b(?=(?:Supply|Procurement|Purchase|Providing|Design|Manufacture|Replacement|Supply and erection)\s+(?:of|and|for)\b)/i,"").replace(/\s*[-–,]\s*(?:detailed\s+)?purchase order\s*[-–,].*$/i,"").trim();
  const title=short||entries[0]?.Description||"";
  if(!title)warnings.push("Check the subject or material description.");
  const equipment=title.match(/\b(?:LPBP actuator|HPBP actuator|vacuum pumps?|dosing pumps?|plate heat exchangers?|condensate extraction pumps?|HPSU|HPU|condenser|gear\s*box|main (?:steam )?turbine|DM plant|temperature regulators?)\b/i)?.[0];
  const materials=entries.map(r=>r.Code+" · "+r.Description+" · "+r.Quantity+" "+r.Unit).join("\n");
  const record={type:"PO",Ref:po,"PO number":po,"PO date":date,Date:date,Amount:amount,"Total order value":amount,"PO reference":refs.sort((a,b)=>b.length-a.length)[0],
   "PR number":pr,"PR reference":prs.join(", "),"PR date":relatedDate,Title:title,Subject:subject,"Station stage":stage?"Stage "+stage:"",Unit:unit?"Unit "+unit:"",
   Division:division,"Division as printed":printedDivision,"Sub-division":sub,Equipment:equipment,Vendor:vendor,"Vendor code":field("Vendor Code"),
   Status:field("Status")||"Pending","Material details":materials,"Material total":entries.length?sum:"","Ordered quantity":entries.length&&new Set(entries.map(r=>r.Unit)).size===1?entries.reduce((a,r)=>a+r.Quantity,0):"",
   "Delivery period":clause("Delivery period|Delivery schedule")||field("Delivery period"),"Scheduled delivery date":dates(field("Delivery Date|Scheduled delivery date")),
   "Payment terms":clause("Terms of payment|Payment terms")||field("Payment terms"),"Warranty":clause("Guarantee period|Warranty(?: period)?"),"Security deposit":clause("Security deposit"),
   "Performance bank guarantee":clause("Performance bank guarantee"),"GST terms":clause("Goods and services tax(?: \\(GST\\))?|GST"),"Freight terms":clause("Freight"),
   "Price basis":clause("Price basis"),"Budget head":field("Budget Allocation|Budget Head"),"PDF pages":sections.length,
   lines:entries,extractedPages:sections.map(a=>a.map(r=>r.text).join("\n"))};
  return {record:Object.fromEntries(Object.entries(record).filter(([,v])=>v!=null&&v!=="")),warnings}
 }

 function parse(pages){
  const sections=pages.map(rows),allRows=sections.flat(),lines=allRows.map(r=>r.text),text=lines.join("\n"),head=lines.slice(0,40).join("\n");
  const prs=numbers(text,/\b(?:purchase\s+requisition(?:\s*\(\s*PR\s*\))?|p\.?\s*r\.?)\s*(?:no\.?|number|#)\s*(?:(?:&|and|\/)\s*date)?\s*[:.#-]?\s*(?:PR\s*)?(\d{6,14})\b/gi);
  const pos=numbers(text,/\b(?:purchase\s+order(?:\s*\(\s*PO\s*\))?|p\.?\s*o\.?)\s*(?:no\.?|number|#)\s*(?:(?:&|and|\/)\s*date)?\s*[:.#-]?\s*(?:PO\s*)?(\d{6,14})\b/gi);
  const est=numbers(text,/\b(?:estimate|est\.)\s*(?:no\.?|number|#)\s*[:.#-]?\s*((?=[\w./-]*\d)[A-Z0-9][\w./-]{0,79})/gi);
  const emergency=/office note for emergency work approval/i.test(head);
  const poHeading=/^(?:\d+[.)]?\s*)?(?:purchase order(?:\s+for\b|$|\s*(?:no|number|#))|p\.?\s*o\.?\s*(?:no|number|#))/im.test(head);
  const prHeading=/^purchase requisition (?:for|of)\b/im.test(head);
  const type=emergency||prHeading?"PR":/^purchase order\s*$|gross\s+PO\s+amount|detailed purchase order|^PO\s*No[.: ]+\d+.*\bDT[.: ]+\d/im.test(head)?"PO":est.length||/^(?:detailed |cost |service |material )?estimate(?:\s+for\b|\s*$)/im.test(head)?"Estimates":poHeading?"PO":prs.length&&!pos.length?"PR":pos.length&&!prs.length?"PO":"";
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
  if(type==="PO")return purchase({lines,text,sections,prs,pos,warnings,field,block});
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
 return {parse,read,relatedFolder}
})();
if(typeof module!=="undefined")module.exports=sapPDF;
