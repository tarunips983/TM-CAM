import {mkdir,cp} from "node:fs/promises";
const assets=["google8b91e7bedf968e2b.html","phone-share.css","office.webmanifest","share-worker.js","smart.html","smart.css","mobile.css","motion.css","index.html","login.html","reports.html","settings.html","add-product.html","workspace-mark.svg","station.svg","back-login.jpeg","workspace.css","office.css","style.css","js"];
await mkdir("dist",{recursive:true});
for (const asset of assets) await cp(asset,"dist/"+asset,{recursive:true});

// Serve all document processors from our own origin.
await mkdir("dist/office",{recursive:true});
for(const [file,name] of Object.entries({
 "jszip/dist/jszip.min.js":"zip.js",
 "@e965/xlsx/dist/xlsx.full.min.js":"sheet.js",
 "docx-preview/dist/docx-preview.min.js":"word.js",
 "pdfjs-dist/legacy/build/pdf.min.mjs":"pdf.mjs",
 "pdfjs-dist/legacy/build/pdf.worker.min.mjs":"pdf.worker.mjs",
 "pdfjs-dist/standard_fonts":"standard_fonts",
 "pdfjs-dist/cmaps":"cmaps",
 "pdfjs-dist/wasm":"wasm"
}))await cp("node_modules/"+file,"dist/office/"+name,{recursive:true});

await import("./tests/preview.mjs");
