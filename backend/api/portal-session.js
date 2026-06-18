import { stripe, cors } from "../lib/stripe.js";
import { verifySession, getCookie } from "../lib/auth.js";

// Returns a Stripe-hosted Billing Portal URL for a customer.
// Most secure path: a logged-in dashboard session (cookie) — we use THAT customer id, never a client-passed one.
// Fallback: emailed link with ?customer= (sent only to the customer's own email).
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  const isGet = req.method === "GET";
  if (req.method !== "POST" && !isGet) return res.status(405).json({ error: "Method not allowed" });

  try {
    const src = isGet ? (req.query || {}) : (typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}));

    // 1) Prefer the authenticated session (dashboard) — can't be spoofed
    const sess = verifySession(getCookie(req, "cb_session"));
    let customerId = sess && sess.cid;
    let returnUrl = src.return_url || "https://clean-bins-360.myshopify.com/";
    if (customerId) returnUrl = "https://" + (req.headers.host || "cleanbins360.vercel.app") + "/api/dashboard";

    // 2) Fallback: emailed link / explicit lookup
    if (!customerId) customerId = src.customer_id || src.customer;
    if (!customerId && src.email) {
      const list = await stripe("customers?email=" + encodeURIComponent(src.email) + "&limit=1");
      if (list.data && list.data.length) customerId = list.data[0].id;
    }
    if (!customerId) {
      if (isGet) { res.statusCode = 404; return res.end("No customer found."); }
      return res.status(404).json({ error: "No customer found for that email." });
    }

    const session = await stripe("billing_portal/sessions", "POST", { customer: customerId, return_url: returnUrl });

    if (isGet) { res.statusCode = 302; res.setHeader("Location", session.url); return res.end(); }
    return res.status(200).json({ url: session.url });
  } catch (err) {
    if (isGet) { res.statusCode = 400; return res.end(err.message || "Error"); }
    return res.status(400).json({ error: err.message || "Something went wrong." });
  }
}
