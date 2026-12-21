<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# AGENTS.md — Yahalom LaBait (`yahalom-la-bait.com`)

> Target: **TarraCoata Studio Flagship Standard (v1.2)** — Quiet Luxury tempered-glass wall art gallery (`he-IL`, RTL-first), frictionless CRO, native SI 5568 accessibility, and 10/10 SEO / AEO / GEO.

## 0. Suspension Isolation (MUST PRESERVE)
- Keep suspension isolated in `SuspensionScreen` and controlled only by `SITE_SUSPENDED` in `src/lib/suspension.ts`; the root document shell swaps its children so original pages, widgets, and route-error UI never mount during suspension and return unchanged when disabled.
- Suspension is a presentation gate, not an authorization mechanism; preserve backend access checks and do not treat hidden routes as secured endpoints.

## 1. Architecture & Brand Truth
- **Stack:** TanStack Start + Router (SSR via `src/server.ts`), React 19, Vite 8, Tailwind CSS v4 (`@theme` in `src/styles.css`), Zustand, TanStack Query, Zod, Supabase JS, Nitro.
- **Brand:** יהלום לבית — 6mm extra-clear tempered-glass wall art, UV direct-printed in Modi'in, Israel. Positioning: *"הקשבה לחלל — מתאימים יצירה למקום שלך."*
- **Pricing & Spec SSOT (`src/data/pricing.ts`):** Every route, drawer, schema, FAQ, and `llms*.txt` must read from `src/data/pricing.ts`, synced byte-for-byte with Supabase migrations:
  - Installation (VAT-incl.): `₪300` (≤ `70×100 cm`) / `₪420` (> `70×100 cm`).
  - Insured shipping: `₪59`, **free at `>= ₪1,800`**.
  - Custom print studio prep/proofing surcharge: `₪900` (itemized transparently).
  - Mounting hardware: exposed stainless-steel standoff bolts (`ברגי סטנד־אוף מנירוסטה — כסוף/זהב/שחור`, 18mm standoff, included).
  - Contact email: `info@yahalom-la-bait.com`. VAT rate note: Israeli 18% VAT baked into prices.
- **Data Hygiene (P0):** Exclude unsorted import categories (`"ייבוא חדש - לא ממוין"` / inactive) from public UI, deduplicate style tags, ensure non-empty collection covers, and keep legacy `/product/item-*` `301` redirects in `src/data/redirects.ts` + `src/server.ts`.

## 2. Design System & Typography Rules
- Load `.agents/skills/tarracoata-gallery-ux/SKILL.md` for full tokens, Wall-Scale Preview, Baymard 2026 CRO, and SEO/AEO/GEO blueprints.
- **Quiet Luxury Gallery:** Warm gallery stone canvas (`oklch(0.985 0.004 80)`), calibrated obsidian dark zones (never `#000000`), brushed bronze/champagne accents, `1px` hairlines. Zero generic SaaS cards, zero gimmicky glassmorphism.
- **Hebrew BiDi Typography:** `Frank Ruhl Libre` (headings) + `Heebo` (UI/body). Never use `Playfair Display`/`Cormorant Garamond` for Hebrew. Zero Hebrew italics; `tabular-nums` on prices/dimensions; `<bdi>` around dimensions/SKUs/Latin; `rem`-based `clamp()` (200% zoom).
- **Color & Contrast:** OKLCH tokens passing dual WCAG 2.2 AA (`4.5:1` / `3:1`) + APCA (`Lc ≥ 75` body, `≥ 45` headings).
- **CSS Logical Properties (100%):** Use `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`. Zero physical `ml-`/`mr-`/`pl-`/`pr-`/`left-`/`right-`/`text-left`/`text-right` for layout flow.

## 3. Motion, CRO & Strict Bans
- UI motion ceiling `< 300ms`; optimistic feedback `< 100ms`; default `ease-out` (never `ease-in`); animate scale from `0.95` (never `0`); press `scale(0.97)`; GPU-only (`transform`, `opacity`, `clip-path`).
- Use View Transition API (gallery → PDP) and CSS Scroll-Driven Animations; honor `prefers-reduced-motion: reduce`.
- **STRICT BANS:** No Scroll Hijacking. No Custom Cursors. No Accessibility Overlay Widgets. No floating elements overlapping prices/CTAs. No opening `anon` on Supabase `place_order` or `custom-uploads`, directly or through a server route that signs uploads for unidentified callers (uploads go through the signed-in user's own RLS folder).
- **Hero:** Clean 50ms above-the-fold composition; trust strip below fold.
- **Catalog:** Never dump 210+ cards into one flat grid. Instant search, real price/newest sorting, 24-item pagination/load-more.
- **PDP & Custom:** Dynamic `WallScalePreview` (studio sheen vs. 240cm sofa wall scale). `/custom`: sign-in required to upload (every stored file needs an identified owner; no guest upload endpoint) + 25% Endowed-Progress Space Quiz + sticky preview + transparent pricing.
- **Cart & Checkout:** Slide-out RTL Cart Drawer with `₪1,800` free-shipping bar, upfront `₪59` shipping, 5s Undo Toast. Guest Checkout default (6–8 fields), reconciled pickup/cash, 18 component states.

## 4. SEO / AEO / GEO & Israeli Law (P0)
- **Tier 1 SSR HTML:** Public routes render full Hebrew content, prices, specs, and JSON-LD `@graph` with JS disabled.
- **Israeli Compliance:** Native WCAG 2.2 AA + SI 5568 in code; `/accessibility` and `/cancel-order` linked from Footer/Homepage; VAT-inclusive ILS prices; unchecked Section 30A marketing opt-in; symmetric Amendment 13 cookie banner gating GA4/GTM/Pixel (Consent Mode v2 Basic).

## 5. Verification Gates
- Unit tests (`node --experimental-strip-types --test`), `tsc --noEmit`, `npm run lint`, `npm run build`.
- Playwright E2E (`1440×900` & `390×844` RTL): 0 console errors, 0 horizontal overflow, 0 floating collisions, `axe-core` 0 critical/serious violations.
- No-JS `curl` check for SSR HTML, JSON-LD `@graph`, `301` redirects, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`.
