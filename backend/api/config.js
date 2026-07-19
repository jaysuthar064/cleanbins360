import { stripe, cors, getPricing } from "../lib/stripe.js";

// Public config for the signup frontend + coupon-code preview.
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  // Coupon preview:  GET /api/config?promo=CODE  ->  { valid, code, percent_off, amount_off }
  const m = (req.url || "").match(/[?&]promo=([^&]+)/);
  if (m) {
    const code = decodeURIComponent(m[1]).trim();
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
  let apiCheck = "skip", skLen = sk.length, pricing = "skip";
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
    skLen, apiCheck, pricing,
  });
}
