import {mkdir,cp} from "node:fs/promises";
const assets=["smart.html","smart.css","index.html","login.html","reports.html","settings.html","add-product.html","back-login.jpeg","workspace.css","office.css","style.css","js"];
await mkdir("dist",{recursive:true});
for (const asset of assets) await cp(asset,"dist/"+asset,{recursive:true});

