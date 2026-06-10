# Clean Bins 360 — Media Inventory (Images & Video)

**Purpose:** Track every image/video asset — what we have in the workspace, where it's used per page, and what's still needed.

**Workspace location:** `Cinebins/assets/` → `images/`, `video/`, `logos/`
**Captured:** 2026-06-09

> Source of downloaded media = the **current cleanbins360.com site** (client's own assets). Official brand kit (vector logos, fonts, QR) lives in the client's Google Drive folder and still needs manual download. New photos/video are coming from Nick & Taylor.

---

## 1. ✅ In Workspace Now (downloaded from current site)

### Video — `assets/video/`
| File | Size | Use |
|---|---|---|
| `hero-loop.mp4` | 9.1 MB | **Home hero background video** (final-design hero wants video) |
| `hero-loop-poster.jpg` | 184 KB | Poster/fallback frame for the hero video |

### Logos — `assets/logos/`
| File | Size | Use |
|---|---|---|
| `360-blue-transparent.png` | 34 KB | Header logo (transparent) |
| `360-drop-dark-blue.png` | 16 KB | Icon / favicon variant |
| `360-new-scaled.png` | 12 KB | Alt logo |

### Images — `assets/images/`
| File | Size | Use (per implementation-plan.md) |
|---|---|---|
| `process-clean.jpg` | 17 KB | "How it works" step 1 (Deep clean & sanitize) |
| `process-deodorize.jpg` | 33 KB | "How it works" step 2 (Deodorize) |
| `process-done.jpg` | 26 KB | "How it works" step 3 (Inspect & return) |
| `before-after.jpg` | 35 KB | Bin cleaning — before/after visual |
| `truck-hempstead.png` | 5.5 MB | Why-choose-us / About — branded truck |
| `westlake-village-aerial.jpg` | 184 KB | Service-area section |
| `dumpster-2.png` | 1.6 MB | Dumpster Rentals page |
| `dumpster-3.png` | 1.5 MB | Dumpster Rentals page |
| `package1.jpg` | 39 KB | Plan/package visual |
| `bins-130868467.jpg` | 616 KB | Bin cleaning imagery / service tile |
| `bins-164892874.jpg` | 508 KB | Bin cleaning imagery / service tile |
| `bins-178141223.jpg` | 333 KB | Bin cleaning imagery / service tile |
| `bins-195603033.jpg` | 197 KB | Bin cleaning imagery / service tile |
| `bins-95590451.jpg` | 690 KB | Bin cleaning imagery / service tile |

---

## 2. 📥 Still To Download — Client Brand Kit (Google Drive)

From client's shared folder (https://drive.google.com/drive/folders/1mYzwJUWkJHGKkK8tTKPL4Ww1ALhJKi-u). These are the **official** assets (better than the scraped PNGs) — download manually and drop into `assets/logos/` and `assets/fonts/`:

| Item | Type | Target folder |
|---|---|---|
| Fonts | Brand font files | `assets/fonts/` |
| Icon Logo | Logo (icon only) | `assets/logos/` |
| Logotype and Icon | Full logo | `assets/logos/` |
| Logotype No Icon | Wordmark | `assets/logos/` |
| QR Code | Image | `assets/images/` |

> ⚠️ Compare brand fonts here vs. final-design.md's Yrsa/Figtree — if the client has official brand fonts, those may override the reference-site fonts. **Confirm with client.**

---

## 3. ❌ Missing — Needs New Assets (from Nick & Taylor / new shoot)

| Page / Section | Asset needed | Status |
|---|---|---|
| Pressure Washing | Before/after pressure-washing photos | ❌ none brand-specific found |
| Junk Removal | Junk removal / cleanout photos | ❌ none found |
| About Us | Brand story / team / owner (Lindsay) photos | ❌ new page |
| Home — media strip | Press logos / review screenshots | ❌ confirm if any |
| General | New video footage ("coming soon" per client) | ⏳ pending |
| Pricing/plan cards | Optional plan icons/illustrations | ❌ optional |

---

## 4. Page → Media Map (quick reference)

| Page | Primary media |
|---|---|
| Home | `hero-loop.mp4` (hero), process-* (how it works), truck-hempstead, before-after, bins-* (service tiles) |
| Residential Bin Cleaning | bins-*, before-after, process-* |
| Pressure Washing | ❌ needs new photos |
| Junk Removal | ❌ needs new photos |
| Dumpster Rentals | dumpster-2, dumpster-3 |
| About Us | truck-hempstead + ❌ new brand/team photos |
| Service-area section | westlake-village-aerial |
| Header/Footer | logos |

---

## 5. Notes
- All current-site images are **low-to-medium resolution** (Duda/FastTurtle CDN exports). For a premium Thuma/Arrae-style design, **higher-res replacements are recommended** where possible (especially hero, service tiles, About).
- `truck-hempstead.png` (5.5 MB) and dumpster PNGs are large — **compress/convert to WebP** before using in the Shopify theme for performance.
- Keep originals in `assets/` ; optimized web versions can go in a future `assets/optimized/`.
