import { createHmac, randomInt } from "node:crypto";
import nodemailer from "nodemailer";

export function registerCodeRoutes(app, db, { normalizeEmail, isStrongPassword, passwordResetRateLimit, bcrypt, secret }) {
  const allowed=async email=>{
    const {data,error}=await db.from("tmcam_smart_current").select("id,version,body").eq("body->>type","Access").eq("body->>Email",email);
    if(error)throw error;
    return data.filter(x=>!x.body.bin&&x.body.Status==="Active"&&x.body.Division).map(x=>x.id+"@"+x.version).sort().join("|");
  };
  const digest = (email,purpose,otp) => createHmac("sha256",secret).update(JSON.stringify([email,purpose,otp])).digest("hex");
  async function deliver(email, otp, purpose) {
    const subject = purpose === "register" ? "TM&CAM registration code" : "TM&CAM password reset code";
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
  for (const [purpose,sendPath,verifyPath] of [["register","/register-send-otp","/register-verify"],["reset","/password-reset-send-otp","/password-reset"]]) {
    app.post(sendPath,passwordResetRateLimit,async (req,res) => {
      const email = normalizeEmail(req.body.email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({message:"Enter a valid email address."});
      try {
        const {data:user,error} = await db.from("users").select("id").eq("email",email).maybeSingle();
        if (error) throw error;
        const grant=purpose==="register"?await allowed(email):"";
        if (purpose==="register" ? !!grant&&!user : !!user) {
          const otp = String(randomInt(100000,1000000));
          const fingerprint = digest(email,purpose+grant,otp);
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
        res.json({message:purpose === "reset" ? "If the email is registered, a code has been sent." : "If this email has new access, a code has been sent. Existing members can sign in or reset their password."});
      } catch { res.status(503).json({message:"Email verification is temporarily unavailable. Contact the portal administrator."}); }
    });
    app.post(verifyPath,passwordResetRateLimit,async (req,res) => {
      const email = normalizeEmail(req.body.email);
      if (!/^\d{6}$/.test(req.body.otp || "") || !isStrongPassword(req.body.newPassword) || Buffer.byteLength(req.body.newPassword)>72)
        return res.status(400).json({message:"Check the code and password requirements."});
      try {
        const grant=purpose==="register"?await allowed(email):"";
        if(purpose==="register"&&!grant)return res.status(400).json({message:"Invalid or expired code. Request a new code if needed."});
        const {data,error} = await db.rpc("tmcam_finish_code",{p_email:email,p_purpose:purpose,p_digest:digest(email,purpose+grant,String(req.body.otp)),
          p_new_hash:await bcrypt.hash(req.body.newPassword,12)});
        if (error) throw error;
        if (!data) return res.status(400).json({message:"Invalid or expired code. Request a new code if needed."});
        res.json({message:purpose === "reset" ? "Password updated." : "Registration complete."});
      } catch { res.status(503).json({message:"Verification is temporarily unavailable."}); }
    });
  }
}
