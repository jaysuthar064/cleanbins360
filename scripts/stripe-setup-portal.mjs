// Configures the Stripe Customer (Billing) Portal so customers can self-serve:
// update card, view invoices, and cancel — via a Stripe-hosted page (no portal on the website).
// Run: node --env-file=.env scripts/stripe-setup-portal.mjs
const SK = process.env.STRIPE_SECRET_KEY;
if (!SK) { console.error("Missing STRIPE_SECRET_KEY"); process.exit(1); }
const RETURN_URL = "https://clean-bins-360.myshopify.com/";

async function stripe(path, method = "GET", params) {
  const body = params ? new URLSearchParams(params).toString() : undefined;
  const res = await fetch("https://api.stripe.com/v1/" + path, {
    method,
    headers: { Authorization: "Bearer " + SK, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ? json.error.message : "Stripe error");
  return json;
}

const params = {
  "business_profile[headline]": "Manage your Clean Bins 360 subscription",
  "default_return_url": RETURN_URL,
  "features[customer_update][enabled]": "true",
  "features[customer_update][allowed_updates][0]": "email",
  "features[customer_update][allowed_updates][1]": "address",
  "features[customer_update][allowed_updates][2]": "phone",
  "features[invoice_history][enabled]": "true",
  "features[payment_method_update][enabled]": "true",
  "features[subscription_cancel][enabled]": "true",
  "features[subscription_cancel][mode]": "at_period_end",
};

(async () => {
  // reuse an existing configuration if present
  const existing = await stripe("billing_portal/configurations?limit=1&is_default=true");
  let cfg;
  if (existing.data && existing.data.length) {
    cfg = await stripe("billing_portal/configurations/" + existing.data[0].id, "POST", params);
    console.log("updated portal configuration:", cfg.id);
  } else {
    cfg = await stripe("billing_portal/configurations", "POST", params);
    console.log("created portal configuration:", cfg.id);
  }
  console.log("Customer can: update card ✓, view invoices ✓, cancel (at period end) ✓, update email/address/phone ✓");
})();
