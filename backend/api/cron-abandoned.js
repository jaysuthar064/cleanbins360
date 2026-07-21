import { stripe } from "../lib/stripe.js";
import { sendEmail, abandonedEmail } from "../lib/email.js";
import { siteUrl } from "../lib/site.js";

const PLAN_NAMES = { monthly: "Monthly Cleaning", quarterly: "Quarterly Cleaning", ondemand: "On Demand Cleaning" };
const RESUME_URL = siteUrl("/pages/signup");
const MIN_AGE = 60 * 60;        // wait 1 hour before nudging
const MAX_AGE = 7 * 24 * 60 * 60; // don't chase leads older than 7 days

// Runs on a schedule (Vercel Cron). Finds incomplete signups and sends one abandoned-cart email.
export default async function handler(req, res) {
  // Protect: only allow Vercel Cron (sends Authorization: Bearer <CRON_SECRET>) or a matching secret
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.authorization || "";
    if (auth !== "Bearer " + secret) return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const q = encodeURIComponent("metadata['signup_status']:'incomplete'");
    const result = await stripe("customers/search?query=" + q + "&limit=100");
    const now = Math.floor(Date.now() / 1000);
    let emailed = 0, skipped = 0;

    for (const c of (result.data || [])) {
      const m = c.metadata || {};
      const age = now - parseInt(m.updated_at || c.created, 10);
      if (age < MIN_AGE || age > MAX_AGE) { skipped++; continue; }
      if (!c.email) { skipped++; continue; }

      await sendEmail({
        to: c.email,
        subject: "You're one step away from fresh, clean bins 🗑️",
        html: abandonedEmail({
          name: m.first_name, planName: PLAN_NAMES[m.plan] || "", bins: m.bins, price: m.lead_price, resumeUrl: RESUME_URL,
        }),
      });
      await stripe("customers/" + c.id, "POST", { metadata: { signup_status: "abandoned_emailed", abandoned_emailed_at: String(now) } });
      emailed++;
    }
    return res.status(200).json({ ok: true, emailed, skipped, scanned: (result.data || []).length });
  } catch (err) {
    return res.status(500).json({ error: err.message || "cron failed" });
  }
}
