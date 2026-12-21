// Deterministic routing from local text and folder context. No financial entries are generated.
const rules=[
 ["Temporary Advances",/\b(?:temp(?:orary)?\s*adv(?:ance)?s?|imprest|recoupment of imprest|t a adjustment)\b/i],
 ["Drawings",/\b(?:drawings?|drgs?|dwgs?|engineering plans?|p\s*(?:and|&)\s*id|general arrangement|schematic|assembly diagram)\b/i],
 ["Invoices",/\b(?:invoices?|bills?|billings?|mir7|freight payment|payment advice|tax invoice|mrc bill)\b/i],
 ["AMC",/\b(?:amcs?|annual maintenance contracts?)\b/i],
 ["Rate contracts",/\b(?:rate contracts?|release orders?)\b/i],
 ["PR",/\b(?:purchase requisitions?|pr(?:s|[0-9]{6,})?|p r|zmmprp)\b/i],
 ["PO",/\b(?:purchase orders?|po(?:s|[0-9]{6,})?|p o)\b/i],
 ["WO",/\b(?:work orders?|wo(?:s|[0-9]{6,})?)\b/i],
 ["Indents",/\b(?:indents?|material (?:justifications?|requisitions?))\b/i],
 ["Estimates",/\b(?:estimates?|cost data|costdata|technical sanction)\b/i],
 ["Tenders",/\b(?:tenders?|quotations?|comparative statement|rfq)\b/i],
 ["Shutdown",/\b(?:shutdowns?|overhaul(?:ing)?|outage)\b/i],
 ["Maintenance",/\b(?:failures?|maintenance|breakdowns?|complaints?|repair works?)\b/i],
 ["Emergency notes",/\b(?:emergency (?:notes?|procurement|works?))\b/i],
 ["Spares",/\b(?:spares?|inventory|stock balances?|material codes?|stock report)\b/i],
 ["Budget",/\b(?:budgets?|budgetary allocation|bu?gt)\b/i],
 ["Correspondence",/\b(?:letters?|correspondence|circulars?|memorandum|covering letter|reminder)\b/i],
 ["Meetings",/\b(?:minutes of (?:the )?meeting|mom|action taken report)\b/i],
 ["Certificates",/\b(?:certificates?|service entry sheets?|ses)\b/i],
 ["Equipment",/\b(?:equipment|machinery|gearbox|gratings?|deaerator|vacuum system)\b/i]
];
const assets=[
 ["LPBP actuators",/\blpbp actuators?\b/i],["HPBP actuators",/\bhpbp actuators?\b/i],
 ["UF membranes",/\b(?:uf|ultra\s?filtration)\s*(?:membranes?|system|plant)\b/i],
 ["RO membranes",/\b(?:ro|reverse osmosis)\s*(?:membranes?|system|plant)\b/i],
 ["Acid unloading tanks",/\b(?:acid unloading|hcl storage|bulk acid tank|rubber lining)\b/i],
 ["HCl fume absorbers",/\b(?:hcl|acid) fumes? absorbers?\b/i],
 ["Alkali storage",/\balkali (?:storage|tanks?)\b/i],
 ["DM water transfer pumps",/\bdm water transfer pumps?\b/i],
 ["Dosing pumps",/\bdosing pumps?\b/i],
 ["Sludge disposal pumps",/\bsludge disposal pumps?\b/i],
 ["Condensate extraction pumps",/\b(?:cep|condensate extraction pumps?)\b/i],
 ["Vacuum pumps",/\bvacuum pumps?\b/i],
 ["Plate heat exchangers",/\b(?:phe|plate heat exchangers?)\b/i],
 ["Chlorination",/\bchlorination\b/i],
 ["DM Plant",/\b(?:dm plant|deminerali[sz]ation plant)\b/i],
 ["Steam turbines",/\b(?:(?:main|steam) )?turbines?\b/i],
 ["Condenser",/\bcondensers?\b/i],["HPSU-HPU",/\b(?:hpsu|hpu)\b/i],
 ["Pumps",/\bpumps?\b/i],["Valves",/\bvalves?\b/i],["Bearings",/\b(?:bearings?|baerings?)\b/i],["Filters",/\b(?:epe filters?|filter elements?)\b/i],
 ["Gaskets",/\bgaskets?\b/i],["Pipelines",/\bpipelines?\b/i],["Mechanical seals",/\bmechanical seals?\b/i]
];
const clean=v=>String(v||"").normalize("NFKC").replace(/[._/\\:–—()-]+/g," ").replace(/\s+/g," ").trim();
function singleRef(text,re){
 const values=[...new Set(Array.from(text.matchAll(re),m=>m[1]))];
 return values.length===1?values[0]:""
}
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


export function classify(name,folder,text="",hint=""){
 const stem=clean(name.replace(/\.[^.]+$/,"")),parents=folder.split("/").reverse().map(clean),body=clean(text.slice(0,60000)),lead=body.slice(0,450);
 const parts=[stem,...parents,body],full=parts.join(" ");
 const sensitive=/\b(?:e sr|esr|service books?|pay slips?|salary|staff|employees?|aadhaar|aadhar|pan card|cl s|leave|el applications?|joining|relieving|medical|personnel|personal|bank account|passwords?)\b/i.test([stem,...parents,lead].join(" "));
 // A named procurement file in a staff folder is still an office document.
 const exact=[
  [/\b(?:bom|bill of materials?)\b/i,"Drawings/Bill of materials"],
  [/\b(?:rain\s*coats?|rain\s*suits?|safety shoes?|safety helmets?|ppe|uniforms?|thermal suits?)\b/i,"Safety & workwear"],
  [/\b(?:engs?|engineers?|aees?|dees?|staff|employee) (?:list|details)|\bwork allocation\b/i,"Staff administration"],
  [/\btemp(?:orary)? adv(?:ance)?s?\b/i,"Temporary Advances"],
  [/\b(?:compar[ai]tive statement|quotation comparison)\b/i,"Tenders"],
  [/\b(?:propreitory|proprietary|proprietory) (?:forms?|certificate)\b/i,"Procurement forms"],
  [/\b(?:estimate|estimates|scope of work)\b/i,"Estimates"],
  [/\b(?:gate passes?|gate pass)\b/i,"Gate passes"],
  [/\b(?:test certificate|service certificate|completion certificate)s?\b/i,"Certificates"],
  [/\b(?:work allocation|joining report|relieving report)\b/i,"Staff administration"],
  [/\b(?:quo|quotations?|rfq)\b/i,"Tenders"],
  [/\b(?:spares?|inventory)\b/i,"Spares"],
  [/\b(?:performance awards?|appreciation certificates?)\b/i,"Awards"],
  [/\b(?:attendance|duty roster|shift roster|staff roster)\b/i,"Staff administration"],
  [/\b(?:training|workshops?)\b/i,"Training"],
  [/\b(?:audit|audit objection)\b/i,"Audit"],
  [/\b(?:daily progress|monthly progress)\b/i,"Progress reports"]
 ].find(([pattern])=>pattern.test(stem))?.[1];
 const restricted=/\b(?:e sr|esr|service books?|pay slips?|salary|aadhaar|aadhar|pan card|medical|bank account|passwords?)\b/i.test([stem,...parents,lead].join(" "));
 const evidence=new Map();
 function offer(k,n,why){const prior=evidence.get(k)||{score:0,why:[]};prior.score+=n;prior.why.push(why);evidence.set(k,prior)}
 const drawing=/\.(?:dwg|dxf)$/i.test(name);
 if(drawing)offer("Drawings",100,"CAD extension");
 for(let [k,re] of rules){
  const boost=["PR","PO","WO"].includes(k)?0:1;
  if(re.test(stem))offer(k,10+boost,"file name");
  let depth=parents.findIndex(p=>re.test(p));
  if(depth>=0)offer(k,Math.max(3,6-depth),"folder");
  if(re.test(lead))offer(k,7+boost,"opening text");
  else if(re.test(body))offer(k,3,"document text")
 }
 if(/\b(?:tax invoice|invoice no|invoice number|bill no)\b/i.test(lead))offer("Invoices",7,"invoice heading");
 if(/\b(?:drawing|drg|dwg) (?:number|no|title)\b/i.test(lead))offer("Drawings",8,"drawing heading");
 if(/\b(?:opening|adjustment|extension) of (?:a )?temp(?:orary)? adv/i.test(lead))offer("Temporary Advances",8,"advance heading");
 if(/\bannual maintenance contract/i.test(full))evidence.delete("Maintenance");
 const known=[];
 for(let p of [stem,lead,...parents,body]){
  let match=assets.find(([,re])=>re.test(p));
  if(match&&!known.includes(match[0]))known.push(match[0])
 }
 const equipment=known[0]||"";
 if(equipment)offer("Equipment",5,"equipment name");
 let pr=singleRef(stem+" "+body,/\b(?:pr|p r|purchase requisition)(?:\s*(?:no|number|ref))?\s*#?\s*(\d{6,14})\b/gi);
 let po=singleRef(stem+" "+body,/\b(?:po|p o|purchase order)(?:\s*(?:no|number|ref))?\s*#?\s*(\d{6,14})\b/gi);
 if(pr)offer("PR",2,"PR number");
 if(po)offer("PO",2,"PO number");
 const ranked=[...evidence].sort((a,b)=>b[1].score-a[1].score),best=ranked[0],second=ranked[1];
 let category="Others",reason="No reliable match";
 if(sensitive)reason="Possible personnel or private file · administrator review";
 else if(best&&best[1].score>=5){
  if(second&&best[1].score===second[1].score)reason="Mixed signals · "+best[0]+" / "+second[0];
  else{category=best[0];reason=category+" · "+best[1].why.join(", ")}
 }
 if(!sensitive&&/^45\d{8}$/.test(stem)&&evidence.has("PO")){category="PO";reason="Purchase order number and document text"}
 if(!sensitive&&/^(?:bearings?|baerings?)$/i.test(stem)){category="Spares";reason="Bearing inventory"}
 if(category==="PR"&&!pr&&/^\d{6,14}$/.test(stem))pr=stem;
 if(category==="PO"&&!po&&/^\d{6,14}$/.test(stem))po=stem;
 if(exact&&!restricted){category=exact;reason="Specific document title · "+category}
 if(!restricted&&(/^(?:dwg|dxf)$/i.test(name.split(".").pop())||/\b(?:drawings?|drgs?|dwgs?)\b/i.test(stem))){category="Drawings";reason="Engineering drawing title or format"}
 const target=relatedFolder(name,text);
 const allowed=new Set([...rules.map(([key])=>key),"Others"]);
 if(!restricted&&!sensitive&&(target||allowed.has(hint))){
  category=allowed.has(hint)?hint:target;
  reason="Document heading or title · "+category
 }
 const eq=sensitive?"":equipment;
 const folderName=category+((category==="Equipment"||category==="Drawings")&&eq?"/"+eq:"");
 return {Folder:folderName,Equipment:eq,"PR number":sensitive?"":pr,"PO number":sensitive?"":po,Tags:[category,eq].filter(Boolean).join(", "),"Filed by":reason}
}

