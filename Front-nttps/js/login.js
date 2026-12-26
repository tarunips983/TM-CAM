"use strict";
const get=id=>document.getElementById(id),form=get("auth"),fields=form.elements;
const redirect=new URLSearchParams(location.search).get("redirect");
const target=["index.html","smart.html","add-product.html","settings.html","reports.html"].includes(redirect)?redirect:"index.html";
let setupToken=location.hash.match(/^#setup=([A-Za-z0-9_-]{43})$/)?.[1]||"";
if(setupToken)history.replaceState(null,"",location.pathname);
let mode="login",sent=false,working=false;
function show(id,enabled){get(id).hidden=!enabled;get(id).querySelectorAll("input").forEach(i=>{i.disabled=!enabled;i.required=enabled&&i.type!=="checkbox";});}
const instructions="Ask your workspace owner to share your private Setup link from Access. Open that link to enter your approved email and set a password. No email code is needed.";
function draw(){
  const setup=mode==="setup",login=mode==="login",recover=mode==="reset"&&sent;
  const rules="Use at least 12 characters including upper and lower case letters, a number and a symbol.";
  get("title").textContent=login?"Workspace sign in":setup?"Set Smart Office password":"Recover password";
  get("help").textContent=setup?"Enter your approved email and choose a password. "+rules:recover?"Enter the recovery code within 10 minutes. "+rules:login?"":"To set your Smart Office password without email, ask your owner for a new Setup link. Email recovery resets the original account password, including Classic if you have one.";
  show("passLabel",login||setup||recover);show("codeLabel",recover);show("confirmLabel",setup||recover);show("rememberLabel",login);
  get("passTitle").textContent=login?"Workspace password":"New workspace password";fields.password.autocomplete=login?"current-password":"new-password";fields.email.readOnly=recover;
  get("submit").textContent=login?"Sign in":setup?"Save password":recover?"Save new password":"Send recovery code";
  for(const id of ["register","reset"])get(id).hidden=!login;get("back").hidden=login;get("resend").hidden=!recover;
}
function change(next){HTMLFormElement.prototype.reset.call(form);mode=next;sent=false;get("status").textContent="";fields.email.value=mode==="setup"?"":localStorage.getItem("savedEmail")||"";fields.remember.checked=!!fields.email.value;draw();}
async function request(path,body){const r=await fetch("https://nttps-backend.onrender.com"+path,{method:"POST",redirect:"error",cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(85000)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.message||"The service is unavailable. Try again.");return j;}
async function submit(resending=false){
  if(working)return;working=true;for(const b of form.querySelectorAll("button"))b.disabled=true;
  const task=officeActivity.begin(mode==="login"?"Signing in…":mode==="setup"||sent&&!resending?"Saving password…":"Sending recovery code…",{button:get("submit")});
  get("status").textContent="Connecting to the portal…";const email=fields.email.value.trim().toLowerCase(),password=fields.password.value;
  try{
    if(mode==="login"){
      const user=await request("/login",{email,password});if(!user.token)throw Error("The server did not return a session.");
      localStorage.setItem("adminToken",user.token);localStorage.setItem("isAdmin",String(user.role==="admin"));localStorage.setItem("loggedUser",JSON.stringify({email,name:user.name||email,role:user.role||"viewer",smartOnly:!!user.smartOnly,workspace:!!user.workspace}));
      if(fields.remember.checked)localStorage.setItem("savedEmail",email);else localStorage.removeItem("savedEmail");location.assign(user.smartOnly||user.workspace&&target==="index.html"?"smart.html":target);return;
    }
    if(mode==="setup"||sent&&!resending){
      if(password!==fields.confirmPassword.value)throw Error("Passwords must match.");
      if(new TextEncoder().encode(password).length>72)throw Error("Use a password of at most 72 bytes.");
      if(password.length<12||![/[a-z]/,/[A-Z]/,/\d/,/[^A-Za-z0-9]/].every(re=>re.test(password)))throw Error("Use at least 12 characters with upper and lower case, a number and a symbol.");
    }
    if(mode==="setup"){
      if(!setupToken)throw Error(instructions);
      const j=await request("/member-setup",{email,newPassword:password,confirmPassword:fields.confirmPassword.value,token:setupToken});
      setupToken="";change("login");fields.email.value=email;get("status").textContent=j.message+" Sign in with your new password.";fields.password.focus();return;
    }
    if(!sent||resending){
      const j=await request("/password-reset-send-otp",{email});
      sent=true;draw();fields.code.value="";fields.code.focus();get("status").textContent=j.message;return;
    }
    const j=await request("/password-reset",{email,otp:fields.code.value.trim(),newPassword:password});
    change("login");fields.email.value=email;get("status").textContent=j.message+" You can now sign in.";
  }catch(e){get("status").textContent=e.name==="TypeError"||e.name==="TimeoutError"?"The portal could not connect. Try again in a moment.":e.message;}
  finally{task.end();working=false;for(const b of form.querySelectorAll("button"))b.disabled=false;}
}
form.onsubmit=e=>{e.preventDefault();submit();};get("register").onclick=()=>{if(setupToken)change("setup");else get("status").textContent=instructions};
get("reset").onclick=()=>change("reset");
get("back").onclick=()=>change("login");
get("resend").onclick=()=>submit(true);
change(setupToken?"setup":"login");
if(location.hash==="#join")get("status").textContent=instructions;
get("submit").disabled=false;
