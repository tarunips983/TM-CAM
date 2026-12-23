"use strict";
const get=id=>document.getElementById(id),form=get("auth"),fields=form.elements;
const redirect=new URLSearchParams(location.search).get("redirect");
const target=["index.html","add-product.html","settings.html","reports.html"].includes(redirect)?redirect:"index.html";
let mode="login",sent=false,working=false;
function show(id,enabled){get(id).hidden=!enabled;get(id).querySelectorAll("input").forEach(i=>{i.disabled=!enabled;i.required=enabled&&i.type!=="checkbox";});}
function draw(){
  get("title").textContent=mode==="login"?"Workspace sign in":mode==="register"?"Set up your account":"Reset workspace password";
  get("help").textContent=sent?"Enter the six-digit Smart Office code within 10 minutes. Choose a new password with at least 12 characters, including upper and lower case, a number and a symbol.":mode==="register"?"Enter the email address approved by your workspace owner. We’ll send a verification code to that address.":"";
  show("passLabel",mode==="login"||sent);show("codeLabel",sent);show("confirmLabel",sent);show("rememberLabel",mode==="login");
  get("passTitle").textContent=mode==="login"?"Workspace password":"New workspace password";fields.password.autocomplete=mode==="login"?"current-password":"new-password";fields.email.readOnly=sent;
  get("submit").textContent=mode==="login"?"Sign in":!sent?"Send verification code":mode==="register"?"Verify & save password":"Save new password";
  for(const id of ["register","reset"])get(id).hidden=mode!=="login";get("back").hidden=mode==="login";get("resend").hidden=!sent;
}
function change(next){HTMLFormElement.prototype.reset.call(form);mode=next;sent=false;get("status").textContent="";fields.email.value=localStorage.getItem("savedEmail")||"";fields.remember.checked=!!fields.email.value;draw();}
async function request(path,body){const r=await fetch("https://nttps-backend.onrender.com"+path,{method:"POST",redirect:"error",cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(85000)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.message||"The service is unavailable. Try again.");return j;}
async function submit(resending=false){
  if(working)return;working=true;for(const b of form.querySelectorAll("button"))b.disabled=true;
  get("status").textContent="Connecting to the portal…";const email=fields.email.value.trim().toLowerCase(),password=fields.password.value;
  try{
    if(mode==="login"){
      const user=await request("/login",{email,password});if(!user.token)throw Error("The server did not return a session.");
      localStorage.setItem("adminToken",user.token);localStorage.setItem("isAdmin",String(user.role==="admin"));localStorage.setItem("loggedUser",JSON.stringify({email,name:user.name||email,role:user.role||"viewer",smartOnly:!!user.smartOnly,workspace:!!user.workspace}));
      if(fields.remember.checked)localStorage.setItem("savedEmail",email);else localStorage.removeItem("savedEmail");location.assign(user.smartOnly||user.workspace&&target==="index.html"?"smart.html":target);return;
    }
    if(sent&&!resending){
      if(password!==fields.confirmPassword.value)throw Error("Passwords must match.");
      if(new TextEncoder().encode(password).length>72)throw Error("Use a password of at most 72 bytes.");
      if(password.length<12||![/[a-z]/,/[A-Z]/,/\d/,/[^A-Za-z0-9]/].every(re=>re.test(password)))throw Error("Use at least 12 characters with upper and lower case, a number and a symbol.");
    }
    if(!sent||resending){
      const j=await request(mode==="register"?"/register-send-otp":"/password-reset-send-otp",{email});
      sent=true;draw();fields.code.value="";fields.code.focus();get("status").textContent=j.message;return;
    }
    const j=await request(mode==="register"?"/register-verify":"/password-reset",{email,otp:fields.code.value.trim(),newPassword:password});
    change("login");fields.email.value=email;get("status").textContent=j.message+" You can now sign in.";
  }catch(e){get("status").textContent=e.name==="TypeError"||e.name==="TimeoutError"?"The portal could not connect. Try again in a moment.":e.message;}
  finally{working=false;for(const b of form.querySelectorAll("button"))b.disabled=false;}
}
form.onsubmit=e=>{e.preventDefault();submit();};get("register").onclick=()=>change("register");get("reset").onclick=()=>change("reset");get("back").onclick=()=>change("login");get("resend").onclick=()=>submit(true);change(location.hash==="#join"?"register":"login");

get("submit").disabled=false;
