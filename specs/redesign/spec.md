# Redesign Specification — Yahalom LaBait (`yahalom-la-bait.com`)

> **Target:** Elevate `yahalom-la-bait.com` to the **TarraCoata Studio Flagship Standard (v1.2)** — Quiet Luxury tempered-glass gallery design, frictionless e-commerce CRO, Israeli P0 legal/accessibility compliance, and 10/10 SEO / AEO / GEO.
> **Execution Mode:** Sequential in `main` (`Harness/SDD → Track A → Track B → Track C → Track D`) to avoid conflicts on shared tokens, pricing SSOT, and migrations.

## 1. Confirmed Codebase & Live Audit Baseline

| # | Area | Confirmed Defect | Approved Resolution |
| :--- | :--- | :--- | :--- |
| 1 | **Typography** | `Playfair Display`/`Cormorant Garamond` still loaded in `__root.tsx`; `--font-serif` points to Latin font; missing `tabular-nums`, `<bdi>`, `rem`-based `clamp()` | Remove unused Latin display fonts, standardize `Frank Ruhl Libre` + `Heebo`, `tabular-nums`, `<bdi>`, zero Hebrew italics |
| 2 | **Catalog Hygiene** | `"ייבוא חדש - לא ממוין"` exposed; empty covers possible; duplicate tags; all 210+ items dumped in one flat grid; `sort=low|high` sorts alphabetically (`localeCompare`) | Filter unsorted/inactive categories; normalize tags; add instant search, real price/newest/title sort, 24-item load-more, clean `/shop/$category` routes |
| 3 | **PDP Media & UI** | `media = [product.image, hero]` shows generic Hero on every product; WhatsApp button collides with installation price | Build `WallScalePreview` (studio specular sheen + 240cm sofa live scale + 3 wall tones); fix WhatsApp clearance with logical docking |
| 4 | **Pricing & Spec Drift** | `faq.tsx`/`shipping.tsx`/`hanging-guide.tsx`/`site-settings.ts` say `₪250/₪350` & `₪49/₪1,500`; JSON-LD says `shippingRate: "0"`; DB uses `> 1800`; `custom.tsx` adds `+₪900` ignored by `place_order`; standoff vs. hidden mount contradiction; `products.ts` says 20% VAT | Centralize `src/data/pricing.ts` (`₪300/₪420`, `₪59` free `>= ₪1,800`, `CUSTOM_SURCHARGE_ILS = 900`, exposed stainless-steel standoff bolts, Israeli 18% VAT note, `info@yahalom-la-bait.com`) + matching Supabase migration |
| 5 | **Guest RLS Gates** | `place_order` revoked from `anon`; `custom-uploads` bucket requires `auth.uid()` | Add TanStack Start server routes with Zod validation, file checks, signed upload URLs, and rate limiting — keep `anon` closed |
| 6 | **Custom (`/custom`)** | Forced Google Sign-In wall; non-sticky preview; unexplained `₪900` jump; no Space Quiz | Guest upload + 4-step 25% Endowed-Progress Space Quiz + sticky `WallScalePreview` + itemized pricing breakdown |
| 7 | **Cart & Checkout** | Cart Drawer hides shipping & `₪1,800` threshold, lacks Undo Toast/focus trap; Checkout hides online gateway, offers cash without pickup, auto-redirects after 10s | Slide-out RTL drawer with Goal-Gradient bar & Undo Toast; Guest Checkout (6–8 fields), reconciled pickup/cash, Meshulam/Grow payment adapter, no auto-redirect |
| 8 | **SEO / AEO / GEO** | `sitemap[.]xml.ts` does `void cats;` with no `<image:image>`; missing `/guides/*`, `/llms-full.txt`, `301` redirect middleware; `llms.txt` claims unshown 5-year warranty | Fix sitemap, add 3 Hebrew AEO guides, `src/data/redirects.ts` + `src/server.ts` `301`s, `@graph` JSON-LD, `/robots.txt`, `/llms.txt` & `/llms-full.txt` |
| 9 | **Compliance (P0)** | Floating Accessibility Overlay widget in `FloatingWidgets.tsx`; missing `/accessibility` & `/cancel-order`; GTM/GA4/Pixel fire unconditionally in `__root.tsx`; contradictory cancellation copy | Delete overlay widget (native SI 5568); add `/accessibility` & `/cancel-order` (DB table + studio email notification); Consent Mode v2 Basic gating; reconcile Israeli Consumer Protection Law wording |

## 2. Sequential Tracks
- **Track A (Foundation & Data):** Tailwind v4 `@theme` OKLCH tokens, Hebrew fonts, logical CSS foundation, `src/data/pricing.ts`, `src/lib/catalog.ts` hygiene, `src/data/redirects.ts` + `src/server.ts` `301`s, Supabase migrations (`place_order` custom surcharge + `>= 1800` + `cancellation_requests` + unsorted category cleanup SQL).
- **Track B (Gallery & PDP):** `SignatureButton`, `Header`, `index.tsx` (50ms Hero, trust below fold), `shop.tsx` + `shop_.$category.tsx` (search/sort/24-item load-more/View Transitions), `ProductCard.tsx`, `WallScalePreview.tsx`, `product.$id.tsx`.
- **Track C (Conversion Engine):** `MiniCart.tsx` + `cart.ts` (Goal-Gradient, Undo Toast, focus trap), `src/lib/payments.ts` (Meshulam/Grow adapter), server API routes for Guest Upload (signed URL) & Guest Checkout (Zod + rate limit), `custom.tsx` (25% Endowed Quiz + sticky preview), `checkout.tsx`.
- **Track D (SEO/GEO, Legal & QA):** Delete overlay from `FloatingWidgets.tsx`, update `Footer.tsx`, `CookieConsent.tsx` (Consent Mode v2 Basic), `/accessibility`, `/cancel-order`, `faq.tsx`, `shipping.tsx`, `hanging-guide.tsx`, `returns.tsx`, 3 AEO guides, `seo.ts`, `sitemap[.]xml.ts`, `robots.txt`, `llms.txt`, `llms-full.txt`, unit & Playwright/`axe-core` tests.

## 3. Acceptance Gates
- `node --experimental-strip-types --test` (all suspension & pricing consistency tests pass).
- `tsc --noEmit`, `npm run lint`, `npm run build` succeed cleanly.
- Playwright E2E (`1440×900` & `390×844` RTL): 0 console errors, 0 overflow, 0 floating collisions, `axe-core` 0 critical/serious violations.
- No-JS `curl` check: SSR HTML contains Hebrew headings, ILS prices, canonicals, JSON-LD `@graph`, `301` redirects, and HTTP 200 on `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`.
