import { stripe } from "../lib/stripe.js";
import { sendEmail, abandonedEmail } from "../lib/email.js";
import { subscribeToMailchimp } from "../lib/mailchimp.js";
import { siteUrl } from "../lib/site.js";

const PLAN_NAMES = { monthly: "Monthly Cleaning", quarterly: "Quarterly Cleaning", ondemand: "On Demand Cleaning" };
const RESUME_URL = siteUrl("/pages/signup");
const FIRST_AGE = 60;                   // TEMP for testing (normally 60*60 = 1 hour after they leave)
const SECOND_GAP = 7 * 24 * 60 * 60;    // second nudge: 1 week after the first
const GIVE_UP = 21 * 24 * 60 * 60;      // stop chasing after 3 weeks

// Runs daily (Vercel Cron). Sends a first abandoned-cart reminder (1h after leaving) and a
// second one a week later, and adds every abandoned email to Mailchimp.
export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret && (req.headers.authorization || "") !== "Bearer " + secret) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  let first = 0, second = 0, mc = 0, skipped = 0;
  const emailFor = (m, subject) => ({
    subject,
    html: abandonedEmail({ name: m.first_name, planName: PLAN_NAMES[m.plan] || "", bins: m.bins, price: m.lead_price, resumeUrl: RESUME_URL }),
  });

  try {
    // ---- 1) FIRST reminder: still "incomplete", 1 hour .. 3 weeks old ----
    const inc = await stripe("customers/search?query=" + encodeURIComponent("metadata['signup_status']:'incomplete'") + "&limit=100");
    for (const c of (inc.data || [])) {
      const m = c.metadata || {};
      if (!c.email) { skipped++; continue; }
      const age = now - parseInt(m.updated_at || c.created, 10);
      if (age < FIRST_AGE || age > GIVE_UP) { skipped++; continue; }

      const e = emailFor(m, "You're one step away from fresh, clean bins 🗑️");
      await sendEmail({ to: c.email, subject: e.subject, html: e.html });
      // Client asked that every abandoned email lands on the Mailchimp list.
      try { await subscribeToMailchimp(c.email, ["Abandoned Cart"], { FNAME: m.first_name || "" }); mc++; } catch (err) { /* non-fatal */ }
      await stripe("customers/" + c.id, "POST", { metadata: { signup_status: "abandoned_emailed", abandoned_emailed_at: String(now) } });
      first++;
    }

    // ---- 2) SECOND reminder: got the first email >= 1 week ago, still not signed up ----
    const ab = await stripe("customers/search?query=" + encodeURIComponent("metadata['signup_status']:'abandoned_emailed'") + "&limit=100");
    for (const c of (ab.data || [])) {
      const m = c.metadata || {};
      if (!c.email) { skipped++; continue; }
      const firstAt = parseInt(m.abandoned_emailed_at || "0", 10);
      if (!firstAt || now - firstAt < SECOND_GAP || now - firstAt > GIVE_UP) { skipped++; continue; }

      const e = emailFor(m, "Still thinking it over? Your clean bins are waiting 🗑️");
      await sendEmail({ to: c.email, subject: e.subject, html: e.html });
      await stripe("customers/" + c.id, "POST", { metadata: { signup_status: "abandoned_emailed_2", abandoned_emailed_2_at: String(now) } });
      second++;
    }

    return res.status(200).json({ ok: true, first, second, mailchimp: mc, skipped });
  } catch (err) {
    return res.status(500).json({ error: err.message || "cron failed" });
  }
}
