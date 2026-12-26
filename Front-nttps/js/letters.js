"use strict";
// Store only structured content. Rebuild each tag, span and formatting property from an allowlist.
const letterTags=new Set("P DIV BR B STRONG I EM U S STRIKE SUB SUP SPAN FONT H1 H2 H3 H4 BLOCKQUOTE OL UL LI TABLE THEAD TBODY TFOOT TR TD TH HR".split(" "));
const letterStyles=["font-family","font-size","font-weight","font-style","text-decoration","text-decoration-line","text-align","background-color","color","line-height","margin-left","margin-bottom","vertical-align","border-bottom","page-break-before","break-before","white-space"];
function letterTree(node){
 if(node.nodeType===3)return node.data;
 let t=letterTags.has(node.tagName)?node.tagName:"SPAN",s={};
 for(let key of letterStyles){const val=node.style?.getPropertyValue(key);if(val)s[key]=val}
 if(t==="FONT"){
  if(node.face)s["font-family"]=node.face;
  if(node.color)s.color=node.color;
  if(node.size)s["font-size"]=[0,8,10,12,14,18,24,36][+node.size]+"pt";
  t="SPAN"
 }
 return {t,s,c:Array.from(node.childNodes,letterTree),r:node.rowSpan>1?node.rowSpan:undefined,w:node.colSpan>1?node.colSpan:undefined}
}
function letterNode(data,depth=0){
 if(typeof data==="string")return document.createTextNode(data);
 if(!data||!letterTags.has(data.t)||depth>60)return E("span");
 const e=E(data.t);
 for(let k of letterStyles){let v=data.s?.[k];if(typeof v==="string"&&v.length<150&&!/[;{}]|url\s*\(|var\s*\(/i.test(v))e.style.setProperty(k,v)}
 if(["TD","TH"].includes(data.t)){e.rowSpan=Math.max(1,Math.min(100,Number(data.r)||1));e.colSpan=Math.max(1,Math.min(24,Number(data.w)||1))}
 if(Array.isArray(data.c))for(let child of data.c)e.append(letterNode(child,depth+1));
 return e
}
const sheetCSS=".letter-body{font:12pt/1.45 'Times New Roman',serif;color:#161f2b;overflow-wrap:anywhere;text-align:left;white-space:pre-wrap}.letter-body p,.letter-body div{margin:0 0 6pt}.letter-body b,.letter-body strong{color:inherit}.letter-body h1,.letter-body h2,.letter-body h3{color:inherit;letter-spacing:normal;line-height:1.25;margin:9pt 0 5pt}.letter-body h1{font-size:18pt}.letter-body h2{font-size:15pt}.letter-body h3{font-size:13pt}.letter-body table{border-collapse:collapse;table-layout:fixed;margin:8pt 0;width:100%;font:inherit;white-space:normal}.letter-body table td,.letter-body table th{border:1px solid #627285;color:inherit;background:white;min-width:0;max-width:none;width:auto;vertical-align:top;padding:5pt;white-space:pre-wrap;overflow-wrap:anywhere;text-align:inherit;position:static}.letter-body tr{break-inside:avoid}.letter-body ul,.letter-body ol{padding-left:26pt;margin:4pt 0}.letter-body hr{border:none;border-bottom:1px solid #66798b}.letter-body [style*='break-before: page']{break-before:page}";
function letterGrid(t){
 let slots=[],rect=new Map();
 for(let [y,row] of Array.from(t.rows).entries()){
  slots[y]??=[];let x=0;
  for(let cell of row.cells){
   while(slots[y][x])x++;
   const right=x+cell.colSpan-1,bottom=y+cell.rowSpan-1;
   rect.set(cell,{x,y,right,bottom});
   for(let j=y;j<=bottom;j++){slots[j]??=[];for(let i=x;i<=right;i++)slots[j][i]=cell}
   x=right+1
  }
 }
 return {slots,rect}
}
function letterCell(){let td=E("td");td.append(E("br"));return td}
function newLetterTable(rows,cols){
 const t=E("table"),b=t.createTBody();
 for(let j=0;j<rows;j++){let row=b.insertRow();for(let i=0;i<cols;i++)row.append(letterCell())}
 return t
}
function mergeLetterCells(t,from,to){
 const {slots,rect}=letterGrid(t),a=rect.get(from),b=rect.get(to);
 if(!a||!b||from===to)throw Error("Choose two different cells in the same table.");
 let left=Math.min(a.x,b.x),right=Math.max(a.right,b.right),top=Math.min(a.y,b.y),bottom=Math.max(a.bottom,b.bottom),group=new Set();
 for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
  let cell=slots[j][i],r=rect.get(cell);
  if(!r||r.x<left||r.right>right||r.y<top||r.bottom>bottom)throw Error("Select a full rectangle or split overlapping cells first.");
  group.add(cell)
 }
 const target=slots[top][left];
 for(let cell of group)if(cell!==target){
  if(cell.textContent.trim()){
   if(target.textContent.trim())target.append(E("br"));else target.replaceChildren();
   target.append(...Array.from(cell.childNodes))
  }
  cell.remove()
 }
 target.colSpan=right-left+1;target.rowSpan=bottom-top+1;return target
}
function splitLetterCell(t,cell){
 const {rect}=letterGrid(t),r=rect.get(cell);
 if(!r||cell.colSpan*cell.rowSpan===1)throw Error("Click inside a merged cell first.");
 cell.rowSpan=1;cell.colSpan=1;
 for(let j=r.y;j<=r.bottom;j++){
  const row=t.rows[j],next=Array.from(row.cells).find(e=>rect.get(e)?.x>r.right);
  for(let i=r.x;i<=r.right;i++)if(i!==r.x||j!==r.y)row.insertBefore(letterCell(),next||null)
 }
 return cell
}
function openLetter(x,template,makeText,resume=false,source=null){
 const mayWrite=()=>x.Division?admin||recordDivisions.includes(x.Division):canCreate();
 const existing=!!source||resume&&x.type==="Outward"&&x.Status==="Draft";
 const old=source||(existing?x.Document:null);
 const pop=E("dialog",null,"writer"),canvas=box("paper-space"),paper=box("letter-body"),tools=box("writer-tools"),tabs=box("writer-tabs"),status=E("span"),count=E("span"),hint=E("span"),caption=input(existing?x.Title:template.value+" – "+(x.Title||"Draft"));
 const heading=box("writer-title"),foot=box("writer-foot"),ribbon=box("writer-ribbon",tabs,tools);
 let draftId=crypto.randomUUID();
 let editing=existing?x:null,dirty=false,saving=false,selection=null,cell=null,anchor=null,undo=[],redo=[],timer,wide=!!old?.wide,margin=old?.margin||20,zoom=1,lastTab="Home",storedTemplate=old?.template||template.value;
 const choice=(items,value,labelText,fn)=>{let s=opt(items,value,labelText);s.remove(0);s.title=labelText;s.setAttribute("aria-label",labelText);s.onchange=()=>fn(s.value);return s};
 caption.setAttribute("aria-label","Draft title");caption.className="draft-title";
 template.value=storedTemplate;template.setAttribute("aria-label","Letter template");template.title="Letter template";
 paper.contentEditable="true";paper.setAttribute("role","textbox");paper.setAttribute("aria-multiline","true");paper.setAttribute("aria-label","Letter content");paper.spellcheck=true;
 const showHint=msg=>{hint.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>hint.textContent="",6500)};
 function measure(){
  let text=paper.innerText||"";count.textContent=(text.trim()?text.trim().split(/\s+/).length:0)+" words  ·  "+text.length+" characters";
  status.textContent=saving?"Saving…":dirty?"Unsaved changes":editing?(source?"File version "+editing._v:"Saved in Outward"):"New draft";
 }
 function mark(){revision++;dirty=true;measure()}
 function layout(){
  paper.style.width=(wide?297:210)+"mm";paper.style.minHeight=(wide?210:297)+"mm";paper.style.padding=margin+"mm";
  paper.style.zoom=zoom;zoomLabel.textContent=Math.round(zoom*100)+"%";
 }
 function fit(){zoom=Math.min(1,Math.max(.28,(canvas.clientWidth-32)/((wide?297:210)*96/25.4)));layout()}
 const zoomLabel=btn("100%",()=>{zoom=1;layout()});
 function read(){return Array.from(paper.childNodes,letterTree)}
 function restore(data){
  paper.replaceChildren(...data.map(n=>letterNode(n)));selection=cell=anchor=null;measure()
 }
 function fill(text,style=true){
  paper.replaceChildren();let lines=text.split("\n");
  for(let [i,line] of lines.entries()){
   let el=E("p");
   if(!line)el.append(E("br"));
   else if(style&&i<4){el.style.textAlign="center";el.style.marginBottom="2pt";el.style.fontWeight=i<2?"700":"400";if(i===0)el.style.fontSize="13pt";el.textContent=line}
   else if(style&&/^(Sub  |Ref  |Scope of work$|Necessity$|Estimated value |Enclosures )/.test(line))el.append(E("strong",line));
   else{el.textContent=line;if(style&&line.startsWith("[Signature"))el.style.textAlign="right"}
   paper.append(el)
  }
  selection=cell=anchor=null;measure()
 }
 function snapshot(){
  const s=JSON.stringify(read());
  if(undo.at(-1)!==s){undo.push(s);if(undo.length>65)undo.shift()}
  redo=[]
 }
 function travel(from,to){
  if(!from.length)return showHint("No more changes in that direction.");
  let current=JSON.stringify(read());while(from.at(-1)===current)from.pop();
  if(!from.length)return;
  to.push(current);restore(JSON.parse(from.pop()));mark()
 }
 function remember(){
  const sel=window.getSelection();if(!sel?.rangeCount)return;
  const r=sel.getRangeAt(0);if(!paper.contains(r.commonAncestorContainer))return;
  selection=r.cloneRange();let el=r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement;
  cell=el.closest("td,th");
  for(let b of tools.querySelectorAll("[data-state]"))b.classList.toggle("on",document.queryCommandState(b.dataset.state))
 }
 function activate(){
  const sel=getSelection();paper.focus({preventScroll:true});
  if(!selection||!paper.contains(selection.startContainer)||!paper.contains(selection.endContainer)){selection=document.createRange();selection.selectNodeContents(paper);selection.collapse(false)}
  sel.removeAllRanges();sel.addRange(selection)
 }
 function place(el,end=false){selection=document.createRange();selection.selectNodeContents(el);selection.collapse(!end);activate();remember()}
 function command(cmd,val=null){
  activate();snapshot();document.execCommand("styleWithCSS",false,true);document.execCommand(cmd,false,val);remember();mark()
 }
 let nextSize="";
 function fontSize(size){
  nextSize=size;
  activate();snapshot();
  document.execCommand("styleWithCSS",false,false);document.execCommand("fontSize",false,"7");
  for(let e of paper.querySelectorAll('font[size="7"]')){e.removeAttribute("size");e.style.fontSize=size+"pt"}
  document.execCommand("styleWithCSS",false,true);remember();mark()
 }
 function blockStyle(key,value){
  activate();snapshot();let blocks=[...paper.querySelectorAll("p,div,li,h1,h2,h3,td")].filter(e=>selection.intersectsNode(e));
  if(!blocks.length)return showHint("Choose a paragraph first.");
  blocks.forEach(e=>e.style.setProperty(key,value));mark()
 }
 function insertBlock(node){
  activate();snapshot();const r=selection.cloneRange();r.deleteContents();
  let block=r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement;
  if(block.closest("table"))return showHint("Choose a paragraph outside the table.");
  while(block.parentElement!==paper&&block!==paper)block=block.parentElement;
  if(block!==paper){
   const after=r.cloneRange();after.setEnd(block,block.childNodes.length);
   let tail=E("p");tail.append(after.extractContents());if(!tail.textContent)tail.replaceChildren(E("br"));block.after(node,tail);
   if(!block.textContent&&!block.querySelector("hr"))block.remove();
   place(node.querySelector("td")||tail)
  }else{r.insertNode(node);let tail=E("p");tail.append(E("br"));node.after(tail);place(node.querySelector("td")||tail)}
  mark()
 }
 function clearMark(){anchor=null;for(let e of paper.querySelectorAll(".start-cell"))e.classList.remove("start-cell")}
 function tableAction(op){
  if(!cell||!paper.contains(cell))return showHint("Click in a table cell first.");
  const t=cell.closest("table"),{slots,rect}=letterGrid(t),r=rect.get(cell);
  if(op==="start"){clearMark();anchor=cell;cell.classList.add("start-cell");return showHint("Choose the opposite corner, then click Merge cells.")}
  snapshot();let next=cell;
  try{
   if(op==="split")next=splitLetterCell(t,cell);
   else if(op==="merge"||op==="right"||op==="down")next=mergeLetterCells(t,cell,op==="right"?slots[r.y][r.right+1]:op==="down"?slots[r.bottom+1]?.[r.x]:anchor);
   else if(op==="delete"){
    if(!confirm("Remove this table and its contents?"))return;
    let p=E("p");p.append(E("br"));t.replaceWith(p);next=p
   }else if(op==="row"){
    if(t.rows.length>=100)throw Error("Maximum 100 rows.");
    const index=r.bottom+1,row=t.insertRow(index),crossed=new Set();
    for(let c of slots[r.bottom]){if(rect.get(c).bottom>=index){if(!crossed.has(c))c.rowSpan++;crossed.add(c)}else row.append(letterCell())}
    next=row.cells[0]||cell
   }else if(op==="column"){
    if(slots[0].length>=24)throw Error("Maximum 24 columns.");
    const index=r.right+1,crossed=new Set();
    for(let [j,row] of Array.from(t.rows).entries()){
     let prior=slots[j][r.right];if(rect.get(prior).right>=index){if(!crossed.has(prior))prior.colSpan++;crossed.add(prior);continue}
     const n=letterCell();row.insertBefore(n,Array.from(row.cells).find(e=>rect.get(e)?.x>=index)||null);if(j===r.y)next=n
    }
   }else if(op==="removeRow"||op==="removeColumn"){
    if([...rect.keys()].some(e=>e.rowSpan>1||e.colSpan>1))throw Error("Split merged cells before removing a row or column.");
    if(op==="removeRow"){if(t.rows.length<=1)throw Error("Use Delete table to remove the last row.");t.deleteRow(r.y)}
    else{if(slots[0].length<=1)throw Error("Use Delete table to remove the last column.");for(let row of t.rows)row.deleteCell(r.x)}
    next=t.rows[0].cells[0]
   }
   clearMark();place(next);mark()
  }catch(e){showHint(e.message)}
 }
 function tool(text,fn,tip,cls=""){
  const b=btn(text,fn,cls);b.title=tip||text;b.setAttribute("aria-label",tip||text);b.onmousedown=e=>e.preventDefault();return b
 }
 const format=(text,cmd,tip)=>{let b=tool(text,()=>command(cmd),tip,cmd);b.dataset.state=cmd;return b};
 function color(labelText,initial,fn){let c=input(initial,"color");c.title=labelText;c.setAttribute("aria-label",labelText);c.onchange=()=>fn(c.value);return label(labelText,c)}
 function group(title,...els){tools.append(box("writer-group",box("writer-buttons",...els),E("small",title)))}
 function tab(k){
  lastTab=k;tools.replaceChildren();for(let b of tabs.children)b.classList.toggle("current",b.textContent===k);
  if(k==="Home"){
   group("History",tool("↶",()=>travel(undo,redo),"Undo"),tool("↷",()=>travel(redo,undo),"Redo"));
   group("Font",choice(["Times New Roman","Arial","Calibri","Georgia","Verdana","Courier New","Nirmala UI","Gautami"],"Times New Roman","Font family",v=>command("fontName",v)),choice(["8","9","10","11","12","13","14","16","18","20","22","24","28","32","36","48"],"12","Font size",fontSize));
   group("Text",format("B","bold","Bold"),format("I","italic","Italic"),format("U","underline","Underline"),format("S","strikeThrough","Strikethrough"),tool("Tx",()=>command("removeFormat"),"Clear formatting"));
   group("Colour",color("Text","#16355c",v=>command("foreColor",v)),color("Highlight","#fff194",v=>command("hiliteColor",v)));
   group("Paragraph",...["Left","Center","Right","Full"].map((v,i)=>format(["Left","Centre","Right","Justify"][i],"justify"+v,["Align left","Align center","Align right","Justify"][i])));
   group("Lists",format("• List","insertUnorderedList","Bulleted list"),format("1. List","insertOrderedList","Numbered list"));
  }else if(k==="Insert"){
   let rows=input(3,"number"),cols=input(3,"number");rows.min=cols.min=1;rows.max=100;cols.max=24;
   group("Table",label("Rows",rows),label("Columns",cols),tool("Insert table",()=>{if(!rows.value||!cols.value||!rows.checkValidity()||!cols.checkValidity())return showHint("Use 1–100 rows and 1–24 columns.");insertBlock(newLetterTable(+rows.value,+cols.value));if(cell)tab("Table")}));
   group("Record fields",...["PR number","PO number","Vendor","Amount","Equipment"].map(k=>tool(k,()=>command("insertText",x[k]?String(displayValue(x,k)):"["+k+"]"))));
   group("Document",tool("Date",()=>command("insertText",today().split("-").reverse().join("."))),tool("Rule",()=>insertBlock(E("hr"))),tool("Page break",()=>{let n=E("p");n.style.breakBefore="page";n.append(E("br"));insertBlock(n)}));
   group("Symbols",...["₹","✓","°","×","±"].map(v=>tool(v,()=>command("insertText",v))))
  }else if(k==="Table"){
   group("Merge & split",...[["Start cell","start"],["Merge cells","merge"],["Merge right","right"],["Merge down","down"],["Split","split"]].map(([n,v])=>tool(n,()=>tableAction(v))));
   group("Add",tool("+ Row",()=>tableAction("row")),tool("+ Column",()=>tableAction("column")));
   group("Cell",color("Fill","#dbeafe",v=>{if(!cell)return showHint("Choose a cell.");snapshot();cell.style.backgroundColor=v;mark()}),tool("Clear fill",()=>{if(cell){snapshot();cell.style.backgroundColor="";mark()}}));
   group("Remove",tool("Row",()=>tableAction("removeRow"),"Remove row"),tool("Column",()=>tableAction("removeColumn"),"Remove column"),tool("Delete table",()=>tableAction("delete")))
  }else if(k==="Layout"){
   group("A4 paper",choice(["Portrait","Landscape"],wide?"Landscape":"Portrait","Orientation",v=>{wide=v==="Landscape";fit();mark()}),choice(["12 mm","15 mm","20 mm","25 mm","30 mm"],margin+" mm","Margins",v=>{margin=parseInt(v);layout();mark()}));
   group("Paragraph",choice(["1","1.15","1.45","1.5","2"],"1.45","Line spacing",v=>blockStyle("line-height",v)),choice(["0pt","3pt","6pt","9pt","12pt"],"6pt","Space after",v=>blockStyle("margin-bottom",v)),tool("Indent",()=>command("indent")),tool("Outdent",()=>command("outdent")));
   group("Styles",...["P","H1","H2","H3"].map((v,i)=>tool(i?"Heading "+i:"Normal",()=>command("formatBlock",v))));
   group("Position",format("x²","superscript","Superscript"),format("x₂","subscript","Subscript"))
  }else if(k==="Review"){
   const q=input("","search"),replace=input();q.placeholder="Find text";replace.placeholder="Replace with";
   function search(all){
    if(!q.value)return;const walk=document.createTreeWalker(paper,NodeFilter.SHOW_TEXT);let n,total=0;
    while(n=walk.nextNode()){
     const i=n.data.indexOf(q.value);if(i<0)continue;
     if(!all){selection=new Range();selection.setStart(n,i);selection.setEnd(n,i+q.value.length);activate();n.parentElement.scrollIntoView({block:"center"});return}
     if(!total)snapshot();total+=n.data.split(q.value).length-1;n.data=n.data.split(q.value).join(replace.value)
    }
    if(total)mark();showHint(total?total+" replacements":"No matching text.")
   }
   group("Find & replace",q,replace,tool("Find",()=>search(false)),tool("Replace all",()=>search(true)));
   group("Proofing",tool("Check blanks",()=>{let blanks=uniq(paper.innerText.match(/\[[^\]\n]+\]/g)||[]);alert(blanks.length?"Complete these fields before issue\n\n"+blanks.join("\n"):"No bracketed placeholders found.")}),tool("Spellcheck",()=>{paper.spellcheck=!paper.spellcheck;showHint("Browser spellcheck "+(paper.spellcheck?"on":"off"))}),tool("Copy text",async()=>{try{await navigator.clipboard.writeText(paper.innerText);showHint("Copied")}catch{showHint("Select the text and press Ctrl+C.")}}))
  }
 }


 function preview(){
  const data=read();
  reportPreview("Letter draft",page=>{
   const el=page(),body=box("letter-body");
   const style=E("style",sheetCSS+" @page{margin:"+margin+"mm} @media screen{body{padding:"+margin+"mm}}");
   body.append(...data.map(n=>letterNode(n)));el.append(style,body)
  },{letter:true,landscape:wide})
 }
 async function storeDraft(){
  if(!mayWrite()||saving)return;
  if(!caption.value.trim())return showHint("Give your draft a title first.");
  saving=true;let version=revision;
  const job=source?null:officeActivity.begin("Saving letter…",{write:true});
  try{
  measure();
  const record={...(editing||{...child(x,"Outward"),_id:draftId,Date:today(),Status:"Draft",Division:x.Division||writeDivision(),"Sub-division":x["Sub-division"]||f["Sub-division"]||""}),Title:caption.value.trim(),Remarks:paper.innerText,Document:{content:read(),template:template.value,wide,margin,revision:1}};
  const item=entry(record);
   if(source){
    editing=await source.save(editing,exportLetterDocx(paper,caption.value,wide,margin,true));
    savedHere=true;dirty=revision!==version;showHint("Saved file version "+editing._v);return
   }
   await post("",[item]);savedHere=true;editing={...record,_id:item.id,_v:item.version+1};dirty=revision!==version;
   showHint("Saved to Outward · version "+editing._v);
   job.end("Letter saved");
   await refresh({afterSave:true})
  }catch(e){showHint(officeActivity.problem(e,true))}
  finally{job?.end();saving=false;measure()}
 }
 function close(){
  if(saving)return showHint("Please wait for the save to finish.");
  if(dirty&&!confirm("Discard the changes since the last save?"))return;
  pop.close()
 }
 let revision=0,savedHere=false;

 function protect(ev){if(dirty||saving){ev.preventDefault();ev.returnValue=""}}
 function shortcut(e){
  if(reportOpen||!(e.ctrlKey||e.metaKey))return;
  let k=e.key.toLowerCase();
  if(!["s","p","y","z"].includes(k))return;
  e.stopImmediatePropagation();e.preventDefault();
  if(k==="s")return mayWrite()?storeDraft():exportDoc();
  if(k==="p")return preview();
  if(k==="y"||e.shiftKey)travel(redo,undo);else travel(undo,redo)
 }
 function exportDoc(){try{exportLetterDocx(paper,caption.value,wide,margin)}catch(e){showHint("Could not export this document. Try Print / PDF.")}}
 pop.oncancel=e=>{e.preventDefault();close()};
 pop.onclose=()=>{window.removeEventListener("beforeunload",protect);document.removeEventListener("selectionchange",remember);document.removeEventListener("keydown",shortcut,true);clearTimeout(timer);pop.remove();if(savedHere&&dialog.open&&x._id){const latest=find(x._id);if(latest)detail(latest)}};
 document.addEventListener("selectionchange",remember);document.addEventListener("keydown",shortcut,true);window.addEventListener("beforeunload",protect);
 let lastType="",lastTime=0;
 paper.onbeforeinput=e=>{if(e.inputType==="historyUndo"||e.inputType==="historyRedo"){e.preventDefault();return e.inputType==="historyUndo"?travel(undo,redo):travel(redo,undo)}
 if(e.inputType!==lastType||Date.now()-lastTime>650||!["insertText","deleteContentBackward"].includes(e.inputType))snapshot();lastTime=Date.now();lastType=e.inputType};
 paper.oninput=()=>{if(nextSize){for(let e of paper.querySelectorAll('font[size="7"]')){e.removeAttribute("size");e.style.fontSize=nextSize+"pt"}}mark()};caption.oninput=mark;
 paper.onpaste=e=>{e.preventDefault();command("insertText",e.clipboardData.getData("text/plain"))};
 paper.ondrop=e=>e.preventDefault();
 paper.onclick=e=>{remember();if(e.target.closest("td,th")){cell=e.target.closest("td,th");if(e.shiftKey&&anchor)tableAction("merge")}else clearMark()};
 paper.onkeydown=e=>{if(e.key==="Tab"&&cell){e.preventDefault();let cells=[...cell.closest("table").querySelectorAll("td,th")],next=cells[cells.indexOf(cell)+(e.shiftKey?-1:1)];if(next)place(next);else if(!e.shiftKey)tableAction("row")}};
 template.onchange=()=>{
  if(saving){template.value=storedTemplate;return showHint("Please wait for the save to finish.")}
  if((dirty||editing)&&!confirm("Start a new draft from this template? Unsaved edits will be lost.")){template.value=storedTemplate;return}
  storedTemplate=template.value;editing=null;draftId=crypto.randomUUID();caption.value=storedTemplate+" – "+(x.Title||"Draft");undo=[];redo=[];fill(storedTemplate==="Blank letter"?"":makeText());dirty=false;measure()
 };
 heading.append(E("b","Letter studio"),caption,tool("Word (.docx)",exportDoc),tool("Print / PDF",preview));
 if(mayWrite())heading.append(tool(source?"Save version":"Save draft",storeDraft,source?"Save as a new file version":"Save draft","primary"));
 heading.append(tool("Close",close,"Close editor"));
 for(let k of ["Home","Insert","Table","Layout","Review"])tabs.append(tool(k,()=>tab(k)));
 if(!source)tabs.append(template);else{caption.readOnly=true;caption.value=source.name;tabs.append(E("small","Converted copy · Check layout before issuing. Original retained."))}
 foot.append(status,count,hint,tool("−",()=>{zoom=Math.max(.25,zoom-.1);layout()},"Zoom out"),zoomLabel,tool("+",()=>{zoom=Math.min(2,zoom+.1);layout()},"Zoom in"),tool("Fit",fit));
 canvas.append(paper);pop.append(heading,ribbon,canvas,foot);
 document.body.append(pop);pop.showModal();tab("Home");
 if(old?.content)restore(old.content);else if(existing)fill(x.Remarks||"",false);else fill(makeText());
 fit();place(paper.firstChild||paper);canvas.scrollTop=0;measure()
}


// Write a standard, uncompressed OPC package offline, without a document conversion service.
function letterZip(files){
 const encoder=new TextEncoder(),parts=[],directory=[];
 const word=n=>[n&255,(n>>>8)&255],long=n=>[...word(n),...word(n>>>16)];
 let offset=0,size=0;
 for(let [key,value] of Object.entries(files)){
  const name=encoder.encode(key),bytes=encoder.encode(value);
  let crc=-1;for(let v of bytes){crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  let core=[...word(20),0,0,0,0,0,0,33,0,...long(~crc),...long(bytes.length),...long(bytes.length),...word(name.length),0,0];
  let h=new Uint8Array([80,75,3,4,...core,...name]);
  let central=new Uint8Array([80,75,1,2,20,0,...core,0,0,0,0,0,0,0,0,0,0,...long(offset),...name]);
  parts.push(h,bytes);directory.push(central);size+=central.length;offset+=h.length+bytes.length
 }
 const end=new Uint8Array([80,75,5,6,0,0,0,0,...word(directory.length),...word(directory.length),...long(size),...long(offset),0,0]);
 return new Blob([...parts,...directory,end],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"})
}
function letterPackage(body,wide,margin){
 const w=wide?16838:11906,h=wide?11906:16838,m=Math.round(margin*56.693);
 const rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 return letterZip({
  "[Content_Types].xml":xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  "_rels/.rels":xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'officeDocument" Target="word/document.xml"/></Relationships>',
  "word/document.xml":xml+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="'+w+'" w:h="'+h+'" w:orient="'+(wide?"landscape":"portrait")+'"/><w:pgMar w:top="'+m+'" w:right="'+m+'" w:bottom="'+m+'" w:left="'+m+'" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>'
 })
}
function exportLetterDocx(paper,title,wide,margin,asBlob=false){
 const esc=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const rgb=v=>v&&v!=="rgba(0, 0, 0, 0)"?v.match(/\d+/g)?.slice(0,3).map(n=>(+n).toString(16).padStart(2,"0")).join(""):"";
 const color=v=>/^[0-9a-f]{6}$/i.test(rgb(v))?rgb(v):"";
 const textRun=(n,p)=>{
  let style=getComputedStyle(p),font=esc(style.fontFamily.split(",")[0].replace(/["']/g,"")),size=Math.round(parseFloat(style.fontSize)*1.5);
  let deco="",fill="",vert="";
  for(let el=p;el&&el!==paper;el=el.parentElement){let s=getComputedStyle(el);deco+=s.textDecorationLine;fill=fill||color(s.backgroundColor);if(s.verticalAlign==="super"||s.verticalAlign==="sub")vert=s.verticalAlign+"script"}
  let pr='<w:rFonts w:ascii="'+font+'" w:hAnsi="'+font+'" w:cs="'+font+'"/>'+(+style.fontWeight>=600?"<w:b/>":"")+(style.fontStyle==="italic"?"<w:i/>":"")+(deco.includes("line-through")?"<w:strike/>":"")+'<w:color w:val="'+(color(style.color)||"000000")+'"/><w:sz w:val="'+size+'"/><w:szCs w:val="'+size+'"/>'+(deco.includes("underline")?'<w:u w:val="single"/>':"")+(fill?'<w:shd w:fill="'+fill+'"/>':"")+(vert?'<w:vertAlign w:val="'+vert+'"/>':"");
  return "<w:r><w:rPr>"+pr+'</w:rPr><w:t xml:space="preserve">'+esc(n).replace(/\n/g,'</w:t><w:br/><w:t xml:space="preserve">')+"</w:t></w:r>"
 };
 function paragraph(p,runs){
  const s=getComputedStyle(p),align=({center:"center",right:"right",justify:"both",end:"right"})[s.textAlign]||"left";
  let space=Math.round((parseFloat(s.marginBottom)||0)*15),line=Math.round((parseFloat(s.lineHeight)/parseFloat(s.fontSize)||1.3)*240),indent=Math.round((parseFloat(s.marginLeft)||0)*15)+(p.tagName==="LI"?420:0);
  return '<w:p><w:pPr>'+(s.breakBefore==="page"?"<w:pageBreakBefore/>":"")+'<w:spacing w:after="'+space+'" w:line="'+line+'" w:lineRule="auto"/><w:ind w:left="'+indent+'"/><w:jc w:val="'+align+'"/></w:pPr>'+runs+'</w:p>'
 }
 function blocks(el){
  let out="",runs="",isList=el.tagName==="LI";
  if(isList)runs=textRun(el.parentElement.tagName==="OL"?([...el.parentElement.children].indexOf(el)+1)+".  ":"•  ",el);
  function flush(){if(runs){out+=paragraph(el,runs);runs=""}}
  function visit(n){
   if(n.nodeType===3){runs+=textRun(n.data,n.parentElement);return}
   if(n.nodeType!==1)return;
   if(n.tagName==="BR"){runs+="<w:r><w:br/></w:r>";return}
   if(n.tagName==="HR"){flush();out+='<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6"/></w:pBdr></w:pPr></w:p>';return}
   if(n.tagName==="TABLE"){flush();out+=tableXML(n);return}
   if(/^(DIV|P|H[1-4]|LI|UL|OL|BLOCKQUOTE)$/.test(n.tagName)){flush();out+=blocks(n);return}
   for(let child of n.childNodes)visit(child)
  }
  for(let child of el.childNodes)visit(child);flush();return out||"<w:p/>"
 }
 function tableXML(t){
  const {slots,rect}=letterGrid(t),n=slots[0]?.length||1,unit=Math.round(((wide?16838:11906)-margin*113.386)/n);
  let border=["top","left","bottom","right","insideH","insideV"].map(k=>"<w:"+k+' w:val="single" w:sz="5" w:color="64748B"/>').join("");
  let out='<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>'+border+'</w:tblBorders></w:tblPr><w:tblGrid>'+('<w:gridCol w:w="'+unit+'"/>').repeat(n)+'</w:tblGrid>';
  for(let [j,row] of slots.entries()){
   out+="<w:tr>";
   for(let [i,c] of row.entries()){
    if(!c)continue;let r=rect.get(c);if(r.x!==i)continue;
    let fill=color(getComputedStyle(c).backgroundColor);
    out+='<w:tc><w:tcPr><w:tcW w:w="'+(unit*c.colSpan)+'" w:type="dxa"/>'+(c.colSpan>1?'<w:gridSpan w:val="'+c.colSpan+'"/>':"")+(c.rowSpan>1?'<w:vMerge w:val="'+(j===r.y?"restart":"continue")+'"/>':"")+(fill?'<w:shd w:fill="'+fill+'"/>':"")+"</w:tcPr>"+(j===r.y?blocks(c):"<w:p/>")+"</w:tc>"
   }
   out+="</w:tr>"
  }
  return out+"</w:tbl>"
 }
 if(asBlob)return letterPackage(blocks(paper),wide,margin);
 download((title||"Office letter").replace(/[\\/:*?"<>|]/g,"-").slice(0,110)+".docx",letterPackage(blocks(paper),wide,margin))
}
