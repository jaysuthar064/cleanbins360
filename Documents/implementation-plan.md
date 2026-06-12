# Clean Bins 360 — Page-by-Page Implementation Plan

**Purpose:** The master build plan. Combines the three inputs into a trackable, page-by-page spec.

**Inputs (read alongside this doc):**
- Requirements → [client-requirements.md](client-requirements.md)
- Content (verbatim, current site) → [current-site-content.md](current-site-content.md)
- Client answers (pricing, ZIPs, signup fields) → [client-discovery-answers.md](client-discovery-answers.md)
- Design system (from **Blueland** — single reference) → [final-design.md](final-design.md)

**Rule for this build:**
> **Design = Blueland style** (single reference, per final-design.md — replaced the earlier Thuma/Arrae direction). **Content = Clean Bins 360's own** current content. Page structure **matches the current site** (cleanbins360.com) + one new page (About Us).

**Last updated:** 2026-06-09

---

## 0. Tech Architecture (the foundation)

> **ARCHITECTURE NOTE — NOT headless / NOT React.** The entire site is a **standard Shopify Liquid theme**. The whole frontend (all pages + the signup flow) is built in **Liquid + HTML + CSS + vanilla JavaScript**. Stripe Elements is embedded directly into a **Liquid page template** using **Stripe.js** (Elements is a plain JS library — it does NOT require React/headless). The only server-side piece is a **thin backend** (serverless functions or a small Node service) that exists ONLY to run Stripe **secret-key** operations (create customer/subscription with `billing_cycle_anchor`, handle webhooks, write to Shopify/Stripe) — because Liquid is sandboxed and can't hold the Stripe secret key. **Data lives in Shopify (Customers + Metafields) and Stripe — no separate database.** There is **no React storefront, no Remix, no headless setup.**

| Layer | Choice | Notes |
|---|---|---|
| Platform | **Shopify** | All pages + theme |
| Frontend (everything) | **Shopify Liquid theme** + HTML/CSS/**vanilla JS** | Standard theme — NOT headless, NOT React |
| Design | Liquid sections/snippets + CSS | Implements final-design.md tokens |
| Signup UI | **Stripe Elements via Stripe.js, embedded in a Liquid page template** | Client requires literal Stripe Elements UI → built into the theme with JS, bypasses native Shopify checkout |
| Thin backend | Serverless / small Node endpoints | ONLY for Stripe secret-key ops + webhooks (can't live in Liquid). No React. |
| Subscriptions/billing | **Stripe** | Anchor billing → 1st of service month |
| Customer data | **Shopify Customers + Metafields** | Customer records + custom fields (trash day, gate code, how-heard, etc.). **No separate Postgres** — Shopify is the database. |
| Payment/subscription data | **Stripe** | Subscriptions, saved cards, anchor dates, referral attribution (metadata) |
| Abandoned cart | **Shopify customer tagged `incomplete-signup`** | Partial signups stored as tagged Shopify customers; email job follows up. No separate DB. |
| Referrals | Stripe metadata + Stripe coupons | Logic in the thin backend; UI in Liquid/JS |
| Future (Phase 2 only) | DB revisited *if* replacing Workiz scheduling/routing | Not Phase 1; tool TBD |
| Analytics | **GA4** on all pages | Obtain access without alerting FastTurtle |
| Compliance | Cookie opt-in + privacy/terms/refund | Client needs help authoring |

**Design tokens (from final-design.md — Blueland):** bg `#ffffff` · section tint `#f0f7ff`/`#e1f2ff` · **primary blue `#133cd1`** · **fresh green `#78d97e`** · sky accent `#a0ddff` · text charcoal `#1a1a1a`–`#333` · pastel pops (e.g. `#fff000`, `#ffd9f9`) used sparingly for tags. Font = **Poppins** (400/500/600) site-wide, bold title-case headings, **→** arrow on primary CTAs. Confirm brand blue against client kit.

---

## 1. Sitemap (matches current site + About Us)

| # | Page | Slug | Status |
|---|---|---|---|
| 1 | Home | `/` | ☐ |
| 2 | Residential Trash Bin Cleaning | `/residential-trash-bin-cleaning` | ☐ |
| 3 | **Sign Up (Stripe Elements flow)** | `/signup` *(new dedicated flow)* | ☐ |
| 4 | Pressure Washing | `/pressure-washing` | ☐ |
| 5 | Junk Removal | `/junk-removal` | ☐ |
| 6 | Dumpster Rentals | `/dumpster-rentals` | ☐ |
| 7 | **About Us** *(new)* | `/about-us` | ☐ |
| 8 | FAQ | `/faq` | ☐ |
| 9 | Contact Us | `/contact-us` | ☐ |
| 10 | Privacy Policy | `/privacy-policy` | ☐ |
| 11 | Terms & Conditions *(new)* | `/terms` | ☐ |
| 12 | Refund Policy *(new)* | `/refund-policy` | ☐ |

> **Removed from current site:** Customer Portal link (Route Pro) — per client.

---

## 2. Global Elements

### 2.1 Header / Nav  ☐
- Logo (left), nav (center/right), phone **818-925-BINS**, primary **SIGN UP** button (blue `#133cd1`, with → arrow).
- Nav items: Residential Trash Bin Cleaning, Pressure Washing, Junk Removal, Dumpster Rentals, FAQ, Contact Us, **Sign Up**.
- Sticky header (Blueland-style), Poppins font, title-case nav labels, multi-level dropdown menus.
- **No Customer Portal link.**

### 2.2 Announcement Bar  ☐
- Rotating promo bar (Blueland style): eco/ships message, current offer. Blue/white.

### 2.3 Footer  ☐
- Multi-column: **Services / Company / Help** + newsletter signup + social (Facebook, Instagram, LinkedIn).
- Legal links: Privacy, Terms, Refund, Cookies, Accessibility.
- Cookie opt-in banner (compliance requirement).
- GA4 loaded site-wide.

### 2.4 Design System component build  ☐
- Tokens, type scale (Poppins), buttons (primary blue / secondary / green), **carousels** (hero, services, reviews), cards (plan card, service card, review card), section wrappers — per final-design.md B1–B8.

---

## 3. PAGE PLANS

> Each page = **sections (design from final-design.md)** + **content (from current-site-content.md)** + **requirements that apply**.

---

### PAGE 1 — Home (`/`)  ☐

**Sections (final-design.md B4 order):**
1. Announcement bar.
2. **Hero carousel** — rotating slides w/ arrow nav + pause/play; slide with **`hero-loop.mp4`** video; headline **"360° Service, Zero Hassle"** (Poppins bold); subtext (high-pressure 200°F water, eco); CTA **"SIGN UP →"** + secondary "Request a Free Quote". *(Blueland hero carousel)*
3. **Value prop** — "A Higher Standard of Clean — 200°F water, zero chemicals, 99.9% bacteria killed". *(Blueland value prop)*
4. **Services carousel** — 4 service cards (image + name + tagline + →) → Bin Cleaning, Pressure Washing, Junk Removal, Dumpster Rentals. *(Blueland category carousel)*
5. **How it works** — 3 steps (Leave bins at curb → Deep clean & sanitize → Deodorize & inspect) + process image/video. *(Blueland How It Works)*
6. **Pricing preview** — 3 plan cards (Quarterly *Most Popular*, Monthly, On Demand) → link to Signup. *(see Page 2/3 for exact prices)*
7. **Benefits 4-column** — icon + text: eco process, no chemicals, contactless, satisfaction guaranteed. *(Blueland benefits grid)*
8. **Reviews carousel** — local testimonials w/ names + pause/nav; press logos if any. *(Blueland reviews + press carousels)*
9. **Eco value prop** — full-width image + "a clean your whole street can feel" + CTA. *(Blueland planet value prop)*
10. **Final CTA band** — blue `#133cd1`, "SIGN UP →".
11. Footer.

**Content source:** current-site-content.md §1 (Home) + §2 benefits.
**Requirements applied:** GA4, SEO meta, cookie banner, sign-up CTA routes to Stripe Elements flow.

---

### PAGE 2 — Residential Trash Bin Cleaning (`/residential-trash-bin-cleaning`)  ☐

**Sections:**
1. Hero — headline + service-area line (Westlake Village, Agoura Hills, Oak Park, Thousand Oaks, Newbury Park) + CTA.
2. Intro — "eco-friendly, curbside cleaning… sanitized, deodorized, looking like new."
3. **Pricing cards (exact tiers from discovery):**
   | Plan | 2 / 3 / 4 bins | Commitment |
   |---|---|---|
   | **Quarterly** *(Most Popular)* | $65 / $85 / $105 | 4 services (every 13 wks) |
   | Monthly | $45 / $65 / $85 | 6 services (every 4 wks) |
   | On Demand | $130 / $195 / $260 | none |
   Each → **SIGN UP** (carries plan selection into the flow).
4. "Why clean your trash bins?" — benefits list (odor, 99.9% bacteria, pests, eco 200°F, curbside).
5. **Cleaning process** — 3 steps + optional video.
6. Why choose us — locally owned, no chemicals, contactless, 100% satisfaction.
7. Service areas.
8. Final CTA + footer.

**Content source:** current-site-content.md §2 + client-discovery-answers.md §3 (pricing).
**Requirements applied:** plan switching feeds Signup flow; SEO; GA4.

---

### PAGE 3 — Sign Up / Stripe Elements Flow (`/signup`)  ☐  ⭐ CORE BUILD

> Built as a **Liquid page template + vanilla JS** (Stripe Elements via Stripe.js), with a thin backend endpoint for the Stripe secret-key calls. NOT React/headless. Multi-step, single-page feel (Curology/Typeform style from references; design tokens from final-design.md).

**Step 1 — Plan & Bins**  ☐
- Select plan (Quarterly / Monthly / On Demand) — **switchable mid-flow** (req).
- Select bin count (price updates live: +$20/bin; On Demand $65/bin).

**Step 2 — Service Details**  ☐
- First name, Last name, Email, Cell phone (text alerts).
- **Service address** + **service-area validation** against ZIPs `91301, 91320, 91360, 91361, 91362, 91377` (if valid → drop ZIP dropdown; if invalid → friendly block message).
- **Trash Pick Up Day** (dropdown: Mon–Sun).
- **Time bins typically emptied by** (Before 8am / 8–11 / 11–2 / 2–5 / After 5pm).
- **How did you hear about us** (Google, Facebook, Instagram, Friend/Family, Saw Truck, TV Commercial, Sponsorship).
- **Gate code** (open field).
- **Other special instructions** (optional).

**Step 3 — Payment (Stripe Elements)**  ☐
- **Stripe Elements** card form + **Apple Pay / Google Pay**.
- **Billing address** (toggle: same as service address).
- **Promo / referral code** field (Stripe coupons + referral attribution).
- **Force-save card** (subscriptions; also On Demand for card-on-file).

**Step 4 — Billing Explanation & Confirm**  ☐
- Plain-language billing summary + **anchor-date logic**: charged today for first service; subsequent charges on the **1st of the service month**.
  - Show worked example (e.g., sign up May 27 → first charge today, next service Aug 28 → billed Aug 1).
- Create Stripe customer + subscription with `billing_cycle_anchor`; store custom fields in **Shopify customer metafields** + Stripe metadata.

**Cross-cutting:**  ☐
- **Abandoned cart:** save progress each step; trigger follow-up emails on drop-off.
- **Referral:** generate/accept referral codes; store `referred_by` in Stripe metadata.
- Progress indicator; mobile-first; design tokens.

**Content/data source:** client-discovery-answers.md §4 (fields) + §3 (pricing/ZIPs); client-requirements.md §1–§6, §12.

---

### PAGE 4 — Pressure Washing (`/pressure-washing`)  ☐
**Sections:** Hero ("Pressure Washing: Sidewalks • Walkways • Driveways • Hardscapes") → intro → benefits (remove stains, prevent slips, protect surfaces, curb appeal) → 3-step process → why choose us → service areas → **Request a Free Quote** CTA → footer.
**Content source:** current-site-content.md §3. *(No pricing — quote-based.)*

---

### PAGE 5 — Junk Removal (`/junk-removal`)  ☐
**Sections:** Hero ("Fast, Affordable, Hassle-Free Cleanouts") → intro → items-removed grid → 3-step process → differentiators → **wider service area (adds Calabasas + Malibu)** → Free Quote CTA → footer.
**Content source:** current-site-content.md §4.

---

### PAGE 6 — Dumpster Rentals (`/dumpster-rentals`)  ☐
**Sections:** Hero ("Dumpsters Delivered to Your Driveway") → intro → allowed items / prohibited items (two columns) → 4-step rental process → benefits → service area (incl. Calabasas + Malibu) → Free Quote CTA → footer.
**Content source:** current-site-content.md §5.

---

### PAGE 7 — About Us (`/about-us`)  ☐  ⭐ NEW PAGE
**Sections:** Hero (brand story) → who we are / local & owner-operated → mission (eco, hot-water, no chemicals) → optional team/Lindsay → service-area → CTA.
**Content source:** NEW — draft needed (flag: get copy from client / Nick & Taylor). Use brand assets from client Drive folder.
**Requirements applied:** About Us page (req §7).

---

### PAGE 8 — FAQ (`/faq`)  ☐
**Sections:** Heading → accordion FAQ grouped by service (Bin Cleaning, Pressure Washing, Junk Removal, Dumpster Rentals) → "Still have questions?" CTA → footer. *(Accordion style.)*
**Content source:** current-site-content.md §6 (all Q&As verbatim).

---

### PAGE 9 — Contact Us (`/contact-us`)  ☐
**Sections:** Heading ("Take the First Step – Free Quote Awaits") → contact info (818-925-BINS, hello@cleanbins360.com) → **Basic contact form** (Name, Email, Phone, Message) → **Detailed quote form** (Name, Phone, Email, Zip, Area of Interest checkboxes, Details) → service areas → social → footer.
**Content source:** current-site-content.md §7.
**Requirements applied:** forms feed app DB; GA4 events on submit.

---

### PAGE 10–12 — Legal (`/privacy-policy`, `/terms`, `/refund-policy`)  ☐  ⭐ NEEDS AUTHORING
- Rewrite **Privacy Policy** for Stripe (not Workiz), GA4, cookie opt-in, abandoned-cart tracking.
- Author **Terms & Conditions** + **Refund Policy** (don't exist yet — client asked for help).
- Cookie consent banner wired site-wide.
**Content source:** current-site-content.md §8 (existing privacy as base) + new drafting.
**Requirements applied:** req §9 (legal compliance).

---

## 4. Build Phases (tracking)

| Phase | Scope | Status |
|---|---|---|
| **P0 — Setup** | Shopify store + Liquid theme repo, thin Stripe backend (serverless/Node — NOT React/Remix), Stripe test keys, GA4 (data in Shopify + Stripe, no separate DB) | ☐ |
| **P1 — Design system** | Liquid theme tokens, type, buttons, cards, header, footer, announcement bar | ☐ |
| **P2 — Content pages** | Home, Bin Cleaning, Pressure Washing, Junk Removal, Dumpster Rentals, About, FAQ, Contact | ☐ |
| **P3 — Signup flow (core)** | Stripe Elements multi-step, service-area check, custom fields, Apple/Google Pay, anchor billing | ☐ |
| **P4 — Subscriptions logic** | Stripe subscriptions + `billing_cycle_anchor`, force-save card, On-Demand card-on-file | ☐ |
| **P5 — Abandoned cart + referrals** | Progress save, follow-up emails, referral codes + coupons + metadata | ☐ |
| **P6 — Legal + compliance** | Privacy/Terms/Refund, cookie opt-in, GA4 on all pages | ☐ |
| **P7 — SEO + QA** | Meta, sitemap, structured data, full test (signups, billing, emails), mobile QA | ☐ |
| **P8 — Migration discussion** | Decide on 117 Workiz subscribers migration | ☐ |
| **P9 — Launch** | Domain/DNS, hosting, go-live, post-launch checks | ☐ |

---

## 5. Open Items Blocking Build (from discovery)

- [ ] Hosting + domain/DNS access (needed for launch)
- [ ] GA4 access (without alerting FastTurtle)
- [ ] About Us + new content copy (Nick & Taylor)
- [ ] Images/video assets (Nick & Taylor; brand assets Drive folder)
- [ ] Legal docs authoring sign-off
- [ ] Customer migration decision (117 Workiz subscribers)

---

## 6. Requirements Coverage Map (every requirement → where it's built)

| Requirement | Built in |
|---|---|
| Stripe Elements signup | Page 3 (Step 3) |
| Service vs billing address | Page 3 (Step 2 + 3) |
| Service-area validation | Page 3 (Step 2) |
| Custom fields (trash day, time, how-heard, gate code) | Page 3 (Step 2) |
| Change plan mid-signup | Page 3 (Step 1) |
| Apple/Google Pay | Page 3 (Step 3) |
| Force-save payment | Page 3 (Step 3) / P4 |
| Abandoned cart | P5 |
| Clear billing + anchor dates | Page 3 (Step 4) / P4 |
| Maintain existing pages | Pages 1,2,4,5,6,8,9 |
| About Us | Page 7 |
| GA4 all pages | Global + P6 |
| Privacy + cookie opt-in | Pages 10–12 + Global |
| SEO | P7 |
| No customer portal | Removed (Global nav) |
| Referral tracking | P5 |
| Customer data in Shopify + Stripe (no separate DB) | P0 (architecture) |
