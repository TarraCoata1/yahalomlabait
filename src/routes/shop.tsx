import { createFileRoute, Link } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { FROM_PRICE, fromPriceFor } from "@/data/pricing";
import { ensureScrollTrigger, gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import {
  categoriesQuery,
  isPublicCategory,
  productsQuery,
  ORIENTATIONS,
  orientationPath,
  type Orientation,
} from "@/lib/catalog";
import { ProductCard } from "@/components/site/ProductCard";
import { breadcrumbSchema } from "@/lib/seo";
import { pageSeoQuery, buildSeoHead } from "@/lib/page-seo";

const PAGE_SIZE = 24;

/**
 * Clean Hebrew synonym map so intent-based searches (rooms, outdoor covered patios,
 * frames/canvas alternatives, furniture pairing, gifts) return relevant artworks.
 */
const SEARCH_SYNONYMS: Record<string, string[]> = {
  זכוכית: ["*"],
  "תמונות לבית": ["*"],
  "תמונות זכוכית": ["*"],
  "אמנות קיר": ["*"],
  "מתנה לבית": ["*"],
  מסגרות: ["*"],
  מסגרת: ["*"],
  ממוסגר: ["*"],
  "תמונות ממוסגרות": ["*"],
  קנבס: ["*"],
  סלון: ["מודרני", "מופשט", "זהב", "גדול", "אבסטרקט", "*"],
  רהיטים: ["מודרני", "סלון", "*"],
  מזנון: ["מודרני", "מינימליסטי", "*"],
  "פינת אוכל": ["מודרני", "טבע", "נוף", "*"],
  "חדר שינה": ["רך", "שקט", "מופשט", "*"],
  גינה: ["טבע", "נוף", "עלים", "פרח", "ירוק", "צמח", "ים", "כחול", "*"],
  מרפסת: ["טבע", "נוף", "עלים", "פרח", "ירוק", "ים", "כחול", "מודרני", "*"],
  חוץ: ["טבע", "נוף", "עלים", "ירוק", "כחול", "*"],
  פאטיו: ["טבע", "נוף", "עלים", "ירוק", "מודרני", "*"],
};

const schema = z.object({
  cat: fallback(z.string(), "").optional(),
  orient: fallback(z.enum(["all", "square", "rectangle"]), "all").optional(),
  sort: fallback(
    z.enum(["featured", "price-asc", "price-desc", "newest", "title-asc"]),
    "featured",
  ).optional(),
  q: fallback(z.string(), "").optional(),
});

export const Route = createFileRoute("/shop")({
  head: ({ loaderData }) =>
    buildSeoHead({
      routePath: "/shop",
      seo: loaderData?.[0] ?? null,
      extraScripts: [
        breadcrumbSchema([
          { name: "בית", path: "/" },
          { name: "קטלוג", path: "/shop" },
        ]),
      ],
    }),
  validateSearch: zodValidator(schema),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pageSeoQuery("/shop")),
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(productsQuery),
    ]),
  component: ShopPage,
});

function ShopPage() {
  const { cat, sort, orient, q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  return (
    <ShopCatalogView
      categories={categories}
      products={products}
      cat={cat ?? ""}
      orient={orient ?? "all"}
      sort={sort ?? "featured"}
      initialQuery={q ?? ""}
      onSearchChange={(patch) =>
        navigate({ to: ".", search: (p: z.infer<typeof schema>) => ({ ...p, ...patch }) })
      }
    />
  );
}

export function ShopCatalogView({
  categories,
  products,
  cat,
  orient,
  sort,
  initialQuery = "",
  onSearchChange,
}: {
  categories: import("@/lib/catalog").Category[];
  products: import("@/lib/catalog").Product[];
  cat: string;
  orient: "all" | Orientation;
  sort: "featured" | "price-asc" | "price-desc" | "newest" | "title-asc";
  initialQuery?: string;
  onSearchChange: (patch: Partial<z.infer<typeof schema>>) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [styles, setStyles] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const catalogRef = useRef<HTMLDivElement>(null);
  const revealedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Reset pagination whenever filters change.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [cat, orient, sort, query, styles, colors]);

  const publicCategories = useMemo(() => categories.filter(isPublicCategory), [categories]);
  const publicCategorySlugs = useMemo(
    () => new Set(publicCategories.map((c) => c.slug)),
    [publicCategories],
  );

  const publicProducts = useMemo(
    () =>
      products.filter((p) => {
        if (p.isHidden) return false;
        if (p.categorySlug && !publicCategorySlugs.has(p.categorySlug)) return false;
        return true;
      }),
    [products, publicCategorySlugs],
  );

  const allStyles = useMemo(
    () => Array.from(new Set(publicProducts.map((p) => p.style).filter(Boolean))).sort((a, b) => a.localeCompare(b, "he")),
    [publicProducts],
  );
  const allColors = useMemo(
    () => Array.from(new Set(publicProducts.flatMap((p) => p.colors).filter(Boolean))).sort((a, b) => a.localeCompare(b, "he")),
    [publicProducts],
  );

  const filtered = useMemo(() => {
    let list = [...publicProducts];
    const term = query.trim().toLowerCase();
    if (term) {
      const matchesText = (p: import("@/lib/catalog").Product, needle: string) =>
        p.name.toLowerCase().includes(needle) ||
        p.style.toLowerCase().includes(needle) ||
        p.description.toLowerCase().includes(needle) ||
        (p.categorySlug ?? "").toLowerCase().includes(needle) ||
        p.colors.some((c) => c.toLowerCase().includes(needle));

      const exactMatches = list.filter((p) => matchesText(p, term));
      if (exactMatches.length > 0) {
        list = exactMatches;
      } else {
        const synKeys = Object.keys(SEARCH_SYNONYMS).filter(
          (k) => term.includes(k) || k.includes(term),
        );
        const expanded = Array.from(new Set(synKeys.flatMap((k) => SEARCH_SYNONYMS[k])));
        if (expanded.length > 0) {
          if (expanded.includes("*")) {
            const topicalTerms = expanded.filter((t) => t !== "*");
            const topical = topicalTerms.length
              ? list.filter((p) => topicalTerms.some((t) => matchesText(p, t)))
              : [];
            list = topical.length > 0 ? topical : list;
          } else {
            list = list.filter((p) => expanded.some((t) => matchesText(p, t)));
          }
        } else {
          list = [];
        }
      }
    }
    if (orient !== "all") list = list.filter((p) => p.orientation === orient);
    if (cat) list = list.filter((p) => p.categorySlug === cat);
    if (styles.length) list = list.filter((p) => styles.includes(p.style));
    if (colors.length) list = list.filter((p) => p.colors.some((c) => colors.includes(c)));

    if (sort === "price-asc") {
      list.sort((a, b) => fromPriceFor(a.orientation) - fromPriceFor(b.orientation) || a.sort_order - b.sort_order);
    } else if (sort === "price-desc") {
      list.sort((a, b) => fromPriceFor(b.orientation) - fromPriceFor(a.orientation) || a.sort_order - b.sort_order);
    } else if (sort === "newest") {
      list.sort((a, b) => {
        const ta = a.createdAt ? Date.parse(a.createdAt) : 0;
        const tb = b.createdAt ? Date.parse(b.createdAt) : 0;
        return tb - ta || b.sort_order - a.sort_order;
      });
    } else if (sort === "title-asc") {
      list.sort((a, b) => a.name.localeCompare(b.name, "he"));
    }
    return list;
  }, [publicProducts, query, orient, cat, styles, colors, sort]);

  const toggle = (arr: string[], v: string, set: (a: string[]) => void) =>
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const hasFilters = Boolean(query.trim() || cat || orient !== "all" || styles.length || colors.length);
  const resetAll = () => {
    setQuery("");
    setStyles([]);
    setColors([]);
    onSearchChange({ cat: "", orient: "all", sort: "featured", q: "" });
  };

  const activeCat = publicCategories.find((c) => c.slug === cat);
  const visibleSlice = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - visibleSlice.length);

  // RTL hairline divider draw-in on mount
  useEffect(() => {
    const root = catalogRef.current;
    if (!root || prefersReducedMotion() || !ensureScrollTrigger()) return;

    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>("[data-hairline-draw]").forEach((line) => {
        gsap.fromTo(
          line,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "right center",
            duration: 0.8,
            ease: "power3.out",
            clearProps: "transform",
          },
        );
      });
    }, catalogRef);

    return () => ctx.revert();
  }, []);

  // ScrollTrigger staggered curtain reveal for below-the-fold catalog cards
  useEffect(() => {
    const root = catalogRef.current;
    if (!root || prefersReducedMotion() || !ensureScrollTrigger()) return;

    const ctx = gsap.context(() => {
      const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-gallery-card]"));
      const foldY = window.innerHeight * 0.94;
      const toAnimate = cards.filter((card) => {
        const key = card.closest("[data-card-key]")?.getAttribute("data-card-key") ?? "";
        if (key && revealedIdsRef.current.has(key)) return false;
        if (card.getBoundingClientRect().top <= foldY) {
          if (key) revealedIdsRef.current.add(key);
          return false;
        }
        return true;
      });

      toAnimate.forEach((card) => {
        const media = card.querySelector<HTMLElement>("[data-gallery-media]");
        const img = card.querySelector<HTMLElement>("[data-gallery-img]");
        if (media) gsap.set(media, { clipPath: "inset(0% 0% 100% 0%)" });
        if (img) gsap.set(img, { scale: 1.06 });
      });

      if (toAnimate.length > 0) {
        ScrollTrigger.batch(toAnimate, {
          start: "top 92%",
          once: true,
          onEnter: (batch) => {
            batch.forEach((el) => {
              const key = (el as HTMLElement).closest("[data-card-key]")?.getAttribute("data-card-key") ?? "";
              if (key) revealedIdsRef.current.add(key);
            });
            const medias = batch
              .map((el) => (el as HTMLElement).querySelector<HTMLElement>("[data-gallery-media]"))
              .filter(Boolean);
            const imgs = batch
              .map((el) => (el as HTMLElement).querySelector<HTMLElement>("[data-gallery-img]"))
              .filter(Boolean);
            if (medias.length) {
              gsap.to(medias, {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 0.65,
                stagger: 0.05,
                ease: "power3.out",
                clearProps: "clipPath",
              });
            }
            if (imgs.length) {
              gsap.to(imgs, {
                scale: 1,
                duration: 0.85,
                stagger: 0.05,
                ease: "power3.out",
                clearProps: "transform",
              });
            }
          },
        });
      }
      ScrollTrigger.refresh();
    }, catalogRef);

    return () => ctx.revert();
  }, [visibleSlice.length, cat, orient, sort, query, styles, colors]);

  return (
    <div ref={catalogRef} className="mx-auto max-w-7xl px-4 py-12 md:px-8 md:py-16">
      <header className="mb-10">
        <div className="pb-8">
          <nav aria-label="פירורי לחם" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">בית</Link> /{" "}
            <Link to="/shop" className="hover:text-foreground">קטלוג</Link>
            {activeCat && <> / <span className="text-foreground">{activeCat.name}</span></>}
          </nav>
          <h1 className="text-display-section mt-3 text-foreground">{activeCat?.name ?? "קטלוג היצירות"}</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-secondary md:text-base">
            {activeCat?.tagline || "קולקציית תמונות זכוכית מחוסמת אקסטרה קליר 6 מ״מ בהדפסה דיגיטלית UV ישירה."}
          </p>
        </div>
        <div data-hairline-draw aria-hidden="true" className="hairline-draw" />
      </header>

      {/* Clean category navigation links (SEO-friendly routes) */}
      <nav aria-label="קולקציות" className="mb-8 flex flex-wrap gap-2">
        <Link
          to="/shop"
          className={`rounded-full min-h-11 md:min-h-10 inline-flex items-center border px-4 text-sm transition-colors ${
            !cat ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian" : "border-hairline text-foreground hover:border-copper-deep"
          }`}
        >
          הכל
        </Link>
        <Link
          to="/shop/square"
          className="rounded-full min-h-11 md:min-h-10 inline-flex items-center border border-hairline px-4 text-sm text-foreground transition-colors hover:border-copper-deep"
        >
          מרובעות
        </Link>
        <Link
          to="/shop/rectangle"
          className="rounded-full min-h-11 md:min-h-10 inline-flex items-center border border-hairline px-4 text-sm text-foreground transition-colors hover:border-copper-deep"
        >
          מלבניות
        </Link>
        {publicCategories.map((c) => (
          <Link
            key={c.id}
            to="/shop/$category"
            params={{ category: c.slug }}
            className={`rounded-full min-h-11 md:min-h-10 inline-flex items-center border px-4 text-sm transition-colors ${
              cat === c.slug
                ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian"
                : "border-hairline text-foreground hover:border-copper-deep"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      <div className="grid gap-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-10">
        {/* Sidebar Filters */}
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          aria-controls="shop-filters"
          className="rounded-full inline-flex min-h-11 items-center justify-center gap-2 border border-hairline px-4 text-sm text-foreground transition-colors hover:border-copper-deep active:scale-[0.97] lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {filtersOpen ? "הסתרת סינון" : "סינון לפי פורמט, סגנון וצבע"}
          {styles.length + colors.length + (orient !== "all" ? 1 : 0) > 0 && (
            <bdi className="tabular-nums text-copper-deep">({styles.length + colors.length + (orient !== "all" ? 1 : 0)})</bdi>
          )}
        </button>
        <aside id="shop-filters" className={`space-y-6 lg:block ${filtersOpen ? "block" : "hidden"}`}>
          <div className="border-t border-hairline pt-5">
            <h2 className="mb-3 font-sans text-xs font-semibold tracking-wider text-foreground">פורמט היצירה</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onSearchChange({ orient: "all" })}
                aria-pressed={orient === "all"}
                className={`rounded-full min-h-11 border px-3 text-xs transition-colors lg:min-h-9 ${
                  orient === "all"
                    ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian"
                    : "border-hairline hover:border-copper-deep"
                }`}
              >
                הכל
              </button>
              {ORIENTATIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onSearchChange({ orient: o.id })}
                  aria-pressed={orient === o.id}
                  className={`rounded-full inline-flex min-h-11 lg:min-h-9 items-center gap-1.5 border px-3 text-xs transition-colors ${
                    orient === o.id
                      ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian"
                      : "border-hairline hover:border-copper-deep"
                  }`}
                >
                  <span aria-hidden="true" className="block w-3 border border-current opacity-70" style={{ aspectRatio: o.ratio }} />
                  {o.label}
                </button>
              ))}
            </div>
            {orient !== "all" && (
              <Link to={orientationPath(orient)} className="mt-3 inline-block text-xs text-copper-deep underline underline-offset-4">
                לעמוד הקולקציה המלא
              </Link>
            )}
          </div>

          {allStyles.length > 0 && (
            <div className="border-t border-hairline pt-5">
              <h2 className="mb-3 font-sans text-xs font-semibold tracking-wider text-foreground">סגנון</h2>
              <div className="grid grid-cols-2 gap-x-3 lg:block lg:space-y-2">
                {allStyles.map((s) => (
                  <label key={s} className="flex min-h-11 lg:min-h-7 cursor-pointer items-center gap-2.5 text-sm text-ink-secondary hover:text-foreground">
                    <input
                      type="checkbox"
                      checked={styles.includes(s)}
                      onChange={() => toggle(styles, s, setStyles)}
                      className="h-4 w-4 accent-copper-deep"
                    />
                    <span>{s}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {allColors.length > 0 && (
            <div className="border-t border-hairline pt-5">
              <h2 className="mb-3 font-sans text-xs font-semibold tracking-wider text-foreground">צבעים</h2>
              <div className="flex flex-wrap gap-1.5">
                {allColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggle(colors, c, setColors)}
                    aria-pressed={colors.includes(c)}
                    className={`rounded-full min-h-11 min-w-11 border px-2.5 text-xs transition-colors lg:min-h-8 lg:min-w-0 ${
                      colors.includes(c)
                        ? "border-copper-deep bg-copper-tint text-foreground font-medium"
                        : "border-hairline text-ink-secondary hover:border-copper-deep"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-hairline pt-5 text-xs leading-relaxed text-muted-foreground">
            <h2 className="mb-1.5 font-sans text-xs font-semibold tracking-wider text-foreground">מחיר</h2>
            <p className="tabular-nums-bidi">
              החל מ־<bdi dir="ltr">₪{FROM_PRICE}</bdi> כולל מע״מ. המידות נקבעות לפי פורמט היצירה (מרובע או מלבני) עם אפשרות להתקנה מקצועית.
            </p>
          </div>
        </aside>

        {/* Main Grid */}
        <section>
          {/* Search + Sort toolbar */}
          <div className="mb-6">
            <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="חיפוש לפי שם, סגנון או צבע…"
                aria-label="חיפוש בקטלוג"
                className="rounded-full h-11 w-full border border-hairline bg-gallery-elevated ps-9 pe-11 text-sm outline-none transition-colors focus:border-copper-deep"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="נקה חיפוש"
                  className="absolute top-1/2 end-0 grid h-11 w-11 -translate-y-1/2 place-items-center text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <p aria-live="polite" className="tabular-nums-bidi text-xs text-muted-foreground">
                {filtered.length} יצירות
              </p>
              <select
                value={sort}
                aria-label="מיון יצירות"
                onChange={(e) =>
                  onSearchChange({
                    sort: e.target.value as "featured" | "price-asc" | "price-desc" | "newest" | "title-asc",
                  })
                }
                className="rounded-full h-11 border border-hairline bg-gallery-elevated px-3 text-sm outline-none focus:border-copper-deep"
              >
                <option value="featured">מומלצים</option>
                <option value="price-asc">מחיר: מהנמוך לגבוה</option>
                <option value="price-desc">מחיר: מהגבוה לנמוך</option>
                <option value="newest">חדשים בגלריה</option>
                <option value="title-asc">א׳–ת׳</option>
              </select>
            </div>
            </div>
            <div data-hairline-draw aria-hidden="true" className="hairline-draw" />
          </div>

          {hasFilters && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={resetAll}
                className="rounded-full inline-flex min-h-8 items-center gap-1 border border-hairline px-3 text-xs text-foreground hover:border-copper-deep"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                אפס את כל הסינונים
              </button>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-3xl border border-hairline bg-gallery-surface px-6 py-16 text-center">
              <h2 className="font-display text-2xl text-foreground">לא נמצאו יצירות תואמות</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {query ? `אין תוצאות עבור "${query}".` : "נסו לשנות או לאפס את הסינונים שנבחרו."}
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="signature-btn signature-btn-secondary mt-6"
              >
                איפוס סינון והצגת כל הקטלוג
              </button>
            </div>
          ) : (
            <>
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                {visibleSlice.map((p) => (
                  <div key={p.id} data-card-key={p.id}>
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>

              {remaining > 0 && (
                <div className="mt-12 flex flex-col items-center gap-3 border-t border-hairline pt-8">
                  <p className="tabular-nums-bidi text-xs text-muted-foreground">
                    מוצגות {visibleSlice.length} מתוך {filtered.length} יצירות
                  </p>
                  <button
                    type="button"
                    onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                    className="signature-btn signature-btn-secondary"
                  >
                    הצג עוד {Math.min(PAGE_SIZE, remaining)} יצירות
                  </button>
                </div>
              )}
            </>
          )}

          <p className="mt-10 border-t border-hairline pt-5 text-xs text-muted-foreground tabular-nums-bidi">
            * המחירים החל מ־<bdi dir="ltr">₪{FROM_PRICE}</bdi> כולל מע״מ (מידה <bdi dir="ltr">15×20 ס״מ</bdi>). המידות הזמינות נגזרות מפורמט היצירה, והתקנה מקצועית אופציונלית זמינה בעמוד המוצר.
          </p>
        </section>
      </div>
    </div>
  );
}
