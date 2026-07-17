import { stripe, findCustomerByEmail, priceCents, getPricing, cors } from "../lib/stripe.js";

const PLAN_NAMES = { monthly: "Monthly Cleaning", quarterly: "Quarterly Cleaning", ondemand: "On Demand Cleaning" };

// Captures a partial signup (abandoned-cart tracking). Called from the signup form
// once we have the customer's email, before payment completes.
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    if (!b.email) return res.status(400).json({ error: "Missing email." });

    const plan = ["monthly", "quarterly", "ondemand"].includes(b.plan) ? b.plan : "quarterly";
    const bins = parseInt(b.bins, 10) || 2;
    const pricing = await getPricing();
    const meta = {
      signup_status: "incomplete",
      plan, bins: String(bins),
      first_name: b.first_name || "",
      lead_price: String(priceCents(plan, bins, pricing) / 100),
      updated_at: String(Math.floor(Date.now() / 1000)),
      source: "cleanbins360-signup",
    };

    const existing = await findCustomerByEmail(b.email);
    if (existing) {
      // never downgrade a completed customer back to "incomplete"
      if (existing.metadata && existing.metadata.signup_status === "complete") {
        return res.status(200).json({ ok: true, status: "already_complete" });
      }
      await stripe("customers/" + existing.id, "POST", { metadata: meta });
    } else {
      await stripe("customers", "POST", {
        email: b.email,
        name: b.first_name || undefined,
        metadata: meta,
      });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(200).json({ ok: false }); // never block the signup UI on tracking
  }
}
