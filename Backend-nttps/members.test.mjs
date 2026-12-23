// Execute actual middleware with synthetic roles and a local datastore. No network requests.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";
import crypto from "node:crypto";
const read=file=>readFileSync(new URL(file,import.meta.url),"utf8");
const routes={},app={use:f=>routes.guard=f,get:(path,...a)=>routes[path]=a.at(-1),post:(path,...a)=>routes[path]=a.at(-1)};
let owner=false,grants=[],mailCount=0;
const db={storage:{from(){}},from(table){return {select(){return this},eq(){return this},maybeSingle(){return {data:table==="tmcam_owner"&&owner?{}:table==="users"?{role:"admin"}:null}},then(resolve){resolve({data:grants})},upsert(){return {}}}}};
const server=read("server.js");
vm.runInNewContext(server.slice(server.indexOf("const publicRoutes"),server.indexOf('app.use("/uploads"')),{app,supabase:db,authenticateToken:(req,res,fn)=>fn()});
function run(f,opts){
 const req={method:"GET",user:{role:"viewer",smartOnly:true,email:"user@example.invalid"},...opts};
 return new Promise((resolve,reject)=>{
  const res={set(){},status(s){this.s=s;return this},json(){resolve(this.s||200)},sendStatus:resolve};
  Promise.resolve(f(req,res,()=>resolve("allowed"))).catch(reject)
 })
}
assert.equal(await run(routes.guard,{path:"/records"}),403);
assert.equal(await run(routes.guard,{path:"/smart"}),"allowed");
const admin={user:{role:"admin",email:"owner@example.invalid"},path:"/smart/members"};
assert.equal(await run(routes.guard,admin),403);owner=true;
assert.equal(await run(routes.guard,admin),"allowed");
vm.runInNewContext(read("smart.js").replace(/^import .*$/gm,"").replace("export function","function")+"\nsmartOffice(app,db)",{app,db,multer:()=>{},attachIntake(){},attachPDFRegister(){}});
grants=[{id:"1",version:1,body:{Division:"Test",Status:"Active"}}];
assert.equal(await run(routes["/smart/members"],{}),403);
assert.equal(await run(routes["/smart/plan"],{body:{id:"plan-"+"a".repeat(36),version:0,body:{Title:"Work",Division:"Test",Status:"Planned"}}}),403);
vm.runInNewContext(read("auth-codes.js").replace(/^import .*$/gm,"").replace("export function","function")+"\nregisterCodeRoutes(app,db,{normalizeEmail:x=>x,secret:randomUUID()})",{app,db,randomUUID:crypto.randomUUID,createHmac:crypto.createHmac,randomInt:crypto.randomInt,AbortSignal,process:{env:{TMCAM_MAIL_KEY:crypto.randomUUID()}},fetch:async()=>{mailCount++;return {ok:true}}});
db.from=(original=>table=>table==="users"?{select(){return this},eq(){return this},maybeSingle(){return {data:null}}}:original(table))(db.from);
const request={body:{email:"test@example.invalid"}};
grants=[];assert.equal(await run(routes["/register-send-otp"],request),200);assert.equal(mailCount,0);
grants=[{id:"1",version:2,body:{Division:"Test",Status:"Active"}}];
assert.equal(await run(routes["/register-send-otp"],request),200);assert.equal(mailCount,1);
console.log("Owner gate, Classic isolation, member and note permissions and invitation delivery eligibility passed.");
