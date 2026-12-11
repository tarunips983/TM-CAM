"use strict";
(() => {
  let sheets = [], active = "", entries = [], page = 0, lastReport = [];
  let mount, tabs, content, report, query;
  let requestNumber = 0;
  let importing = false;
  const pageSize = 20;

  const equivalents = {
    pr_no:["prNo","pr"], prNo:["pr_no","pr"], pr:["prNo","pr_no"],
    work_name:["description"], description:["work_name"], division:["division_label"],
    division_label:["division"], poNo:["po_no"], po_no:["poNo"], contractor:["firm_name"],
    firm_name:["contractor"], grossAmount:["amount"], regPg:["page_no"],
    page_no:["regPg"], sanction:["estimateNo"], estimateNo:["sanction"]
  };

  function value(entry, column) {
    if (!column.key) return entry.source_values?.[column.label] ?? "";
    if (column.key==="amount" && entry.target_kind==="estimates") return entry.source_values?.[column.label] ?? "";
    const current = entry.fields[column.key];
    if (current != null && current !== "") return current;
    if (entry.source_values?.[column.label]) return entry.source_values[column.label];
    for (const key of equivalents[column.key] || []) {
      if (entry.fields[key] != null && entry.fields[key] !== "") return entry.fields[key];
    }
    return "";
  }

  function showTable() {
    const sheet = sheets.find(item=>item.name===active);
    if (!sheet) return;
    const term = query.value.trim().toLowerCase();
    const columns = sheet.columns;
    const matches = entries.filter(entry=>!term || columns.some(column=>String(value(entry,column)).toLowerCase().includes(term)));
    page = Math.max(0,Math.min(page,Math.ceil(matches.length/pageSize)-1));
    const offset = page*pageSize;
    content.replaceChildren();
    if (!matches.length) {
      content.append(node("p","No entries match this sheet and search.","empty"));
      return;
    }

    const scroll = node("div",null,"excel-table-scroll");
    scroll.tabIndex = 0;
    scroll.setAttribute("aria-label",sheet.label+" table");
    const table = node("table",null,"excel-table");
    const head = table.createTHead().insertRow();
    columns.forEach(column=>head.append(node("th",column.label)));
    const tbody = table.createTBody();
    matches.slice(offset,offset+pageSize).forEach(entry=>{
      const tr = tbody.insertRow();
      columns.forEach((column,index)=>{
        const cell = tr.insertCell();
        const text = value(entry,column);
        if (index===0 && /^s(l)?\.?\s*no/i.test(column.label)) {
          const open = button(text || String(entry.source_row),()=>openEntry(sheet,entry),"excel-open");
          open.setAttribute("aria-label","Open workbook row "+entry.source_row);
          cell.append(open);
        } else cell.textContent = text || "—";
      });
    });
    scroll.append(table);
    const next = button("Next",()=>{page++;showTable();});
    const previous = button("Previous",()=>{page--;showTable();});
    next.disabled = offset+pageSize>=matches.length;
    previous.disabled = page===0;
    const footer = node("div",null,"pager");
    footer.append(node("span",`${offset+1}–${Math.min(offset+pageSize,matches.length)} of ${matches.length}`),previous,next);
    content.append(scroll,footer);
  }

  function openEntry(sheet,entry) {
    const body = openDialog(sheet.label+" · Row "+entry.source_row);
    const list = node("dl",null,"details");
    sheet.columns.forEach(column=>{
      const field = node("div");
      field.append(node("dt",column.label),node("dd",value(entry,column) || "—"));
      list.append(field);
    });
    body.append(list);
    const canonical = data[entry.target_kind]?.find(item=>String(item.id)===String(entry.target_id));
    if(canonical) body.append(button(entry.target_kind==="indents"?"Open indent":"Open estimate",()=>detail(entry.target_kind,canonical)));
  }

  async function selectSheet(name) {
    const request = ++requestNumber;
    active = name;
    page = 0;
    query.value = "";
    for(const tab of tabs.children) tab.setAttribute("aria-pressed",String(tab.dataset.sheet===name));
    content.replaceChildren(node("p","Loading sheet…","empty"));
    try {
      const rows = await api("/excel-register/"+encodeURIComponent(name));
      if(request!==requestNumber || !content.isConnected) return;
      entries = rows;
      showTable();
    } catch(error) {
      if(request===requestNumber && content.isConnected) content.replaceChildren(node("p",error.message,"empty"));
    }
  }

  async function loadSheets() {
    const panel = mount;
    const result = await api("/excel-register");
    if (!panel.isConnected || panel!==mount) return;
    sheets = result;
    tabs.replaceChildren(...sheets.map(sheet=>{
      const tab = button(sheet.label,()=>selectSheet(sheet.name));
      tab.dataset.sheet=sheet.name;
      return tab;
    }));
    if(sheets.length) await selectSheet(sheets.some(item=>item.name===active)?active:sheets[0].name);
    else content.replaceChildren(node("p","Upload a register workbook to open its sheets.","empty"));
  }

  function showReport() {
    report.replaceChildren();
    if (!lastReport.length) return;
    const totals = lastReport.reduce((sum,row)=>[sum[0]+row.added,sum[1]+row.skipped,sum[2]+row.missing.length],[0,0,0]);
    const detail = node("details");
    detail.open = true;
    detail.append(node("summary",`Last upload · ${totals[0]} added · ${totals[1]} duplicates skipped · ${totals[2]} missing or invalid identifiers`));
    for (const row of lastReport) {
      const text = `${row.label} — ${row.added} added, ${row.skipped} skipped`+
        (row.missing.length?`. Check Excel rows ${row.missing.join(", ")}.`:"");
      detail.append(node("p",text));
    }
    report.append(detail);
  }

  window.showExcelRegister = () => {
    mount = node("section",null,"excel-panel");
    el("extra").append(mount);
    if(canEdit) {
      const form = node("form",null,"excel-upload");
      const label = node("label","Register workbook (.xlsx)");
      const file = node("input");
      file.type="file";file.accept=".xlsx";file.required=true;file.name="workbook";
      label.append(file);
      const submit = node("button","Import workbook","primary");
      const progress = node("p",null,"meta");
      progress.setAttribute("role","status");
      form.append(label,submit,progress);
      submit.disabled=importing;
      file.disabled=importing;
      form.onsubmit = async event=>{
        event.preventDefault();
        if(importing) return;
        importing=true;
        submit.disabled=true;
        file.disabled=true;
        const formData=new FormData();
        formData.append("workbook",file.files[0]);
        progress.textContent="Reading sheets and checking PR numbers…";
        try {
          const response=await window.tmRequest("/excel-register",{method:"POST",body:formData});
          lastReport=await response.json();
          progress.textContent="Import finished.";
          file.value="";
          showReport();
          importing=false;
          await refresh();
        } catch(error) { progress.textContent=error.message; }
        finally { importing=false;submit.disabled=false;file.disabled=false; }
      };
      mount.append(form);
    }
    report = node("div",null,"excel-report");
    mount.append(report);
    showReport();
    const library = node("div",null,"excel-library");
    tabs = node("aside",null,"excel-tabs");
    tabs.setAttribute("aria-label","Workbook sheets");
    const right = node("div",null,"excel-view");
    const label = node("label","Search this sheet");
    query = node("input");
    query.type="search";query.placeholder="PR, description, vendor or other field";
    query.oninput=()=>{page=0;showTable();};
    label.append(query);
    content=node("div");
    right.append(label,content);
    library.append(tabs,right);
    mount.append(library);
    loadSheets().catch(error=>content.replaceChildren(node("p",error.message,"empty")));
  };
  // The workspace may already have rendered when this deferred script runs.
  if (view==="excel" && signedIn) render();
})();
