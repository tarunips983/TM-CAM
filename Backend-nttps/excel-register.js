import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import jwt from "jsonwebtoken";
import Excel from "exceljs";
import multer from "multer";
import yauzl from "yauzl";

const indent = [
  ["S.NO"], ["PR No","pr_no"], ["Date","pr_date"], ["Description","work_name"], ["Amount","amount"],
  ["Budget head","budget_head"], ["PO NO","po_no"], ["Date2","pr_date2"], ["Name of the firm","firm_name"],
  ["Division","division_label"], ["Pg No","page_no"], ["Remarks","remarks"], ["High Value Spares","high_value_spares"]
];
const estimate = [
  ["S.No"], ["Description of the Work","description"], ["Division","division"], ["PR No","prNo"],
  ["Estimate Sanction No","estimateNo"], ["T. Spec No","tspec"], ["Name of the Firm/Contractor","contractor"],
  ["PO No","poNo"], ["Gross amount","grossAmount"], ["Amount (excluding EPF,ESI& GST)","netAmount"],
  ["LOA No","loaNo"], ["Billing documet No (SAP Invoice)","billingDoc"], ["M-Book No","mbookNo"],
  ["Reg Pg No","regPg"], ["Back Charging","backCharging"], ["Commencement and completion dates","dates"]
];
const summary = [
  ["Sl.No"], ["Description of the Work","description"], ["PR No","prNo"], ["Amount","amount"],
  ["2024-25"], ["2025-26"]
];
const temporary = [
  ["S.NO"], ["PR NO","pr"], ["Sanction No","sanction"], ["Division","division"], ["Name of the Work","description"],
  ["Name of the Dy EE","officer"], ["Sanctioned Amount","amount"], ["Sap Docment NO","sap"], ["Remarks","remarks"]
];
const vendor = [
  ["S.NO"], ["Name of the Contractor, Firm","description"], ["Vendor Code","vendor"], ["Phone Numbers"],
  ["General T&C D.NO, Dt:"], ["EPF No"], ["ESI No"], ["GST NO"], ["PAN NO"], ["Labour licese NO, Validity"],
  ["NSIC Validty"], ["Solvency Validty"], ["Net worth Certificate validity"]
];
const layouts = {
  "Estimates Pos": ["estimates",3,[...estimate,["LOA NO2","loa2"],["E-Office ReF","eOfficeRef"]]],
  "Indents": ["indents",1,indent],
  "Tem Advance": ["temporary",1,temporary,"Temporary Advances"],
  "Sheet2": ["vendors",1,vendor,"Contractors · Sheet2"],
  "Estimates 2025-26": ["estimates",1,estimate],
  "AMC 2025-26": ["estimates",1,[...estimate.slice(0,5),["Amount","amount"],...estimate.slice(5)]],
  "BM & AHP": ["estimates",2,summary],
  "TM & CAM": ["estimates",2,summary],
  "EM MRT I&C": ["estimates",2,summary],
  "General": ["estimates",1,[...estimate.slice(0,5),["Amount","amount"]]],
  "AMC 2024-25": ["estimates",2,estimate],
  "Sheet1": ["estimates",1,[...estimate.slice(0,8),["Estimate Amount","estimateAmount"],["PO Amount","poAmount"],...estimate.slice(10),["LOA NO2","loa2"]],"Estimate and PO Amounts · Sheet1"],
  "01.04.26": ["indents",1,indent]
};
const normalize = s => s.toLowerCase().replace(/[^a-z0-9]/g,"");
const headerless = new Set(["Sheet1","General"]);
const headingAliases = new Map([...indent,...estimate,["Work Name","work_name"],["PO Date","pr_date2"],["PR Date","pr_date"],["Estimate Amount","estimateAmount"],["PO Amount","poAmount"],["E-Office Ref","eOfficeRef"],["Estimate Sanction No.","estimateNo"],["Description of work","description"],["AMC Amount","amount"],["E-Office Reference","eOfficeRef"]].map(([label,key])=>[normalize(label),key]));

function cellText(value) {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0,10);
  if (typeof value === "object") {
    if (value.richText) return value.richText.map(part=>part.text).join("").trim();
    if ("result" in value) return cellText(value.result);
    return String(value.text ?? "").trim();
  }
  return String(value).trim();
}

function identify(columns, sheetName) {
  const labels = columns.map(normalize);
  const pr = labels.indexOf("prno");
  if (pr < 0) return null;
  const isIndent = labels.includes("budgethead");
  const amc = /^a\.?m\.?c\b/i.test(sheetName)&&labels.some(label=>["description","descriptionofwork","workname","nameofthework"].includes(label));
  if (!isIndent && !amc && !labels.some(label=>["descriptionofthework","estimatesanctionno"].includes(label))) return null;
  const lookup = isIndent ? new Map(indent.map(([label,key])=>[normalize(label),key])) : headingAliases;
  return [isIndent ? "indents" : "estimates",columns.map(label=>{
    const normalized=normalize(label);
    const description=["description","nameofthework","workname"].includes(normalized);
    return [label,(!isIndent&&description)?"description":lookup.get(normalized)];
  })];
}

function inspectArchive(buffer) {
  return new Promise((resolve,reject)=>{
    yauzl.fromBuffer(buffer,{lazyEntries:true},(error,zip)=>{
      if(error) return reject(new Error("Choose a valid Excel .xlsx file."));
      let expanded = 0;
      zip.on("error",reject).on("end",resolve).on("entry",entry=>{
        expanded += entry.uncompressedSize;
        if (expanded > 96 * 1024 ** 2 || zip.entryCount > 300 || entry.isEncrypted()) {
          zip.close();
          return reject(new Error("This workbook is too large or password protected."));
        }
        zip.readEntry();
      });
      zip.readEntry();
    });
  });
}

export async function readRegister(buffer) {
  await inspectArchive(buffer);
  const workbook = new Excel.stream.xlsx.WorkbookReader(Readable.from([buffer]),{
    worksheets:"emit",sharedStrings:"cache",styles:"cache",hyperlinks:"ignore"
  });
  const sheets = [];
  let rowCount = 0;
  for await (const sheet of workbook) {
    const name = sheet.name.trim();
    const known = Object.hasOwn(layouts,name) ? layouts[name] : null;
    const layout = {name,label:known?.[3] || name,kind:known?.[0],columns:[],rows:[],missing:[]};
    let mapping;
    let sawData = false;
    for await (const row of sheet) {
      if (!row.hasValues) continue;
      const cells = Array.from({length:Math.min(row.cellCount,80)},(_,i)=>cellText(row.getCell(i+1).value));
      if (!cells.some(Boolean)) continue;
      if (!mapping) {
        if (known && row.number >= known[1]) {
          if (headerless.has(name)) {
            mapping = known[2];
          } else {
            const columns = new Map(known[2].map(([label,key])=>[normalize(label),key]));
            if (!cells.some(label=>["prno","vendorcode"].includes(normalize(label)))) {
              throw new Error("Missing PR No or Vendor Code heading on sheet “"+name+"”.");
            }
            mapping = cells.map(label=>[label,columns.get(normalize(label))]);
          }
          if (row.number === known[1]) {
            layout.columns = mapping.filter(([label])=>label).map(([label,key])=>({label,key}));
            continue;
          }
        } else if (!known) {
          const guess = identify(cells,name);
          if (!guess) {sawData=true;continue;}
          [layout.kind,mapping]=guess;
          layout.columns=mapping.filter(([label])=>label).map(([label,key])=>({label,key}));
          continue;
        } else continue;
      }
      if (!layout.columns.length) layout.columns=mapping.filter(([label])=>label).map(([label,key])=>({label,key}));
      const fields = {};
      const values = mapping.map(([label,key],i)=>{
        const value = cells[i] || "";
        if (key && value) fields[key]=value;
        return value;
      });
      const raw = fields.pr_no || fields.prNo || fields.pr || fields.vendor || "";
      const refs = raw.match(/(?<![\d.])\d{6,}(?![\d.])/g);
      if (!refs?.length) {
        if (/^\d+[A-Za-z.]?$/.test(values[0]) || (layout.kind==="vendors" && fields.description)) layout.missing.push(row.number);
        continue;
      }
      if (++rowCount > 10000) throw new Error("Import at most 10,000 register rows at a time.");
      if (fields.amount) {
        const amount=fields.amount.replace(/[₹,\s]/g,"");
        if (/^-?\d+(\.\d+)?$/.test(amount)) fields.amount=amount;
        else delete fields.amount;
      }
      if (layout.kind==="estimates" && !fields.division && ["BM & AHP","TM & CAM","EM MRT I&C"].includes(name)) fields.division=name;
      layout.rows.push({row:row.number,raw,fields,values:Object.fromEntries(mapping.flatMap(([label],i)=>label && values[i] ? [[label,values[i]]] : []))});
    }
    if (sawData && !mapping) throw new Error("Missing register headings on sheet “"+name+"”.");
    if (mapping || known) {
      if (!layout.columns.length) layout.columns=known[2].map(([label,key])=>({label,key}));
      sheets.push(layout);
    }
  }
  if (!sheets.length) throw new Error("No register sheets were found.");
  const order = Object.keys(layouts);
  return sheets.sort((a,b)=>(order.indexOf(a.name)+1 || Infinity)-(order.indexOf(b.name)+1 || Infinity));
}

const upload = multer({storage:multer.memoryStorage(),limits:{fileSize:12 * 1024 ** 2,files:1}}).single("workbook");
export function registerExcelRoutes(app, db, secret) {
  app.post(["/excel-register/preview","/excel-register"],(req,res,next)=>{
    upload(req,res,error=>error ? res.status(400).json({message:"Choose an Excel file no larger than 12 MB."}) : next());
  },async(req,res)=>{
    if (!req.file || !/\.xlsx$/i.test(req.file.originalname)) return res.status(400).json({message:"Choose an Excel .xlsx workbook."});
    const preview = req.path.endsWith("/preview");
    const workbookHash = createHash("sha256").update(req.file.buffer).digest("hex");
    const actor = String(req.user.id);
    let expected = null;
    if (!preview) {
      try {
        const review = jwt.verify(req.body.reviewToken,secret,{algorithms:["HS256"],audience:"tmcam-excel-review",subject:actor});
        if (review.workbookHash !== workbookHash || !review.decision) throw new Error();
        expected = review.decision;
      } catch {
        return res.status(409).json({message:"Review this workbook before confirming the import."});
      }
    }
    let sheets;
    try { sheets=await readRegister(req.file.buffer); }
    catch(error){ return res.status(422).json({message:error.message || "The workbook could not be read."}); }
    const {data,error}=await db.rpc("tmcam_review_register",{
      p_sheets:sheets,p_actor:req.user.name || req.user.email,p_preview:preview,p_expected:expected
    });
    if(error){
      if(error.message==="REGISTER_REVIEW_STALE") return res.status(409).json({message:"The register changed since your preview. Review the workbook again."});
      console.error("Excel register import failed",error.code);
      return res.status(500).json({message:preview ? "Could not prepare the workbook review." : "Import could not be saved. Check the preview again before retrying."});
    }
    if (!preview) return res.json(data.report);
    const decisions = new Map(data.decisions.map(([sheet,row,add,destination])=>[JSON.stringify([sheet,row]),{add,destination}]));
    const reviewToken = jwt.sign({workbookHash,decision:data.decision},secret,{
      subject:actor,audience:"tmcam-excel-review",expiresIn:"15m",algorithm:"HS256"
    });
    res.json({
      reviewToken,
      report:data.report,
      sheets:sheets.map(sheet=>({
        name:sheet.name,label:sheet.label,kind:sheet.kind,columns:sheet.columns,
        rows:sheet.rows.map(({row,raw,values})=>({row,reference:raw,values,...decisions.get(JSON.stringify([sheet.name,row]))}))
      }))
    });
  });
  app.post("/excel-register/amc/assign",async(req,res)=>{
    const {year,estimateId}=req.body;
    if(typeof year!=="string" || !/^20\d{2}-\d{2}$/.test(year) || !/^\d{1,18}$/.test(String(estimateId))) {
      return res.status(400).json({message:"Select a financial year and an estimate with a PR number."});
    }
    const {data,error}=await db.rpc("tmcam_assign_amc",{p_year:year,p_estimate_id:estimateId});
    if(error) {
      const messages={AMC_YEAR_INVALID:"Enter a valid financial year.",AMC_ESTIMATE_NOT_FOUND:"Choose an active estimate with a valid PR number."};
      return res.status(messages[error.message]?422:500).json({message:messages[error.message]||"The AMC link could not be saved."});
    }
    return res.json({added:data});
  });
  app.get("/excel-register",async(req,res)=>{
    const {data,error}=await db.from("tmcam_excel_sheets").select("name,label,kind,columns").order("position");
    if(error) return res.status(500).json({message:"Could not open the register sheets."});
    res.json(data.filter(sheet=>sheet.kind!=="vendors" || req.user.role==="admin"));
  });
  app.get("/excel-register/:sheet",async(req,res)=>{
    const name=req.params.sheet;
    const {data:sheet,error:lookupError}=await db.from("tmcam_excel_sheets").select("kind").eq("name",name).maybeSingle();
    if(lookupError || !sheet) return res.sendStatus(lookupError ? 500 : 404);
    if(sheet.kind==="vendors" && req.user.role!=="admin") return res.sendStatus(403);
    const rows=[];
    for(let start=0;;start+=500){
      const {data,error}=await db.rpc("tmcam_read_register",{p_sheet:name}).range(start,start+499);
      if(error) return res.status(500).json({message:"Could not load this register."});
      rows.push(...data);
      if(data.length<500) return res.json(rows);
    }
  });
}
