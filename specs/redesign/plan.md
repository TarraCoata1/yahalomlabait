# Execution Plan — Sequential Rollout

1. **Bootstrap:** Resolve Node/npm dependency installation (`node_modules`) so `tsc`, `eslint`, `vite build`, and tests execute locally.
2. **Track A — Foundation & Data Hygiene:**
   - Create `src/data/pricing.ts` as single source of truth; refactor `src/lib/products.ts` to re-export from it.
   - Update `src/styles.css` with Quiet Luxury `@theme` OKLCH tokens, fluid `rem` scale, RTL shimmer, View Transitions, and strict reduced-motion; keep `.suspension-screen` isolated.
   - Update `src/routes/__root.tsx` (Hebrew fonts, remove Latin display fonts, Consent Mode v2 Basic gate, `aria-live` announcer, branded email fallback).
   - Update `src/lib/catalog.ts` (exclude unsorted/inactive categories, normalize style tags, clean cover fallbacks).
   - Add `src/data/redirects.ts` and hook `301` redirect handling into `src/server.ts`.
   - Author Supabase migrations:
     - `20261218220000_sync_pricing_and_cancellations.sql` (`place_order` `>= 1800` free shipping, custom surcharge `₪900` support, `cancellation_requests` table with RLS).
     - `20261218220100_catalog_hygiene_template.sql` (ready-to-run SQL hiding `"ייבוא חדש - לא ממוין"` and updating legacy slugs).
3. **Track B — Gallery Storefront & Signature PDP:**
   - Build `SignatureButton.tsx` and `WallScalePreview.tsx`.
   - Refactor `Header.tsx`, `USPBar.tsx`, `index.tsx`, `ProductCard.tsx`, `shop.tsx`, `OrientationCollection.tsx`.
   - Add `shop_.$category.tsx` clean category route.
   - Refactor `product.$id.tsx` with `WallScalePreview`, reconciled standoff bolts, upfront shipping/installation, and synced `Product`/`AggregateOffer`/`Offer` JSON-LD.
4. **Track C — Conversion Engine:**
   - Add `src/lib/payments.ts` (Meshulam/Grow adapter contract).
   - Add server API routes (`src/routes/api.guest-upload.ts`, `src/routes/api.guest-checkout.ts`, `src/routes/api.cancel-order.ts`) with Zod validation, rate limiting, and Supabase service-role handling via `process.env.SUPABASE_SERVICE_ROLE_KEY` (never exposing `anon` writes).
   - Upgrade `MiniCart.tsx` (Goal-Gradient bar, upfront `₪59` shipping, Undo Toast, focus trap/`Esc`, curated empty state).
   - Refactor `custom.tsx` (Guest upload + 4-step 25% Endowed-Progress Space Quiz + sticky `WallScalePreview` + transparent breakdown).
   - Refactor `checkout.tsx` (Guest Checkout 6–8 fields, reconciled pickup/cash, payment adapter hook, no 10s auto-redirect).
5. **Track D — SEO / AEO / GEO, Compliance & Verification:**
   - Remove floating Accessibility Overlay from `FloatingWidgets.tsx` and dock WhatsApp safely.
   - Update `Footer.tsx`, `CookieConsent.tsx`, `consent.ts`, `site-settings.ts`, `seo.ts`.
   - Create `accessibility.tsx`, `cancel-order.tsx`, and 3 AEO guides (`guides.glass-art-size-guide.tsx`, `guides.extra-clear-glass-vs-canvas.tsx`, `guides.hanging-tempered-glass-art.tsx`).
   - Reconcile `faq.tsx`, `shipping.tsx`, `hanging-guide.tsx`, `returns.tsx`, `contact.tsx`, `about.tsx`.
   - Update `sitemap[.]xml.ts`, `public/robots.txt`, `public/llms.txt`, and add `public/llms-full.txt`.
   - Add `src/data/pricing.test.ts` and `tests/e2e/storefront.spec.ts` (Playwright + `axe-core`).
   - Run all available verification gates, update walkthrough artifact.
