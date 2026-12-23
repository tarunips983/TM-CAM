// Run with node Front-nttps/tests/smart.test.cjs. Synthetic inputs only.
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const code=fs.readFileSync(path.join(__dirname,"../js/plans.js"),"utf8")+"\n"+fs.readFileSync(path.join(__dirname,'../js/procurement.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../js/pdf-import.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../js/files.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../js/desk.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../js/smart.js'),'utf8').split('deskStart();')[0]
const setup=`
const assert=require('node:assert/strict')
class Element{
 constructor(s){this.tag=s;this.style={setProperty(){}};this.scrollTop=0;this.clientWidth=980;this.clientHeight=512;this.scrollWidth=2170;this.children=[];this.isConnected=true;this.classList={remove(){},add(){},contains(){return false},toggle(){}};this.files=[]}
 append(...x){this.children.push(...x)}
 replaceChildren(...x){this.children=x}
 add(x){this.append(x)}
 setAttribute(){}
 createTHead(){return this}
 insertRow(){return this}
 insertCell(){return this}
 createTBody(){return this}
 querySelector(){return this}
 showModal(){this.open=true}
 close(){this.open=false}
}
globalThis.window={addEventListener(){}};let elements={};globalThis.document={createElement:t=>new Element(t),querySelector:s=>elements[s]??=new Element(s)}
globalThis.Option=Element;globalThis.scrollTo=()=>{};globalThis.print=()=>{};globalThis.IntersectionObserver=class{observe(){}}

`
const checks=`
const matchMedia=()=>({matches:false});document.body=new Element();const localStorage={getItem(){return null},setItem(){}},cancelAnimationFrame=()=>{},ResizeObserver=class{observe(){}disconnect(){}};
admin=true;person='Test'
assert.equal(Object.keys(f).length,0);live=all=[{type:'Indents',Title:'Classic',_id:'old'},{type:'Indents',Title:'Water','Sub-division':'Water System',_id:'new'}];assert.equal(filtered().length,2);go('Indents');assert.equal(filtered().length,2);f['Sub-division']='Water System';assert.equal(filtered().length,1);f={};live=all=[]
let sheet={name:'PR',rows:[{line:1,cells:['PR no','Description','SAP Item No','Qty','Rate']},{line:2,cells:['0005','Test','010','5','2']},{line:3,cells:['0005','Test2','020','3','4']}]};
let r=prepare([guess(sheet)],'test')
console.log(r.map(x=>x.Result),r[0]?.Error,r[0]?.record?.Amount,r[0]?.record?.Ref)
assert.equal(r[0].record.Amount,22)
assert.equal(r[0].record.Ref,'0005')
assert.equal(calculate({type:'Invoices','Invoice amount':120,'Retention amount':4,'Applicable deductions':8})['Net payable amount'],108)
assert.equal(calculate({type:'PO','Basic value':50,Taxes:10,Freight:10}).Amount,70)
console.log(words(1234567.89))
all=live=types.map((type,i)=>({type,_id:i+1,Title:'sample','Sub-division':'Water System',Amount:200,Date:today(),Status:'Pending'}))
for(let t of Object.values(groups).flat()){go(t);if(types.includes(t)){edit({type:t});detail(live.find(x=>x.type===t));dialog.close()}}
go('Overview');compare(live);console.log('tested',types.length)

let old=legacy([[{id:1,prNo:'001',poNo:'003',workName:'Tests'}],[{id:2,prNo:'001',estimateNo:'E1'}],[],[[{name:'AMC 2026-27'},[{target_id:2,fields:{prNo:'001'}}]]]])
projectRegisters(old);assert.equal(old.length,5);console.log(old.map(x=>x.type))
live=[{...r[0].record,_id:'PR-0005',Division:'CAM'}]
assert.equal(prepare([guess(sheet)],'same')[0].Result,'Duplicate')
let change=guess({name:'PR',rows:[{line:1,cells:['PR No','Division']},{line:2,cells:['0005','TM&CAM']}]})
assert.equal(prepare([change],'change')[0].Result,'Review')
assert.equal(live[0].Division,'CAM')
assert.equal(calculate({type:'Budget','Original allocation':500,'Committed expenditure':130,'Actual expenditure':150})['Available balance'],220)
assert.equal(calculate({type:'Advances','Amount received':500,'Actual expenditure':630})['Excess expenditure'],130)
assert.equal(calculate({type:'Spares','Opening balance':9,'Received quantity':3,'Issued quantity':4})['Available balance'],8)
assert.throws(()=>dateValue('31-02-2026'))
assert.equal(fy('2026-03-31'),'2025-26')
assert.equal(fy('2026-04-01'),'2026-27')
live=[{type:'Indents',Title:'DM plant repairs'}]
assert.equal(waterCandidates().length,1)
live=all=["Others","Temporary Advances","Drawings/DM Plant","Equipment/Pumps"].map((Folder,i)=>({type:"Documents",Folder,Title:"Example "+i,_id:"document"+i,Category:"File"}))
go("Others");assert.equal(deskRows.length,1);assert.equal(deskRows[0].Folder,"Others")
go("Drawings");assert.ok(deskRows.some(x=>x.Folder==="Drawings/DM Plant"))
go("Advances");assert.ok(deskRows.some(x=>x.Folder==="Temporary Advances"))
openFiles("Drawings");assert.equal(deskRows.length,1);assert.equal(deskRows[0].Folder,"Drawings/DM Plant")
openFiles("Temporary Advances");assert.equal(deskRows.length,1)
stageFile({name:"pump.pdf",webkitRelativePath:"Work/DM Plant/pump.pdf",size:2048})
stageFile({name:"sample.exe",size:111})
assert.equal(queue[0].folder,"Work/DM Plant");assert.equal(queue[1].state,"Skipped");queue=[]

assert.equal(statusGroup({Status:'Pending','Due date':'2000-01-01'}),'Overdue')
assert.equal(displayValue({Amount:0},'Amount'),'₹0')
assert.equal(displayValue({'Expiry date':'2027-01-10'},'Due date'),'2027-01-10')
const deliveryPO={type:"PO",Date:"2026-02-26",Source:"PDF import",Amount:100,"Delivery period":"Material shall be supplied with in 20 weeks from the date of Purchase Order. However please expedite."};
assert.equal(procurement.suggested(deliveryPO),"2026-07-16")
assert.equal(procurement.suggested({...deliveryPO,"Delivery period":"within 20 weeks from date of approval."}),"")
assert.equal(procurement.delivery(deliveryPO).state,"No date")
assert.equal(procurement.delivery({...deliveryPO,"Scheduled delivery date":plus(today(),30)}).state,"Due in 30 days")
assert.equal(procurement.delivery({...deliveryPO,"Scheduled delivery date":plus(today(),31)}).state,"Later")
assert.equal(procurement.delivery({...deliveryPO,"Scheduled delivery date":plus(today(),-1)}).state,"Overdue")
assert.equal(procurement.delivery({...deliveryPO,"Scheduled delivery date":plus(today(),-1),"Revised delivery date":today()}).state,"Due in 30 days")
assert.equal(late({"Expected completion":""}),false)
const sampleLine={Code:"0008",Unit:"NO",Quantity:2,Received:1,Rate:4,Per:100,"Unit price":500}
const updated=calculate({...deliveryPO,lines:[{...sampleLine},{...sampleLine,Unit:"KG"}]})
assert.equal(updated.Amount,100)
assert.equal(updated["Ordered quantity"],undefined)
assert.equal(updated["Balance quantity"],undefined)
assert.equal(updated.lines[0]["Unit price"],400)
assert.equal(procurement.delivery(updated).partial,true)
assert.equal(procurement.delivery({...updated,lines:[{...sampleLine,Received:2}]}).state,"Received")
assert.throws(()=>calculate({...deliveryPO,lines:[{...sampleLine,Received:"invalid"}]}))
const mix=procurement.index([["A","2025-01-01","NO",1],["B","2025-02-01","KG",2],["C","2025-03-01","NO",3],["D","2025-03-02","NO",4,"Cancelled"]].map(([Ref,Date,Unit,Rate,Status])=>({Ref,Date,Status,lines:[{...sampleLine,Unit,Rate}]})))
assert.equal(mix.lines.length,3)
assert.equal(mix.lines[1].previous,undefined)
assert.equal(mix.lines[2].previous.rate,1)
const proj=[{type:"PO",Title:"Example",Date:"2026-02-26","PR number":"00003","PR date":"2025-02-19",Amount:77}]
projectRegisters(proj);assert.equal(proj[1].Date,"2025-02-19");assert.equal(proj[1].Amount,"")
console.log("Delivery dates, partial receipts, mixed units, PO values and rate history passed.")
let large=Array.from({length:3341},(_,i)=>({_id:'row'+i,type:'PR',Title:'Work '+i,Amount:i}))
live=all=large; f={};go('Master work')
assert.equal(deskRows.length,3341)
assert.equal(printableTable(['Header'],[[1],[2]]).textContent,'2')
assert.ok(deskCols.includes('PR number'))
deskPosition=799;mode='Cards';draw();assert.equal(deskRows.length,3341);assert.equal(visibleRows[0]._id,deskRows[799]._id);mode='Table';draw();assert.equal(visibleRows[0]._id,deskRows[799]._id)

`
vm.runInNewContext(setup+'\n'+code+'\n'+checks,{require,console,structuredClone,crypto})
