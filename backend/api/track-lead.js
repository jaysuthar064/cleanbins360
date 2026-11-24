import { stripe, findCustomerByEmail, priceCents, getPricing, cors } from "../lib/stripe.js";
import { subscribeToMailchimp } from "../lib/mailchimp.js";
import { rateLimit, clientIp } from "../lib/ratelimit.js";

const PLAN_NAMES = { monthly: "Monthly Cleaning", quarterly: "Quarterly Cleaning", ondemand: "On Demand Cleaning" };

// Deliberately stricter than "has an @ in it". This endpoint is public and what it is given
// is stored as a Stripe customer's email, so characters that belong in markup rather than an
// address - angle brackets, quotes, backslashes, semicolons - are refused outright. Every page
// that prints a customer escapes its output, but a record should not carry a script tag in the
// first place. Ordinary addresses are unaffected: +, ., - and _ all still pass.
const EMAIL_RE = /^[^\s@<>"'`;\\]+@[^\s@<>"'`;\\]+\.[A-Za-z]{2,}$/;

// Captures a partial signup (abandoned-cart tracking). Called from the signup form
// once we have the customer's email, before payment completes.
// Also handles the email-capture popup (action:"subscribe") to add someone to Mailchimp.
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});

    // ---- Email-capture popup: add to Mailchimp, return the discount code ----
    if (b.action === "subscribe") {
      const email = String(b.email || "").trim();
      if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: "Please enter a valid email address." });
      const rl = await rateLimit("subscribe:" + clientIp(req), 8, 600);
      if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many attempts — please try again shortly." });
      try { await subscribeToMailchimp(email, ["Email List", "Popup"]); } catch (e) { /* still give them the code */ }
      return res.status(200).json({ ok: true });
    }

    if (!b.email) return res.status(400).json({ error: "Missing email." });
    // This endpoint is public and writes to Stripe, so it gets the same treatment as the
    // popup above. The allowance is generous because the sign-up form legitimately calls it
    // several times as someone works through the steps.
    if (!EMAIL_RE.test(String(b.email).trim())) return res.status(400).json({ error: "Invalid email." });
    const leadRl = await rateLimit("lead:" + clientIp(req), 20, 600);
    if (!leadRl.allowed) return res.status(200).json({ ok: true, status: "throttled" });

    const plan = ["monthly", "bimonthly", "quarterly", "biannual", "ondemand"].includes(b.plan) ? b.plan : "quarterly";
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

    // Anyone on the internet can post an email here, so an EXISTING record is only ever
    // updated when it is genuinely a half-finished sign-up of ours. Without that, posting
    // somebody's address would flip them to "incomplete" - which is exactly what the
    // abandoned-cart job hunts for - and have the site email a stranger on demand.
    //
    // Three kinds of record are therefore left alone:
    //   * "complete"           - a real customer, never downgraded (as before)
    //   * "estimate"           - someone quoted for one-off work, who is not in a cart
    //   * anything not ours    - the client's pre-existing customers from their old payment
    //                            links, which we must never email
    const LEAD_STATES = { incomplete: 1, abandoned_emailed: 1, abandoned_emailed_2: 1 };
    const existing = await findCustomerByEmail(b.email);
    if (existing) {
      const em = existing.metadata || {};
      const ours = em.source === "cleanbins360-signup";
      if (!ours || !LEAD_STATES[em.signup_status || ""]) {
        return res.status(200).json({ ok: true, status: "not_a_lead" });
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
