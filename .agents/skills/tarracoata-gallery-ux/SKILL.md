---
name: tarracoata-gallery-ux
description: Quiet Luxury Architectural Gallery design system, interactive Wall-Scale Preview, Baymard 2026 e-commerce CRO, Israeli P0 compliance, and 10/10 SEO/AEO/GEO architecture for Yahalom LaBait (yahalom-la-bait.com).
---

# TarraCoata Gallery UX & SEO/AEO/GEO Skill — Yahalom LaBait

Use this skill whenever designing, refactoring, or auditing any page, component, schema, or copy in `yahalomlabait`.

## 1. Visual Design System (Quiet Luxury / Architectural Gallery)

### Color Tokens (Tailwind CSS v4 `@theme` — OKLCH + Display P3)
Keep Light Mode as default for maximum Processing Fluency and accurate artwork color fidelity; calibrate Dark Mode without pure `#000000` (prevents halation).

```css
@theme {
  /* Surfaces */
  --color-gallery-canvas: oklch(0.985 0.004 80);      /* Warm gallery plaster */
  --color-gallery-surface: oklch(0.962 0.006 78);     /* Subtle recessed card/panel */
  --color-gallery-elevated: oklch(0.996 0.002 80);    /* Drawer / modal surface */
  --color-obsidian: oklch(0.16 0.01 60);              /* Calibrated dark editorial surface */
  --color-obsidian-soft: oklch(0.22 0.01 60);         /* Dark mode elevated */

  /* Typography */
  --color-ink-primary: oklch(0.18 0.01 60);           /* Lc >= 90 on canvas */
  --color-ink-secondary: oklch(0.42 0.012 65);        /* Lc >= 75 on canvas */
  --color-ink-muted: oklch(0.49 0.01 65);             /* Captions / metadata (AA >= 4.5:1) */

  /* Brand Accents — Brushed Champagne / Bronze */
  --color-bronze: oklch(0.50 0.095 55);               /* Primary accent (AA compliant) */
  --color-bronze-hover: oklch(0.42 0.095 55);         /* Hover / active */
  --color-bronze-tint: oklch(0.94 0.025 65);          /* Soft highlight wash */

  /* Hairlines & Status */
  --color-hairline: oklch(0.88 0.008 75);
  --color-success: oklch(0.46 0.12 150);
  --color-error: oklch(0.49 0.17 25);

  /* Fonts */
  --font-display: "Frank Ruhl Libre", "David Libre", Georgia, serif;
  --font-sans: "Heebo", "Assistant", system-ui, sans-serif;

  /* Motion Curves */
  --ease-out-quart: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-tactile: cubic-bezier(0.2, 0.8, 0.2, 1);
}
```

### Typography & Optical Precision Rules
- **Hebrew Display Fix:** Never use `Playfair Display` or `Cormorant Garamond` for Hebrew headings. Load `Frank Ruhl Libre` (weights 300, 400, 500, 700) + `Heebo` (weights 300, 400, 500, 600, 700) with `font-display: swap` and Hebrew subset preconnect.
- **Accessible Fluid Scale (`rem`-based `clamp()`):**
  - Hero `H1`: `clamp(2.25rem, 1.5rem + 3.2vw, 4.25rem)`, `line-height: 1.08`, `letter-spacing: -0.02em`.
  - Section `H2`: `clamp(1.75rem, 1.3rem + 1.8vw, 2.75rem)`, `line-height: 1.15`.
  - Body: `clamp(1rem, 0.96rem + 0.2vw, 1.0625rem)`, `line-height: 1.65`.
- **BiDi & Numeric Discipline:**
  - `font-variant-numeric: tabular-nums` on every price (`₪420`), dimension (`60×90 ס״מ`), and counter.
  - Wrap dimensions, SKUs, emails, and Latin strings in `<bdi>` so RTL punctuation never flips.
  - **Zero italics** in Hebrew text.
- **Logical CSS Only:** `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`.

## 2. Signature Interactions (Peak-End Craft)
- **Clean 50ms Hero + `SignatureButton`:** Single flagship room composition, concise Hebrew headline, primary `SignatureButton` (subtle pointer-only magnetic pull disabled on touch/keyboard/`prefers-reduced-motion`). Trust strip below the fold.
- **Gallery-to-PDP View Transition + Uniform Framing:** `view-transition-name: artwork-<slug>` on cards and PDP image. Instant search (`< 100ms`), true sort (`featured`, `price-asc`, `price-desc`, `newest`, `title-asc`), 24-item incremental load-more.
- **Interactive Wall-Scale Room Preview (PDP):** Toggle `תצוגת סטודיו` (subtle pointer-reactive CSS glass specular sheen) vs. `תצוגה על קיר` (`240 cm` minimalist sofa reference with true cm-to-sofa scaling + 3 wall swatches: `טיח שמנת`, `אפור בטון`, `פחם כהה`).
- **`/custom` — Signed-In Upload + 25% Endowed Progress:** Upload into the signed-in user's own folder (sign-in card shown in step 1; no guest upload endpoint) OR 4-prompt `"התאמה לחלל"` quiz (natural light → style → wall width → palette). `sticky` live `WallScalePreview`, itemized pricing breakdown (`₪900` studio prep/proofing surcharge + size price from `src/data/pricing.ts`).

## 3. Single Source of Truth (`src/data/pricing.ts`)
- Sizes: `RECT_SIZES` (`15×20` ₪300 → `100×200` ₪2,400) & `SQUARE_SIZES` (`30×30` ₪420 → `100×100` ₪1,080), VAT-inclusive (Israeli 18% VAT).
- Installation: `₪300` (≤ `70×100 cm`) / `₪420` (> `70×100 cm`), VAT-inclusive.
- Insured shipping: `₪59`, **free at `>= ₪1,800`**.
- Custom surcharge: `₪900` (must match `place_order` Supabase migration).
- Mounting hardware: exposed stainless-steel standoff bolts (`כסוף` / `זהב` / `שחור`, 18mm standoff, included).
- Lead time: up to `14` business days. Contact email: `info@yahalom-la-bait.com`.

## 4. E-Commerce CRO & 18 Component States (Baymard 2026)
- **Slide-out RTL Cart Drawer (`end-0`):** Goal-Gradient free-shipping bar (`₪1,800`), upfront `₪59` shipping estimate, optimistic qty stepper, 5-second Undo Toast on removal, focus trap + `Esc`, curated empty state.
- **Guest Checkout (`/checkout`):** Validated TanStack Start server endpoint (never open `anon` directly on `place_order`). 6–8 fields, inline recovery without clearing inputs, reconciled pickup/cash, provider-agnostic online payment adapter (Meshulam/Grow ready) + Bit + Bank Transfer.
- **18 states:** 6 interaction (`default`, `hover`, `focus-visible`, `active scale(0.97)`, `disabled`, `selected`), 4 async (RTL shimmer, optimistic pending, upload progress, image blur-up), 3 empty (cart, filters, search), 5 error/edge (validation, DPI/size, offline banner, submit retry, unsaved custom guard).

## 5. SEO / AEO / GEO & Israeli Legal (P0)
- **Tier 1 Rendered HTML (SSR):** Full Hebrew DOM + JSON-LD `@graph` (`Organization`, `LocalBusiness`, `WebSite`, `Product`, `AggregateOffer`/`Offer`, `FAQPage`, `BreadcrumbList`).
- **Clean URLs + 301s:** `/shop/$category`, `/shop/square`, `/shop/rectangle`, `/guides/*`, semantic `/product/$slug` with `301` redirect map (`src/data/redirects.ts` + `src/server.ts`).
- **AEO Guides & GEO:** 40–60 word Answer-First atomic blocks, 3 buying guides, `/sitemap.xml` (with categories + `<image:image>`), `/robots.txt` (allow AI bots), `/llms.txt` & `/llms-full.txt` (no unverified 5-year warranty claim).
- **SI 5568 Native & Legal:** ZERO accessibility overlays; `/accessibility` and `/cancel-order` linked from Footer/Homepage; Consent Mode v2 Basic gating GA4/GTM/Pixel until user opts in; Section 30A unchecked marketing opt-in.
