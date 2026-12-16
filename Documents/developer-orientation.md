# Clean Bins 360 — how the system works

Written for the developer taking this over. This is the orientation: what the
system is, how it is shaped, and the things that are not obvious from reading
the code.

It is deliberately **not** the transfer checklist. That is
[backend-handover.md](backend-handover.md) — accounts, environment variables,
the order to move things in. Read this one first, that one when you are moving
the accounts.

---

## 1. What the business is

Clean Bins 360 cleans residential wheelie bins in the Conejo Valley, California.
The owner is **Lindsay Iwanoff**. Customers subscribe to a recurring cleaning
plan, or buy one-off work (driveway pressure washing, junk removal, dumpster
rental).

Revenue is recurring subscriptions in Stripe. The crews are dispatched from
**Workiz**, which is a separate product the office uses to schedule jobs.

The business runs in **Pacific time**. Every date shown anywhere is Pacific, not
UTC, and the helpers in the code enforce that — a charge at 31 Oct 5:39pm PT is
1 Nov in UTC, and showing the wrong one makes the dashboard disagree with Stripe.

---

## 2. The shape of the system

Three pieces, and nothing else:

| Piece | What it is | Where |
|---|---|---|
| **Storefront** | Shopify theme, Liquid | `theme/`, live on `cleanbins360.com` |
| **Backend** | Vercel serverless functions, plain Node | `backend/`, on `cleanbins360-backend.vercel.app` |
| **Data** | Stripe | there is no database |

**There is no database.** That is the single most important architectural fact.
Customer state, service addresses, trash-day, bin counts, gate codes, office
notes, gift certificates, estimates — all of it lives in **Stripe metadata** on
customers, subscriptions, invoices and payment intents.

That constrains things in ways worth knowing up front:

- A metadata value is capped at **500 characters**, and a record at **50 keys**.
  Office notes are packed across three keys (`office_notes`, `office_notes2`,
  `office_notes3`) for exactly this reason, oldest entries dropped when full.
- Querying by metadata means **Stripe search**, which is eventually consistent
  (see the traps below).
- It is also why the whole thing survives: there is no schema to migrate, no
  backup to restore, and the source of truth is the system that holds the money.

The Shopify theme is a normal storefront that calls the backend over `fetch`.
The backend is CORS-open (`Access-Control-Allow-Origin: *`) and builds every
link from `req.headers.host`, so it serves correctly on whatever domain points
at it. That is what made the handover cutover safe.

---

## 3. The rules that are not obvious

This section is the reason the document exists. Each of these cost real time to
find, and several of them cost money or customer trust before they were found.

### Stripe

**`subscription.current_period_end` is empty.** On current Stripe API versions
the renewal date lives on the subscription **item**, not the subscription. The
top-level field returns nothing. Use `nextRenewal(sub)` in `lib/billing.js`.
Falling back to `billing_cycle_anchor` silently gives you the original signup
date, which is in the past.

**Stripe's search index lags.** `customers/search` and
`payment_intents/search` are eventually consistent — measured at ~15 seconds,
documented up to a minute. Plain `list` calls are immediately consistent but
cannot filter by metadata. Where this mattered, the code searches first and
falls back to scanning a recent list (`findGiftByCode`, `listGifts`). The deals
list does not, which is why that page carries a note saying a new entry takes a
minute to appear.

**A loose invoice item does not charge.** Creating an invoice item against a
customer without attaching it to an invoice parks it, and Stripe sweeps it onto
their **next subscription invoice**. If you mean to charge now, create the
invoice and add the line to it. `removePendingProration` exists because of this.

**Account credit only applies to invoices.** A plain PaymentIntent ignores a
customer's negative balance. That is why the Conejo Deals $50 needed custom
handling and why one-off charges are advised as invoices.

**A failed manual `invoices/:id/pay` does not move the retry schedule.** It
does not increment `attempt_count` or change `next_payment_attempt`. The office
will press "try again", see it fail, and the dashboard will still show the old
retry date. That is Stripe, not a bug.

**Proration is refused, deliberately.** `applyItemVerified` asks Stripe to
preview a subscription change and abandons it if the preview does not match
exactly what was intended — including if Stripe decides to raise a prorated
invoice. If a bin-count change "fails" mid-cycle, that guard is working.

### Vercel

**Twelve functions, and `backend/api/` holds exactly twelve.** Every file in
that directory is a serverless function and the Hobby plan allows twelve. Adding
a thirteenth file breaks the deploy. Add an *action* to an existing endpoint
instead — `api/gift.js` and `api/dashboard.js` both multiplex several actions
for this reason.

**Root Directory must be set to `backend`.** The repo root is not the project
root. Deploying from the root fails with *"Root Directory backend does not
exist"*.

**Environment variables marked "Sensitive" can never be read back.** Not by the
CLI, not by the dashboard, not by anyone. `vercel env pull` returns them blank.
This was discovered during the handover, when all 24 came back empty and every
value had to be re-sourced. **Do not tick that box.**

### Failures that are silent by design

Three things fail soft, which is correct behaviour but means you will not see an
error when they break:

- **`sendEmail`** returns `{ok: false}` and never throws. A wrong Resend key
  produces no error anywhere — email simply stops arriving. **Always send a real
  test email after touching the key.**
- **The rate limiter** fails open. No Upstash means every request is allowed.
  The site works; abuse protection quietly does not.
- **`getPricing()`** falls back to a hardcoded price list if the Shopify read
  fails, so a Shopify outage never charges an out-of-date price.

### Shopify

**The live theme has diverged from this repo** for `templates/*.json` and
`config/settings_data.json`. Lindsay edits content in the customizer; the repo
does not see it. **Never push the repo theme to live.** The process is always:
pull the live theme, make the change on that copy, push to a *preview* theme,
get approval, publish.

**Prices come from the theme, not the code.** `getPricing()` reads the live
theme's `config/settings_data.json` through the Shopify Admin API, so Lindsay
can change prices in the customizer and the backend follows. Cached five
minutes.

**The Shopify Admin token belongs to a custom app, not a person.** It survived
the outgoing developer's account being shut down.

### Mailchimp

The API key is **live**. The standing rule on this project is **tags and merge
fields only** — never unsubscribe, archive or delete, and never add anyone who
has not opted in. The audience is the client's marketing list and a mistake
there is not recoverable.

### Workiz

**The Workiz credential is read-only.** There is no create endpoint available.
Jobs reach Workiz through **Zapier catch hooks** that the backend POSTs to, and
Zapier creates the job.

The main sign-up Zap triggers on a Stripe payment and filters on
`metadata.kind = first_service`. That filter is **positive**, so anything that
is not a first service — gifts, plan switches, one-off charges, migrations — is
ignored automatically and needs no new filter. Remember this before "fixing"
something that is already correct.

---

## 4. The code

### `backend/api/` — the twelve functions

| File | What it serves |
|---|---|
| `admin.js` | The entire owner dashboard. 5,100 lines, 18 pages, password-gated |
| `config.js` | Public config for the storefront + coupon preview |
| `create-subscription.js` | The sign-up: charges, creates the subscription, Shopify customer, Mailchimp |
| `track-lead.js` | Abandoned-cart tracking and the $20-off popup |
| `auth-request.js` / `auth-verify.js` / `auth-login.js` | Customer magic-link login |
| `dashboard.js` | The customer's own account page, plus estimate approval and logout |
| `portal-session.js` | Hands off to the Stripe billing portal |
| `gift.js` | Gift shop: packages, checkout, thank-you |
| `webhook.js` | Stripe webhook — payment failures and cancellations |
| `cron-abandoned.js` | Daily 09:00 UTC abandoned-cart reminders |

### `backend/lib/` — the shared logic

`billing.js` (1,152 lines) is the heart: every owner tool that writes a
subscription goes through it, including the verification guards.
`stripe.js` is a tiny REST helper with no SDK, plus the pricing and anchor
logic. `gift.js`, `estimates.js`, `email.js`, `mailchimp.js`, `geo.js`,
`promos.js`, `referral.js`, `auth.js`, `ratelimit.js`, `shopify.js`,
`workiz-api.js` do what their names say.

### `theme/` — 25 sections

The ones that matter: `signup-flow` (the whole sign-up form),
`account-access` (customer login), `gift-shop`, `pricing-cards`, `header`,
and the `email-popup` snippet. Each of the first three carries a `backend_url`
setting — see §2 of the handover doc, there are **four** such settings in total.

---

## 5. The flows

**Sign-up.** Storefront form → `track-lead` records a partial lead as they type
→ `create-subscription` charges the first service, creates the subscription
anchored to the 1st of the next service month, creates a Shopify customer, adds
them to Mailchimp, and tags the payment `kind: first_service` so the Workiz Zap
raises the job.

**Customer login.** No passwords. `auth-request` emails a magic link signed with
`AUTH_SECRET`; `auth-verify` exchanges it for a session cookie. **Resend going
down means nobody can log in** — that is why it is the most urgent account in
the handover.

**Billing.** Subscriptions renew on the 1st. Failed payments surface on the
dashboard's Failed payments page with the decline reason, the card used, and
tools to retry with a different card.

**Estimates.** One-off work. An estimate is a **Stripe draft invoice** carrying
`estimate_*` metadata, not a Stripe Quote. The customer opens a signed link,
sees their credit and what they owe, and approves. Approving converts it to a
real invoice. Links are signed with `AUTH_SECRET` and live ~20 days.

**Gift shop.** Prepaid certificates. A certificate is a **PaymentIntent** found
by its code. Nothing reaches Workiz at purchase, because the recipient is still
a stranger; the Workiz job is raised when they phone in and the office redeems
the code in the dashboard. Codes avoid every ambiguous character — no O/0,
I/1/L, S/5, B/8, Z/2 — because they are read aloud down a phone line.

**Deals & donations.** For people who paid a **third party** and get the service
free from us: Conejo Deals buyers, and school-auction winners. Nothing is
charged. Creates the Stripe record, adds them to Mailchimp, raises the Workiz
job through a Zapier catch hook. Conejo buyers get $50 of credit; auction
winners get none, because the donated service is the gift.

---

## 6. The owner dashboard

`/api/admin`, gated by `ADMIN_PASSWORD`. Eighteen pages: Route, Customer notes,
Estimates, Gift certificates, Charges & forecast, Failed payments, Upcoming
renewals, New pricing, Website prices, Data audit, Trash days, Card audit,
Discount audit, Sign-ups, Referrals, Mailchimp, Promo codes, Partners, Deals &
donations.

Two conventions run through it and are worth keeping:

**Anything that moves money previews first.** The tool shows exactly what will
happen, and writes only on a second confirm.

**Error messages say what did and did not change.** "Nothing was charged",
"the $X charged today was refunded automatically". The office is usually on the
phone to a customer when they see these, and a vague error is worse than useless.

---

## 7. Who owns what

| Service | Owner | If it breaks |
|---|---|---|
| Stripe | **Client** | Everything stops |
| Shopify | **Client** | The storefront |
| Workiz | **Client** | Dispatch |
| Mailchimp | **Client** | Marketing |
| Vercel | developer | The backend |
| GitHub | developer | The source |
| Resend | developer | **Nobody can log in** |
| Upstash | developer | Rate limiting, silently |

---

## 8. Working on it safely

**Theme changes:** pull live → edit → push to a preview theme → approval →
publish. Never push the repo to live.

**Testing:** use Stripe **test mode**. The local `.env` holds test keys
deliberately; live keys exist only in Vercel. Several test scripts in this
project intercept Mailchimp and Resend with a fetch stub so that nothing reaches
the live audience — copy that pattern rather than pointing tests at production.

**Deploys:** pushing to `main` builds production on Vercel automatically.

**Before changing a money path**, read the surrounding comments. Most of them
record a specific incident; they are not decoration.

---

## 9. Where things stand

Done recently: the holiday gift shop (storefront, admin redemption, buying on a
card on file, owner alerts on a sale); proper SMS consent on the $20-off popup;
estimate answer notifications; customer notes surfaced across the dashboard and
into Stripe; school-auction donations; the backend move to a new Vercel project.

Open:

- `ZAPIER_ESTIMATE_HOOK_URL` not set — approving an estimate raises no Workiz lead
- `ZAPIER_GIFT_HOOK_URL` not set — gift redemptions need the Workiz job by hand
- Promotion-code usage limits are not enforced at checkout
- `/pages/terms` contradicts the sign-up form on minimum terms
- "Other Services" page copy outstanding
- The 50-cent test gift package still exists in `lib/gift.js`, hidden from the
  storefront and the dashboard but not deleted
- The old Vercel project must stay alive until **early January 2027** — estimate
  links in customers' inboxes still point at it
