# Client Review — Round 1 (Website Comments)

**Received:** 2026-06-19 (email "Fw: Website Comments")
**From client:** Lindsay Iwanoff <lindsay@cleanbins360.com> (cc Matt Iwanoff)
**Via:** Taylor Abish / Nick Toth — Breakpoint Social (marketing partner)
**Reviewed build:** clean-bins-360.myshopify.com (dev preview)

> Overall sentiment: *"Overall looking good, we're really happy with the direction."*

This doc captures every comment, maps it to our current build, and lists the action.
Status key: 🆕 new request · 🔧 change to existing · ✅ already done · 💬 needs discussion · ⏳ client owes us info

---

## General question (needs a reply, not a build task)

| # | Client question | Our answer / action |
|---|---|---|
| G1 | "What is the website hosting fee on an ongoing basis? Is this paid to Shopify? I want to understand the platform and who we're hitching our wagon to." | 💬 **Reply needed.** Explain ongoing costs: **Shopify plan** (monthly), our **Vercel backend** (free/low tier), **Resend** email, **Upstash** (free tier), domain renewal. Stripe is per-transaction only. Clarify Shopify is the host of record for the site. |

---

## Homepage

| # | Client comment | Status | Action |
|---|---|---|---|
| H1 | Remove the **second hero image** — just keep the banner **video** | 🔧 | Remove `slide2` from the hero in `templates/index.json`; hero shows video only |
| H2 | Remove **"Request a Free Quote"** button — only have **"Sign Up"** | 🔧 | Remove `cta2` from hero slide(s) |
| H3 | **Our Services** → change *Trash Bin Cleaning* image to a trash-bin-related photo (will update the other 3 later) | 🔧 / ⏳ | Swap `service-bins.jpg` to a bin-specific photo. Other 3 deferred by client |
| H4 | **Our Process** photos — don't love them, wants more relevant ones (may shoot custom photos when team visits end of month) | ⏳ | Hold — client will supply new photos. No action until then |
| H5 | **Plans & Pricing** — move this section up to **right below "Residential Trash Bin Cleaning"**. Also: On Demand pricing changing to **2-bin price + additional bins** (client will send numbers) | 🔧 / ⏳ | Reorder `index.json` sections: pricing right after value-prop. On-Demand price update pending client numbers |
| H6 | **Why Clean Your Trash Bins** — currently 5 reasons; either make it **6** or **center the bottom 2** | 🔧 | Either add a 6th benefit or center-align the orphan row (CSS). Recommend centering unless client supplies a 6th reason |
| H7 | **Why Choose Clean Bins 360** — (a) "Locally Owned & Operated" wraps to 2 lines while others are 1 — inconsistent; (b) "Reliable, on-time service" isn't really about being local — reword; (c) **"No Harsh Chemicals"**: they DO use a degreaser + deodorant spray (not harsh) — don't say "water and heat only" | 🔧 | Rework these benefit tiles' copy. **Important accuracy fix:** change "Water and heat only" → something like "No *harsh* chemicals — just a gentle degreaser & deodorizer." Even out tile text lengths |
| H8 | **Free quote vs. Sign Up logic:** Trash-bin-cleaning CTAs should always go to **Sign Up**. Other services → **Request a Free Quote**. Leaning toward **no "free quote" on the homepage at all**, unless we advise otherwise; or make it explicit: *"Interested in our other services? Request a free quote."* | 💬 / 🔧 | **Discuss + implement.** Recommend: homepage = Sign Up only (per H2); route the *other service* pages (pressure washing, junk, dumpster) to the quote form. Confirm wording with client |

---

## Sign Up Page

| # | Client comment | Status | Action |
|---|---|---|---|
| S1 | Can **Step 2 "Details"** and **Step 3 "Payment"** be **one page**? "If splitting is required to capture abandoned carts, I'm fine to leave it." | 💬 | Explain: the split is **not** required for abandoned-cart (we capture the lead as soon as email is entered). We *can* merge Details + Payment into one step. Recommend based on UX — likely keep light but can combine. Decide with client |
| S2 | **Service Address** — add **autocomplete dropdown** that completes the address as they type | 🆕 | Add **Google Places Autocomplete** (or similar) to the service-address field. Needs a Google Maps API key |
| S3 | **Gate code / access** field should say **"(optional)"** in the label | ✅ | Already done — label reads "(optional)". Verify it's on the previewed theme |
| S4 | **How did you hear about us?** — missing **"Event"** and **"Flyer"** options | 🔧 | Add `Event` and `Flyer` to the how-heard dropdown in the signup form |
| S5 | No **"Promo Code"** input for discount codes | 🆕 | Add a promo-code field. *Note:* backend already supports `promo_code` (used for referral tracking) — wire a visible input to it / Stripe promotion codes |
| S6 | Wants to **discuss referral tracking** — "not sure the best options, but I'd like a way to do so" | 💬 / ✅ | Referral tracking is **already built** (codes in Stripe metadata, referrer count). Walk client through what we have |
| S7 | Wants to **see the Stripe Elements settings / backend** to verify everything looks right on the Stripe end | 💬 | Schedule a screen-share / give a read-only walk-through of the Stripe dashboard + how Elements is configured |

---

## "Tasks" section (client's recap of what we delivered + new asks)

| # | Client note | Status | Action |
|---|---|---|---|
| T1 | Privacy, Terms, Refund pages created — "happy to see all of this, will review closely" | ✅ | Done. Client to review content |
| T2 | Implement signup / subscription flow in the site | ✅ | Done |
| T3 | Flow: form → Stripe custom element → customer details → Stripe dashboard (update/cancel). **"I'd like to remove customer's ability to cancel without contacting us"** — they can manage/update, but **cancellation must require calling us** | 🔧 **Important** | Adjust the billing portal config: **disable self-serve cancellation** in Stripe Billing Portal settings; allow card/plan updates only. Cancel = "call us." Re-run `stripe-setup-portal.mjs` with cancellation off |
| T4 | Recurring billing implemented + tested in Stripe test mode — working | ✅ | Done |
| T5 | "Setup confirmation email through Stripe and resend.com — **let's discuss, not sure what this is**" | 💬 | Explain Resend = our transactional email service (welcome / login / abandoned-cart). Tie into the **email-domain** conversation. Client confusion to clear up |

---

## Action summary

### Build changes (do now)
- [x] H1 — hero: video only, remove 2nd image slide ✅ done 2026-06-19
- [x] H2 — hero: remove "Request a Free Quote", keep "Sign Up" ✅ done 2026-06-19
- [x] H3 — swap Trash Bin Cleaning service image (service-bins.jpg was pavement pressure-washing → step-deodorize.jpg, worker servicing a green bin) ✅ done. Client to replace with custom shoot later
- [x] H5 — move Plans & Pricing up (now directly below value-prop "Residential Trash Bin Cleaning") ✅ done. On-Demand pricing update still pending client numbers
- [x] H6 — Why Clean Your Bins: bottom 2 tiles now centered (CSS, desktop; scoped to benefits 3-col w/ 5 items) ✅ done. Chose centering over a 6th reason to avoid inventing copy
- [x] H7 — Why Choose CB360: (a) "Locally Owned & Operated"→"Locally Owned" (one line); (b) subtext now local-relevant ("Owned & operated right here in the Conejo Valley"); (c) **accuracy fixed** — "Water and heat only"→"200°F water with a gentle degreaser & deodorizer" ✅ done. Copy adjustable to client preference
- [x] S4 — added "Event" + "Flyer" to how-heard dropdown ✅ done
- [x] S5 — Promo Code input ALREADY EXISTS on Payment step (wired to backend promo_code) ✅ verified. Client likely didn't reach Step 3 when reviewing
- [x] S3 — gate code "(optional)" ALREADY present in form ✅ verified
- [x] T3 — **self-serve cancellation DISABLED** in Stripe Billing Portal (config bpc_1Tiu…HUpa). Customers can update card/contact/view invoices but CANNOT cancel — must call. ✅ done & verified 2026-06-20. Optional follow-up: add a "To cancel, call us" note in the dashboard so customers know how
- [x] S3 — "(optional)" on gate code confirmed present ✅

### Bigger / needs setup
- [x] S2 — Google Places address autocomplete BUILT on **Places API (New)** (legacy API was the blocker — client's key only had New enabled). Custom themed dropdown, keyboard nav, fills street/city + auto-selects ZIP + runs service-area check. Gated behind `google_maps_key` theme setting. ⏳ ACTIVATION: (1) enable "Maps JavaScript API" in Google Cloud, (2) ensure key referrer allows the test domain, (3) paste key in theme settings. Key `AIza…VWQ8` validated: New API works + correctly referrer-restricted. ✅ LIVE & VERIFIED WORKING 2026-06-20 (key added to page.signup.json on both themes)

### Discuss with client (no build until decided)
- [ ] G1 — ongoing hosting/cost breakdown (reply)
- [x] H8 — free-quote vs sign-up routing IMPLEMENTED per client's leaning: homepage = Sign Up only (H2); Trash Bin Cleaning page = Sign Up only (removed its secondary quote button); other-service pages (pressure/junk/dumpster) already route to Request a Free Quote ✅. Confirm wording/approach with client
- [x] S1 — MERGED Details + Payment into one step ✅ (signup is now Plan → Details & Payment → Confirm). Abandoned-cart still works: lead is now captured on email-blur instead of step change. Added card-complete gate + inline card errors. Tell client the split was NOT needed for abandoned cart, so we merged per their preference
- [ ] S6 — referral tracking walk-through (already built)
- [ ] S7 — Stripe backend / Elements walk-through
- [ ] T5 — explain Resend email role (ties to email-domain task)

### Waiting on client
- [ ] H3/H4 — new/replacement photos (custom shoot end of month)
- [ ] H5 — final On-Demand pricing (2-bin + additional)
- [ ] T1 — client reviewing legal page content

---

## Notes
- Several comments confirm features we **already shipped** (gate code optional, referral tracking, recurring billing) — good talking points to show we're ahead.
- **T3 (no self-serve cancel)** and **H7 (no-harsh-chemicals accuracy)** are the two most important non-cosmetic items.
- Most homepage items are quick Liquid/JSON edits; S2 (address autocomplete) is the only net-new integration.
