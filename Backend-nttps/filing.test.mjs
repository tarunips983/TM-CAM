import {classify} from "./filing.mjs";
import assert from "node:assert/strict";
const tests=[
 ["abc.pdf","","DRAWING No. A-104 Rev 02. LPBP actuator PO No. 4500000001","Drawings/LPBP actuators"],
 ["abc.pdf","","Minutes of meeting on PR No. 1000012345","Meetings"],
 ["abc.pdf","","Invoice No. 2026-A for PO No. 4500000001","Invoices"],
 ["abc.pdf","","Work completion certificate for PR No. 1000012345","Certificates"],
 ["abc.pdf","","Failure report of valve assembly","Maintenance"],
 ["abc.pdf","","Equipment manual of vacuum pumps","Equipment/Vacuum pumps"],
 ["4500000001.pdf","","PR and PO","PO"],
 ["baerings.xlsx","","","Spares"],
 ["Appendix - EPE filters.xls","","","Equipment/Filters"],
 ["batch AEEs list.xlsx","","","Staff administration"],
 ["Performance award.doc","","","Awards"],
 ["Rain coat and Rain suit.docx","Eng Staff","","Safety & workwear"],
 ["salary estimate.docx","Staff","","Others"],
 ["01-PP-0-BOM(OLD PP).pdf","PO","","Drawings/Bill of materials"],
 ["Temp adv approval SAP copy.pdf","","Estimate","Temporary Advances"],
 ["Primary water pump spares.pdf","","Invoices","Spares"],
 ["Comparitive statement.xlsx","","","Tenders"],
 ["001.pdf","TM&CAM Sharing 52/Temporary advance & Imprest","","Temporary Advances"],
 ["123.pdf","","Opening of Temp. Adv. for the purchase of a dosing pump","Temporary Advances"],
 ["PUMP-101.dwg","DM Plant","","Drawings/Pumps"],
 ["test.pdf","","Drawing No: 3124 - DM Water Transfer Pump","Drawings/DM water transfer pumps"],
 ["A.docx","UF Membrane","","Equipment/UF membranes"],
 ["document.pdf","BHEL bills","TAX INVOICE PO number 4500031403","Invoices"],
 ["0012345678.pdf","PR PDFs","","PR"],
 ["sample.doc","TEMP ADVANCE","","Temporary Advances"],
 ["table.xlsx","","Capital Budget proposal","Budget"],
 ["SD-IV.pdf","DM Plant","purchase requisition 1000062022","PR"],
 ["meeting.docx","","Minutes of Meeting","Meetings"],
 ["ABC.pdf","","","Others"],
 ["misc.pdf","TM&CAM Sharing 52","Staff salary adjustment invoice","Others"],
 ["SD IV.docx","Drawings","PR 0080900021","PR"],
 ["pump.dxf","","","Drawings/Pumps"],
 ["AVC.xlsx","AMC 2025-26","","AMC"],
 ["invoice.pdf","","purchase order 12345678","Invoices"],
 ["report.pdf","","Emergency note for replacement of valves","Emergency notes"],
 ["unrelated.zip","TM&CAM Sharing 52","","Others"]
];
let count=0;
for(let [name,path,text,expected] of tests){let r=classify(name,path,text);if(r.Folder!==expected){console.log(name,r.Folder,"wanted",expected);count++}}
assert.equal(count,0);
assert.equal(classify("0012345678.pdf","PR PDFs")["PR number"],"0012345678");
assert.equal(classify("file.pdf","","PO No. 4500031403")["PO number"],"4500031403");
assert.equal(classify("file.pdf","","PR 0000001 PR 0000002")["PR number"],"");
console.log(tests.length+" routes and three reference checks passed");
