import { findCustomerByEmail } from "../lib/stripe.js";
import { verifyPassword, makeSession, sessionCookie } from "../lib/auth.js";

// Email + password login (top-level form POST so the session cookie sets first-party on this domain).
// On success → session cookie + redirect to dashboard. On failure → back to /pages/account?error=1.
export default async function handler(req, res) {
  if (req.method !== "POST") { res.statusCode = 405; return res.end("Method not allowed"); }

  let body = req.body;
  if (typeof body === "string") { try { body = Object.fromEntries(new URLSearchParams(body)); } catch { body = {}; } }
  body = body || {};
  const email = (body.email || "").trim();
  const pw = body.password || "";
  const fail = "https://clean-bins-360.myshopify.com/pages/account?error=1";

  try {
    if (!email || !pw) { res.statusCode = 302; res.setHeader("Location", fail); return res.end(); }
    const c = await findCustomerByEmail(email);
    if (!c || !c.metadata || !verifyPassword(pw, c.metadata.pw)) {
      res.statusCode = 302; res.setHeader("Location", fail); return res.end();
    }
    res.setHeader("Set-Cookie", sessionCookie(makeSession(c.id)));
    res.statusCode = 302; res.setHeader("Location", "/api/dashboard"); return res.end();
  } catch (e) {
    res.statusCode = 302; res.setHeader("Location", fail); return res.end();
  }
}
