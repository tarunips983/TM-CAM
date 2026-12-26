"use strict";
(() => {
  const pageSize = 20;
  const destinations = {indents:"Indents",estimates:"Estimates",temporary:"Temporary Advances",vendors:"Contractors"};
  const equivalents = {
    pr_no:["prNo","pr"],prNo:["pr_no","pr"],pr:["prNo","pr_no"],
    work_name:["description"],description:["work_name"],division:["division_label"],
    division_label:["division"],poNo:["po_no"],po_no:["poNo"],contractor:["firm_name"],
    firm_name:["contractor"],regPg:["page_no"],page_no:["regPg"],sanction:["estimateNo"],
    estimateNo:["sanction"],amount:["estimateAmount"]
  };
  const indentColumns = ["prNo","prDate","workName","amount","budgetHead","poNo","prDate2",
    "firmName","divisionLabel","pageNo","remarks","highValueSpares","prStatus"];
  const estimateColumns = ["prNo","description","division","estimateNo","tspec","contractor","poNo",
    "estimateAmount","grossAmount","netAmount","poAmount","loaNo","billingDoc","mbookNo",
    "regPg","backCharging","dates","loa2","eOfficeRef","status"];
  let lastReport;
  let pendingReview;
  let importing = false;

  function sheetValue(entry,column) {
    if (!column.key) return entry.source_values?.[column.label];
    if (column.key==="amount" && entry.target_kind==="estimates") {
      return entry.source_values?.[column.label] || entry.fields.estimateAmount;
    }
    const current = entry.fields[column.key];
    if (current != null && current !== "") return current;
    if (entry.source_values?.[column.label]) return entry.source_values[column.label];
    for (const key of equivalents[column.key] || []) {
      if (entry.fields[key] != null && entry.fields[key] !== "") return entry.fields[key];
    }
  }

  function registerTable(title,columns,entries,getValue,openEntry) {
    const scroll = node("div",null,"excel-table-scroll");
    scroll.tabIndex = 0;
    scroll.setAttribute("aria-label",title+" table");
    const table = node("table",null,"excel-table");
    const head = table.createTHead().insertRow();
    for(const column of columns) {
      const th=node("th",column.label);
      th.scope="col";
      if (["workName","description","work_name","work"].includes(column.key)) th.className="excel-description";
      head.append(th);
    }
    const body=table.createTBody();
    entries.forEach(entry=>{
      const tr=body.insertRow();
      columns.forEach((column,index)=>{
        const cell=tr.insertCell();
        if (["workName","description","work_name","work"].includes(column.key)) cell.className="excel-description";
        const value=getValue(entry,column);
        const text=value == null || value==="" ? "—" : String(value);
        if(index===0 && openEntry) {
          const open=button(text==="—"?"Open":text,()=>openEntry(entry),"excel-open");
          cell.append(open);
        } else if (cell.classList.contains("excel-description")) {
          cell.append(node("span",text,"cell-summary"));
        } else cell.textContent=text;
      });
    });
    scroll.append(table);
    return scroll;
  }

  window.officeTable = registerTable;

  function sheetDetail(sheet,entry) {
    const canonical=data[entry.target_kind]?.find(item=>String(item.id)===String(entry.target_id));
    const title=sheet.label+" · Row "+entry.source_row;
    const body=openDialog(title);
    if(canonical) body.append(button(entry.target_kind==="indents"?"Open indent":"Open estimate",()=>detail(entry.target_kind,canonical)));
    const list=node("dl",null,"details");
    for(const column of sheet.columns) {
      const item=node("div");
      const value=sheetValue(entry,column);
      item.append(node("dt",column.label),node("dd",value ?? "—"));
      list.append(item);
    }
    body.append(list);
  }

  function paginated(container,entries,table) {
    let page=0;
    function renderPage() {
      const start=page*pageSize;
      container.replaceChildren(table(entries.slice(start,start+pageSize)));
      const footer=node("div",null,"pager");
      const back=button("Previous",()=>{page--;renderPage();});
      const next=button("Next",()=>{page++;renderPage();});
      back.disabled=!page;
      next.disabled=start+pageSize>=entries.length;
      footer.append(back,node("span",`${start+1}–${Math.min(start+pageSize,entries.length)} of ${entries.length}`),next);
      container.append(footer);
    }
    if(entries.length) renderPage();
    else container.replaceChildren(node("p","No matching rows.","empty"));
  }

  window.showOfficeRegister = (holder,kind,rows) => {
    const indents=kind==="indents";
    const fields=indents?indentFields:estimateFields;
    const columns=(indents?indentColumns:estimateColumns).map(key=>({
      key,label:key==="prStatus"?"Workflow stage":fields[key]
    }));
    holder.append(registerTable(destinations[kind],columns,rows,(row,column)=>{
      const {key}=column;
      if (key==="prStatus") return statusOf(row,kind);
      if (["amount","grossAmount","netAmount"].includes(key)) return money(row[key]);
      return row[key];
    },row=>detail(kind,row)));
  };

  window.showSheetRegister = async sheet => {
    const panel=node("section");
    el("extra").append(panel);
    const searchLabel=node("label","Search this register");
    const search=node("input");
    search.type="search";
    search.placeholder="PR, description, vendor or other field";
    searchLabel.append(search);
    const results=node("div");
    results.append(node("p","Loading register…","empty"));
    panel.append(searchLabel,results);
    try {
      const rows=await officeActivity.during("Loading workbook…",()=>api("/excel-register/"+encodeURIComponent(sheet.name)),{delay:180});
      if(!panel.isConnected)return;
      function filter() {
        const term=search.value.trim().toLowerCase();
        const matches=rows.filter(row=>!term||sheet.columns.some(column=>String(sheetValue(row,column)??"").toLowerCase().includes(term)));
        paginated(results,matches,page=>registerTable(sheet.label,sheet.columns,page,sheetValue,entry=>sheetDetail(sheet,entry)));
      }
      search.oninput=filter;
      filter();
    } catch(error) {results.replaceChildren(node("p",error.message,"empty"));}
  };

  function reportTable(report,preview) {
    const columns=[
      {label:"Worksheet",key:"label"}, {label:"Destination",key:"kind"},
      {label:preview?"To add":"Added",key:"added"}, {label:"Duplicates skipped",key:"skipped"},
      {label:"Missing identifier · Excel rows",key:"missing"}
    ];
    return registerTable("Import summary",columns,report,(row,{key})=>{
      if(key==="kind") return destinations[row.kind];
      if(key==="missing") return row.missing.join(", ");
      return row[key];
    });
  }

  function showPreview(holder,review) {
    const pickerLabel=node("label","Review rows by worksheet");
    const picker=node("select");
    const rows=node("div");
    pickerLabel.append(picker);
    selectOptions(picker,review.sheets.map(sheet=>[sheet.label,sheet.name]));
    function select() {
      const sheet=review.sheets.find(item=>item.name===picker.value);
      const columns=[{label:"Excel row",key:"row"},{label:"Import decision",key:"decision"},...sheet.columns];
      paginated(rows,sheet.rows,page=>registerTable(sheet.label,columns,page,(row,column)=>{
        if(column.key==="row")return row.row;
        if(column.key==="decision")return row.add?`Add to ${destinations[row.destination]}`:`Skip · in ${destinations[row.destination]}`;
        return row.values[column.label];
      }));
    }
    picker.onchange=select;
    holder.append(reportTable(review.report,true),pickerLabel,rows);
    select();
  }

  async function sendWorkbook(file,reviewToken) {
    const form=new FormData();
    form.append("workbook",file);
    if(reviewToken) form.append("reviewToken",reviewToken);
    const path=reviewToken?"/excel-register":"/excel-register/preview";
    const response=await window.tmRequest(path,{method:"POST",body:form});
    return response.json();
  }

  window.showExcelImport = () => {
    const panel=node("section",null,"excel-panel");
    el("extra").append(panel);
    if (!canEdit) {
      panel.append(node("p","Sign in as an administrator to import a workbook."));
      return;
    }
    const form=node("form",null,"excel-upload");
    const fileLabel=node("label","Register workbook (.xlsx)");
    const file=node("input");
    file.type="file";file.accept=".xlsx";file.required=true;
    fileLabel.append(file);
    const reviewButton=node("button","Review workbook","primary");
    const status=node("p",null,"meta");
    status.setAttribute("role","status");
    form.append(fileLabel,reviewButton,status);
    const output=node("div",null,"excel-review");
    panel.append(form,output);

    function draw() {
      output.replaceChildren();
      form.hidden=!!pendingReview;
      if(pendingReview) {
        const review=pendingReview;
        const actions=node("div",null,"row-actions");
        const confirm=button("Confirm and import",async()=>{
          if(importing)return;
          importing=true;
          confirm.disabled=cancel.disabled=true;
          info.textContent="Saving approved rows…";
          try {
            lastReport=await officeActivity.during("Saving approved rows…",()=>sendWorkbook(review.file,review.reviewToken),{write:true,button:confirm});
            pendingReview=null;
            file.value="";
            importing=false;
            await refresh();
            if(panel.isConnected)draw();
          } catch(error) {
            info.textContent=error.message;
            confirm.disabled=cancel.disabled=false;
          } finally {importing=false;}
        },"primary");
        const cancel=button("Cancel review",()=>{pendingReview=null;draw();});
        confirm.disabled=cancel.disabled=importing;
        const info=node("p",null,"meta");
        info.setAttribute("role","status");
        actions.append(confirm,cancel);
        output.append(node("h2","Review "+review.file.name),node("p","Check the rows and their destinations, then confirm to save new entries."),actions,info);
        showPreview(output,review);
      } else if(lastReport) {
        output.append(node("h2","Last import"),reportTable(lastReport,false));
      }
    }

    form.onsubmit=async event=>{
      event.preventDefault();
      if(importing)return;
      const chosen=file.files[0];
      importing=true;
      file.disabled=reviewButton.disabled=true;
      status.textContent="Checking PR numbers and preparing the preview…";
      try {
        pendingReview={...await officeActivity.during("Reading workbook…",()=>sendWorkbook(chosen)),file:chosen};
        status.textContent="";
        draw();
      } catch(error) {status.textContent=error.message;}
      finally {importing=false;file.disabled=reviewButton.disabled=false;draw();}
    };
    draw();
  };

  if(signedIn) render();
})();
