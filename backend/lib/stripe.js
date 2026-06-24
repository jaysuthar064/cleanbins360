// Tiny Stripe REST helper (no SDK dependency) + shared pricing/anchor logic.
const SECRET = process.env.STRIPE_SECRET_KEY;

// Flatten nested objects into Stripe's bracket form-encoding.
function encode(obj, prefix, out) {
  out = out || new URLSearchParams();
  for (const key in obj) {
    const val = obj[key];
    if (val === undefined || val === null) continue;
    const k = prefix ? `${prefix}[${key}]` : key;
    if (typeof val === "object" && !Array.isArray(val)) encode(val, k, out);
    else if (Array.isArray(val)) val.forEach((v, i) => encode({ [i]: v }, k, out));
    else out.append(k, String(val));
  }
  return out;
}

export async function stripe(path, method = "GET", body) {
  const res = await fetch("https://api.stripe.com/v1/" + path, {
    method,
    headers: {
      Authorization: "Bearer " + SECRET,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body ? encode(body).toString() : undefined,
  });
  const json = await res.json();
  if (!res.ok) {
    const e = new Error(json.error ? json.error.message : "Stripe error");
    e.stripe = json.error || json;
    throw e;
  }
  return json;
}

// ---- Pricing (server-side source of truth; mirrors signup-flow defaults) ----
export function priceCents(plan, bins) {
  bins = Math.max(1, Math.min(8, parseInt(bins, 10) || 2));
  if (plan === "ondemand") return (125 + Math.max(0, bins - 2) * 50) * 100; // $125 first 2 bins, +$50 each additional
  const base = plan === "monthly" ? 45 : 65;
  const dollars = bins <= 2 ? base : base + (bins - 2) * 20;
  return dollars * 100;
}

// ---- Anchor: 1st of the month the next service occurs in ----
// monthly => +1 month, quarterly => +3 months (per client billing rule).
export function anchorTimestamp(plan) {
  const now = new Date();
  const interval = plan === "monthly" ? 1 : 3;
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + interval, 1, 12, 0, 0));
  return Math.floor(d.getTime() / 1000);
}

export function intervalCount(plan) {
  return plan === "monthly" ? 1 : 3; // months
}

export function productId(plan) {
  return {
    monthly: process.env.STRIPE_PROD_MONTHLY,
    quarterly: process.env.STRIPE_PROD_QUARTERLY,
    ondemand: process.env.STRIPE_PROD_ONDEMAND,
  }[plan];
}

export async function findCustomerByEmail(email) {
  if (!email) return null;
  const list = await stripe("customers?email=" + encodeURIComponent(email) + "&limit=1");
  return (list.data && list.data[0]) || null;
}

export function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}
