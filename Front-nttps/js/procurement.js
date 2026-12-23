"use strict";
// Purchase-only views. All results use the division-scoped records already loaded by Smart Office.
const procurement=(()=>{
 const tabs=["Deliveries","Material rates"];
 const pretty=d=>/^\d{4}-\d\d-\d\d$/.test(d)?d.split("-").reverse().join("."):"—";
 const number=x=>x["PO number"]||x.Ref||"";
 const unitRate=r=>r.Rate!=null&&r.Rate!==""?num(r.Rate):r["Unit price"]!=null&&r["Unit price"]!==""?num(r["Unit price"])/(num(r.Per)||1):null;
 const price=n=>n==null?"—":"₹"+n.toLocaleString("en-IN",{maximumFractionDigits:6});
 const key=r=>norm(r.Code)&&norm(r.Unit)?JSON.stringify([norm(r.Code),norm(r.Unit)]):"";
 const remaining=r=>Number((num(r.Quantity)-num(r.Received)).toFixed(8));
 function suggested(x){
  const t=x["Delivery period"]||"";
  if(x["Scheduled delivery date"]||x["Revised delivery date"]||x._source==="Linked"||pretty(x.Date)==="—"||!Number.isFinite(Date.parse(x.Date)))return "";
  if(/working|business|earlier|later|whichever|approval|advance|instalment|installment|phase|\bor\b/i.test(t))return "";
  const spans=t.match(/\b\d+\s*(?:weeks?|days?|months?)\b/gi)||[];
  const m=t.match(/(?:^|\bwith\s*in\s+)(\d{1,3})\s*(weeks?|days?)\s+from\s+(?:the\s+)?(?:date\s+of\s+(?:the\s+)?)?(?:purchase order|p\.?\s*o\.?)(?:\s+date)?(?=[.,;\s]*$|[.;]\s)/i);
  if(!m||spans.length!==1||!+m[1])return "";
  return plus(x.Date,+m[1]*(/^w/i.test(m[2])?7:1))
 }
 function delivery(x){
  const d=x["Revised delivery date"]||x["Scheduled delivery date"]||x["Due date"]||"";
  const delta=days(d);
  const lines=x.lines||[],received=lines.length?lines.every(r=>num(r.Quantity)>0&&remaining(r)===0):num(x["Ordered quantity"])>0&&num(x["Ordered quantity"])===num(x["Received quantity"]);
  const partial=lines.some(r=>num(r.Received)>0)||num(x["Received quantity"])>0;
  const state=done(x)?"Closed":received||(!partial&&x["Actual delivery date"])?"Received":!Number.isFinite(delta)?"No date":delta>0?"Overdue":delta>=-30?"Due in 30 days":"Later";
  return {d,delta,state,partial,open:!["Received","Closed"].includes(state)}
 }
 function update(x){
  const y=structuredClone(x),lines=y.lines||[],grid=box("fields"),fields={},receipts=[];
  const issue=E("p","","bad");
  for(const k of ["Scheduled delivery date","Revised delivery date","Actual delivery date","Follow-up date","Owner","Next action"]){
   const c=fields[k]=input(x[k]||"",/date$/.test(k)?"date":"text");
   if(x[k]&&!c.value)c.title="Original value · "+x[k];
   grid.append(label(k,c))
  }
  const suggest=suggested(x);
  const info=box("panel",E("b",name(x)),E("small",[x.Vendor,pretty(x.Date),x["Delivery period"]].filter(Boolean).join(" · ")));
  if(suggest)info.append(btn("Use suggested date · "+pretty(suggest),()=>{fields["Scheduled delivery date"].value=suggest}),E("small","Calculated from PO date and delivery period. Verify the terms before saving."));
  const items=box("po-receipts");
  if(lines.length){
   items.append(E("h3","Cumulative receipts"),E("small","Enter the total received so far for each item. Verify against the receipt documents."));
   for(const [i,r] of lines.entries()){
    let c=input(r.Received??"","number"),balance=E("b");
    c.min="0";c.max=String(num(r.Quantity));c.step="any";c.placeholder="0";
    c.oninput=()=>{balance.textContent="Balance "+remaining({...r,Received:c.value})+" "+(r.Unit||"");balance.className=c.validity.valid?"good":"bad"};
    c.oninput();receipts.push(c);
    items.append(box("receipt-line",box("",E("b",r.Description||"Item "+(i+1)),E("small",[r.Code,"Ordered "+r.Quantity+" "+(r.Unit||"")].filter(Boolean).join(" · "))),label("Received "+(i+1),c),balance))
   }
  }
  const submit=btn("Save delivery",async()=>{
   try{
    for(const [k,c] of Object.entries(fields)){
     if(!c.validity.valid||c.type==="date"&&x[k]&&!/^\d{4}-\d\d-\d\d$/.test(x[k])&&!c.value)throw Error("Check "+k.toLowerCase()+".");
     y[k]=c.value.trim()
    }
    if(x.Date&&pretty(x.Date)!=="—"&&["Scheduled delivery date","Revised delivery date","Actual delivery date"].some(k=>y[k]&&y[k]<x.Date))throw Error("A delivery date cannot precede the purchase order.");
    if(y["Actual delivery date"]>today())throw Error("Actual delivery cannot be in the future.");
    for(const [i,c] of receipts.entries()){
     if(!c.validity.valid)throw Error("Item "+(i+1)+" · Enter a received quantity between 0 and "+c.max+" "+(lines[i].Unit||"units")+".");
     if(c.value===""&&num(x.lines[i].Received)>0)throw Error("Item "+(i+1)+" · Enter 0 to clear the previous receipt.");
     lines[i].Received=c.value===""?"":Number(c.value);lines[i].Balance=remaining(lines[i])
    }
    if(lines.length){
     if(y["Actual delivery date"]&&lines.some(r=>remaining(r)>0))throw Error("Use actual delivery date only after all items are received.");
     quantities(y)
    }
    submit.disabled=true;await save([y])
   }catch(e){issue.textContent=e.message}finally{submit.disabled=false}
  },"primary");
  modal("Delivery · PO "+number(x),info,grid,items,issue,row(submit,btn("Cancel",()=>dialog.close())),E("small","Updates Smart Office only. PO value, attachments and order status are unchanged."))
 }
 function quantities(x){
  const a=x.lines;
  if(!a?.length)return;
  if(new Set(a.map(r=>norm(r.Unit))).size!==1||a.length>1&&!norm(a[0].Unit)){
   for(const k of ["Ordered quantity","Received quantity","Balance quantity"])delete x[k];
   return
  }
  x["Ordered quantity"]=Number(sum(a,"Quantity").toFixed(8));
  x["Received quantity"]=Number(sum(a,"Received").toFixed(8));
  x["Balance quantity"]=remaining({Quantity:x["Ordered quantity"],Received:x["Received quantity"]})
 }
 function index(orders){
  const lines=[],groups=new Map();
  for(const x of orders){
   if(norm(x.Status)==="cancelled")continue;
   for(const r of x.lines||[]){
    const rate=unitRate(r),id=key(r),item={x,r,rate,id};
    lines.push(item);
    if(!id||rate==null||!Number.isFinite(rate)||rate<0||pretty(x.Date)==="—")continue;
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(item)
   }
  }
  for(const group of groups.values()){
   group.sort((a,b)=>b.x.Date.localeCompare(a.x.Date));
   for(const v of group)v.previous=group.find(t=>t.x.Date<v.x.Date&&number(t.x)!==number(v.x))
  }
  return {lines,groups}
 }
 function change(v){
  if(!v.previous?.rate||v.rate==null)return "—";
  const d=(v.rate/v.previous.rate-1)*100;
  return (d>0?"+":"")+d.toFixed(2)+"%"
 }
 function history(v,groups){
  const group=groups.get(v.id)||[];
  const panel=modal("Price history · "+v.r.Code,E("p",v.r.Description),E("small","Dated PO lines with the same material code and unit in this view. Compare specifications, taxes and freight before using a rate."));
  panel.append(table(["PO date","Order","Vendor","Quantity","Per unit","Change","Item value"],group.map(t=>[pretty(t.x.Date),btn(number(t.x),()=>detail(t.x)),t.x.Vendor,t.r.Quantity+" "+t.r.Unit,price(t.rate),change(t),t.r.Value==null?"—":money(t.r.Value)])))
 }
 function screen(rows){
  const materials=view==="Material rates",orders=rows.filter(x=>x.type==="PO"),{lines,groups}=index(materials?orders:[]);
  const base=materials?lines:orders.map(x=>({x,...delivery(x)}));
  const terms=input(deskTerm,"search");terms.placeholder=materials?"Code, description, part, vendor, PO…":"PO, PR, vendor, equipment, owner…";terms.setAttribute("aria-label","Search "+view);
  const tabs=box("po-tabs"),summary=E("small"),list=box("po-list"),footer=row(),panel=box("panel po-desk");
  const states=materials?["All","With history","Price up","Price down","Missing code"]:["All","Open","Overdue","Due in 30 days","No date","Part received","Received","Closed"];
  const orderBy=opt(materials?["Highest rate","Biggest increase"]:["Latest PO","Highest value"],"",materials?"Latest PO":"Earliest due");
  orderBy.setAttribute("aria-label","Sort results");
  const data=i=>materials?{"Material":i.r.Description||i.x.Title,"Code":i.r.Code,"Part":i.r.Part,"PO":number(i.x),"Date":i.x.Date,"Vendor":i.x.Vendor,"Qty":i.r.Quantity,"Unit":i.r.Unit,"Unit rate":i.rate,"Previous rate":i.previous?.rate,"Change":change(i)}:
   {"Order subject":i.x.Title,"PO":number(i.x),"Vendor":i.x.Vendor,"Due":i.d,"Delivery":i.state,"PO value":i.x.Amount,"Follow-up":i.x["Follow-up date"],"Owner":i.x.Owner,"Next action":i.x["Next action"]};
  let result=[];
  const exportBtn=btn("Export CSV",()=>csv(result.map(data),view+" "+today()));
  const printBtn=btn("Print / PDF",()=>reportPreview(view,page=>{
   const values=result.map(data);
   page().append(E("p",[deskFilter||"All",deskTerm,...Object.values(f).filter(Boolean),values.length+" results"].filter(Boolean).join(" · ")),printableTable(["#",...Object.keys(values[0])],values.map((x,i)=>[i+1,...Object.values(x)])))
  },{landscape:true}),"ink");printBtn.setAttribute("data-print","");
  const reset=btn("Reset",()=>{f={};go(view)});
  panel.append(row(terms,orderBy,reset,exportBtn,printBtn),tabs,summary,list,footer);
  content.append(panel);
  function show(i){
   const {x,r}=i;
   const title=btn((materials?r.Description:"")||name(x),()=>detail(x),"po-name");
   const meta=box("po-meta",title,E("small",[materials&&r.Code,materials&&r.Part,"PO "+number(x),pretty(x.Date),x.Vendor].filter(Boolean).join(" · ")));
   const actions=row(),file=x.files?.find(a=>!a.archived&&canView(a));
   if(file)actions.append(btn("View file",()=>viewFile(x,file)));
   let a,b;
   if(materials){
    a=box("",E("b",price(i.rate)+" / "+(r.Unit||"unit")),E("small","Qty "+(r.Quantity??"—")+" · "+(r.Value!=null?money(r.Value):"—")));
    b=box("",E("b",change(i),i.rate>i.previous?.rate?"bad":i.rate<i.previous?.rate?"good":""),E("small",i.previous?"Previous "+price(i.previous.rate)+" · "+pretty(i.previous.x.Date):"No earlier rate"));
    if(groups.get(i.id)?.length)actions.append(btn("History",()=>history(i,groups),"ink"))
   }else{
    a=box("",E("b",i.state,i.state==="Overdue"?"bad":i.state==="Received"?"good":""),E("small",i.state==="Overdue"?pretty(i.d)+" · "+i.delta+" days late":i.d?pretty(i.d):suggested(x)?"Verify "+pretty(suggested(x)):"No deadline set"));
    b=box("",E("b",x.Amount!=null&&x.Amount!==""?money(x.Amount):"—"),E("small",x._source==="Linked"?"Linked reference":i.open&&i.partial?"Part received":x.Owner||"Unassigned"));
    if(canEditRecord(x)&&x._source!=="Linked")actions.append(btn("Update",()=>update(x),"ink"));
    if(i.open)actions.append(btn("Reminder",()=>templates(x,false,"Vendor reminder")));
    if(x["Next action"]||x["Follow-up date"])meta.append(E("small",[x["Next action"],x["Follow-up date"]&&"Follow up "+pretty(x["Follow-up date"])].filter(Boolean).join(" · "),"good"))
   }
   return box("po-row",meta,a,b,actions)
  }
  function paint(){
   const q=norm(deskTerm).split(/\s+/);
   const local=base.filter(({x,r})=>{
    const s=norm([x.Title,x.Equipment,x.Owner,x.Vendor,x["PR number"],number(x),x["Next action"],r?.Code,r?.Part,r?.Description,r?.["HSN/SAC"]].join(" "));
    return q.every(w=>s.includes(w))
   });
   const test=(i,k)=>!k||k==="All"||k==="Open"&&i.open||k==="Part received"&&i.open&&i.partial||k==="With history"&&i.previous||k==="Price up"&&i.rate>i.previous?.rate||k==="Price down"&&i.rate<i.previous?.rate||k==="Missing code"&&!i.r?.Code||i.state===k;
   tabs.replaceChildren();
   for(const k of states){
    const n=local.filter(i=>test(i,k)).length;
    const tab=btn(k,()=>{deskFilter=k==="All"?"":k;deskPosition=0;paint()},(deskFilter||"All")===k?"chosen":"");
    tab.append(E("b",n));tab.setAttribute("aria-pressed",String((deskFilter||"All")===k));tabs.append(tab)
   }
   result=local.filter(i=>test(i,deskFilter));
   result.sort((a,b)=>{
    const latest=String(b.x.Date||"").localeCompare(String(a.x.Date||""));
    switch(orderBy.value){
     case "Highest rate":return b.rate-a.rate||latest;
     case "Biggest increase":return (b.previous?.rate?b.rate/b.previous.rate:-Infinity)-(a.previous?.rate?a.rate/a.previous.rate:-Infinity)||latest;
     case "Highest value":return num(b.x.Amount)-num(a.x.Amount)||latest;
     default:return materials||orderBy.value?latest:Number(b.open)-Number(a.open)||(a.d||"9999").localeCompare(b.d||"9999")||latest
    }
   });
   printBtn.disabled=exportBtn.disabled=!result.length;
   summary.textContent=materials?"PO lines only · Earlier rates match the same code and unit within the selected register filters. Cancelled orders are excluded.":"Revised delivery date takes priority over scheduled date and general due date. Suggested dates require confirmation.";
   if(deskPosition>=result.length)deskPosition=0;
   list.replaceChildren(...result.slice(deskPosition,deskPosition+40).map(show));
   if(!result.length)list.append(box("empty",E("h3",materials&&!base.length?"No PO item schedules in this view":"No matching orders"),E("p",materials&&!base.length?"Import a PO with a material schedule or add items to a PO.":"Change the search or reset filters."),btn("Show PO register",()=>{f={};go("PO")})));
   footer.replaceChildren();
   if(result.length>40){
    const turn=by=>{deskPosition+=by;paint();panel.scrollIntoView({block:"start"})};
    const prev=btn("Previous",()=>turn(-40)),next=btn("Next",()=>turn(40));
    prev.disabled=!deskPosition;next.disabled=deskPosition+40>=result.length;
    footer.append(prev,E("b",(deskPosition+1)+"–"+Math.min(deskPosition+40,result.length)+" of "+result.length),next)
   }
  }
  terms.oninput=()=>{deskTerm=terms.value;deskPosition=0;paint()};
  orderBy.onchange=()=>{deskPosition=0;paint()};paint()
 }
 return {tabs,screen,update,quantities,delivery,index,suggested,remaining}
})();
