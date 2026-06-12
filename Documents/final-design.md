# Clean Bins 360 — Final Website Design Spec

**Single client-approved reference site:** **Blueland** — https://www.blueland.com/

> ⚠️ **Reference changed (2026-06-09):** The client has **finalized on Blueland** as the one and only design reference. The previous references (Thuma + Arrae) are **dropped** and no longer apply.

**Method:** Blueland analyzed for real colors/fonts (pulled from its CSS/HTML), layout, hero, sections, cards, media placement, and animations. This doc records that analysis, then maps it to the Cleanbins build. **Design = Blueland style. Content = Clean Bins 360's own** (from current-site-content.md + client-discovery-answers.md).

**Captured:** 2026-06-09

---

# PART A — Blueland Reference Analysis (factual)

## A1. Fonts (from CSS)
- **Poppins** (Google Font, weights 400 / 500 / 600) — geometric, friendly **sans-serif**, used site-wide.
- Bold weights for headlines, regular for body. **Title case** headlines, sentence case body.
- One font family throughout (no serif). Clean, modern, approachable.

## A2. Colors (actual hex from CSS)
| Role | Hex | Notes |
|---|---|---|
| **Signature blue** (primary brand) | `#133cd1` | Buttons, links, logo, key accents — the dominant brand color |
| **Fresh green** (eco accent) | `#78d97e` | Eco/benefit highlights, secondary accent |
| Light blue tints (backgrounds) | `#f0f7ff`, `#eff5ff`, `#e1f2ff` | Soft section backgrounds |
| Sky blue | `#a0ddff` | Light accent / illustrations |
| White | `#ffffff` | Main background |
| Playful pastel swatches | `#fff000` (yellow), `#fff88c`, `#ffd9f9` (pink), `#ffb9c9`, `#ffcc7f`, `#fcfdaf` | Product/section accent pops — bright, optimistic |

**Palette character:** bright, clean, optimistic, **eco** — white + signature blue + fresh green, with light-blue tint backgrounds and occasional playful pastel pops. High energy but not cluttered.

> 🔵 Note: this aligns with Clean Bins 360's **existing blue branding** (their current logo is blue). Blueland's blue+green eco palette is a natural fit for a 200°F-water / no-chemicals / eco bin-cleaning brand.

## A3. Hero
- **Carousel/slider hero** (multiple rotating slides) with left/right arrows + pause/play.
- Slide 1: headline **"A Cleaner Kind of Clean"** + CTA **"Shop Blueland →"**.
- Slide 2: **"Stock Up & Save with 1 Year Bundles"** + **"Shop Now →"**.
- Large product imagery; arrow CTAs (→) on buttons.

## A4. Sections (top → bottom)
1. **Header/nav** — full-width, logo, multi-level dropdown menus (chevron), search, account, cart. **Sticky.**
2. **Hero carousel** (above).
3. **Value prop** — "A Higher Standard of Clean" / "100% microplastic-free formulas" + CTA.
4. **Bundle & Save** — "Build Your Bundle" CTA (interactive bundle builder).
5. **Social proof** — "120K Five-Stars & Counting" + CTA.
6. **Shop By Category** — **8 category cards in a carousel** (thumbnail + name + tagline + → arrow).
7. **Benefits** — **4-column** (Powerfully Effective, Plastic-Free Formulas, Clean Ingredients, Better Value), each **icon + text**.
8. **Bestsellers** — product row + "Shop all".
9. **Press carousel** — logos (Fast Company, Oprah Daily, B Corp, TODAY) + pull quotes.
10. **Value prop** — "A Clean the Whole Planet Can Feel" / plastic-free messaging + CTA.
11. **Reviews carousel** — 5 customer testimonials with names, pause + nav controls.
12. **How It Works** — large image (separate **mobile vs desktop** assets) + "HOW IT WORKS" CTA.
13. **Certifications & Awards** — badges + CTA.
14. **Email signup** — "Even our emails are cleaner" + consent text.
15. **Footer** (below).

## A5. Cards
- **Category cards:** thumbnail image (centered crop) + category name + short tagline + right-arrow. Arranged in a **horizontal carousel** with arrow nav.
- **Benefit cards:** icon + bold title + short description, 4 across.
- **Review cards:** quote + customer name + product reference, in a carousel.
- Clean white/light-tint backgrounds, rounded, generous padding.

## A6. Media Placement (images + video)
- **Images:** hero slides, category thumbnails, bestseller products, press logos, How-It-Works graphic. Separate **mobile/desktop** image assets.
- **Video:** the page **does use video** — 2 Shopify-CDN `.mp4` files are embedded (section/background motion). *(Surface scrape missed these; confirmed in source.)*

## A7. Animations & Interactions
- **Carousels/sliders** are the signature interaction: hero, category, press, and reviews all slide (arrow nav + pause/play).
- **Sticky header** that persists on scroll.
- **Multi-level dropdown** nav menus (chevron indicators).
- **Embedded video** motion in sections.
- Subtle hover states on cards/buttons; generally **smooth, light, not heavy** — no aggressive parallax or scroll-jacking. Motion comes from carousels + video, not flashy effects.

## A8. Layout Style
- **Grid-based** (8-col category grid, 4-col benefits), generous whitespace, **full-width sections** with contained content, alternating white / light-blue-tint backgrounds.
- Mobile-first with dedicated mobile assets.
- Rounded corners, soft, airy, bright.

## A9. Footer
- **3 columns:** Shop / About / Help.
- Currency selector, **certification badges** (B Corp, Climate Neutral), copyright, contact email, legal links (Terms, Privacy, Privacy Choices), social icons (Instagram, Facebook, TikTok, LinkedIn, YouTube).

---

# PART B — Applied to Clean Bins 360 (Blueland style + our content)

## B1. Color Tokens (selected, Blueland-derived)
| Token | Hex | Use |
|---|---|---|
| Primary blue | `#133cd1` | Buttons, links, key CTAs, headlines accents |
| Fresh green | `#78d97e` | Eco highlights ("200°F, no chemicals"), success states |
| Background (page) | `#ffffff` | Main background |
| Section tint | `#f0f7ff` / `#e1f2ff` | Alternating section backgrounds |
| Sky accent | `#a0ddff` | Illustrations / soft accents |
| Text | `#1a1a1a`–`#333` charcoal | Body + headings |
| Pastel pop (sparingly) | e.g. `#fff000`, `#ffd9f9` | "Most Popular" / promo tags only |

> Use Cleanbins' actual brand blue from their logo if it differs from `#133cd1` — confirm against the brand kit.

## B2. Typography
- **Poppins** site-wide (400/500/600) — matches Blueland exactly. Bold headlines, regular body, title-case headings, arrow (→) on primary CTAs.

## B3. Buttons
- Primary: solid `#133cd1`, white text, rounded, with **→** arrow (Blueland style). Hover → slightly darker blue.
- Secondary: outline blue on white, or green for eco-related CTAs.

## B4. Page Layout — Section by Section (Blueland patterns → Cleanbins content)
| # | Section | Blueland pattern | Cleanbins content / media |
|---|---|---|---|
| 1 | Sticky header/nav | Sticky, dropdown menus | Logo, services dropdown, phone, **SIGN UP** button |
| 2 | **Hero carousel** | Rotating slides + arrow CTAs | Slide 1: "360° Service, Zero Hassle" + SIGN UP; Slide 2: plan/offer. **Use `hero-loop.mp4`** in a slide (Blueland uses video) |
| 3 | Value prop | "Higher Standard of Clean" | "A Higher Standard of Clean — 200°F water, zero chemicals, 99.9% bacteria killed" |
| 4 | **Plan builder** | "Build Your Bundle" | "Build Your Plan" — pick plan + bin count, live price (Quarterly/Monthly/On Demand) |
| 5 | Social proof | "120K Five-Stars" | "Trusted by 100+ local households" / Google rating |
| 6 | **Services carousel** | 8 category cards | 4 service cards (Bin Cleaning, Pressure Washing, Junk Removal, Dumpster Rentals) — image + name + tagline + → |
| 7 | **Benefits 4-col** | icon + text grid | Eco process · No harsh chemicals · Contactless · Satisfaction guaranteed |
| 8 | How it works | image + CTA | 3 steps (Leave bins → Deep clean & sanitize → Deodorize & inspect); use `process-*.jpg` or process video |
| 9 | Press / reviews | logo + reviews carousels | Local reviews carousel + any press logos |
| 10 | Eco value prop | "Whole Planet Can Feel" | Eco/water-saving message + image |
| 11 | Certifications | badges | Any local certifications / guarantees |
| 12 | Email signup | "Even our emails are cleaner" | Newsletter signup |
| 13 | Footer | 3-col + badges + social | Services / Company / Help + social + legal |

## B5. Cards (selected)
- **Service cards:** Blueland category-card style — image, name, short tagline, → arrow, in a carousel.
- **Plan cards:** white, rounded, price prominent, "Most Popular" tag in a pastel pop, blue CTA with →.
- **Review cards:** quote + name in a carousel with pause/nav.

## B6. Animations (selected)
- **Carousels** for hero, services, reviews (arrow nav + pause/play) — the core Blueland motion.
- **Sticky header.**
- **Video** in hero and/or process section (`hero-loop.mp4`).
- Light hover states on cards/buttons. **No heavy parallax / scroll-jacking** — keep it smooth and bright like Blueland.

## B7. Overall Feel
Bright, clean, optimistic, **eco** — white + Blueland blue `#133cd1` + fresh green `#78d97e`, Poppins type, rounded cards, carousels, airy whitespace. Energetic and trustworthy.

## B8. What We Are NOT Doing
- No warm/cream/earthy palette, no serif fonts (those were the dropped Thuma/Arrae direction).
- No heavy animations/parallax — Blueland keeps motion to carousels + video.
- No invented sections — every section maps to a real Blueland section.
- Exact fonts/colors above are taken from Blueland's real CSS, not approximated.
