import { stripe, cors } from "../lib/stripe.js";
import { rateLimit, clientIp } from "../lib/ratelimit.js";

// Public config for the signup frontend + coupon-code preview.
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  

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
