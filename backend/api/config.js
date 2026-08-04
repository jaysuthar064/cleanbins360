import { stripe, cors } from "../lib/stripe.js";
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
  res.status(200).json({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || "",
    ready: Boolean(sk),
  });
}
