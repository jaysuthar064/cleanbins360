# Clean Bins 360 — Customer Login & Dashboard Plan

**Status:** PLAN ONLY (no code yet — build step-by-step after approval).
**Date:** 2026-06-17

## Requirement change
Earlier requirement #13 was **"no customer portal."** The client has now **confirmed they DO want** a customer **login/register + dashboard** where a customer can log in, see their info (plan, bins, next billing, invoices), update their card, and **cancel**. This plan supersedes #13.

---

## 🔒 Security principles (non-negotiable)
1. **Never build our own auth.** No custom email/password storage, no homemade sessions. We use **Shopify's customer accounts** (Shopify handles passwords/login securely; we never store credentials).
2. **Never trust an identifier sent from the browser.** The dashboard must NOT call the backend with a raw email/customer-id that the browser supplies — anyone could swap it and see another person's data. The backend must independently **verify** who the logged-in customer is.
3. **Verify backend requests with a Shopify-signed proxy (HMAC).** Use **Shopify App Proxy** so requests arrive Shopify-signed with the *real* `logged_in_customer_id`. The backend verifies the HMAC with the app secret before returning any data.
4. **Sensitive actions go through Stripe.** Cancel / update card / view invoices happen in **Stripe's hosted Billing Portal** (already built) or via verified backend calls — the browser never gets the Stripe secret key and can never specify an arbitrary subscription/customer to act on.
5. **Least data exposure.** Return only what the dashboard shows (plan, status, next date, last4, invoice links) — never full card numbers (Stripe never exposes them anyway) or other customers' data.
6. **HTTPS everywhere** (Shopify + Vercel provide it). Short-lived portal sessions. Rate-limit the proxy endpoints.

---

## Recommended architecture
```
Customer → logs in via SHOPIFY customer account (Shopify handles auth, no passwords stored by us)
         → /account dashboard page (our Liquid theme)
         → page calls our backend THROUGH Shopify App Proxy ( /apps/account )
              → Shopify signs the request + includes the verified logged_in_customer_id
              → backend verifies the HMAC signature (app secret) — rejects anything unsigned
              → backend finds the linked STRIPE customer → returns that customer's data only
         → sensitive actions (cancel / update card / invoices) → STRIPE Billing Portal (hosted, secure)
```

**Why this is secure:** auth is Shopify's; the backend only trusts Shopify-signed requests; money actions live in Stripe's hosted portal. No new password store, no spoofable identity, no secret keys in the browser.

### Auth flavor — two Shopify options
| | Classic customer accounts | New customer accounts (passwordless) |
|---|---|---|
| Login | Email + password (Shopify-managed) | Email + 6-digit code (no password at all) |
| Dashboard UI | **Fully themeable** (our `/account` page) ✅ | Shopify-hosted (harder to add Stripe data) |
| Security | Strong (Shopify-managed) | **Strongest** (no password to leak) |
| Best for us | ✅ Custom dashboard with Stripe data via App Proxy | Simpler but limited customization |

**Recommendation:** **Classic customer accounts** — they let us build a themeable `/account` dashboard and inject the Stripe data via App Proxy. (Still no passwords stored by us — Shopify manages them.)

---

## Linking Shopify ↔ Stripe (prerequisite)
Today, signup creates a **Stripe** customer but **no Shopify customer**. For login to work we must link them:
- At signup (in `create-subscription`): also **create a Shopify customer** (Admin API) + store the **Stripe customer id** in the Shopify customer's **metafield**, and store the **Shopify customer id** in the Stripe customer **metadata**.
- Send the customer a Shopify **account invite / set-password** (classic) or they just log in with email (passwordless).
- This two-way link lets the dashboard map the logged-in Shopify customer → their Stripe subscription securely.

---

## Dashboard features (what the customer sees)
- Profile: name, email, phone, service address (editable → writes back via verified backend)
- Service details: trash day, time, gate code
- Subscription: plan, bins, status, **next billing date**, price
- Payment: card brand + last4 (never full number)
- Invoices / payment history (links to Stripe-hosted receipts)
- **Cancel subscription** (→ Stripe portal, cancel at period end)
- **Update card** (→ Stripe portal)
- Their **referral code**

---

## Phased build plan (one by one)
1. **Enable Shopify customer accounts** (classic) + theme login/register/account templates (`customers/login`, `customers/register`, `customers/account`, `customers/order`).
2. **Link Shopify ↔ Stripe at signup** — create+link the Shopify customer in `create-subscription`; backfill existing test customers.
3. **Set up the Shopify App Proxy** on our app → points `/apps/account` to a new backend endpoint; implement **HMAC verification**.
4. **Backend `/account-data` endpoint** — verifies proxy signature, maps logged-in customer → Stripe, returns safe subscription/profile JSON.
5. **Build the dashboard UI** (`customers/account` template) — render the data, with "Manage billing / Cancel" buttons that open the **Stripe Billing Portal** (reuse existing `portal-session`, but authenticated via the logged-in customer, not a raw id).
6. **Harden + test** — verify a logged-in user can ONLY see their own data (try to access another's → blocked), reduced-motion/responsive, error states.

---

## Decisions (CONFIRMED 2026-06-17)
1. **Auth flavor:** ✅ **Classic customer accounts** (email + password, themeable account pages).
2. **Dashboard depth:** ✅ **Full custom in-theme dashboard** (rich subscription details rendered on our pages via the secured App Proxy bridge).
3. **App Proxy:** Needed for Step 3. ⚠️ **Prerequisite:** Admin-created custom apps don't support App Proxy → we need a **Partner-dashboard app** with App Proxy configured (URL → Vercel backend, shared secret for HMAC). User to create this before Step 3.
4. Requirement #13 "no customer portal" is **officially reversed** → login + dashboard is now in scope.

## ⚠️ PIVOT (2026-06-18): the store only supports NEW customer accounts
Shopify retired **classic** accounts for new stores, and with **new customer accounts** the Liquid `customer` object is unreliable/null on the theme (documented). So the classic-account + App-Proxy plan above won't work. We pivoted to a **magic-link dashboard** (passwordless, independent of Shopify accounts) — same security principles, simpler + no App Proxy / Partner app needed.

## Build order (FINAL — magic-link) — ✅ DONE & VERIFIED
- [x] Auth lib (HMAC magic tokens + session cookies) — `backend/lib/auth.js`
- [x] `auth-request` (email → one-time magic link via Resend), `auth-verify` (→ session cookie), `auth-logout`
- [x] `api/dashboard` — session-gated, renders Stripe subscription/details/referral + portal buttons
- [x] `portal-session` uses the authenticated session customer (not spoofable)
- [x] Theme `/pages/account` entry page (email form → auth-request) + header "My Account"
- [x] `AUTH_SECRET` in Vercel; verified end-to-end live + security (no-cookie/forged → blocked, 0 leak)
- [ ] Launch: verify email-sending domain in Resend so emails reach all customers (currently only the Resend owner email)
