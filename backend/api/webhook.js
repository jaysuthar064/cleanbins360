import { stripe } from "../lib/stripe.js";
import { sendEmail, paymentFailedEmail, subscriptionCancelledEmail } from "../lib/email.js";
import { siteUrl } from "../lib/site.js";

// Stripe webhook. Authenticates each event by RE-FETCHING it from Stripe (an attacker
// can't forge a real event id, and the re-fetched data is authoritative), which avoids
// raw-body signature handling on Vercel serverless. Handles failed renewals + cancellations.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  let incoming;
  try { incoming = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}); }
  catch { return res.status(400).json({ error: "bad json" }); }
  if (!incoming || !incoming.id) return res.status(400).json({ error: "missing event id" });

  // Verify authenticity
  let event;
  try { event = await stripe("events/" + incoming.id); }
  catch { return res.status(400).json({ error: "event not found — not authentic" }); }

  try {
    const obj = (event.data && event.data.object) || {};
    const relevant = event.type === "invoice.payment_failed" || event.type === "customer.subscription.deleted";

    // SAFETY: only ever act on customers created by THIS site. The client's live account
    // has pre-existing customers (from their old payment links) — we must never email them.
    if (relevant && obj.customer) {
      const c = await stripe("customers/" + obj.customer);
      const ours = c && c.metadata && c.metadata.source === "cleanbins360-signup";
      if (ours && c.email) {
        if (event.type === "invoice.payment_failed") {
          await sendEmail({
            to: c.email, subject: "Payment issue — please update your card",
            html: paymentFailedEmail({ name: c.name, manageUrl: siteUrl("/pages/account") }),
          });
        } else {
          await sendEmail({
            to: c.email, subject: "Your Clean Bins 360 subscription was cancelled",
            html: subscriptionCancelledEmail({ name: c.name }),
          });
        }
      }
    }

    return res.status(200).json({ received: true, type: event.type });
  } catch (e) {
    // 200 so Stripe doesn't retry forever on our own processing error
    return res.status(200).json({ received: true, handled: false });
  }
}
