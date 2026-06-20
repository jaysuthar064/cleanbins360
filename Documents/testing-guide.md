# Clean Bins 360 — Feature Testing Guide (Test Mode)

How to test every feature end-to-end. All in **Stripe test mode** — no real money.

---

## Prerequisites (do once)
1. **Push the theme** so the signup page + all pages are live:
   ```
   cd theme
   shopify theme push --allow-live
   ```
2. **Stripe = Test mode** (dev sandbox account).
3. **Vercel env vars set** (Stripe keys + `RESEND_API_KEY` + `EMAIL_FROM=Clean Bins 360 <onboarding@resend.dev>`).
4. **Email delivery note:** until the domain is verified in Resend, emails ONLY arrive at **jayantisuthar094@gmail.com**. To actually receive test emails, **sign up using that email**.

### Stripe test cards
| Card | Result |
|---|---|
| `4242 4242 4242 4242` | ✅ Success |
| `4000 0000 0000 0002` | ❌ Generic decline |
| `4000 0025 0000 3155` | 🔐 Requires 3D Secure |
| `4000 0000 0000 9995` | ❌ Insufficient funds |
Any future expiry (e.g. 12/34), any CVC, any ZIP.

---

## 1. Pages & Navigation
- Visit each page: Home, Bin Cleaning, Pressure Washing, Junk Removal, Dumpster Rentals, FAQ, Contact, About, Privacy, Terms, Refund, Sign Up.
- ✅ Header: centered logo, **Services & Pricing dropdown** works, links go to right pages.
- ✅ Footer links all resolve (no 404).
- ✅ Scroll down → sections **fade/slide in**, **smooth scroll** feel, hover effects on cards/buttons.
- ✅ Resize to mobile (<1120px) → hamburger menu, logo left, everything stacks cleanly.
- ✅ Cookie banner appears on first visit → Accept/Decline → doesn't reappear.

## 2. Signup Flow (the core) — `/pages/signup`
**Step 1 — Plan & Bins**
- Switch between Monthly / Quarterly / On Demand → ✅ price updates live.
- Use +/− bin counter → ✅ price recalculates (e.g. Quarterly 3 bins = $85). On Demand min 2 bins.

**Step 2 — Details**
- Fill name, email (**use jayantisuthar094@gmail.com** to get emails), phone.
- ZIP test: type `91361` → ✅ "we service your area!"; type `90210` → ✅ "outside our service area".
- Fill trash day, time, how-heard, gate code.
- Toggle "billing address same as service" → ✅ billing fields show/hide.

**Step 3 — Payment**
- Card field loads (Stripe Elements). Enter `4242 4242 4242 4242`.
- (Optional) referral/promo code field.

**Step 4 — Review & Confirm**
- ✅ Billing explanation shows a real date ("next billed on [Month] 1st").
- Check agree box → **Complete Sign Up** → ✅ success screen 🎉.

## 3. Verify the Signup in Stripe
Stripe Dashboard → **Customers** → open the new customer:
- ✅ **Metadata** shows: plan, bins, trash_day, emptied_by, how_heard, gate_code, service_address, referral_code, signup_status=complete.
- ✅ **Payments**: first service charged today (correct amount).
- ✅ **Subscriptions**: one active sub, **Next invoice = the 1st** of the service month (Monthly +1mo, Quarterly +3mo). ← this is the anchor-date requirement.

## 4. Emails (check jayantisuthar094@gmail.com)
- ✅ **"Welcome to Clean Bins 360 🎉"** email with: plan, bins, billing line, **Manage my subscription** button, and **your referral code**.
- (Check spam if not in inbox.)

## 5. Referral Tracking
1. Sign up **Customer A** (jayantisuthar094@gmail.com) → note the **referral code** from the welcome email.
2. **Wait ~60 seconds** (Stripe search needs to index the code).
3. Sign up **Customer B** (different email) entering A's code in the promo field.
4. Verify in Stripe:
   - ✅ Customer B metadata: `referred_by` = A's id, `referred_by_code` = A's code.
   - ✅ Customer A metadata: `referral_count` = 1.
   - (No discount/credit — tracking only, per current setup.)

## 6. Abandoned Cart
1. Start a signup, reach **Step 3 (payment)** with an email filled, then **close the tab** (don't complete).
2. ✅ In Stripe → Customers, a customer appears with `signup_status = incomplete`.
3. The daily cron (`/api/cron-abandoned`, 9am) emails leads older than 1 hour, then marks them `abandoned_emailed`.
   - To test immediately without waiting: the lead is captured right away; the email path is already verified. (Cron runs daily on Vercel Hobby — for faster nudges use an external pinger or Pro.)
4. If you then **complete** the signup with that email → ✅ status flips to `complete` (no abandoned email sent).

## 7. Customer Self-Serve Portal
1. From the welcome email, click **Manage my subscription** (or open `https://cleanbins360.vercel.app/api/portal-session?customer=<CUSTOMER_ID>`).
2. ✅ Stripe-hosted portal opens. Test:
   - **Update payment method** → change card.
   - **View invoices**.
   - **Cancel plan** → cancels at period end.

## 8. Webhooks
**Cancellation:**
1. Cancel a subscription (via the portal above, or Stripe Dashboard → Subscriptions → Cancel).
2. ✅ Customer gets **"Your subscription was cancelled"** email (check jayanti gmail).

**Failed renewal** (advanced — needs a failing card):
1. In Stripe test mode you can use a **test clock** or attach a decline-on-charge card, then advance the billing date.
2. ✅ Customer gets **"Payment issue — please update your card"** email with the portal link.
- (Simpler: trust the cancellation test above proves the webhook → email path; failed-renewal uses the same path.)

## 9. Apple Pay / Google Pay (mobile)
- **Android (Chrome, with a Google Pay card):** open `/pages/signup` → Step 3 → ✅ Google Pay button appears above the card field. No setup needed.
- **iPhone (Safari, with Apple Wallet):** requires the domain registered in Stripe (Settings → Payment methods → Apple Pay → add domain) → then ✅ Apple Pay button appears.
- On desktop/Windows it won't show (no wallet) — that's expected.

## 10. Edge Cases
- **Declined card** `4000 0000 0000 0002` at Step 3 → ✅ friendly error, no customer/charge created.
- **3D Secure** `4000 0025 0000 3155` → ✅ authentication modal appears, then completes.
- **Out-of-area ZIP** → ✅ warning shows (doesn't hard-block, per "preferred not required").

---

## Quick "happy path" smoke test (5 min)
1. `/pages/signup` → Quarterly, 2 bins → details with **jayantisuthar094@gmail.com**, ZIP `91361` → card `4242 4242 4242 4242` → complete.
2. ✅ Success screen → ✅ welcome email with referral code → ✅ Stripe shows customer + $65 charge + subscription anchored to the 1st.
3. Open the **Manage subscription** link → **Cancel** → ✅ cancellation email.

If all three ✅ — the core system is working.

---

## Notes / known test-mode limits
- **Stripe receipts** don't auto-send in test mode (only live) + the dev account email is unconfirmed — our **Resend** emails are the reliable ones.
- **Resend** only delivers to **jayantisuthar094@gmail.com** until the domain is verified.
- **Cron** runs daily (Hobby plan) — abandoned emails aren't instant in test.
- Everything swaps to live values at go-live (see go-live checklist).
