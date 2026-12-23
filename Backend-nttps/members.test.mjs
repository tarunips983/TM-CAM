// Execute actual middleware with synthetic roles and a local datastore. No network requests.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";
import crypto from "node:crypto";
const read=file=>readFileSync(new URL(file,import.meta.url),"utf8");
const routes={},app={use:f=>routes.guard=f,get:(path,...a)=>routes[path]=a.at(-1),post:(path,...a)=>routes[path]=a.at(-1)};
let response,owner=false,grants=[],mailCount=0;
const db={storage:{from(){}},from(table){return {select(){return this},eq(){return this},maybeSingle(){return {data:table==="tmcam_owner"&&owner?{}:table==="users"?{role:"admin"}:null}},then(resolve){resolve({data:grants})},upsert(){return {}}}}};
const server=read("server.js");
vm.runInNewContext(server.slice(server.indexOf("const publicRoutes"),server.indexOf('app.use("/uploads"')),{app,supabase:db,authenticateToken:(req,res,fn)=>fn()});
function run(f,opts){
 const req={method:"GET",user:{role:"viewer",smartOnly:true,email:"user@example.invalid"},...opts};
 return new Promise((resolve,reject)=>{
  const res={set(){},status(s){this.s=s;return this},json(v){response=v;resolve(this.s||200)},sendStatus:resolve};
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
const plan={id:"plan-"+crypto.randomUUID(),version:0,body:{type:"Notes",Title:"Task",Division:"Test",Date:"2026-12-23",Status:"Planned",Owner:"",Priority:"Normal","Due date":"","PR number":"","PO number":"",Remarks:"",steps:[{text:"review",done:false}]}};
let savedPlan;
db.rpc=async(name,p)=>{assert.equal(name,"tmcam_save_batch");savedPlan=p.entries[0];return {error:null}};
grants[0].body.Notes="Edit";
assert.equal(await run(routes["/smart/plan"],{body:plan}),200);
assert.equal(savedPlan.body.Division,"Test");
assert.equal(await run(routes["/smart/plan"],{body:{...plan,body:{...plan.body,Division:"Other"}}}),403);
assert.equal(await run(routes["/smart/members"],{}),403);
grants[0].body.Notes="View";
assert.equal(await run(routes["/smart/plan"],{body:plan}),403);
grants[0].body.Notes="Edit";grants[0].body.Status="Inactive";
assert.equal(await run(routes["/smart/plan"],{body:plan}),403);
console.log("Scoped note editing, read-only downgrade and revocation passed.");
const bcrypt={hash:async()=>crypto.randomUUID(),compare:async(a,b)=>a===b};
vm.runInNewContext(read("auth-codes.js").replace(/^import .*$/gm,"").replace("export function","function")+"\nregisterCodeRoutes(app,db,{normalizeEmail:x=>x,secret:randomUUID(),isStrongPassword:()=>true,bcrypt})",{app,db,bcrypt,Buffer,randomUUID:crypto.randomUUID,createHmac:crypto.createHmac,randomInt:crypto.randomInt,randomBytes:crypto.randomBytes,AbortSignal,process:{env:{}},fetch:async()=>{mailCount++;throw Error()}});
let stored,used=0;
const email="test@example.invalid",request={body:{email}},actor={...admin,isOwner:true,body:{email}};
db.from=(original=>table=>{
 if(table==="users")return {select(){return this},eq(){return this},maybeSingle(){return {data:{role:"viewer"}}}};
 if(table==="tmcam_codes")return {select(){return this},eq(k,v){if(k==="digest")this.digest=v;return this},maybeSingle(){return {data:stored?.digest===this.digest?stored:null}},upsert(row){stored=row;return {}}};
 return original(table)
})(db.from);
db.rpc=async(name,p)=>{assert.equal(name,"tmcam_finish_setup");assert.equal(p.p_digest,stored.digest);used++;stored=null;return {data:true}};
const issue=routes["/smart/member-link"],finish=routes["/member-setup"];
assert.equal(await run(routes["/register-send-otp"],request),410);
assert.equal(await run(issue,request),403);
assert.equal(await run(issue,{...actor,body:{email:admin.user.email}}),400);
grants=[];assert.equal(await run(issue,actor),403);
grants=[{id:"1",version:1,body:{Division:"Test",Status:"Active"}}];
assert.equal(await run(issue,actor),200);
const token=response.token,pass=crypto.randomUUID();
assert.ok(token.length===43&&!JSON.stringify(stored).includes(token));
const submit={body:{email,token,newPassword:pass,confirmPassword:pass}};
assert.equal(await run(finish,{body:{...submit.body,confirmPassword:""}}),400);
grants[0].version=2;
assert.equal(await run(finish,submit),400);
assert.equal(await run(issue,actor),200);submit.body.token=response.token;
assert.equal(await run(finish,submit),200);
assert.equal(await run(finish,submit),400);
assert.equal(used,1);assert.equal(mailCount,0);
// Existing members may use a separate Smart-only password without replacing their Classic one.
const classic=crypto.randomUUID();
db.from=(original=>table=>{
 if(["users","tmcam_member_passwords"].includes(table))return {select(){return this},eq(){return this},maybeSingle(){return {data:{id:1,role:"viewer",email,smart_only:false,password_hash:table==="users"?classic:pass}}}};
 return original(table)
})(db.from);
vm.runInNewContext(server.slice(server.indexOf('app.post("/login"'),server.indexOf("// STATIC FILES",server.indexOf('app.post("/login"'))),{app,loginRateLimit:null,clearLoginAttempts(){},normalizeEmail:e=>e,supabase:db,bcrypt,jwt:{sign:x=>x},JWT_SECRET:crypto.randomUUID(),console});
for(const password of [pass,classic]){
 assert.equal(await run(routes["/login"],{body:{email,password}}),200);
 assert.equal(response.token.smartOnly,password===pass);
 assert.equal(response.token.role,"viewer")
}
grants=[];assert.equal(await run(routes["/login"],{body:{email,password:pass}}),403);
console.log("Owner gate, private setup, no email, single use, Classic isolation and revocation passed.");
