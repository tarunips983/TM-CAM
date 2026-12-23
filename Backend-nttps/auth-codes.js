import { createHmac, randomInt, randomBytes } from "node:crypto";
import nodemailer from "nodemailer";

export function registerCodeRoutes(app, db, { normalizeEmail, isStrongPassword, passwordResetRateLimit, bcrypt, secret }) {
  const allowed=async email=>{
    const {data,error}=await db.from("tmcam_smart_current").select("id,version,body").eq("body->>type","Access").eq("body->>Email",email);
    if(error)throw error;
    return data.filter(x=>!x.body.bin&&x.body.Status==="Active"&&x.body.Division).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).map(x=>x.id+"@"+x.version).join("|");
  };
  const digest = (email,purpose,otp) => createHmac("sha256",secret).update(JSON.stringify([email,purpose,otp])).digest("hex");
  const validEmail=email=>email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  app.post("/smart/member-link",async(req,res)=>{
    if(!req.isOwner||req.user?.role!=="admin")return res.sendStatus(403);
    const email=normalizeEmail(req.body?.email);
    if(!validEmail(email)||email===req.user.email)return res.status(400).json({message:"Choose an approved member email."});
    try{
      const grant=await allowed(email);
      if(!grant)return res.status(403).json({message:"Grant division access first."});
      const {data:user,error}=await db.from("users").select("role").eq("email",email).maybeSingle();
      if(error)throw error;
      if(user&&user.role!=="viewer")return res.sendStatus(403);
      if(req.body.cancel===true){
        const {error:cancelError}=await db.from("tmcam_codes").delete().eq("email",email).eq("purpose","member-setup");
        if(cancelError)throw cancelError;
        return res.json({cancelled:true})
      }
      const token=randomBytes(32).toString("base64url"),expires=new Date(Date.now()+30*60000).toISOString();
      const {error:saveError}=await db.from("tmcam_codes").upsert({email,purpose:"member-setup",digest:digest(email,"member-setup:"+grant,token),password_hash:null,expires_at:expires,attempts:0},{onConflict:"email,purpose"});
      if(saveError)throw saveError;
      res.set("Cache-Control","private, no-store");res.json({token,expires});
    }catch{res.status(503).json({message:"Could not manage this link. Refresh and retry."})}
  });
  app.post("/member-setup",passwordResetRateLimit,async(req,res)=>{
    const email=normalizeEmail(req.body?.email),{token,newPassword,confirmPassword}=req.body||{};
    const invalid=()=>res.status(400).json({message:"Check your email and private setup link. If the link has expired or was used, ask the owner for a new one."});
    if(!validEmail(email)||typeof token!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(token))return invalid();
    if(!isStrongPassword(newPassword)||Buffer.byteLength(newPassword)>72||newPassword!==confirmPassword)
      return res.status(400).json({message:"Enter matching passwords that meet the requirements."});
    try{
      const grant=await allowed(email);
      if(!grant)return invalid();
      const fingerprint=digest(email,"member-setup:"+grant,token);
      const {data:link,error}=await db.from("tmcam_codes").select("expires_at").eq("email",email).eq("purpose","member-setup").eq("digest",fingerprint).maybeSingle();
      if(error)throw error;
      if(!link||!(Date.parse(link.expires_at)>Date.now()))return invalid();
      const {data:ok,error:failed}=await db.rpc("tmcam_finish_setup",{p_email:email,p_digest:fingerprint,p_grants:grant,p_new_hash:await bcrypt.hash(newPassword,12)});
      if(failed)throw failed;
      if(!ok)return invalid();
      res.json({message:"Smart Office password saved."})
    }catch{res.status(503).json({message:"Setup is unavailable. Retry shortly."})}
  });
  // Older cached clients must not invite members by email code.
  for(const path of ["/register-send-otp","/register-verify"])app.post(path,(_req,res)=>res.status(410).json({message:"Use the new private setup link from your workspace owner. Refresh the page."}));
  async function deliver(email, otp, purpose) {
    const subject = "TM&CAM password reset code";
    const text = `Your TM&CAM code is ${otp}. It expires in 10 minutes.`;
    if (process.env.TMCAM_MAIL_KEY) {
      const result = await fetch("https://nttps-email.vercel.app/api/send-otp",{method:"POST",signal:AbortSignal.timeout(20000),
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+process.env.TMCAM_MAIL_KEY},body:JSON.stringify({email,otp})});
      if (!result.ok) throw new Error("Email service unavailable");
      return;
    }
    if (process.env.RESEND_API_KEY && process.env.OTP_FROM) {
      const result = await fetch("https://api.resend.com/emails", {method:"POST", signal:AbortSignal.timeout(15000),
        headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,"Content-Type":"application/json"},
        body:JSON.stringify({from:process.env.OTP_FROM,to:[email],subject,text})});
      if (!result.ok) throw new Error("Email provider rejected the delivery");
      return;
    }
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) throw new Error("Email delivery unavailable");
    const mail = nodemailer.createTransport({service:"gmail",connectionTimeout:8000,socketTimeout:12000,
      auth:{user:process.env.EMAIL_USER,pass:process.env.EMAIL_PASS}});
    await mail.sendMail({from:process.env.EMAIL_USER,to:email,subject,text});
  }
  for (const [purpose,sendPath,verifyPath] of [["reset","/password-reset-send-otp","/password-reset"]]) {
    app.post(sendPath,passwordResetRateLimit,async (req,res) => {
      const email = normalizeEmail(req.body.email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({message:"Enter a valid email address."});
      try {
        const {data:user,error} = await db.from("users").select("id").eq("email",email).maybeSingle();
        if (error) throw error;
        if(user){
          const otp = String(randomInt(100000,1000000));
          const fingerprint = digest(email,purpose,otp);
          const {error:saveError} = await db.from("tmcam_codes").upsert({email,purpose,digest:fingerprint,
            password_hash:null,
            expires_at:new Date(Date.now()+600000).toISOString(),attempts:0},{onConflict:"email,purpose"});
          if (saveError) throw saveError;
          try { await deliver(email,otp,purpose); }
          catch (error) {
            await db.from("tmcam_codes").delete().eq("email",email).eq("purpose",purpose).eq("digest",fingerprint);
            throw error;
          }
        }
        res.json({message:"If the email is registered, a reset code has been sent."});
      } catch { res.status(503).json({message:"Email verification is temporarily unavailable. Contact the portal administrator."}); }
    });
    app.post(verifyPath,passwordResetRateLimit,async (req,res) => {
      const email = normalizeEmail(req.body.email);
      if (!/^\d{6}$/.test(req.body.otp || "") || !isStrongPassword(req.body.newPassword) || Buffer.byteLength(req.body.newPassword)>72)
        return res.status(400).json({message:"Check the code and password requirements."});
      try {
        const {data,error} = await db.rpc("tmcam_finish_code",{p_email:email,p_purpose:purpose,p_digest:digest(email,purpose,String(req.body.otp)),
          p_new_hash:await bcrypt.hash(req.body.newPassword,12)});
        if (error) throw error;
        if (!data) return res.status(400).json({message:"Invalid or expired code. Request a new code if needed."});
        res.json({message:"Password updated."});
      } catch { res.status(503).json({message:"Verification is temporarily unavailable."}); }
    });
  }
}
