# Redesign Tasks — Yahalom LaBait

## Harness & Bootstrap
- [x] H-01: Merge `AGENTS.md` preserving Lovable notice & `SITE_SUSPENDED` isolation
- [x] H-02: Create `.agents/skills/tarracoata-gallery-ux/SKILL.md`
- [x] H-03: Create `specs/redesign/{spec.md,plan.md,tasks.md,feature_list.json}`
- [x] H-04: Install dependencies (`node_modules`) using `NODE_OPTIONS=--use-system-ca` + `--legacy-peer-deps`

## Track A — Foundation, Tokens, Data Hygiene & SSR/301s
- [x] A-01: Create `src/data/pricing.ts` SSOT and re-export from `src/lib/products.ts`
- [x] A-02: Refactor `src/styles.css` to Quiet Luxury OKLCH `@theme` + RTL shimmer + logical utilities (`.suspension-screen` isolated)
- [x] A-03: Refactor `src/routes/__root.tsx` (Hebrew fonts, Consent Mode v2 Basic, `aria-live`, branded email)
- [x] A-04: Clean `src/lib/catalog.ts` (hide unsorted imports, deduplicate style tags, fallback covers)
- [x] A-05: Add `src/data/redirects.ts` and `301` middleware in `src/server.ts`
- [x] A-06: Add Supabase migrations for pricing (`>= 1800`, custom `₪900`), `cancellation_requests`, and catalog hygiene SQL template

## Track B — Gallery Storefront & Signature PDP
- [x] B-01: Build `src/components/site/SignatureButton.tsx`
- [x] B-02: Refactor `Header.tsx` & `USPBar.tsx` (logical CSS, Quiet Luxury hairlines, mobile Esc close)
- [x] B-03: Refactor `index.tsx` (50ms Hero, trust strip below fold, asymmetric editorial grid, synced FAQ JSON-LD)
- [x] B-04: Refactor `ProductCard.tsx` (uniform gallery mat, View Transition name, touch-safe actions, `<bdi>` + `tabular-nums`)
- [x] B-05: Refactor `shop.tsx` + add `shop_.$category.tsx` (search, true price/newest/title sort, 24-item load-more, HTTP 200 canonical `/shop`)
- [x] B-06: Build `src/components/site/WallScalePreview.tsx` (studio specular sheen + 240cm sofa wall scale + 3 wall tones)
- [x] B-07: Refactor `product.$id.tsx` (WallScalePreview, standoff bolts truth, upfront shipping/install, full `Product`/`AggregateOffer`/`Offer` JSON-LD)

## Track C — Conversion Engine & Guest Server Routes
- [x] C-01: Add `src/lib/payments.ts` (Meshulam/Grow adapter hook)
- [x] C-02: Add server routes: `/api/guest-upload`, `/api/guest-checkout`, `/api/cancel-order` (Zod + rate limit + signed URLs)
- [x] C-03: Upgrade `MiniCart.tsx` (Goal-Gradient `₪1,800` bar, upfront `₪59`, Undo Toast, focus trap/`Esc`)
- [x] C-04: Refactor `custom.tsx` (Guest upload + 25% Endowed-Progress Space Quiz + sticky preview + transparent breakdown)
- [x] C-05: Refactor `checkout.tsx` (Guest Checkout 6–8 fields, reconciled pickup/cash, payment adapter, no auto-redirect)

## Track D — SEO / AEO / GEO, Compliance & Verification
- [x] D-01: Remove floating Accessibility Overlay from `FloatingWidgets.tsx` & fix WhatsApp dock
- [x] D-02: Update `Footer.tsx`, `CookieConsent.tsx`, `consent.ts`, `site-settings.ts`, `seo.ts`, `contact.tsx`, `about.tsx`, `LegalDoc.tsx`
- [x] D-03: Create `/accessibility` and `/cancel-order` routes
- [x] D-04: Reconcile `faq.tsx`, `shipping.tsx`, `hanging-guide.tsx`, `returns.tsx` with `src/data/pricing.ts`
- [x] D-05: Publish 3 Hebrew AEO guides under `/guides/*`
- [x] D-06: Fix `sitemap[.]xml.ts` (categories + `<image:image>`), `robots.txt`, `llms.txt`, `llms-full.txt`
- [x] D-07: Unit tests, `tsc`, `eslint`, `vite build`, No-JS SSR `curl` checks verified; Playwright/`axe-core` spec authored (`tests/e2e/storefront.spec.ts` — requires installing `@playwright/test` & `@axe-core/playwright` to execute browser pass)
