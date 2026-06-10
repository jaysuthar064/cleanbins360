# Clean Bins 360 — Final Website Design Spec

**Based on two client-approved reference sites:**
1. Thuma — https://www.thuma.co/
2. Arrae — https://www.arrae.com/

**Method:** Both sites were analyzed for real colors (pulled from their CSS), fonts, layout, hero, sections, cards, and image/video placement. This doc records that analysis, then defines the **final Cleanbins design by selecting the best parts of both** — nothing invented, only what these two sites actually do.

**Captured:** 2026-06-09

---

# PART A — Reference Analysis (factual)

## A1. Thuma (thuma.co)

**Fonts (from CSS):** `Saira` (sans-serif — weights 400/500/600) + `Yrsa` (serif — weights 400/500). Serif used for elegant headings, sans for UI/body.

**Colors (actual hex from CSS):**
| Role | Hex |
|---|---|
| Background | `#ffffff` |
| Primary text | `#282829` (near-black charcoal) |
| Secondary text | `#4d4d4f`, `#999998` |
| Warm sand / tan | `#ddcba4`, `#c2a57f`, `#cfc4b1`, `#ccc3b8` |
| Wood browns | `#684934`, `#473729`, `#756759` |
| Soft off-white | `#e8eae7` |

**Hero:** Full-width **background image** with centered overlaid text ("LIMITED EDITION" label, headline) + **uppercase CTA button** ("SHOP THE COLLABORATION"). A second stacked hero below ("Lasting leisure" + "SHOP SOFAS & SECTIONALS"). Text overlaid on imagery.

**Sections (top → bottom):**
1. Announcement bar (rotating promos, ships-free).
2. Category exploration grid — **9 image tiles**, each = image + name + link.
3. Versatility section — text + CTA over a **full-width video background**.
4. Feature blocks — 3 stacked sections, each a **large background image** + minimal text + CTA.
5. Flagship location — text + 2 CTAs.
6. "Learn More" grid — **4 content cards** (image + text).
7. Trust badges — **4 icon benefits** (Free Shipping, Lifetime Warranty, Mindful Design, Concierge).

**Cards:** Image on top, bold name below, whole card clickable, white background, 3–6 column grid.

**Layout:** Minimalist luxury. Full-width photographic backgrounds, contained centered text overlays, very generous whitespace, high contrast.

**Media placement:** Big hero image; one full-width video mid-page; large background images for feature blocks; product/category thumbnails in grids.

---

## A2. Arrae (arrae.com)

**Fonts (from CSS):** `Figtree` (primary sans) + `Brandon Grotesque` (sans). All sans-serif. Italics used for emphasis in taglines.

**Colors (actual hex from CSS):**
| Role | Hex |
|---|---|
| Page background | `#f7f5f0` (warm cream) |
| Card / section bg | `#f3efe8`, `#f8f8f8`, `#f9f8f4` |
| Primary text | `#3a3a3a` (charcoal), `#383635` |
| Black | `#000000` |
| Beige border/neutral | `#e5e1d8`, `#e0e0e0` |
| Muted gray | `#acacac`, `#666666` |
| Accent (minor) | `#467c99` (muted blue) |

**Hero:** Top promo banner ("JUST DROPPED | Bloat Gummies" + "SHOP NOW"). Main hero uses **product imagery side-by-side** with a tagline (italic emphasis) + free-gift promo line.

**Sections (top → bottom):**
1. Nav + currency selector.
2. **Media-logo carousel** (Vogue, Forbes, WWD, Cosmopolitan) — social proof.
3. Featured products — **carousel of product cards** ("Targeted Supplements for Unsexy Problems").
4. **Bundle builder** — "Build Your Dream Routine" + "SAVE UP TO 30%" + lifestyle image.
5. Category grid — **4 image tiles** (Best-Sellers, Fitness, Gut Health, Sleep & Mood).
6. **Subscription section** — "Wellness on Repeat" + **icon benefits** (discount, free shipping, cashback, rewards, cancel anytime).
7. Content hub — **4 blog cards** (image + title).

**Cards:** Product image, benefit text, variant "flavor dots," "SHOP NOW" CTA, on cream backgrounds.

**Layout:** Grid-based, warm/cream, minimalist, generous spacing, full-width hero, multi-column carousels, mobile-responsive.

**Media placement:** Product photos in hero; lifestyle image in bundle section; image tiles in category grid; images in blog cards. Image-led (less video than Thuma).

---

# PART B — Final Cleanbins Design (best of both)

## B1. Color Palette (selected)
Combine **Arrae's warm cream base** with **Thuma's charcoal + earthy sand/wood** tones. Warm, clean, premium, eco — fits a hot-water/eco bin-cleaning brand.

| Token | Hex | Use | From |
|---|---|---|---|
| Background (page) | `#f7f5f0` | Main page background | Arrae |
| Surface / cards | `#ffffff` | Cards, plan tiles | Thuma |
| Section alt bg | `#f3efe8` | Alternating sections | Arrae |
| Primary text | `#282829` | Headlines, body | Thuma |
| Secondary text | `#4d4d4f` | Subtext, captions | Thuma |
| Accent — sand/tan | `#c2a57f` | Buttons, highlights, dividers | Thuma |
| Accent — deep brown | `#684934` | Hover states, footer | Thuma |
| Border / neutral | `#e5e1d8` | Card borders, lines | Arrae |

> Keep it to this neutral, earthy set. No bright/synthetic colors — both references deliberately avoid them.

## B2. Typography (selected)
Take **Thuma's serif+sans pairing** (more premium than Arrae's all-sans):
- **Headlines / hero / section titles → `Yrsa` (serif)** — elegant, warm.
- **Body, UI, buttons, nav → `Figtree` (sans)** — clean, highly readable (Arrae's body font).
- **Labels / small CTAs → UPPERCASE** with letter-spacing (Thuma style, e.g. "SHOP THE COLLABORATION" → "SIGN UP NOW").
- Italics allowed for emphasis in taglines (Arrae).

## B3. Buttons
- Primary: solid `#282829` background, white text, **UPPERCASE**, generous padding (Thuma). Hover → `#684934`.
- Secondary: outline/ghost on cream, charcoal text.
- Sand `#c2a57f` reserved for a highlighted/"Most Popular" accent.

## B4. Page Layout — Section by Section
Selecting the strongest section from each reference for each part of the page:

| # | Section | Design (source) | Media placement |
|---|---|---|---|
| 1 | **Announcement bar** | Rotating promo, ships/eco message (Thuma) | none |
| 2 | **Hero** | Full-width **background image OR video** of the truck cleaning bins, centered overlaid headline (Yrsa serif) + subtext + UPPERCASE CTA "SIGN UP NOW" (Thuma hero) | **Hero = full-width image or video, text overlaid** |
| 3 | **Media / trust strip** | Rotating **logo/review carousel** — local press, Google rating, "as seen in" (Arrae) | small logos row |
| 4 | **Services grid** | **Image tiles** for the 4 services (Bin Cleaning, Pressure Washing, Junk Removal, Dumpster Rentals) — image + name + link (Thuma 9-tile grid, scaled to 4) | image per tile |
| 5 | **How it works** | 3-step row with icons/short text (Thuma trust-badge style) + optional **full-width video** of the cleaning process (Thuma versatility video) | **mid-page video (process)** |
| 6 | **Pricing / plan cards** | **Plan cards in a row** (Quarterly / Monthly / On Demand) with price tiers, "Most Popular" highlighted in sand `#c2a57f`, UPPERCASE CTA (Arrae product cards + Thuma cards) | small plan image/icon optional |
| 7 | **Bin-count / plan builder** | "Build your plan" interactive selector w/ savings messaging (Arrae "Build Your Dream Routine" + SAVE UP TO 30%) | lifestyle image beside |
| 8 | **Subscription benefits** | Icon-benefit row — eco process, no chemicals, cancel anytime, satisfaction guarantee (Arrae "Wellness on Repeat" icons) | icons only |
| 9 | **Why choose us / about** | Large **background image** + minimal text + CTA (Thuma feature block) | full-width image |
| 10 | **Content / tips hub** | **4 blog/FAQ cards** (image + title) — bin care tips, why clean bins (Arrae content hub) | image per card |
| 11 | **Final CTA band** | Full-width sand/charcoal band, serif headline + "SIGN UP NOW" | none |
| 12 | **Footer** | Multi-column: Services, Company, Help, newsletter signup + social icons, legal links (both — near-identical structure) | none |

## B5. Cards (selected)
- **Plan cards:** white `#ffffff` surface, charcoal text, price prominent, "Most Popular" badge in sand, UPPERCASE CTA. (Arrae product-card clarity + Thuma minimal styling.)
- **Service/content cards:** image on top, serif title below, whole card clickable (Thuma).

## B6. Overall Feel (selected)
Minimalist, warm, premium, lots of whitespace, full-width imagery with contained text — **Thuma's restraint + Arrae's warm cream approachability.** Image-led, with **one or two videos** (hero + process) per Thuma.

---

## B7. What We Are NOT Doing
- No bright/synthetic colors, no busy layouts, no gradients/glassmorphism — neither reference uses them.
- No invented sections — every section above maps to a real section on Thuma and/or Arrae.
- Exact fonts/colors above are taken from the two sites' real CSS, not approximated.
