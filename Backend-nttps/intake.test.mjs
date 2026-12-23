import assert from "node:assert/strict";
import {attachIntake} from "./intake.mjs";
let endpoint;
const stored=new Map(),rows=new Map();
const db={
 from(){return {select(){return this},eq(k,id){this.id=id;return this},maybeSingle(){return {data:rows.get(this.id)}}}},
 rpc(fn,{entries:[entry]}){assert.equal(fn,"tmcam_save_batch");assert.equal(entry.version,0);rows.set(entry.id,entry);return {data:"batch"}}
};
const bucket={upload(id,bytes){stored.set(id,bytes);return {error:null}}};
attachIntake((m,path,fn)=>{assert.equal(m,"post");assert.equal(path,"/intake");endpoint=fn},db,bucket,async req=>req.file);
async function test(name,folder,source,division){
 let result;
 const buffer=Buffer.from(source);
 const req={recordDivisions:["Test"],user:{email:"test@example.invalid"},body:{filename:name,folder,division},file:{buffer,size:buffer.length,originalname:name}};
 await endpoint(req,{json(o){result=o},status(n){throw Error("Status "+n)},sendStatus(n){throw Error("Status "+n)}},!division);
 return result
}
const first=await test("report.txt","work","Opening of temporary advance for purchase of pump");
assert.equal(first.folder,"Temporary Advances");assert.equal(first.method,"Text");
const second=await test("renamed.txt","Invoices","Opening of temporary advance for purchase of pump");
assert.equal(second.result,"Duplicate");assert.equal(stored.size,1);
const unknown=await test("new.txt","misc","Nothing in this paragraph specifies a destination.");
assert.equal(unknown.folder,"Others");
const pr=await test("report.csv","FY","Purchase requisition,number\nPR 0012345678,test");
assert.equal(rows.get(pr.id).body["PR number"],"0012345678");
assert.equal(rows.get(pr.id).body.type,"Documents");
assert.equal(rows.get(pr.id).body.Division,"");
assert.equal(rows.get(pr.id).body["Source folder"],"FY");
assert.equal(stored.size,3);
const filed=await test("valve.dwg","Drawings","test drawing","Test");
assert.equal(rows.get(filed.id).body.Division,"Test");
assert.equal(filed.folder,"Drawings/Valves");
await assert.rejects(test("document.txt","","example","Other"),/403/);
assert.deepEqual(await test("report.txt","","Opening of temporary advance for purchase of pump","Test"),{result:"Duplicate"});
assert.equal(stored.size,4);
console.log("Real text reader and simulated private storage passed.");
