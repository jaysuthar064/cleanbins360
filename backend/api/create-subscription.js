import { stripe, priceCents, anchorTimestamp, intervalCount, productId, findCustomerByEmail, cors } from "../lib/stripe.js";
import { sendEmail, welcomeEmail } from "../lib/email.js";

const PLAN_NAMES = { monthly: "Monthly Cleaning", quarterly: "Quarterly Cleaning", ondemand: "On Demand Cleaning" };

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const plan = ["monthly", "quarterly", "ondemand"].includes(b.plan) ? b.plan : null;
    const bins = parseInt(b.bins, 10) || 0;
    const pm = b.payment_method_id;

    if (!plan) return res.status(400).json({ error: "Invalid plan." });
    if (!bins) return res.status(400).json({ error: "Invalid bin count." });
    if (!pm) return res.status(400).json({ error: "Missing payment method." });
    if (!b.email) return res.status(400).json({ error: "Missing email." });

    const amount = priceCents(plan, bins); // server-side price (don't trust client)

    // 1) Customer with all custom fields in metadata.
    //    Reuse the abandoned-cart lead (same email) so we don't create duplicates,
    //    and flip signup_status to "complete" so the cron stops chasing them.
    const fields = {
      email: b.email,
      name: [b.first_name, b.last_name].filter(Boolean).join(" "),
      phone: b.phone,
      address: { line1: b.service_address, city: b.service_city, postal_code: b.service_zip, country: "US" },
      metadata: {
        signup_status: "complete",
        plan, bins: String(bins),
        trash_day: b.trash_day || "",
        emptied_by: b.emptied_by || "",
        how_heard: b.how_heard || "",
        gate_code: b.gate_code || "",
        instructions: b.instructions || "",
        service_address: [b.service_address, b.service_city, b.service_zip].filter(Boolean).join(", "),
        referral_code: b.promo_code || "",
        source: "cleanbins360-signup",
      },
    };

    let customer = await findCustomerByEmail(b.email);
    if (customer) {
      await stripe("payment_methods/" + pm + "/attach", "POST", { customer: customer.id });
      customer = await stripe("customers/" + customer.id, "POST", { ...fields, invoice_settings: { default_payment_method: pm } });
    } else {
      customer = await stripe("customers", "POST", { ...fields, payment_method: pm, invoice_settings: { default_payment_method: pm } });
    }

    // 2) Charge the FIRST service today (on-session — customer is present)
    const pi = await stripe("payment_intents", "POST", {
      amount, currency: "usd", customer: customer.id,
      payment_method: pm, confirm: true, off_session: false,
      automatic_payment_methods: { enabled: true, allow_redirects: "never" },
      receipt_email: b.email, // Stripe sends its receipt to this address
      description: `First bin cleaning service (${plan}, ${bins} bins)`,
      metadata: { plan, bins: String(bins), kind: "first_service" },
    });

    if (pi.status === "requires_action") {
      // 3D Secure needed — return client secret for the frontend to handle
      return res.status(200).json({ requiresAction: true, clientSecret: pi.client_secret, customerId: customer.id });
    }
    if (pi.status !== "succeeded") {
      return res.status(402).json({ error: "First payment could not be completed.", status: pi.status });
    }

    const base = "https://" + (req.headers.host || "cleanbins360.vercel.app");
    const manageUrl = base + "/api/portal-session?customer=" + customer.id;

    // 3) On Demand = one-time only, no subscription
    if (plan === "ondemand") {
      await sendEmail({
        to: b.email, subject: "Welcome to Clean Bins 360 🎉",
        html: welcomeEmail({ name: b.first_name, planName: PLAN_NAMES.ondemand, bins, price: amount / 100, isSubscription: false, manageUrl }),
      });
      return res.status(200).json({ ok: true, customerId: customer.id, paymentIntentId: pi.id, subscription: null });
    }

    // 4) Recurring subscription anchored to the 1st of the service month
    const subscription = await stripe("subscriptions", "POST", {
      customer: customer.id,
      items: [{
        price_data: {
          currency: "usd",
          product: productId(plan),
          unit_amount: amount,
          recurring: { interval: "month", interval_count: intervalCount(plan) },
        },
      }],
      billing_cycle_anchor: anchorTimestamp(plan), // future 1st-of-month -> first recurring charge then
      proration_behavior: "none",                  // no charge now; first service already charged above
      default_payment_method: pm,
      metadata: { plan, bins: String(bins), source: "cleanbins360-signup" },
    });

    const nextLabel = new Date(subscription.billing_cycle_anchor * 1000)
      .toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
    await sendEmail({
      to: b.email, subject: "Welcome to Clean Bins 360 🎉",
      html: welcomeEmail({
        name: b.first_name, planName: PLAN_NAMES[plan], bins, price: amount / 100,
        isSubscription: true, cadence: plan === "monthly" ? "monthly" : "quarterly",
        nextBillingLabel: nextLabel, manageUrl,
      }),
    });

    return res.status(200).json({
      ok: true,
      customerId: customer.id,
      paymentIntentId: pi.id,
      subscriptionId: subscription.id,
      nextBilling: subscription.billing_cycle_anchor,
    });
  } catch (err) {
    return res.status(400).json({ error: err.message || "Something went wrong." });
  }
}
