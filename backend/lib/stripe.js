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

export async function stripe(path, method = "GET", body, extraHeaders) {
  const res = await fetch("https://api.stripe.com/v1/" + path, {
    method,
    headers: Object.assign({
      Authorization: "Bearer " + SECRET,
      "Content-Type": "application/x-www-form-urlencoded",
    }, extraHeaders || {}),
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

// ---- Pricing — editable by the client in the Shopify theme customizer ----
// Defaults mirror the current prices and are the safe fallback if the theme can't be read.
export const DEFAULT_PRICING = { monthly_base: 45, monthly_additional: 20, quarterly_base: 65, quarterly_additional: 20, ondemand_base: 125, ondemand_additional: 50 };

let _pxCache = null, _pxAt = 0;
async function shopifyGet(path) {
  const store = process.env.SHOPIFY_STORE, token = process.env.SHOPIFY_ADMIN_TOKEN, ver = process.env.SHOPIFY_API_VERSION || "2024-10";
  const r = await fetch("https://" + store + "/admin/api/" + ver + "/" + path, { headers: { "X-Shopify-Access-Token": token } });
  if (!r.ok) throw new Error("shopify " + r.status);
  return r.json();
}

// Reads the ONE pricing source — the theme's global settings (Customize > Theme settings > Pricing).
// Same source the homepage cards + signup form read, so everything stays in sync. Cached 5 min.
export async function getPricing() {
  if (_pxCache && Date.now() - _pxAt < 300000) return _pxCache;
  try {
    const themes = await shopifyGet("themes.json");
    const live = (themes.themes || []).find((t) => t.role === "main");
    const asset = await shopifyGet("themes/" + live.id + "/assets.json?asset[key]=config/settings_data.json");
    const data = JSON.parse(asset.asset.value);
    let s = data.current;
    if (typeof s === "string") s = (data.presets || {})[s] || {};
    s = s || {};
    const n = (v, d) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : d; };
    // monthly/quarterly per-bin are now separate; fall back to the old shared "additional_bin"
    // for any theme that hasn't split them yet, then to the default.
    _pxCache = {
      monthly_base: n(s.monthly_base, DEFAULT_PRICING.monthly_base),
      monthly_additional: n(s.monthly_additional, n(s.additional_bin, DEFAULT_PRICING.monthly_additional)),
      quarterly_base: n(s.quarterly_base, DEFAULT_PRICING.quarterly_base),
      quarterly_additional: n(s.quarterly_additional, n(s.additional_bin, DEFAULT_PRICING.quarterly_additional)),
      ondemand_base: n(s.ondemand_base, DEFAULT_PRICING.ondemand_base),
      ondemand_additional: n(s.ondemand_additional, DEFAULT_PRICING.ondemand_additional),
    };
    _pxAt = Date.now();
    return _pxCache;
  } catch (e) {
    return DEFAULT_PRICING; // safe: charge current prices if the theme read fails
  }
}

export function priceCents(plan, bins, p) {
  p = p || DEFAULT_PRICING;
  bins = Math.max(1, Math.min(20, parseInt(bins, 10) || 2));
  if (plan === "ondemand") return (p.ondemand_base + Math.max(0, bins - 2) * p.ondemand_additional) * 100;
  const base = plan === "monthly" ? p.monthly_base : p.quarterly_base;
  const perBin = plan === "monthly" ? p.monthly_additional : p.quarterly_additional;
  const dollars = bins <= 2 ? base : base + (bins - 2) * (perBin || p.additional_bin || 20);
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
