import { stripe, cors } from "../lib/stripe.js";

// Returns a Stripe-hosted Billing Portal URL for a customer (by email or customer id).
// Lets customers update their card, view invoices, and cancel — no portal on the website.
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const returnUrl = b.return_url || "https://clean-bins-360.myshopify.com/";

    let customerId = b.customer_id;
    if (!customerId && b.email) {
      const list = await stripe("customers?email=" + encodeURIComponent(b.email) + "&limit=1");
      if (list.data && list.data.length) customerId = list.data[0].id;
    }
    if (!customerId) return res.status(404).json({ error: "No customer found for that email." });

    const session = await stripe("billing_portal/sessions", "POST", {
      customer: customerId,
      return_url: returnUrl,
    });
    return res.status(200).json({ url: session.url });
  } catch (err) {
    return res.status(400).json({ error: err.message || "Something went wrong." });
  }
}
