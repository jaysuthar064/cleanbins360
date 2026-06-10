# Clean Bins 360 — Client Discovery Answers

**Source:** Client-provided Google Sheet ("Website Rebuild & Signup System Discovery")
**Captured:** 2026-06-09
**Tabs:** (1) Information Request · (2) Pricing and Service Areas · (3) Sign Up Form Fields

> 🔒 **SECURITY NOTE:** This sheet contained login credentials. **All passwords are redacted** from this document. Credentials live in the source sheet / a secure store — do not copy them here.

---

## ⚠️ Confidentiality Flag

The client wants the rebuild kept **"behind the scenes from FastTurtle for now"** (their current website vendor). Be discreet — avoid actions that would alert FastTurtle (e.g., requesting GA4 access through them) until the client says otherwise.

---

## 1. Access & Credentials

| Item | Status | Platform / URL | Username | Password |
|---|---|---|---|---|
| Current Website (FastTurtle platform — **not WordPress**) | Provided | https://sites.cleanbinmarketing.com/login | lindsay@cleanbins360.com | 🔒 REDACTED |
| Stripe (admin) | ✅ Done | dashboard.stripe.com (acct provided) | lindsay@cleanbins360.com | 🔒 REDACTED |
| Hosting control panel | ❌ Not provided yet | — | — | — |
| Domain / DNS (registrar) | ❌ Not provided yet | — | — | — |
| Google Analytics (GA4) | ⚠️ Restricted | Held by FastTurtle; "Taylor" reportedly has access | — | — |

**Key facts:**
- Current site was **built by FastTurtle on their own platform** (client believes). This corrects the earlier "Duda" guess — confirm the underlying tech if it matters.
- GA4 access must be requested from FastTurtle, but client wants to keep the rebuild quiet for now → **don't request it through FastTurtle yet.**
- Still needed from client: **hosting access** and **domain/DNS access** (needed for launch).

---

## 2. Business / System Answers

| Question | Client Answer |
|---|---|
| Active subscribers | **117 active users** in their system (**Workiz**) |
| Customer migration | "Let's discuss" — *open item, needs a conversation* |
| Customer portal | **None currently. Remove from the site.** (confirms requirement) |
| Scheduling process | **Manual**, done by **Lindsay** on the backend. Bin cleaning is scheduled for the **day after the customer's trash day** (e.g., Monday trash day → Tuesday service). Tries for nearest date; capacity or holidays may push to a later week. |
| Website content | Keep **basically the same content**, plus additions suggested by **Nick and Taylor** |
| Images & media | **Nick and Taylor** have access to images; more video footage coming; they'll choose assets |
| Branding assets | Provided via Google Drive (anyone-with-link): https://drive.google.com/drive/folders/1mYzwJUWkJHGKkK8tTKPL4Ww1ALhJKi-u?usp=sharing |
| Legal policies | Only a weak privacy policy exists (made with a free tool for MNTN advertising). **Client explicitly asked for help here** — no Terms & Conditions or Refund Policy yet. |

---

## 3. Pricing and Service Areas (Tab 2)

### Pricing — Exact Tiers

| Plan | Frequency | Commitment | 2 Bins | 3 Bins | 4 Bins |
|---|---|---|---|---|---|
| **Quarterly** | Every 13 weeks | 4 services | $65 | $85 | $105 |
| **Monthly** | Every 4 weeks | 6 services | $45 | $65 | $85 |
| **On Demand** | As needed | None | $130 | $195 | $260 |

> Pattern: each additional bin beyond 2 adds **+$20** (Quarterly/Monthly). On Demand = **$65 per bin** (2-bin minimum → $130).
> ⚠️ Note: anchor-billing requirement says subsequent charges hit the **1st of the service month** — the "every 13 weeks / every 4 weeks" here describes service cadence, not the new billing anchor.

### Service Areas — Cities & ZIP Codes

| City | ZIP Codes |
|---|---|
| Westlake Village | 91361, 91362 |
| Thousand Oaks | 91362, 91360 |
| Oak Park | 91377 |
| Agoura Hills | 91301 |
| Newbury Park | 91320 |

**Full ZIP list for service-area validation:** `91301, 91320, 91360, 91361, 91362, 91377`
*(Junk Removal & Dumpster Rentals also cover Calabasas + Malibu per the website, but those aren't in this bin-cleaning ZIP list.)*

---

## 4. Sign Up Form Fields (Tab 3)

The exact fields the client wants in the new Stripe Elements signup flow:

### Customer Info
- First Name
- Last Name
- Email
- Cell Phone Number *(to receive text alerts)*
- **Service Address** *(where cleaning happens — wants a backend mechanism to confirm it's within the service area if possible)*
- **Gate Code** — open field for customers with a gate code

### Payment Info
- Card number
- **Billing address** (if different from service address)
- **Apple Pay, Google Pay, etc.** — all payment methods currently on the existing Stripe checkout link
- **Force-save cards** for subscriptions — and ideally for **On Demand** too, so a card is on file for repeat On-Demand signups
- **Promo / Coupon Code** — likely in the "cart" section; client confirms they want promo codes *(ties into the referral-code requirement)*

### Additional Info (dropdowns)
| Field | Options |
|---|---|
| **Trash Pick Up Day** | Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday |
| **Time of Day Bins Typically All Emptied By** | Before 8am, 8am–11am, 11am–2pm, 2pm–5pm, After 5pm |
| **How Did You Hear About Us?** | Google, Facebook, Instagram, Friend or Family, Saw Truck, TV Commercial, Sponsorship |
| **Zip Code** | 91301, 91320, 91360, 91361, 91362, 91377 |
| **Other special instructions / property info** | Open field (Optional) |

> **Note from client:** If we can confirm the service address is within the service area programmatically, the **Zip Code dropdown becomes unnecessary** — it currently exists only to weed out out-of-area signups.

---

## 5. Action Items / Open Questions Surfaced

- [ ] **Get hosting + domain/DNS access** (still outstanding; needed for launch)
- [ ] **Discuss customer migration** of the 117 Workiz subscribers → new system ("Let's discuss")
- [ ] **GA4 access** — plan how to obtain without alerting FastTurtle prematurely
- [ ] **Legal docs** — client needs help creating a proper Privacy Policy, Terms & Conditions, Refund Policy (compliance requirement)
- [ ] **Review branding assets** in the shared Google Drive folder
- [ ] **Confirm promo/coupon + referral-code** behavior together (related features)
- [ ] **Decide service-area validation** approach (if built, drops the ZIP dropdown)
- [ ] Loop in **Nick & Taylor** for content + image/video assets
