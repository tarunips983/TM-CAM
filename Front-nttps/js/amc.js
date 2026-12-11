"use strict";
(() => {
  const columns=[
    ["pr","PR number"],["work","Work description"],["division","Division"],["stage","Status"],
    ["sanction","Estimate sanction no."],["amcAmount","AMC amount"],["gross","Gross amount"],
    ["po","PO number"],["firm","Contractor"],["dates","Work dates"]
  ];
  const formatCount=value=>value.toLocaleString("en-IN");
  const amountKeys=new Set(["amcAmount","gross"]);
  const numberValue=value=>{
    if(value==null||String(value).trim()==="")return null;
    const clean=String(value).replace(/[₹,\s]/g,"");
    return /^-?\d+(\.\d+)?$/.test(clean)&&Number.isFinite(Number(clean))?Number(clean):null;
  };
  const filters={division:"",search:"",purchase:"",stage:"",sort:"register"};
  let activeYear="";
  let page=1;

  function projectRows(sheets,groups) {
    const accepted=new Set();
    const result=[];
    groups.forEach((rows,i)=>{
      const sheet=sheets[i];
      for(const row of rows){
        const fields=row.fields;
        const rawPr=fields.prNo||fields.pr_no||fields.pr||"";
        const prNumbers=String(rawPr).match(/\d{6,}/g)?.map(value=>value.replace(/^0+(?=\d)/,""))||[];
        const keys=prNumbers.length?prNumbers:[row.target_kind+":"+row.target_id];
        if(keys.some(key=>accepted.has(key)))continue;
        keys.forEach(key=>accepted.add(key));
        const recordedAmounts=Object.entries(row.source_values||{});
        const findSource=pattern=>recordedAmounts.find(([key])=>pattern.test(key.trim()))?.[1];
        result.push({
          row,sheet,pr:rawPr,work:fields.description||fields.work_name||"Untitled work",
          division:divisionName(fields.division||fields.division_label||findSource(/^division$/i)),
          stage:row.target_kind==="indents"?statusOf({prStatus:fields.pr_status,status:fields.status},"indents"):fields.status||"Pending",
          sanction:fields.estimateNo||fields.sanction||"",
          amcAmount:findSource(/^(?:AMC\s+)?amount$/i)??fields.estimateAmount,
          gross:fields.grossAmount,po:fields.poNo||fields.po_no||"",
          firm:fields.contractor||fields.firm_name||"",dates:fields.dates||""
        });
      }
    });
    return result;
  }

  function openAmc(entry) {
    const canonical=data[entry.row.target_kind]?.find(r=>String(r.id)===String(entry.row.target_id));
    const body=openDialog("AMC · "+(entry.pr||entry.work));
    body.append(node("p",activeYear+" · "+entry.division,"meta"));
    detailsList(body,Object.fromEntries(columns),{...entry,amcAmount:money(entry.amcAmount),gross:money(entry.gross)});
    if(canonical)body.append(button(entry.row.target_kind==="estimates"?"Open estimate":"Open indent",()=>detail(entry.row.target_kind,canonical),"primary"));
  }

  function assignEstimate(year) {
    const body=openDialog("Add estimate to AMC "+year);
    const container=node("div",null,"stack");
    const search=node("input");
    search.type="search";search.placeholder="Enter PR, estimate number or work description";
    const label=node("label","Search existing estimates");
    label.append(search);
    const list=node("div");
    container.append(label,list);
    body.append(container);
    function results(){
      const term=search.value.trim().toLowerCase();
      list.replaceChildren();
      if(term.length<2){list.append(node("p","Enter at least two characters.","empty"));return;}
      const found=data.estimates.filter(r=>r.prNo&&[r.prNo,r.description,r.estimateNo].some(v=>String(v??"").toLowerCase().includes(term)));
      if(!found.length){list.append(node("p","No matching estimates with a PR number.","empty"));return;}
      for(const estimate of found.slice(0,12)){
        const row=node("div",null,"amc-choice");
        const title=node("div");
        title.append(node("strong","PR "+estimate.prNo),node("p",estimate.description||estimate.estimateNo||"Estimate","meta"));
        const add=button("Link to "+year,async()=>{
          add.disabled=true;
          try{
            const reply=await api("/excel-register/amc/assign","POST",{year,estimateId:estimate.id});
            if(!reply.added){message("This PR is already listed for "+year+".");return;}
            el("dialog").close();
            await refresh();
          }catch(error){message(error.message);}
          finally{add.disabled=false;}
        });
        row.append(title,add);list.append(row);
      }
      if(found.length>12)list.append(node("p","Showing 12 matches. Refine your search.","meta"));
    }
    search.oninput=results;results();search.focus();
  }

  function control(label,items,value,onchange) {
    const outer=node("label",label);
    const select=node("select");
    select.setAttribute("aria-label",label);
    selectOptions(select,items);select.value=value;
    select.onchange=()=>onchange(select.value);
    outer.append(select);
    return {outer,select};
  }

  window.showAmc = async (requestedYear) => {
    const panel=node("section",null,"amc-panel");
    el("extra").append(panel);
    if(!loaded){panel.append(node("p","Loading AMC registers…","empty"));return;}
    if(errors.registers){panel.append(node("p","AMC registers could not be loaded. Select Refresh to try again.","empty"));return;}
    const sources=registerSheets.map(sheet=>({sheet,year:amcSheetYear(sheet.name)})).filter(item=>item.year);
    const knownYears=[...new Set(sources.map(item=>item.year))].sort().reverse();
    const thisYear=currentFinancialYear();
    const years=[...new Set([...knownYears,thisYear])].sort().reverse();
    const year=years.includes(requestedYear)?requestedYear:knownYears[0]||thisYear;
    if(activeYear!==year){activeYear=year;Object.assign(filters,{division:"",search:"",purchase:"",stage:"",sort:"register"});page=1;}
    const name=sources.filter(item=>item.year===year).map(item=>item.sheet);
    const controls=node("div",null,"amc-controls");
    const selector=control("Financial year",years.map(y=>[y,y]),year,y=>jump("amc/"+y));
    controls.append(selector.outer);
    if(canEdit)controls.append(button("Link estimate to AMC",()=>assignEstimate(year)));
    const heading=node("div",null,"section-head");
    heading.append(node("h2","Annual Maintenance Contracts"),controls);
    panel.append(heading);
    const main=node("div");
    main.append(node("p","Loading AMC entries…","empty"));
    panel.append(main);
    let records;
    try{
      const groups=await Promise.all(name.map(sheet=>api("/excel-register/"+encodeURIComponent(sheet.name))));
      if(!panel.isConnected)return;
      records=projectRows(name,groups);
    } catch(error) {main.replaceChildren(node("p",error.message,"empty"));return;}
    if(!records.length){
      main.replaceChildren(node("p","No AMC entries are recorded for "+year+".","empty"));
      if(canEdit)main.append(node("p","Link an existing estimate above or import an AMC workbook through Import Excel.","meta"));
      return;
    }

    const toolbar=node("div",null,"amc-toolbar");
    const stats=node("div",null,"amc-statistics");
    const table=node("div");
    const summary=node("div",null,"section-head");
    const resultCount=node("p",null,"meta");resultCount.setAttribute("aria-live","polite");
    const download=button("Export filtered CSV",()=>downloadRegisterCsv("AMC-"+year+".csv",columns.map(([,label])=>label),filtered.map(entry=>columns.map(([key])=>entry[key]))));
    summary.append(resultCount,download);
    const searchLabel=node("label","Search AMC records");
    const search=node("input");
    search.type="search";search.value=filters.search;search.placeholder="PR, description, PO, contractor…";searchLabel.append(search);
    const change=(key,value)=>{filters[key]=value;page=1;draw();};
    search.oninput=()=>change("search",search.value);
    const divisions=divisionOptions(records,row=>row.division);
    const division=control("Division",[["All divisions",""],...divisions.map(([d,n])=>[d+" ("+n+")",d])],filters.division,value=>change("division",value));
    const stages=[...new Set(records.map(row=>row.stage))].sort();
    const status=control("Status",[["All statuses",""],...stages.map(s=>[s,s])],filters.stage,value=>change("stage",value));
    const po=control("PO number",[["All records",""],["With a PO","with"],["Without a PO","without"]],filters.purchase,value=>change("purchase",value));
    const sort=control("Sort",[["Register order","register"],["PR number","pr"],["Division","division"],["Gross amount, high first","gross"]],filters.sort,value=>change("sort",value));
    const reset=button("Clear filters",()=>{
      search.value="";
      [division,status,po].forEach(c=>{c.select.value="";});
      sort.select.value="register";
      Object.assign(filters,{division:"",search:"",purchase:"",stage:"",sort:"register"});
      page=1;draw();
    });
    toolbar.append(searchLabel,division.outer,status.outer,po.outer,sort.outer,reset);
    main.replaceChildren(toolbar,stats,summary,table);
    let filtered=[];
    const hasPo=entry=>Boolean(String(entry.po).trim())&&!/^(?:n\/?a|nil|—|-)$/i.test(String(entry.po).trim());
    function draw(){
      const term=filters.search.trim().toLowerCase();
      filtered=records.filter(r=>(!filters.division||r.division===filters.division)&&(!filters.stage||r.stage===filters.stage)&&
        (!filters.purchase||hasPo(r)===(filters.purchase==="with"))&&(!term||columns.some(([key])=>String(r[key]??"").toLowerCase().includes(term))));
      if(filters.sort==="gross")filtered.sort((a,b)=>(numberValue(b.gross)??-Infinity)-(numberValue(a.gross)??-Infinity));
      else if(filters.sort!=="register")filtered.sort((a,b)=>String(a[filters.sort]).localeCompare(String(b[filters.sort]),"en",{numeric:true}));
      const amounts=filtered.map(r=>numberValue(r.gross)).filter(v=>v!==null);
      const withPo=filtered.filter(hasPo).length;
      const statsList=[["Matching records",formatCount(filtered.length)],["With PO",formatCount(withPo)],
        ["Awaiting PO",formatCount(filtered.length-withPo)],["Gross amount · "+amounts.length+" entered",amounts.length?money(amounts.reduce((total,v)=>total+v,0).toFixed(2)):"—"]];
      stats.replaceChildren(...statsList.map(([title,value])=>{
        const item=node("div",null,"amc-stat");item.append(node("span",title),node("strong",value));return item;
      }));
      resultCount.textContent=filtered.length+" of "+records.length+" entries · "+year;
      download.disabled=!filtered.length;
      table.replaceChildren();
      if(!filtered.length){table.append(node("p","No AMC records match these filters.","empty"));return;}
      const size=12;
      const from=(page-1)*size;
      table.append(window.officeTable("AMC "+year,columns.map(([key,label])=>({key,label})),filtered.slice(from,from+size),
        (entry,{key})=>amountKeys.has(key)?money(entry[key]):entry[key],openAmc));
      const pager=node("div",null,"pager");
      const previous=button("Previous",()=>{page--;draw();}),next=button("Next",()=>{page++;draw();});
      previous.disabled=page===1;next.disabled=from+size>=filtered.length;
      pager.append(previous,node("span",`${from+1}–${Math.min(from+size,filtered.length)} of ${filtered.length}`),next);
      table.append(pager);
    }
    draw();
  };
  if(signedIn&&view==="amc")render();
})();
