import { stripe, cors, getPricing } from "../lib/stripe.js";
import { findReferrer, REFEREE_DISCOUNT_CENTS } from "../lib/referral.js";
import { rateLimit, clientIp } from "../lib/ratelimit.js";

// Public config for the signup frontend + coupon-code preview.
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  // Referral preview:  GET /api/config?referral=CODE  ->  { valid, code, amount_off }
  const rm = (req.url || "").match(/[?&]referral=([^&]+)/);
  if (rm) {
    const code = decodeURIComponent(rm[1]).trim();
    // Throttled: these lookups hit Stripe's customer-search API, and the endpoint
    // would otherwise let anyone probe for valid codes for free.
    const rl = await rateLimit("codelookup:" + clientIp(req), 30, 600);
    if (code && rl.allowed) {
      try {
        const referrer = await findReferrer(code);
        if (referrer) {
          return res.status(200).json({ valid: true, code: code.toUpperCase(), amount_off: REFEREE_DISCOUNT_CENTS });
        }
      } catch (e) { /* fall through */ }
    }
    return res.status(200).json({ valid: false });
  }

  // Coupon preview:  GET /api/config?promo=CODE  ->  { valid, code, percent_off, amount_off }
  const m = (req.url || "").match(/[?&]promo=([^&]+)/);
  if (m) {
    const code = decodeURIComponent(m[1]).trim();
    const rl = await rateLimit("codelookup:" + clientIp(req), 30, 600);
    if (!rl.allowed) return res.status(200).json({ valid: false });
    if (code) {
      try {
        const pc = await stripe("promotion_codes?code=" + encodeURIComponent(code) + "&active=true&limit=1", "GET", undefined, { "Stripe-Version": "2023-10-16" });
        const promo = pc.data && pc.data[0];
        if (promo && promo.coupon) {
          return res.status(200).json({ valid: true, code: promo.code, percent_off: promo.coupon.percent_off || 0, amount_off: promo.coupon.amount_off || 0 });
        }
      } catch (e) { /* fall through */ }
    }
    return res.status(200).json({ valid: false });
  }

  const sk = process.env.STRIPE_SECRET_KEY || "";
  let apiCheck = "skip", skLen = sk.length, pricing = "skip", shopCheck = "skip";
  if (/[?&]diag=1/.test(req.url || "")) {
    try {
      const store = process.env.SHOPIFY_STORE || "", token = process.env.SHOPIFY_ADMIN_TOKEN || "", ver = process.env.SHOPIFY_API_VERSION || "2024-10";
      shopCheck = "store:" + (store ? store.slice(0, 10) : "UNSET") + " token:" + (token ? "set" : "UNSET");
      const r = await fetch("https://" + store + "/admin/api/" + ver + "/themes.json", { headers: { "X-Shopify-Access-Token": token } });
      shopCheck += " http:" + r.status;
    } catch (e) { shopCheck += " ERR:" + String(e.message || e).slice(0, 60); }
  }
  if (/[?&]diag=1/.test(req.url || "")) {
    try {
      const t = await stripe("promotion_codes?code=CB360LIVETEST&active=true&limit=1", "GET", undefined, { "Stripe-Version": "2023-10-16" });
      const p = t.data && t.data[0];
      apiCheck = "found:" + (t.data ? t.data.length : "?") + " couponType:" + (p ? typeof p.coupon : "no-row") + " amtOff:" + (p && p.coupon ? p.coupon.amount_off : "n/a");
    } catch (e) { apiCheck = "ERR:" + String(e.message || e).slice(0, 100); }
    try { pricing = await getPricing(); } catch (e) { pricing = "ERR:" + String(e.message || e).slice(0, 80); }
  }
  res.status(200).json({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || "",
    ready: Boolean(sk),
    secretMode: sk.startsWith("sk_live") ? "live" : (sk.startsWith("sk_test") ? "test" : "unset"),
    pubMode: (process.env.STRIPE_PUBLISHABLE_KEY || "").startsWith("pk_live") ? "live" : "test/unset",
    skLen, apiCheck, pricing, shopCheck,
    emailFrom: process.env.EMAIL_FROM || "(unset)",
  });
}
