import { stripe } from "../lib/stripe.js";
import { verifySession, getCookie } from "../lib/auth.js";

// Brand logo (publicly hosted). Swap to the final hosted URL at launch.
const LOGO = "https://irp.cdn-website.com/3c22dabb/dms3rep/multi/360-blue-transparent.png";
const PLAN_NAMES = { monthly: "Monthly Cleaning", quarterly: "Quarterly Cleaning", ondemand: "On Demand Cleaning" };
const fmtDate = (ts) => ts ? new Date(ts * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const badge = (status) => {
  const map = { active: ["#e7f7e9", "#2c6e34", "Active"], trialing: ["#e7f7e9", "#2c6e34", "Trialing"], past_due: ["#fdeccd", "#9a6300", "Past due"], canceled: ["#f1f1f1", "#666", "Canceled"], unpaid: ["#fdecec", "#b5402f", "Unpaid"] };
  const [bg, fg, label] = map[status] || ["#eef2ff", "#133cd1", status];
  return `<span class="badge" style="background:${bg};color:${fg}">${esc(label)}</span>`;
};

export default async function handler(req, res) {
  const sess = verifySession(getCookie(req, "cb_session"));
  const toLogin = () => { res.statusCode = 302; res.setHeader("Location", "https://clean-bins-360.myshopify.com/pages/account"); return res.end(); };
  if (!sess) return toLogin();

  let c, subs = { data: [] }, pm = null;
  try {
    c = await stripe("customers/" + sess.cid);
    subs = await stripe("subscriptions?customer=" + sess.cid + "&status=all&limit=10");
    const pmId = c.invoice_settings && c.invoice_settings.default_payment_method;
    if (pmId) { try { pm = await stripe("payment_methods/" + pmId); } catch {} }
  } catch { return toLogin(); }

  const m = c.metadata || {};
  const active = (subs.data || []).filter((s) => s.status !== "canceled");
  const cardStr = pm && pm.card ? (pm.card.brand.toUpperCase() + " ···· " + pm.card.last4) : "—";
  const first = (c.name || "there").split(" ")[0];

  let subBody;
  if (active.length) {
    subBody = active.map((s) => {
      const plan = PLAN_NAMES[s.metadata && s.metadata.plan] || (s.metadata && s.metadata.plan) || "Subscription";
      const bins = (s.metadata && s.metadata.bins) || m.bins || "—";
      return `<div class="sub">
        <div class="sub__top"><div><div class="sub__plan">${esc(plan)}</div><div class="muted">${esc(bins)} bin${bins == 1 ? "" : "s"}</div></div>${badge(s.status)}</div>
        <div class="nextbill"><span>Next billing date</span><b>${fmtDate(s.current_period_end || s.billing_cycle_anchor)}</b></div>
      </div>`;
    }).join("");
  } else {
    subBody = `<p class="muted" style="margin:0">You don't have an active subscription. <a href="https://clean-bins-360.myshopify.com/pages/signup">Sign up &rarr;</a></p>`;
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).end(`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>My Account — Clean Bins 360</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{--blue:#133cd1;--blue-d:#0f2fa6;--green:#78d97e;--tint:#f0f7ff;--tint2:#e1f2ff;--bd:#e3ecf7;--ink:#1a1a1a;--soft:#5b6470}
*{box-sizing:border-box}body{margin:0;font-family:Poppins,system-ui,Arial,sans-serif;color:var(--ink);background:var(--tint)}
a{color:var(--blue)}
.bar{background:#fff;border-bottom:1px solid var(--bd);position:sticky;top:0;z-index:5}
.bar__in{max-width:760px;margin:0 auto;padding:14px 20px;display:flex;align-items:center;justify-content:space-between;gap:16px}
.bar img{height:38px;width:auto;display:block}
.wrap{max-width:760px;margin:0 auto;padding:32px 20px 56px}
.hello{margin:6px 0 26px}
.hello h1{font-size:1.9rem;margin:0 0 4px}
.hello p{margin:0;color:var(--soft)}
.card{background:#fff;border:1px solid var(--bd);border-radius:18px;padding:26px;margin-bottom:20px;box-shadow:0 6px 24px rgba(19,60,209,.05)}
.card__h{display:flex;align-items:center;gap:10px;margin:0 0 18px;font-size:1.15rem;font-weight:600}
.card__h svg{width:20px;height:20px;color:var(--blue)}
.muted{color:var(--soft)}
.badge{font-size:.78rem;font-weight:600;padding:5px 12px;border-radius:999px;white-space:nowrap}
.sub__top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.sub__plan{font-size:1.35rem;font-weight:600}
.nextbill{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--tint);border:1px solid var(--bd);border-radius:12px;padding:14px 16px;margin-top:16px}
.nextbill span{color:var(--soft);font-size:.92rem}.nextbill b{color:var(--blue);font-size:1.05rem}
.btn{display:inline-flex;align-items:center;gap:8px;background:var(--blue);color:#fff;text-decoration:none;font-weight:600;padding:13px 26px;border-radius:999px;border:none;cursor:pointer;font-family:inherit;font-size:1rem;transition:.2s}
.btn:hover{background:var(--blue-d)}
.btn--ghost{background:#fff;color:var(--blue);border:2px solid var(--blue);padding:8px 18px}
.rows{display:grid;gap:0}
.row{display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--bd)}
.row:last-child{border-bottom:none}.row span{color:var(--soft)}.row b{font-weight:500;text-align:right}
.refer{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--tint2);border-radius:12px;padding:16px 18px;flex-wrap:wrap}
.code{font-weight:700;color:var(--blue);letter-spacing:2px;font-size:1.15rem}
.foot{text-align:center;color:var(--soft);font-size:.82rem;margin-top:8px}
@media(max-width:520px){.hello h1{font-size:1.55rem}.card{padding:20px}}
</style></head><body>
<div class="bar"><div class="bar__in">
  <a href="https://clean-bins-360.myshopify.com/"><img src="${LOGO}" alt="Clean Bins 360"></a>
  <a class="btn btn--ghost" href="/api/auth-logout">Log out</a>
</div></div>
<div class="wrap">
  <div class="hello"><h1>Welcome back, ${esc(first)}</h1><p>Manage your Clean Bins 360 subscription and details below.</p></div>

  <div class="card">
    <h3 class="card__h"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h12v9H3zM15 10h4l2 3v3h-6z"/><circle cx="7" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/></svg> Your subscription</h3>
    ${subBody}
    <div style="margin-top:20px"><a class="btn" href="/api/portal-session">Manage billing &amp; cancel &rarr;</a></div>
    <p class="muted" style="margin:12px 0 0;font-size:.86rem">Update your card, view invoices, or cancel — securely through Stripe.</p>
  </div>

  <div class="card">
    <h3 class="card__h"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v9h14v-9"/></svg> Service details</h3>
    <div class="rows">
      <div class="row"><span>Email</span><b>${esc(c.email)}</b></div>
      <div class="row"><span>Phone</span><b>${esc(c.phone || "—")}</b></div>
      <div class="row"><span>Service address</span><b>${esc(m.service_address || "—")}</b></div>
      <div class="row"><span>Trash day</span><b>${esc(m.trash_day || "—")}</b></div>
      <div class="row"><span>Bins emptied by</span><b>${esc(m.emptied_by || "—")}</b></div>
      <div class="row"><span>Gate code</span><b>${esc(m.gate_code || "—")}</b></div>
      <div class="row"><span>Payment method</span><b>${esc(cardStr)}</b></div>
    </div>
  </div>

  <div class="card">
    <h3 class="card__h"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/></svg> Refer a friend</h3>
    <div class="refer">
      <div><div class="muted" style="font-size:.85rem;margin-bottom:2px">Your referral code</div><span class="code" id="refcode">${esc(m.referral_code || "—")}</span></div>
      <button class="btn btn--ghost" onclick="navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('refcode').textContent);this.textContent='Copied!'">Copy code</button>
    </div>
  </div>

  <p class="foot">Clean Bins 360 · Conejo Valley, CA · <a href="https://clean-bins-360.myshopify.com/pages/contact-us">Contact us</a></p>
</div></body></html>`);
}
