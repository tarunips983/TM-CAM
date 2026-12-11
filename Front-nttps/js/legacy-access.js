// Legacy screens call the same API from several independently loaded scripts.
if (!localStorage.getItem("adminToken")) location.replace("login.html?redirect="+encodeURIComponent(location.pathname.split("/").pop()));
const legacyFetch=window.fetch.bind(window);
window.fetch=function(input,options={}) {
  const url=new URL(input instanceof Request?input.url:input,location.href);
  if(url.origin!==new URL(window.API).origin)return legacyFetch(input,options);
  const headers=new Headers(options.headers || (input instanceof Request ? input.headers : undefined));
  const token=localStorage.getItem("adminToken");
  if(token)headers.set("Authorization","Bearer "+token);
  return legacyFetch(input,{...options,headers});
};
window.tmFile=async function(path){
  const url=new URL(path,window.API+"/");
  if(!["https:","http:"].includes(url.protocol))throw Error("Invalid document URL");
  if(url.origin!==new URL(window.API).origin)return url.href;
  const r=await window.tmRequest(url.pathname);
  const href=URL.createObjectURL(await r.blob());
  setTimeout(()=>URL.revokeObjectURL(href),300000);
  return href;
};
