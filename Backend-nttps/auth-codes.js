import { createHmac, randomInt } from "node:crypto";
import nodemailer from "nodemailer";

export function registerCodeRoutes(app, db, { normalizeEmail, isStrongPassword, passwordResetRateLimit, bcrypt, secret }) {
  const invitation = () => process.env.REGISTRATION_INVITE_CODE || createHmac("sha256",secret).update("staff-invite:"+new Date().toISOString().slice(0,10)).digest("hex").slice(0,20);
  app.get("/staff-invitation",(req,res) => req.user?.role === "admin" ? res.json({code:invitation()}) : res.sendStatus(403));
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
      if (purpose === "register") {
        if (!isStrongPassword(req.body.password) || req.body.inviteCode !== invitation())
          return res.status(400).json({message:"Check the invitation code and password requirements."});
      }
      try {
        const {data:user,error} = await db.from("users").select("id").eq("email",email).maybeSingle();
        if (error) throw error;
        if (purpose === "register" && user) return res.status(409).json({message:"This email is already registered."});
        if (purpose === "register" || user) {
          const otp = String(randomInt(100000,1000000));
          const fingerprint = digest(email,purpose,otp);
          const {error:saveError} = await db.from("tmcam_codes").upsert({email,purpose,digest:fingerprint,
            password_hash:purpose === "register" ? await bcrypt.hash(req.body.password,12) : null,
            expires_at:new Date(Date.now()+600000).toISOString(),attempts:0},{onConflict:"email,purpose"});
          if (saveError) throw saveError;
          try { await deliver(email,otp,purpose); }
          catch (error) {
            await db.from("tmcam_codes").delete().eq("email",email).eq("purpose",purpose).eq("digest",fingerprint);
            throw error;
          }
        }
        res.json({message:purpose === "reset" ? "If the email is registered, a code has been sent." : "Verification code sent."});
      } catch { res.status(503).json({message:"Email verification is temporarily unavailable. Contact the portal administrator."}); }
    });
    app.post(verifyPath,passwordResetRateLimit,async (req,res) => {
      const email = normalizeEmail(req.body.email);
      if (!/^\d{6}$/.test(req.body.otp || "") || (purpose === "reset" && !isStrongPassword(req.body.newPassword)))
        return res.status(400).json({message:"Check the code and password requirements."});
      try {
        const {data,error} = await db.rpc("tmcam_finish_code",{p_email:email,p_purpose:purpose,p_digest:digest(email,purpose,String(req.body.otp)),
          p_new_hash:purpose === "reset" ? await bcrypt.hash(req.body.newPassword,12) : null});
        if (error) throw error;
        if (!data) return res.status(400).json({message:"Invalid or expired code. Request a new code if needed."});
        res.json({message:purpose === "reset" ? "Password updated." : "Registration complete."});
      } catch { res.status(503).json({message:"Verification is temporarily unavailable."}); }
    });
  }
}
