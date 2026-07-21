import { stripe } from "./stripe.js";

// Reward amounts — confirmed by the client 2026-07-21: $10 each way.
// Override via Vercel env vars (REFERRAL_DISCOUNT_CENTS / REFERRER_CREDIT_CENTS) — no code change needed.
export const REFEREE_DISCOUNT_CENTS = parseInt(process.env.REFERRAL_DISCOUNT_CENTS || "1000", 10); // new customer off first service ($10)
export const REFERRER_CREDIT_CENTS = parseInt(process.env.REFERRER_CREDIT_CENTS || "1000", 10);    // referrer account credit ($10)

// Unique shareable code per customer, e.g. "JANE7K2QX"
export function genReferralCode(name) {
  const base = (name || "CLEAN").replace(/[^a-zA-Z]/g, "").slice(0, 5).toUpperCase() || "CLEAN";
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return base + rand;
}

// Find the customer who owns a referral code (the referrer).
export async function findReferrer(code) {
  if (!code) return null;
  const clean = String(code).trim().toUpperCase();
  const q = encodeURIComponent("metadata['referral_code']:'" + clean + "'");
  const r = await stripe("customers/search?query=" + q + "&limit=1");
  return (r.data && r.data[0]) || null;
}

// Give the referrer account credit (negative balance auto-applies to their next invoice).
export async function creditReferrer(referrerId, cents, note) {
  return stripe("customers/" + referrerId + "/balance_transactions", "POST", {
    amount: -Math.abs(cents), currency: "usd", description: note || "Referral credit",
  });
}
