# Clean Bins 360 — Backend Handover

How to move the backend off the outgoing developer's Vercel account without
interrupting the live site at cleanbins360.com.

The frontend (Shopify theme) is already on the client's side. Only the backend
and the GitHub repo need to move.

---

## 0. The order to do it in

Ordered so the live site never goes down, and the irreversible steps come last.
Each phase is explained in full further down.

**Phase 1 — custom domain** (do this first; it is what protects everything else)
- [ ] Vercel → Settings → Domains → add `api.cleanbins360.com`
- [ ] GoDaddy → DNS → CNAME, host `api`, target as shown by Vercel
      (usually `cname.vercel-dns.com`)
- [ ] Wait for Vercel to report the domain valid with SSL issued
- [ ] Test `https://api.cleanbins360.com/api/config` — same JSON as the old URL
- [ ] Add `BACKEND_ORIGIN=https://api.cleanbins360.com` in Vercel, then **redeploy**

**Phase 2 — Stripe webhook**
- [ ] Stripe → Developers → Webhooks → existing endpoint → Update details →
      point it at `https://api.cleanbins360.com/api/webhook`
      (edit in place; never add a second endpoint — see section 2)

**Phase 3 — the theme** (preview first)
- [ ] Pull live, change the 3 settings, push to a **preview** theme
- [ ] Preview link to the client, get approval
- [ ] Publish to live
- [ ] Verify on live: one real sign-up, one customer login

*After Phase 3 the live site depends on nothing the outgoing developer owns
except the Vercel project itself. Everything below is now low-risk.*

**Phase 4 — Resend** (see 4a)
- [ ] Invite the client as Admin
- [ ] She accepts, signs in, and holds Admin — confirm before going further
- [ ] She takes over card and billing email
- [ ] The outgoing developer is removed from the team
- [ ] Send a real test email

**Phase 5 — Upstash** (see 4b)
- [ ] Client creates a free Upstash Redis database
- [ ] New URL + token into Vercel, redeploy

**Phase 6 — GitHub**
- [ ] Transfer `jaysuthar064/cleanbins360` to the client

**Phase 7 — Vercel** (either route is safe once Phase 1 is done)
- [ ] *Option a, simplest:* transfer the project — domains and environment
      variables move with it, nothing is detached
- [ ] *Option b, clean rebuild:* she creates a project from the repo, re-enters
      every variable in section 5, deploys, and verifies on its temporary URL
- [ ] Option b only: remove `api.cleanbins360.com` from the old project, then add
      it to hers. A domain can sit on one Vercel project at a time, so the
      removal comes first; this takes seconds because no DNS record changes
- [ ] Reconnect the Git integration

> **The new project's `*.vercel.app` name does not matter and need not be known.**
> After Phase 3 the theme refers only to `api.cleanbins360.com`, so the Vercel
> hostname underneath can be anything. Nothing in Shopify is touched again.

**Phase 8 — rotate the secrets** (see 3, Phase 4)
- [ ] Stripe, Shopify, Mailchimp, Resend, Upstash, `ADMIN_PASSWORD`
- [ ] `AUTH_SECRET` **last** — it logs out every customer

**Phase 9 — wait before deleting**
- [ ] Keep the old project and its `.vercel.app` URL alive for **20 days** after
      the cutover, or until no estimates are outstanding — existing estimate
      links in customers' inboxes depend on it (see section 2)

---

## 1. The one thing that can break the site

The backend is reachable at **one** address:

    https://cleanbins360.vercel.app

That is an auto-assigned Vercel subdomain. It is tied to the project name on the
outgoing developer's personal Vercel account. **There is no custom domain.**

The live Shopify theme calls that exact address. If it changes, sign-up and
customer login stop working the moment it changes.

So the rule for this handover is:

> **Put a custom domain in front of the backend FIRST. Transfer the account SECOND.**

Once the live theme points at a domain the client controls, the Vercel project
can be transferred, rebuilt, or replaced and the site never notices.

---

## 2. Every place the backend address appears

### Live, customer-facing — 4 places, all theme *settings* (no code deploy)

| Where | Setting | File it lives in |
|---|---|---|
| `/pages/signup` → Sign-up section | `backend_url` | `templates/page.signup.json` |
| `/pages/account` → Account access section | `backend_url` | `templates/page.account.json` |
| `/pages/gift-shop` → Gift shop section | `backend_url` | `templates/page.gift-shop.json` |
| Theme settings → email-capture popup | `popup_backend` ("Backend URL (Vercel)") | `config/settings_data.json` |

> **This list said three until 16 Dec 2026.** The gift shop was built after this
> document was written, so its `backend_url` was missing from it. Anyone following
> the old list would have left the gift shop calling a backend nobody owns, and
> gift checkout would have failed silently. If another page that calls the backend
> is added later, add it here too.

Three further copies of the URL are **code defaults**, used only when a setting is
left blank. They do not serve live traffic, but leave them and the next person
inherits a dead address: `sections/account-access.liquid`,
`sections/gift-shop.liquid`, `config/settings_schema.json`.

These are edited in **Shopify admin → Online Store → Themes → Customize**.

**Important:** the live theme has diverged from the Git repo for
`templates/*.json` and `config/settings_data.json`. Do **not** fix these by
pushing the repo — it would overwrite live content. Either edit them in the
Shopify customizer, or pull the live theme, edit, and push to a *preview* theme
for approval first.

### Backend code — no change needed, and it serves any domain

The backend works on **any** hostname pointed at it, with no configuration:

- **CORS is open** — `cors()` in `backend/lib/stripe.js:158` sets
  `Access-Control-Allow-Origin: *`, so the theme can call it from any domain.
- **Links follow the request** — every generated link is built from
  `req.headers.host`, so it is correct on whichever domain served the request.
- **`BACKEND_ORIGIN`** pins it explicitly when that is preferred.

So the old `.vercel.app` address and a new custom domain can serve traffic at the
same time, which is what makes the cutover safe.

Four files mention the old URL, but only as a last-resort fallback:

- `backend/api/admin.js:4018`
- `backend/api/auth-request.js:23`
- `backend/api/create-subscription.js:358`
- `backend/api/portal-session.js:13`

Each reads `req.headers.host` first, so the backend automatically builds links
for whatever domain the request arrived on. The hardcoded string is only used if
that header is missing.

#### What `BACKEND_ORIGIN` does — and does not do

`BACKEND_ORIGIN` does **not** route anything and does not make the backend
reachable anywhere. It is read by `backendUrl()` in `backend/lib/site.js` and used
in exactly three places, all in `admin.js` (lines 4131, 4390, 4394), all for the
**estimate link** sent to a customer. Nothing else consults it: sign-up, login,
the dashboard, the webhook and the Stripe portal all build their links from
`req.headers.host`.

What makes the backend answer on a domain is only the domain being added in
Vercel plus the DNS record. So:

- Set `BACKEND_ORIGIN` **only** to a domain already added to the project and
  tested. Pointing it at an address that is not on the project would leave
  estimate links dead while the rest of the site carried on working.
- It is optional. Left unset, estimate links use whichever domain the admin was
  being used on. Setting it simply makes that deterministic during a move.

#### The 20-day rule for estimate links

`makeEstimateToken` issues tokens with a **20-day lifetime**
(`backend/lib/auth.js:37`), and an estimate itself expires after 15 days. Each
link already in a customer's inbox carries whichever domain was current when it
was sent.

**Consequence for Phase 7:** if the project is rebuilt on the client's Vercel
account, it receives a *different* `*.vercel.app` hostname, and the original one
disappears when the old project is deleted — breaking every estimate link emailed
in the preceding 20 days.

> Before deleting the old Vercel project, either wait 20 days after the cutover,
> or check the admin's estimates page and confirm none are still outstanding.

The old `cleanbins360.vercel.app` address keeps working on its own for as long as
the original project exists; it needs no maintenance, only patience before
deletion.

### Outside the repo — the Stripe webhook

Stripe is configured to call `https://cleanbins360.vercel.app/api/webhook`.
This drives failed-payment emails, cancellation emails, and the Mailchimp sync.

**Do not add a second webhook endpoint for the new domain.**
`backend/api/webhook.js` has no idempotency guard — it acts on every delivery.
Two registered endpoints means Stripe delivers each event twice, and the
customer receives **two** "payment failed" emails.

This does **not** double-charge anyone — the webhook sends mail and syncs
Mailchimp, it never takes payment. But duplicate customer email is still
unacceptable.

**Correct action:** edit the existing endpoint's URL in place
(Stripe → Developers → Webhooks → the endpoint → Update details).

### Travels automatically, no action

- The daily cron (`backend/vercel.json`) uses a path only, no hostname.
- The Stripe Customer Portal return URL is generated from request headers.
- Zapier hooks are outbound from the backend, so they are unaffected.

---

## 3. The sequence

### Phase 1 — Decouple (do this while the outgoing developer still has access)

1. Add `api.cleanbins360.com` to the Vercel project.
2. Add the CNAME record at the client's DNS/registrar.
3. Set `BACKEND_ORIGIN=https://api.cleanbins360.com` in Vercel, then **redeploy**.
   Vercel environment variables only apply to deployments created *after* they
   are added.
4. Update the Stripe webhook URL in place (see the warning above).
5. Update the 3 theme settings — via a preview theme, for approval first.
6. Verify on the new domain: a real sign-up, a customer login, and a
   payment-failure email.
7. Leave `cleanbins360.vercel.app` working as a fallback for now. It costs
   nothing and both addresses serve the same deployment.

**After Phase 1 the live site no longer depends on anything the outgoing
developer owns.** Everything below is now reversible and low-risk.

### Phase 2 — The code

The repo is `jaysuthar064/cleanbins360` on the outgoing developer's personal
GitHub, and it is private. Either:

- GitHub → Settings → Transfer ownership, to the client's account; or
- the client creates their own repo and the code is pushed to it.

### Phase 3 — The Vercel project

Two options:

**a. Transfer in place** — Vercel → Project Settings → Advanced → Transfer
Project. Environment variables travel with it. Reconnect the Git integration to
the transferred repo afterwards.

**b. Rebuild clean (recommended)** — the client creates a new Vercel project
from the repo, the environment variables are re-entered, it is deployed and
verified on a temporary URL, and only then is `api.cleanbins360.com` moved
across. Because the domain is now the stable address, the swap is invisible to
customers and instantly reversible.

### Phase 4 — Rotate the secrets

The outgoing developer has seen every credential, so all of them should be
rotated after handover:

- Stripe secret key
- Shopify Admin API token
- Mailchimp API key
- Resend API key
- Upstash Redis token
- `ADMIN_PASSWORD`
- `AUTH_SECRET`

**`AUTH_SECRET` has side effects.** Rotating it logs out every customer and
invalidates every outstanding estimate link. Do it deliberately, at a quiet
time, and re-send any estimate still awaiting a decision.

---

## 4. Accounts that are NOT the client's

**Confirmed:** Resend and Upstash are both on the outgoing developer's personal
accounts, as are Vercel and GitHub. Stripe, Shopify, Workiz and Mailchimp are the
client's. The two below must be recreated on the client's side — they cannot be
left behind.

| Service | Owner | If it is lost |
|---|---|---|
| **Resend** | developer | **Customers cannot log in.** See below — this is the urgent one |
| **Upstash Redis** | developer | Rate limiting stops silently; the site keeps working |
| **Vercel** | developer | The backend itself (section 3) |
| **GitHub** | developer | The source code (section 3) |
| Stripe / Shopify / Workiz / Mailchimp | client | — |

### 4a. Resend — do this one carefully

Resend sends every outbound email, including the **magic-link login emails that
are the only way a customer signs in to the dashboard**. Losing it does not
merely degrade a feature; it locks every customer out of their account. It also
sends payment-failure notices, estimate links, welcome emails, and the owner
alerts to the client.

**It fails silently.** `sendEmail` in `backend/lib/email.js` fails soft — it
returns `{ok:false}` and never throws. A wrong or expired Resend key therefore
produces no error anywhere: emails simply stop arriving. **Always send a real
test email after changing the key.**

#### The DNS, as it stands today

DNS for `cleanbins360.com` is hosted at **GoDaddy** (nameservers
`ns07.domaincontrol.com` / `ns08.domaincontrol.com`) — not at Shopify. Resend is
verified against the **root domain**, using three records:

| Record | Name | Current value | Account-specific? |
|---|---|---|---|
| TXT (DKIM) | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEB…` | **Yes** |
| TXT (SPF) | `send` | `v=spf1 include:amazonses.com ~all` | No |
| MX | `send` | `feedback-smtp.us-east-1.amazonses.com` (10) | No |

Only the **DKIM** value is tied to the account. The SPF and MX records are
identical for every Resend customer, so they stay exactly as they are.

Two things that keep this low risk:

- **DMARC is `p=none`** (monitoring only), so a briefly mismatched DKIM key does
  not cause mail to be rejected — it only loses its signature.
- The **root SPF is Microsoft 365** (`include:spf.protection.outlook.com -all`),
  which is the client's own mailbox. Resend sends via the `send.` subdomain, so
  none of this touches her inbox.

#### Migration — the decision that comes first

A domain can only be active on **one** Resend team at a time. Adding
`cleanbins360.com` to a second account while the first still holds it is refused
with a 403, `"The … domain has been registered already"`. Resend's own
"Transfer a domain between teams" is not a transfer — it is delete-and-re-add:

> "To transfer a domain between teams you or your team members own, you must
> delete the domain from the team where it is verified and add it as a new domain
> while logged in to the desired team."

So the choice is between handing over the existing team (no DNS change at all) or
deleting and re-adding (a short sending gap). **One question decides it:**

> **Does the outgoing developer's Resend account send email for any other
> client?** If it is used only for Clean Bins 360, take Route 1. If it serves
> other projects, Route 1 would expose their domains and email history to this
> client — take Route 2 instead.

#### Route 1 — hand over the team (RECOMMENDED; no DNS change, no downtime)

**This is Resend's own documented handover procedure**, not a workaround. From
their account docs:

> "invite the new email address as a team member with the Admin role. Once the
> new user can sign in, you can remove the old user from the team. Your API keys,
> domains, and settings stay with the team."

And from their guide on losing access to a team:

> "Always transfer admin access to another member if you foresee losing access to
> your email account. Invite the new admin from Team, then leave the team."

The domain never moves, so DNS, DKIM and the `RESEND_API_KEY` already in Vercel
are all untouched. Nothing is interrupted.

1. Resend → Team Settings → **Invite** → the client's email, role **Admin**.
   (Documented roles are Admin and Member only; Admins can invite users, update
   payments and delete the team.)
2. The client accepts the emailed invitation and signs in.
3. The client adds her own card and changes the billing email to hers. Each team
   has a single billing email address, and Admins can update payment details.
4. **Only then** is the outgoing developer removed — either the client removes
   them, or they use Team Settings → **Leave Team**.

> **Order matters.** Resend: *"If you are the last member of the team, leaving
> will permanently delete the team and all its data."* The client must have
> accepted and hold Admin before anyone leaves. If the developer is the only
> Admin, Resend prompts to promote another member first.

Two caveats, both minor:

- **The seat limit on the Free plan is not documented.** Resend's pricing page,
  quotas page and pricing FAQ give no seat count for any plan, and the team docs
  describe inviting with no plan condition. **Simply try the invite** — if Free
  refuses it, Resend says so immediately and nothing is broken. This is the key
  reason to attempt Route 1 before Route 2: a failed invite costs nothing, while
  deleting a domain cannot be undone.
- **If the account was created with Google or GitHub**, the account email cannot
  be changed on the Profile page (Resend states this explicitly). That does not
  matter here — invite-and-remove is unaffected, and it is the better route
  anyway, since the client ends up with her own login rather than inheriting
  someone else's.

This keeps the *same* team, so the plan, usage and email history stay with it.
Resend documents no "owner" role and no ownership-transfer step; Admin is as far
as the role model goes.

#### The Free plan ceiling — tell the client about this

The account is on Resend's Free plan: **100 emails per day**, 3,000 per month,
3 verified domains, 3 inboxes.

That is comfortable for current volume, but note that `sendEmail` **fails soft**.
If the daily cap is ever reached — a bad dunning day, a burst of estimates — the
remaining emails simply never arrive, and **no error appears anywhere**. Customers
would be unable to receive login links until the next day, with nothing in the
dashboard to explain it. Worth upgrading to Pro before volume gets close, or at
minimum knowing the ceiling is there.

#### Route 2 — delete and re-add (a short, planned gap)

Required when the account also serves other clients. Only the DKIM value is
account-specific, so this is a single DNS edit — but deletion must come first,
which is where the gap comes from. **Deleting a domain cannot be undone.**

1. The client creates her own Resend account and issues a **send-only** API key.
2. *A day ahead:* lower the TTL on the `resend._domainkey` TXT record to 600
   seconds in GoDaddy, to shrink the propagation window.
3. At a quiet hour: delete `cleanbins360.com` from the old Resend account.
4. The client adds `cleanbins360.com` to hers. Resend issues her own DKIM value.
5. Replace the `p=` value of the `resend._domainkey` TXT record in GoDaddy with
   hers. The SPF and MX records on `send.` stay exactly as they are.
6. Wait for Resend to show the domain verified — usually a few minutes.
7. Update `RESEND_API_KEY` in Vercel and **redeploy**.
8. Send a real test: request a customer login link and confirm it arrives.

Sending is interrupted between steps 3 and 7, so keep that to half an hour in the
evening. Nothing is lost permanently — anyone who requests a login link during
the gap can request it again. Resend also notes that *"email history and plans
can't be moved from one team to another,"* so the sending history stays behind.

#### Route 3 — the claim flow (fallback only)

If access to the original Resend account is ever lost, the client's account can
**claim** the domain: add it, click "Start the claim," add the TXT record Resend
provides, then confirm. Resend verifies ownership and releases the domain from
the previous team. The claim expires after 7 days.

#### Two things Resend does not document

Resend's docs do **not** state whether sending keeps working during a
delete-and-re-add, nor whether DKIM values change on a re-add. If the timing is
tight, confirm with Resend support (https://resend.com/help) before the cutover.

The production Resend key is a **send-only restricted key** — it cannot read or
change account settings (confirmed: the API refuses `GET /domains` with
`restricted_api_key`). Keep the replacement restricted the same way.

### 4b. Upstash — simple, low risk

The rate limiter **fails open by design** (`backend/lib/ratelimit.js`): if the
Upstash URL or token is missing or unreachable, every request is allowed. So if
this account disappears, the site keeps working normally and only the rate
limiting on public endpoints quietly stops.

There is **nothing to migrate** — the only data is throwaway hit counters. The
client creates a free Upstash Redis database, pastes the new
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` into Vercel, and
redeploys. Five minutes.

Worth doing promptly all the same: without it the public endpoints
(`track-lead`, the login request, the sign-up) have no abuse protection.

---

## 5. The environment variables

All of these live in Vercel → Project → Settings → Environment Variables. Every
one must exist in the destination account or the matching feature silently stops.

**Payments — Stripe**
`STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_PORTAL_CONFIG`,
`STRIPE_PROD_MONTHLY`, `STRIPE_PROD_BIMONTHLY`, `STRIPE_PROD_QUARTERLY`,
`STRIPE_PROD_BIANNUAL`, `STRIPE_PROD_ONDEMAND`

**Security and sessions**
`AUTH_SECRET` (signs customer sessions, magic links and estimate links),
`ADMIN_PASSWORD` (the owner dashboard), `CRON_SECRET` (protects the daily job)

**Email — Resend**
`RESEND_API_KEY`, `EMAIL_FROM`, `WELCOME_EMAIL`, `OWNER_ALERT_EMAIL`

**Marketing — Mailchimp**
`MAILCHIMP_API_KEY`, `MAILCHIMP_LIST_ID`, `MAILCHIMP_REFCODE_TAG`

**Rate limiting — Upstash**
`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`

**Storefront — Shopify**
`SHOPIFY_STORE`, `SHOPIFY_ADMIN_TOKEN`, `SHOPIFY_API_VERSION`

**Service area**
`SERVICE_ZIPS` (the ZIP allow-list), `SERVICE_ZIP_CITIES` (the Santa Rosa Valley
rule inside Camarillo's ZIP), `GOOGLE_MAPS_KEY`

**Integrations**
`WORKIZ_API_KEY` (read-only), `ZAPIER_DEAL_HOOK_URL`, `ZAPIER_ESTIMATE_HOOK_URL`

**Referrals and site**
`REFERRAL_DISCOUNT_CENTS`, `REFERRER_CREDIT_CENTS`, `SITE_ORIGIN`,
`SITE_LAUNCH_DATE`, `BACKEND_ORIGIN`

---

## 6. Things to know before changing anything

- **Vercel Hobby allows 12 serverless functions. `backend/api/` holds exactly
  12.** Adding any new file to that folder breaks the deployment. Shared code
  goes in `backend/lib/`, which does not count. Upgrading the Vercel plan
  removes this limit.
- **There is no database. Stripe is the database.** Customer details live in
  Stripe customer metadata. Limits: 500 characters per value, 50 keys per
  customer, and writing an empty string **deletes** the key.
- **The Workiz credential is read-only.** It cannot create or modify jobs.
- Account credit in Stripe applies to **invoices only**, never to direct
  payment intents.
- Estimates are Stripe **draft invoices**. A draft charges nobody and can be
  deleted. It has no PDF and no hosted URL until it is finalised.
- Live theme ID: **188633022564**. Never push straight to it — push to a preview
  theme and get approval first.

---

## 7. Open items at handover

- **`ZAPIER_ESTIMATE_HOOK_URL` is not set in Vercel.** Until it is, approving an
  estimate does not raise a lead in Workiz. The Zap still needs building.
- Promotion-code usage limits are **not enforced** — checkout never attaches the
  promotion code to the subscription. Known, not yet fixed.
- `/pages/terms` contradicts the sign-up form on minimum terms, and needs a copy
  fix from the client.
- "Other Services" page copy is still outstanding.
- Preview theme 188036710500 (reviews + Other Services) is awaiting approval.
- Decision pending: print-to-PDF vs a branded estimate PDF.
