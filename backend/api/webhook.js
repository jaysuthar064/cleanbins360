import { stripe } from "../lib/stripe.js";
import { sendEmail, paymentFailedEmail, subscriptionCancelledEmail } from "../lib/email.js";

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
    const base = "https://" + (req.headers.host || "cleanbins360.vercel.app");
    const obj = (event.data && event.data.object) || {};

    if (event.type === "invoice.payment_failed") {
      let email = obj.customer_email, name = obj.customer_name;
      if (!email && obj.customer) { const c = await stripe("customers/" + obj.customer); email = c.email; name = c.name; }
      if (email) {
        await sendEmail({
          to: email, subject: "Payment issue — please update your card",
          html: paymentFailedEmail({ name: name, manageUrl: base + "/api/portal-session?customer=" + obj.customer }),
        });
      }
    } else if (event.type === "customer.subscription.deleted") {
      if (obj.customer) {
        const c = await stripe("customers/" + obj.customer);
        if (c.email) {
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
