# Clean Bins 360 — New Website Requirements

**Client:** Clean Bins 360
**Live site:** https://www.cleanbins360.com/
**Project:** New website rebuild (working name: Cinebins)
**Document created:** 2026-06-09

---

## Overview

The client wants to fast-track building a new website using **Stripe Elements** for online sign-ups and payments. The current site has major holes in the sign-up process that this rebuild must close.

### Current Problems to Solve

1. **No abandoned-cart feature** — no way to track customers who stop mid-sign-up.
2. **Only 3 optional data fields** — not enough to collect necessary customer data. Currently *not* asking how they heard of us or what time their trash bins are typically emptied by.
3. **No anchor-date billing** — the first service is charged at sign-up, but the subscription then renews exactly 13 weeks from that date, which does **not** necessarily match the next service date. The client wants all subsequent charges to occur on the **1st of the month** in which the service will happen (achievable with Stripe Elements).

---

## Required Features

### 1. Sign-Up Process
- Sign-up process built **into the website** using **Stripe Elements**.

### 2. Collect All Necessary Customer Data
- **Service address vs. billing address** (support both).
- **Confirm address is within the service area** *(not 100% necessary, but preferred)*.
- **Custom fields:**
  - Trash day
  - Time trash is typically emptied by
  - How did you hear about us
  - Gate code or other special instructions

### 3. Plan Frequency Flexibility
- Ability to **change the desired plan frequency mid-sign-up**.
- *Current pain point:* there is a separate payment link for each plan, so changing your mind (e.g., from On Demand to Quarterly) forces you back to the previous screen to reselect.

### 4. Payments
- Payment options allowing **Apple Pay** and **Google Pay**.
- **Forced save** of customer payment details (required by the subscription model).

### 5. Abandoned Cart
- Abandoned-cart feature (or similar) to track customers who stop mid-sign-up.

### 6. Clear Billing Explanation + Anchor-Date Billing
- Clearly explain billing to the customer.
- **Billing logic:** first service is charged on the **day of sign-up**; subsequent charges occur on the **1st of the month** in which the service will occur.

> **Example:** A customer signs up for quarterly service for 3 bins on **May 27**.
> - First service charge occurs on **May 27**; customer is scheduled for **Friday, May 29**.
> - Next service date will be **Friday, August 28**.
> - Billing for the August service will occur on **August 1**.

### 7. Existing Content
- **Maintain all existing website pages and details.**
- Include an **About Us** page.

### 8. Analytics
- **GA4 tag enabled** for Google Analytics on **all pages**.

### 9. Privacy & Compliance
- **Privacy policy** and **cookie opt-in** that complies with all necessary laws.
- *(Currently a big hole in the website.)*

### 10. SEO
- Consider **SEO**.

### 11. Customer Portal
- ~~**No customer portal** on the website.~~ **REVERSED 2026-06-18:** client now wants a **customer login + full dashboard** (view subscription/info, update card, cancel). See [customer-dashboard-plan.md](customer-dashboard-plan.md). Built securely on Shopify customer accounts + App Proxy → Stripe.

### 12. Referral Tracking *(added 2026-06-09, from client recap)*
- Want a way to **track referrals** — referral codes linked to customers so the client can see **who is making referrals**.
- Client asked: "Can that be done in Stripe?"
- **Assessment:** Stripe alone is not a referral platform, but referral attribution can be **stored in Stripe customer metadata** (e.g., `referred_by`, `referral_code`), and referral rewards applied via **Stripe Coupons / promotion codes**. The referral *system* (code generation, who-referred-whom tracking, dashboard) must be **built into the custom app**. Off-the-shelf Shopify referral apps will NOT work because the signup uses custom Stripe Elements bypassing Shopify's native checkout. → **Phase 1, build into custom app.**

### 13. Replace Workiz — Long-Term *(added 2026-06-09, from client recap)*
- Long-term desire/need to **replace Workiz** for the client database, scheduling, routing, etc.
- **Assessment:** This is a full field-service-management (FSM) platform replacement — much larger than the website. Route optimization is specialized (Routific / OptimoRoute / Route4Me). Either build over time or migrate to another FSM (Jobber/Housecall Pro).
- **Architectural decision for Phase 1:** build the custom app with its **own Postgres database as the source of truth for customers** so the client is NOT locked into Workiz and the data can grow into scheduling/routing later. → **Full replacement = Phase 2, scoped separately.**

---

## Requirements Checklist

- [ ] Sign-up process built into website using Stripe Elements
- [ ] Service address vs. billing address
- [ ] Confirm address is within service area *(preferred)*
- [ ] Custom field: Trash day
- [ ] Custom field: Time trash typically emptied by
- [ ] Custom field: How did you hear about us
- [ ] Custom field: Gate code / special instructions
- [ ] Change plan frequency mid-sign-up
- [ ] Apple Pay & Google Pay
- [ ] Forced save of payment details
- [ ] Abandoned-cart tracking
- [ ] Clear billing explanation
- [ ] Anchor-date billing (charge on 1st of service month)
- [ ] Maintain all existing pages
- [ ] About Us page
- [ ] GA4 on all pages
- [ ] Privacy policy + cookie opt-in (legally compliant)
- [ ] SEO
- [ ] No customer portal
- [ ] Referral tracking (codes linked to customers, via custom app + Stripe metadata/coupons)
- [ ] Customer DB owned by the app (Workiz-independent) — *Phase 1 architecture*
- [ ] Full Workiz replacement (scheduling/routing) — *Phase 2, future*
