import { stripe, cors } from "../lib/stripe.js";

// Returns a Stripe-hosted Billing Portal URL for a customer (by email or customer id).
// Lets customers update their card, view invoices, and cancel — no portal on the website.
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  // GET → clickable link (e.g. from emails): /api/portal-session?customer=cus_xxx → 302 redirect to Stripe
  const isGet = req.method === "GET";
  if (req.method !== "POST" && !isGet) return res.status(405).json({ error: "Method not allowed" });

  try {
    const src = isGet ? (req.query || {}) : (typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}));
    const returnUrl = src.return_url || "https://clean-bins-360.myshopify.com/";

    let customerId = src.customer_id || src.customer;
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
