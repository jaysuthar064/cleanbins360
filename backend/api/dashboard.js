import { stripe } from "../lib/stripe.js";
import { verifySession, getCookie } from "../lib/auth.js";

const PLAN_NAMES = { monthly: "Monthly Cleaning", quarterly: "Quarterly Cleaning", ondemand: "On Demand Cleaning" };
const fmtDate = (ts) => ts ? new Date(ts * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export default async function handler(req, res) {
  const sess = verifySession(getCookie(req, "cb_session"));
  if (!sess) { res.statusCode = 302; res.setHeader("Location", "https://clean-bins-360.myshopify.com/pages/account"); return res.end(); }

  let c, subs = { data: [] }, pm = null;
  try {
    c = await stripe("customers/" + sess.cid);
    subs = await stripe("subscriptions?customer=" + sess.cid + "&status=all&limit=10");
    const pmId = c.invoice_settings && c.invoice_settings.default_payment_method;
    if (pmId) { try { pm = await stripe("payment_methods/" + pmId); } catch {} }
  } catch { res.statusCode = 302; res.setHeader("Location", "https://clean-bins-360.myshopify.com/pages/account"); return res.end(); }

  const m = c.metadata || {};
  const active = (subs.data || []).filter((s) => s.status !== "canceled");
  const card = pm && pm.card ? (pm.card.brand.toUpperCase() + " •••• " + pm.card.last4) : "—";

  let subHtml;
  if (active.length) {
    subHtml = active.map((s) => '<div class="row"><span>Plan</span><b>' + esc(PLAN_NAMES[s.metadata && s.metadata.plan] || s.metadata.plan || "Subscription") + '</b></div>' +
      '<div class="row"><span>Status</span><b style="text-transform:capitalize">' + esc(s.status) + '</b></div>' +
      '<div class="row"><span>Bins</span><b>' + esc((s.metadata && s.metadata.bins) || m.bins || "—") + '</b></div>' +
      '<div class="row"><span>Next billing date</span><b>' + fmtDate(s.current_period_end || s.billing_cycle_anchor) + '</b></div>').join("");
  } else {
    subHtml = '<p style="color:#555;margin:0">No active subscription. <a href="https://clean-bins-360.myshopify.com/pages/signup">Sign up</a>.</p>';
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).end(`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>My Account — Clean Bins 360</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">
<style>
:root{--blue:#133cd1;--tint:#f0f7ff;--bd:#e3ecf7;--soft:#555}
*{box-sizing:border-box}body{margin:0;font-family:Poppins,Arial,sans-serif;color:#1a1a1a;background:var(--tint)}
.bar{background:#fff;border-bottom:1px solid var(--bd);padding:16px 20px;display:flex;justify-content:space-between;align-items:center}
.bar a.logo{font-weight:600;color:var(--blue);text-decoration:none;font-size:1.1rem}
.wrap{max-width:780px;margin:32px auto;padding:0 20px}
.card{background:#fff;border:1px solid var(--bd);border-radius:16px;padding:24px;margin-bottom:20px}
h1{font-size:1.6rem;margin:0 0 18px}h3{margin:0 0 14px}
.row{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--bd)}
.row:last-child{border-bottom:none}.row span{color:var(--soft)}
.btn{display:inline-block;background:var(--blue);color:#fff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:999px;border:none;cursor:pointer;font-family:inherit;font-size:1rem}
.btn--ghost{background:#fff;color:var(--blue);border:2px solid var(--blue)}
.code{font-weight:600;color:var(--blue);letter-spacing:1px}
.muted{color:var(--soft);font-size:.85rem}
</style></head><body>
<div class="bar"><a class="logo" href="https://clean-bins-360.myshopify.com/">Clean Bins 360</a><a class="btn btn--ghost" href="/api/auth-logout" style="padding:8px 16px">Log out</a></div>
<div class="wrap">
  <h1>Hi, ${esc(c.name || "there")}</h1>

  <div class="card">
    <h3>Your subscription</h3>
    ${subHtml}
    <div style="margin-top:18px">
      <a class="btn" href="/api/portal-session">Manage billing / cancel &rarr;</a>
    </div>
    <p class="muted" style="margin-top:10px">Update your card, view invoices, or cancel — securely via Stripe.</p>
  </div>

  <div class="card">
    <h3>Service details</h3>
    <div class="row"><span>Email</span><b>${esc(c.email)}</b></div>
    <div class="row"><span>Phone</span><b>${esc(c.phone || "—")}</b></div>
    <div class="row"><span>Service address</span><b>${esc(m.service_address || "—")}</b></div>
    <div class="row"><span>Trash day</span><b>${esc(m.trash_day || "—")}</b></div>
    <div class="row"><span>Emptied by</span><b>${esc(m.emptied_by || "—")}</b></div>
    <div class="row"><span>Gate code</span><b>${esc(m.gate_code || "—")}</b></div>
    <div class="row"><span>Payment method</span><b>${esc(card)}</b></div>
  </div>

  <div class="card">
    <h3>Refer a friend</h3>
    <p style="margin:0">Share your code: <span class="code">${esc(m.referral_code || "—")}</span></p>
  </div>
</div></body></html>`);
}
