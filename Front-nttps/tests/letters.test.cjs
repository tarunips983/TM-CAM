// Run with node Front-nttps/tests/letters.test.cjs. No live data or browser required.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const test=`
const assert=require("node:assert/strict")
const E=tag=>({tagName:tag.toUpperCase(),textContent:"",childNodes:[],append(...nodes){this.childNodes.push(...nodes)},colSpan:1,rowSpan:1})
function fixture(){
 const rows=Array.from({length:3},()=>({cells:[],insertBefore(c,next){this.cells.splice(next?this.cells.indexOf(next):this.cells.length,0,c)}}))
 for(const row of rows)for(let i=0;i<3;i++){
 const c=letterCell();row.cells.push(c);c.remove=()=>row.cells.splice(row.cells.indexOf(c),1)
 }
 return {rows}
}
const t=fixture(),start=t.rows[0].cells[0],end=t.rows[1].cells[1]
mergeLetterCells(t,start,end)
assert.equal(start.rowSpan,2);assert.equal(start.colSpan,2)
assert.equal(letterGrid(t).slots[1][1],start)
assert.throws(()=>mergeLetterCells(t,start,start))
splitLetterCell(t,start)
assert.ok(t.rows.every(row=>row.cells.length===3))
assert.equal(letterGrid(t).rect.size,9)
const doc=letterPackage("<w:p/>",false,20)
assert.ok(doc.size>1000)
assert.equal(doc.type,"application/vnd.openxmlformats-officedocument.wordprocessingml.document")
console.log("Letter table merge, split and package checks passed")
`
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../js/letters.js"),"utf8")+"\n"+test,{require,console,TextEncoder,Blob})
