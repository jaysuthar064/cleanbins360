// Billing primitives shared by every owner tool that writes a subscription's price.
//
// The rules here exist because each one was learned the hard way:
//
//   * Quantity is ALWAYS written explicitly. Stripe keeps an item's old quantity when you
//     send a new price without one, so "new full price" x "old qty 3" billed triple.
//   * Inline (price_data) prices come back inactive and Stripe refuses to reuse them, so
//     nothing may depend on re-attaching an old price id. We rebuild from recorded values.
//   * Nothing is trusted until Stripe itself confirms it: every price write is checked
//     against invoices/create_preview before AND after, and put back on any mismatch.
//   * proration_behavior is always "none", so a price change never charges or credits now.
//   * A subscription is never cancelled before its replacement exists and is verified.
import { stripe } from "./stripe.js";
import { WORKIZ } from "./workiz-data.js";

// ---- The October 2026 price list (cents), exactly as published on the site ----
export const PRICING_VERSION = "2026-10";
export const INCLUDED_BINS = 2;
export const NEW_PRICING = {
  monthly:   { base: 4500,  extra: 1500, months: 1, label: "Monthly Service" },
  bimonthly: { base: 5500,  extra: 1500, months: 2, label: "Every 2 Months Service" },
  quarterly: { base: 6500,  extra: 1500, months: 3, label: "Quarterly Service" },
  biannual:  { base: 11900, extra: 1500, months: 6, label: "Twice A Year Service" },
};
export const PLAN_BY_MONTHS = { 1: "monthly", 2: "bimonthly", 3: "quarterly", 6: "biannual" };

// A change bigger than this in either direction is more likely a wrong bin count or plan
// than a real repricing, so it needs a human look. The largest legitimate standard move is
// Twice a Year at 2 bins, $95 -> $119 (+25%).
export const REVIEW_CHANGE_RATIO = 0.30;

export function newTotalCents(plan, bins) {
  const p = NEW_PRICING[plan];
  if (!p) throw new Error("Unknown plan: " + plan);
  const b = parseInt(bins, 10);
  if (!(b >= 1 && b <= 20)) throw new Error("Bin count out of range: " + bins);
  return p.base + Math.max(0, b - INCLUDED_BINS) * p.extra;
}

// Per-unit price so that quantity x unit is exactly the total. A whole-cent unit is written
// as unit_amount for a clean invoice; otherwise a 10-place decimal, which Stripe rounds back
// to the exact total (3 x 2666.6666666667 = 8000, verified against Stripe).
function unitFields(totalCents, qty) {
  if (totalCents % qty === 0) return { unit_amount: totalCents / qty };
  return { unit_amount_decimal: (totalCents / qty).toFixed(10) };
}

// The ONLY way a bin-priced line is written: qty = bins so the invoice shows the bin count.
export function binPricedItem(itemId, productId, months, bins, totalCents) {
  const qty = parseInt(bins, 10);
  const item = {
    quantity: qty,
    price_data: Object.assign({ currency: "usd", product: productId,
      recurring: { interval: "month", interval_count: months } }, unitFields(totalCents, qty)),
  };
  if (itemId) item.id = itemId;
  return item;
}

export function productIdOf(price) {
  return price && price.product && (typeof price.product === "object" ? price.product.id : price.product);
}

// What this item bills per cycle before discounts. null when it can't be read from the price
// alone (tiered / legacy); callers then fall back to Stripe's preview.
export function itemTotalCents(item) {
  const p = item && item.price;
  if (!p) return null;
  const q = item.quantity || 1;
  if (p.unit_amount != null) return p.unit_amount * q;
  if (p.unit_amount_decimal != null && p.unit_amount_decimal !== "") return Math.round(Number(p.unit_amount_decimal) * q);
  return null;
}

// Rebuild an item so a NEW subscription bills exactly what this one does. Active prices are
// reused as-is; inline ones are recreated from their recorded amount (they can't be reused).
export function reproduceItem(item) {
  const p = item.price, qty = item.quantity || 1;
  if (p.active) return { price: p.id, quantity: qty };
  if (!p.recurring) throw new Error("This price has no billing interval, so it can't be reproduced safely.");
  const base = { currency: p.currency || "usd", product: productIdOf(p),
    recurring: { interval: p.recurring.interval, interval_count: p.recurring.interval_count } };
  if (p.unit_amount != null) return { quantity: qty, price_data: Object.assign(base, { unit_amount: p.unit_amount }) };
  if (p.unit_amount_decimal) return { quantity: qty, price_data: Object.assign(base, { unit_amount_decimal: p.unit_amount_decimal }) };
  throw new Error("This subscription uses a tiered price that is no longer active, so it can't be reproduced safely. Change it in Stripe directly.");
}

// Next renewal of the (single) item, as a unix timestamp.
export function nextRenewal(sub) {
  const item = sub.items && sub.items.data && sub.items.data[0];
  return (item && item.current_period_end) || sub.current_period_end || sub.trial_end || 0;
}

export const isProration = (l) => l.proration === true ||
  !!(l.parent && l.parent.subscription_item_details && l.parent.subscription_item_details.proration);
export const lineItemId = (l) => (l.parent && l.parent.subscription_item_details && l.parent.subscription_item_details.subscription_item) || l.subscription_item || "";

// Read a Stripe invoice preview and check it says exactly what we expect for one item.
// Returns a list of problems; empty means Stripe agrees on amount, quantity and date.
export function previewProblems(inv, { itemId, expectCents, expectQty, expectStart }) {
  const problems = [];
  const lines = (inv && inv.lines && inv.lines.data) || [];
  if (lines.some(isProration)) problems.push("Stripe would add a proration charge or credit");
  const ours = lines.filter((l) => lineItemId(l) === itemId && !isProration(l));
  if (!ours.length) { problems.push("Stripe's preview has no line for this subscription"); return problems; }
  const amount = ours.reduce((s, l) => s + (l.amount || 0), 0);
  if (amount !== expectCents) problems.push(`Stripe would bill $${(amount / 100).toFixed(2)}, expected $${(expectCents / 100).toFixed(2)}`);
  if (expectQty != null && ours[0].quantity !== expectQty) problems.push(`Stripe shows quantity ${ours[0].quantity}, expected ${expectQty}`);
  const start = ours[0].period && ours[0].period.start;
  if (expectStart && start !== expectStart) problems.push("The next charge date would move");
  return problems;
}

// During a free trial Stripe previews a change as the invoice the update itself creates: a
// $0 "Free trial" invoice running to the trial end. The first real charge only shows in a
// plain preview after the write. So before writing a trialing sub we check that the change
// charges nothing now, keeps the quantity, and leaves the trial end where it is.
export function trialChangeProblems(inv, { itemId, expectQty, trialEnd }) {
  const problems = [];
  const lines = (inv && inv.lines && inv.lines.data) || [];
  if (lines.some(isProration)) problems.push("Stripe would add a proration charge or credit");
  if ((inv.total || 0) !== 0 || (inv.amount_due || 0) !== 0) problems.push(`Stripe would charge $${((inv.amount_due || inv.total || 0) / 100).toFixed(2)} now`);
  const ours = lines.filter((l) => lineItemId(l) === itemId);
  if (!ours.length) { problems.push("Stripe's preview has no line for this subscription"); return problems; }
  if (expectQty != null && ours[0].quantity !== expectQty) problems.push(`Stripe shows quantity ${ours[0].quantity}, expected ${expectQty}`);
  if (trialEnd && ours[0].period && ours[0].period.end !== trialEnd) problems.push("The trial end date would move");
  return problems;
}

// Lines on the next invoice that aren't this subscription (one-off items waiting to bill).
export function otherLines(inv, itemId) {
  return ((inv && inv.lines && inv.lines.data) || []).filter((l) => lineItemId(l) !== itemId);
}

const LIVE = { active: 1, trialing: 1, past_due: 1 };

// Decide what to do with one subscription. Pure: no API calls, so every rule is testable.
//   status: "ready"  - standard case, safe to apply in bulk
//           "review" - computable, but something needs a human look first
//           "done"   - already on the new price
//           "skip"   - can't be priced safely by this tool
export function classify(sub, cust) {
  const c = cust || (typeof sub.customer === "object" && sub.customer) || {};
  const sm = sub.metadata || {}, cm = c.metadata || {};
  const items = (sub.items && sub.items.data) || [];
  const item = items[0];
  const out = { subId: sub.id, customerId: c.id || (typeof sub.customer === "string" ? sub.customer : ""),
    name: c.name || c.email || "—", email: String(c.email || "").trim().toLowerCase(),
    subStatus: sub.status, next: nextRenewal(sub), reasons: [], notes: [],
    plan: "", bins: null, current: null, target: null, months: null,
    itemId: item && item.id, qty: item ? (item.quantity || 1) : null,
    repriced: sm.pricing_version === PRICING_VERSION && !!sm.pre_reprice_unit };
  const skip = (why) => { out.status = "skip"; out.reasons.push(why); return out; };

  if (!LIVE[sub.status]) return skip("subscription is " + sub.status);
  if (sub.cancel_at_period_end || sub.cancel_at) return skip("cancelling — won't renew");
  if (items.length !== 1) return skip("has " + items.length + " line items");
  if (sub.schedule) return skip("controlled by a subscription schedule, whose next phase would overwrite the new price");
  const price = item.price || {};
  if ((price.currency || "usd") !== "usd") return skip("not billed in USD");
  const rec = price.recurring;
  if (!rec || rec.interval !== "month" || !PLAN_BY_MONTHS[rec.interval_count]) return skip("unrecognised billing interval");

  // The billing interval is the truth about what they pay for; metadata is only a label.
  out.plan = PLAN_BY_MONTHS[rec.interval_count];
  out.months = rec.interval_count;
  const metaPlan = sm.plan || cm.plan || "";
  if (metaPlan && metaPlan !== out.plan) out.reasons.push(`record says "${metaPlan}" but it bills every ${out.months} month${out.months > 1 ? "s" : ""}`);

  // Bin count: subscription metadata, then customer record, then a >1 quantity. Never guessed.
  const sb = parseInt(sm.bins, 10), cb = parseInt(cm.bins, 10), qb = out.qty > 1 ? out.qty : NaN;
  const bins = sb || cb || qb;
  if (!bins) return skip("no bin count on file — run the Workiz import for this customer first");
  if (bins < 1 || bins > 20) return skip("implausible bin count (" + bins + ")");
  out.bins = bins;
  if (sb && cb && sb !== cb) out.reasons.push(`subscription says ${sb} bins, customer record says ${cb}`);
  if (qb && qb !== bins) out.reasons.push(`invoice quantity is ${qb} but ${bins} bins on file`);
  const w = WORKIZ[out.email];
  if (w && w.b && w.b !== bins) out.reasons.push(`Workiz has ${w.b} bins`);

  if (sm.custom_price) out.reasons.push("has a custom negotiated price ($" + sm.custom_price + ")");
  if (sub.status === "past_due") out.reasons.push("past due — has an unpaid invoice");

  out.current = itemTotalCents(item);
  out.target = newTotalCents(out.plan, bins);
  if (out.current == null) out.reasons.push("current price is tiered or legacy and can't be read directly");

  if (out.next && out.next - Date.now() / 1000 < 86400) out.notes.push("renews within 24 hours — apply now or this charge uses the old price");
  if (sub.pause_collection) out.notes.push("billing is paused");
  if (sub.status === "trialing") out.notes.push("first charge not taken yet");
  if ((sub.discounts && sub.discounts.length) || sub.discount) out.notes.push("has a discount — it keeps applying");

  // Already there: the new amount AND the bin count showing on the invoice.
  if (out.current === out.target && out.qty === bins) { out.status = "done"; return out; }

  if (out.current != null && out.current > 0) {
    const ratio = (out.target - out.current) / out.current;
    if (Math.abs(ratio) > REVIEW_CHANGE_RATIO) out.reasons.push(`${ratio > 0 ? "+" : ""}${Math.round(ratio * 100)}% change — check the bin count and plan`);
    else if (ratio < 0) out.notes.push("price goes down");
    else if (ratio === 0) out.notes.push("price already right — only the invoice bin count changes");
  }
  out.status = out.reasons.length ? "review" : "ready";
  return out;
}

// ---- Stripe-backed operations ----

// A $0 invoice is fine (Stripe issues one when a trialing subscription changes); anything
// that would actually charge, or any pending one-off charge, is not.
async function assertNothingBilledSince(sub, t0) {
  const inv = await stripe(`invoices?subscription=${sub.id}&created[gte]=${t0}&limit=10`);
  const charging = (inv.data || []).filter((i) => (i.total || 0) !== 0 || (i.amount_due || 0) !== 0);
  if (charging.length) throw new Error("Stripe created a charging invoice (" + charging[0].id + ", $" + ((charging[0].amount_due || charging[0].total) / 100).toFixed(2) + ")");
  const cust = typeof sub.customer === "object" ? sub.customer.id : sub.customer;
  const pend = await stripe(`invoiceitems?customer=${cust}&pending=true&created[gte]=${t0}&limit=5`);
  if ((pend.data || []).length) throw new Error("Stripe added a pending charge (" + pend.data[0].id + ")");
}

async function restorePrice(sub, item, productId, before, months, metaBefore) {
  const unit = before.unit.includes(".") ? { unit_amount_decimal: before.unit } : { unit_amount: parseInt(before.unit, 10) };
  await stripe(`subscriptions/${sub.id}`, "POST", {
    items: [{ id: item.id, quantity: before.qty, price_data: Object.assign({ currency: "usd", product: productId,
      recurring: { interval: "month", interval_count: months } }, unit) }],
    proration_behavior: "none",
    metadata: metaBefore || {},
  });
}

// The one verified way to change a subscription item's price in place.
//   1. Stripe previews the next invoice WITH the change; it must match exactly.
//   2. The old price and the old value of every metadata key we touch are recorded.
//   3. The change is written with proration "none" (nothing charged or credited now).
//   4. Stripe previews again; it must still match, and no invoice or pending charge may
//      have appeared. Otherwise the old price and metadata are put back.
export async function applyItemVerified(sub, payload, { expectCents, expectQty, metadata, who }) {
  const item = sub.items.data[0];
  const productId = productIdOf(item.price);
  const months = item.price.recurring.interval_count;
  const next = nextRenewal(sub);
  const name = who || sub.id;

  const pre = await stripe("invoices/create_preview", "POST",
    { subscription: sub.id, subscription_details: { items: [payload], proration_behavior: "none" } });
  const preProblems = sub.status === "trialing"
    ? trialChangeProblems(pre, { itemId: item.id, expectQty, trialEnd: next })
    : previewProblems(pre, { itemId: item.id, expectCents, expectQty, expectStart: next });
  if (preProblems.length) throw new Error(`${name}: not changed — ${preProblems.join("; ")}`);

  const p = item.price;
  const before = { unit: p.unit_amount != null ? String(p.unit_amount) : (p.unit_amount_decimal || ""),
    qty: item.quantity || 1, total: itemTotalCents(item) };
  if (!before.unit) throw new Error(`${name}: not changed — the current price can't be recorded for undo`);
  const meta = metadata || {};
  const metaBefore = {};
  for (const k of Object.keys(meta)) metaBefore[k] = (sub.metadata && sub.metadata[k] != null) ? sub.metadata[k] : "";

  const t0 = Math.floor(Date.now() / 1000) - 5;
  await stripe(`subscriptions/${sub.id}`, "POST", { items: [payload], proration_behavior: "none", metadata: meta });

  try {
    const post = await stripe("invoices/create_preview", "POST", { subscription: sub.id });
    const postProblems = previewProblems(post, { itemId: item.id, expectCents, expectQty, expectStart: next });
    if (postProblems.length) throw new Error(postProblems.join("; "));
    await assertNothingBilledSince(sub, t0);
  } catch (e) {
    await restorePrice(sub, item, productId, before, months, metaBefore);
    throw new Error(`${name}: Stripe didn't confirm the change, so the old price was put back — ${e.message}`);
  }
  return before;
}

// Ask Stripe what the next invoice would be WITH the new price, without writing anything.
export async function checkReprice(subId) {
  const sub = await stripe(`subscriptions/${subId}?expand[]=customer`);
  const c = classify(sub, sub.customer);
  if (c.status === "skip") return { c, problems: c.reasons, amount: null };
  const item = sub.items.data[0];
  const payload = binPricedItem(item.id, productIdOf(item.price), c.months, c.bins, c.target);
  const preview = await stripe("invoices/create_preview", "POST",
    { subscription: sub.id, subscription_details: { items: [payload], proration_behavior: "none" } });
  const trial = sub.status === "trialing";
  const problems = trial
    ? trialChangeProblems(preview, { itemId: item.id, expectQty: c.bins, trialEnd: c.next })
    : previewProblems(preview, { itemId: item.id, expectCents: c.target, expectQty: c.bins, expectStart: c.next });
  return { c, problems, trial, others: otherLines(preview, item.id) };
}

// Move one subscription to the new price list. Idempotent: an already-repriced
// subscription is reported as done and left alone.
export async function repriceOne(subId, { allowReview } = {}) {
  const sub = await stripe(`subscriptions/${subId}?expand[]=customer`);
  const c = classify(sub, sub.customer);
  if (c.status === "done") return { c, noop: true };
  if (c.status === "skip") throw new Error(`${c.name}: skipped — ${c.reasons.join("; ")}`);
  if (c.status === "review" && !allowReview) throw new Error(`${c.name}: needs review — ${c.reasons.join("; ")}`);

  const item = sub.items.data[0];
  const p = item.price;
  const payload = binPricedItem(item.id, productIdOf(p), c.months, c.bins, c.target);
  await applyItemVerified(sub, payload, {
    expectCents: c.target, expectQty: c.bins, who: c.name,
    metadata: { plan: c.plan, bins: String(c.bins), pricing_version: PRICING_VERSION,
      pre_reprice_unit: p.unit_amount != null ? String(p.unit_amount) : (p.unit_amount_decimal || ""),
      pre_reprice_qty: String(item.quantity || 1),
      pre_reprice_total: c.current == null ? "" : String(c.current),
      repriced_at: String(Math.floor(Date.now() / 1000)) },
  });
  return { c, noop: false };
}

// Put one repriced subscription back exactly as it was, verified by Stripe.
export async function undoReprice(subId) {
  const sub = await stripe(`subscriptions/${subId}?expand[]=customer`);
  const sm = sub.metadata || {};
  if (sm.pricing_version !== PRICING_VERSION || !sm.pre_reprice_unit) throw new Error("This subscription wasn't repriced by this tool, so there's nothing to undo.");
  const item = sub.items.data[0];
  const before = { unit: sm.pre_reprice_unit, qty: parseInt(sm.pre_reprice_qty, 10) || 1,
    total: sm.pre_reprice_total === "" ? null : parseInt(sm.pre_reprice_total, 10) };
  const months = item.price.recurring.interval_count;
  const next = nextRenewal(sub);
  await restorePrice(sub, item, productIdOf(item.price), before, months,
    { pricing_version: "", repriced_at: "", pre_reprice_unit: "", pre_reprice_qty: "", pre_reprice_total: "" });
  if (before.total != null) {
    const post = await stripe("invoices/create_preview", "POST", { subscription: sub.id });
    const problems = previewProblems(post, { itemId: item.id, expectCents: before.total, expectQty: before.qty, expectStart: next });
    if (problems.length) throw new Error("Restored, but Stripe's preview disagrees — check this customer in Stripe: " + problems.join("; "));
  }
  const c = sub.customer && typeof sub.customer === "object" ? sub.customer : {};
  return { name: c.name || c.email || subId, total: before.total };
}

// ---- Re-anchoring (cancel + recreate on a new date) ----

// Everything that must be true before a subscription may be cancelled and recreated. Makes
// NO writes, so a caller can run it before charging a card.
export function planRecreate(sub) {
  const items = (sub.items && sub.items.data) || [];
  if (items.length !== 1) throw new Error("This subscription has " + items.length + " line items — move it in Stripe directly.");
  if (sub.schedule) throw new Error("This subscription is controlled by a schedule — move it in Stripe directly.");
  if ((sub.discounts && sub.discounts.length) || sub.discount) {
    throw new Error("This subscription has a discount, which cancelling and recreating would drop — move the date in Stripe directly.");
  }
  const item = items[0];
  return { item, newItem: reproduceItem(item), expectCents: itemTotalCents(item), qty: item.quantity || 1 };
}

async function removeSub(subId) {
  try { await stripe(`subscriptions/${subId}`, "POST", { metadata: { internal_change: "1" } }); } catch (e) { /* still cancel */ }
  await stripe(`subscriptions/${subId}`, "DELETE");
}

// Recreate a subscription anchored to a new date. The replacement is created and verified
// FIRST; only then is the original cancelled. Any failure leaves the original untouched.
export async function recreateVerified(sub, { customerId, anchorTs, pm, metadata }) {
  const plan = planRecreate(sub);
  let expect = plan.expectCents;
  if (expect == null) {
    const cur = await stripe("invoices/create_preview", "POST", { subscription: sub.id });
    const ours = ((cur.lines && cur.lines.data) || []).filter((l) => lineItemId(l) === plan.item.id && !isProration(l));
    if (!ours.length) throw new Error("Couldn't read this subscription's current price from Stripe — move it in Stripe directly.");
    expect = ours.reduce((s, l) => s + (l.amount || 0), 0);
  }
  const created = await stripe("subscriptions", "POST", {
    customer: customerId, items: [plan.newItem], billing_cycle_anchor: anchorTs,
    proration_behavior: "none", default_payment_method: pm, metadata: metadata || {},
  });
  try {
    const inv = await stripe("invoices/create_preview", "POST", { subscription: created.id });
    const problems = previewProblems(inv, { itemId: created.items.data[0].id, expectCents: expect, expectQty: plan.qty, expectStart: anchorTs });
    if (problems.length) throw new Error(problems.join("; "));
  } catch (e) {
    await removeSub(created.id);
    throw new Error("Nothing was changed — the replacement subscription didn't match the original: " + e.message);
  }
  try {
    await stripe(`subscriptions/${sub.id}`, "POST", { metadata: { internal_change: "1" } });
    await stripe(`subscriptions/${sub.id}`, "DELETE");
  } catch (e) {
    await removeSub(created.id);
    throw new Error("Couldn't retire the old subscription, so the new one was removed — nothing changed: " + e.message);
  }
  return created;
}

// ---- Read-only listings ----

// Every live subscription, classified.
export async function repriceAudit() {
  const rows = [];
  let after = "";
  for (let guard = 0; guard < 30; guard++) {
    const res = await stripe("subscriptions?status=all&limit=100&expand[]=data.customer" + (after ? "&starting_after=" + after : ""));
    const data = res.data || [];
    for (const s of data) if (LIVE[s.status]) rows.push(classify(s, s.customer));
    if (res.has_more && data.length) after = data[data.length - 1].id; else break;
  }
  const order = { review: 0, ready: 1, skip: 2, done: 3 };
  rows.sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name));
  return rows;
}

// Customers whose subscription an owner tool cancelled with no replacement left behind.
// The old re-anchor tool cancelled first and created second, so a failed create left a
// paying customer with no subscription. This finds anyone that happened to.
export async function findOrphans() {
  const liveCustomers = new Set(), cancelled = new Map();
  let after = "";
  for (let guard = 0; guard < 30; guard++) {
    const res = await stripe("subscriptions?status=all&limit=100&expand[]=data.customer" + (after ? "&starting_after=" + after : ""));
    const data = res.data || [];
    for (const s of data) {
      const c = s.customer && typeof s.customer === "object" ? s.customer : { id: s.customer };
      if (LIVE[s.status]) liveCustomers.add(c.id);
      else if (s.status === "canceled" && s.metadata && s.metadata.internal_change === "1") {
        const prev = cancelled.get(c.id);
        if (!prev || (s.canceled_at || 0) > prev.canceledAt) {
          cancelled.set(c.id, { customerId: c.id, name: c.name || c.email || "—", email: c.email || "", canceledAt: s.canceled_at || 0, subId: s.id });
        }
      }
    }
    if (res.has_more && data.length) after = data[data.length - 1].id; else break;
  }
  return [...cancelled.values()].filter((o) => !liveCustomers.has(o.customerId));
}

// Run fn over items with limited concurrency, starting no new work once the budget is spent.
export async function pool(items, limit, budgetMs, fn) {
  const started = Date.now(), results = [];
  let i = 0;
  async function worker() {
    while (i < items.length && Date.now() - started < budgetMs) {
      const idx = i++;
      try { results[idx] = { ok: true, value: await fn(items[idx]) }; }
      catch (e) { results[idx] = { ok: false, error: e.message || String(e) }; }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return { results, remaining: items.length - results.filter(Boolean).length };
}
