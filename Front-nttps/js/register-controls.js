"use strict";

const divisionNames = new Map([
  ["TMCAM","TM & CAM"],["TMCAMDIVISION","TM & CAM"],
  ["BMAHP","BM & AHP"],["BMAHPDIVISION","BM & AHP"],
  ["EMMRTIC","EM, MRT & I&C"],["EMMRTCANDI","EM, MRT & I&C"],["EMMRTCI","EM, MRT & I&C"],
  ["GENERALEP","General, E&P"],
  ["CONSTELECT","Construction Electrical"],["CONSTELECTL","Construction Electrical"],["CONSTELEC","Construction Electrical"],
  ["CONSTMECHL","Construction Mechanical"],["CONSTMECH","Construction Mechanical"]
]);

function divisionName(value) {
  const label=String(value??"").trim().replace(/\s+/g," ").replace(/\s*&\s*/g," & ");
  const key=label.toUpperCase().replace(/[^A-Z0-9]/g,"");
  return key ? divisionNames.get(key)||label : "Unassigned";
}
function divisionOf(record,type) {
  return divisionName(type==="indents"?record.divisionLabel||record.subDivision:record.division);
}
function divisionOptions(records,getDivision) {
  const counts=new Map();
  for(const row of records) {
    const name=getDivision(row);
    counts.set(name,(counts.get(name)||0)+1);
  }
  return [...counts].sort(([a],[b])=>a.localeCompare(b));
}

function amcSheetYear(name) {
  const match=String(name).replace(/\./g,"").match(/^amc\s*(?:fy\s*)?(?:20)?(\d{2})\s*[-–—/]\s*(?:20)?(\d{2})$/i);
  if(!match||((Number(match[1])+1)%100)!==Number(match[2]))return "";
  return "20"+match[1]+"-"+match[2];
}

function currentFinancialYear() {
  const parts=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",year:"numeric",month:"numeric"})
    .formatToParts(new Date());
  const year=Number(parts.find(p=>p.type==="year").value);
  const month=Number(parts.find(p=>p.type==="month").value);
  const start=month>=4?year:year-1;
  return start+"-"+String(start+1).slice(-2);
}

function downloadRegisterCsv(filename,headings,records) {
  const encode=value=>{
    let text=String(value??"");
    if(/^[\s]*[=+@-]/.test(text)&&!/^[-+]?\d+(\.\d+)?$/.test(text))text="'"+text;
    return '"'+text.replace(/"/g,'""')+'"';
  };
  const lines=[headings,...records].map(row=>row.map(encode).join(","));
  const url=URL.createObjectURL(new Blob(["\ufeff"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;link.download=filename;
  document.body.append(link);
  link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
