import { useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import hero from "@/assets/hero-living-room.jpg";
import heroWebp from "@/assets/hero-living-room.webp";
import heroAvif from "@/assets/hero-living-room.avif";
import { categoriesQuery, isPublicCategory, productsQuery } from "@/lib/catalog";
import { ProductCard } from "@/components/site/ProductCard";
import { USPBar } from "@/components/site/USPBar";
import { SignatureButton } from "@/components/site/SignatureButton";
import { BrandWordmark } from "@/components/site/BrandWordmark";
import { ensureScrollTrigger, gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import { jsonLd } from "@/lib/seo";
import { pageSeoQuery, buildSeoHead } from "@/lib/page-seo";
import { siteSettingsQuery } from "@/lib/site-settings";
import {
  BRAND_INFO,
  FREE_SHIPPING_THRESHOLD_ILS,
  INSTALLATION_LARGE_ILS,
  INSTALLATION_STANDARD_ILS,
  LEAD_TIME_TEXT,
  PRODUCT_SPECS,
  SHIPPING_FEE_ILS,
} from "@/data/pricing";

export const Route = createFileRoute("/")({
  head: ({ loaderData }) =>
    buildSeoHead({
      routePath: "/",
      seo: loaderData?.[0] ?? null,
      extraLinks: [
        { rel: "preload", as: "image", href: heroAvif, type: "image/avif", fetchPriority: "high" } as unknown as {
          rel: string;
          href: string;
        },
      ],
      extraScripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "מהן תמונות זכוכית מחוסמת של יהלום לבית?",
              acceptedAnswer: {
                "@type": "Answer",
                text: `${PRODUCT_SPECS.material} בהדפסה דיגיטלית UV ישירה ברמת גלריה, מיוצרות במודיעין בישראל ומותאמות לסלון, חדר שינה וכל חלל בבית.`,
              },
            },
            {
              "@type": "Question",
              name: "מה כולל מחיר היצירה?",
              acceptedAnswer: {
                "@type": "Answer",
                text: `המחיר כולל ${PRODUCT_SPECS.material}, ${PRODUCT_SPECS.edgeFinish}, ו${PRODUCT_SPECS.mountingShort}. התקנה מקצועית אופציונלית: ₪${INSTALLATION_STANDARD_ILS} עד 70×100 ס״מ, ו־₪${INSTALLATION_LARGE_ILS} מעל 70×100 ס״מ (כולל מע״מ).`,
              },
            },
            {
              "@type": "Question",
              name: "כמה עולה משלוח ומהו זמן האספקה?",
              acceptedAnswer: {
                "@type": "Answer",
                text: `משלוח מבוטח עולה ₪${SHIPPING_FEE_ILS} וחינם בהזמנות מעל ₪${FREE_SHIPPING_THRESHOLD_ILS.toLocaleString("he-IL")}. זמן האספקה הוא ${LEAD_TIME_TEXT} מרגע אישור ההזמנה.`,
              },
            },
          ],
        }),
        jsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "בית", item: `${BRAND_INFO.siteUrl}/` },
          ],
        }),
      ],
    }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pageSeoQuery("/")),
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(productsQuery),
      context.queryClient.ensureQueryData(siteSettingsQuery),
    ]),
  component: Home,
});

function Home() {
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  const { data: settings } = useSuspenseQuery(siteSettingsQuery);
  const rootRef = useRef<HTMLDivElement>(null);
  const heroCfg = settings?.hero_config ?? {};
  const visibleCategories = categories.filter(isPublicCategory);
  const bestSellers = products.filter((p) => p.bestSeller && !p.isHidden).slice(0, 4);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion() || !ensureScrollTrigger()) return;

    const ctx = gsap.context(() => {
      // Hero staggered masked entrance (keeps initial SSR HTML readable)
      const heroItems = root.querySelectorAll<HTMLElement>("[data-hero-reveal]");
      if (heroItems.length > 0) {
        gsap.fromTo(
          heroItems,
          { y: 20, clipPath: "inset(0% 0% 100% 0%)" },
          {
            y: 0,
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 0.7,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "clipPath,transform",
          },
        );
      }

      // Hero architectural scrubbed parallax
      const heroSection = root.querySelector<HTMLElement>("[data-hero-section]");
      const heroImg = root.querySelector<HTMLElement>("[data-hero-parallax]");
      if (heroSection && heroImg) {
        gsap.to(heroImg, {
          yPercent: 10,
          ease: "none",
          scrollTrigger: {
            trigger: heroSection,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      // RTL hairline divider draw-in
      root.querySelectorAll<HTMLElement>("[data-hairline-draw]").forEach((line) => {
        gsap.fromTo(
          line,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "right center",
            duration: 0.85,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: line,
              start: "top 90%",
              once: true,
            },
          },
        );
      });

      // Collection cards staggered curtain reveal (only pre-hide items below the fold)
      const collectionCards = Array.from(root.querySelectorAll<HTMLElement>("[data-collection-card]"));
      const foldY = window.innerHeight * 0.92;
      const belowCollections = collectionCards.filter((el) => el.getBoundingClientRect().top > foldY);
      belowCollections.forEach((card) => {
        const media = card.querySelector<HTMLElement>("[data-collection-media]");
        const img = card.querySelector<HTMLElement>("[data-collection-img]");
        if (media) gsap.set(media, { clipPath: "inset(0% 0% 100% 0%)" });
        if (img) gsap.set(img, { scale: 1.06 });
      });
      if (belowCollections.length > 0) {
        ScrollTrigger.batch(belowCollections, {
          start: "top 88%",
          once: true,
          onEnter: (batch) => {
            const medias = batch
              .map((el) => (el as HTMLElement).querySelector<HTMLElement>("[data-collection-media]"))
              .filter(Boolean);
            const imgs = batch
              .map((el) => (el as HTMLElement).querySelector<HTMLElement>("[data-collection-img]"))
              .filter(Boolean);
            if (medias.length) {
              gsap.to(medias, {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 0.75,
                stagger: 0.08,
                ease: "power3.out",
                clearProps: "clipPath",
              });
            }
            if (imgs.length) {
              gsap.to(imgs, {
                scale: 1,
                duration: 0.95,
                stagger: 0.08,
                ease: "power3.out",
                clearProps: "transform",
              });
            }
          },
        });
      }

      // Best-seller product cards staggered curtain reveal
      const bestCards = Array.from(root.querySelectorAll<HTMLElement>("[data-gallery-card]"));
      const belowBest = bestCards.filter((el) => el.getBoundingClientRect().top > foldY);
      belowBest.forEach((card) => {
        const media = card.querySelector<HTMLElement>("[data-gallery-media]");
        const img = card.querySelector<HTMLElement>("[data-gallery-img]");
        if (media) gsap.set(media, { clipPath: "inset(0% 0% 100% 0%)" });
        if (img) gsap.set(img, { scale: 1.06 });
      });
      if (belowBest.length > 0) {
        ScrollTrigger.batch(belowBest, {
          start: "top 90%",
          once: true,
          onEnter: (batch) => {
            const medias = batch
              .map((el) => (el as HTMLElement).querySelector<HTMLElement>("[data-gallery-media]"))
              .filter(Boolean);
            const imgs = batch
              .map((el) => (el as HTMLElement).querySelector<HTMLElement>("[data-gallery-img]"))
              .filter(Boolean);
            if (medias.length) {
              gsap.to(medias, {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 0.7,
                stagger: 0.06,
                ease: "power3.out",
                clearProps: "clipPath",
              });
            }
            if (imgs.length) {
              gsap.to(imgs, {
                scale: 1,
                duration: 0.9,
                stagger: 0.06,
                ease: "power3.out",
                clearProps: "transform",
              });
            }
          },
        });
      }
    }, rootRef);

    return () => ctx.revert();
  }, [visibleCategories.length, bestSellers.length]);

  return (
    <div ref={rootRef}>
      {/* 50ms Architectural Gallery Hero — single focal image, concise H1, Signature CTA */}
      <section
        data-hero-section
        className="relative isolate min-h-[72dvh] flex items-end border-b border-hairline overflow-hidden md:min-h-[78dvh] md:items-center"
      >
        <picture>
          <source srcSet={heroAvif} type="image/avif" />
          <source srcSet={heroWebp} type="image/webp" />
          <img
            data-hero-parallax
            src={hero}
            alt="תמונת זכוכית מחוסמת של יהלום לבית תלויה בסלון מעוצב"
            fetchPriority="high"
            width={1920}
            height={1080}
            decoding="async"
            className="absolute inset-0 -z-10 h-full w-full scale-105 object-cover will-change-transform"
          />
        </picture>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-gallery-canvas via-gallery-canvas/85 to-gallery-canvas/20 md:bg-gradient-to-l md:from-gallery-canvas/97 md:via-gallery-canvas/76 md:to-transparent"
        />

        <div className="mx-auto w-full max-w-7xl px-4 py-12 md:px-8 md:py-20">
          <div className="max-w-2xl">
            <p data-hero-reveal className="text-xs font-semibold">
              <BrandWordmark variant="en">
                {heroCfg.eyebrow || "YAHALOM LA BAIT · MODI'IN"}
              </BrandWordmark>
            </p>
            <h1 data-hero-reveal className="text-display-hero mt-3.5 text-foreground">
              {heroCfg.headline || "הקשבה לחלל."}
              <span className="text-metallic-copper mt-1 block">{heroCfg.headlineAccent || "אמנות קיר על זכוכית"}</span>
            </h1>
            <p data-hero-reveal className="mt-5 max-w-md text-base leading-relaxed text-ink-secondary md:text-[1.0625rem]">
              {heroCfg.subtitle || `${PRODUCT_SPECS.materialShort} בהדפסת UV ישירה ברמת גלריה, בהתאמה מדויקת לפרופורציית הקיר שלך.`}
            </p>
            <div data-hero-reveal className="mt-7 flex flex-wrap items-center gap-3">
              <SignatureButton to="/shop" variant="primary">
                {heroCfg.primaryCtaLabel || "לצפייה בקולקציה"}
                <ArrowLeft className="cta-arrow h-4 w-4" aria-hidden="true" />
              </SignatureButton>
              <SignatureButton to="/custom" variant="secondary">
                {heroCfg.secondaryCtaLabel || "התאמה לחלל / עיצוב אישי"}
              </SignatureButton>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip moved cleanly BELOW the fold */}
      <USPBar />

      {/* Asymmetric Editorial Collections Grid */}
      {visibleCategories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 md:px-8 md:py-28">
          <div className="mb-12">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
              <div>
                <p className="text-xs font-medium tracking-[0.18em] text-copper-deep">קולקציות</p>
                <h2 className="text-display-section mt-2 text-foreground">בחרו את האופי של החלל</h2>
              </div>
              <Link to="/shop" className="link-underline text-sm text-ink-secondary hover:text-foreground">
                לכל היצירות בקטלוג ←
              </Link>
            </div>
            <div data-hairline-draw aria-hidden="true" className="hairline-draw" />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleCategories.map((c, i) => (
              <Link
                key={c.id}
                to="/shop/$category"
                params={{ category: c.slug }}
                data-collection-card
                className={`rounded-3xl group relative block overflow-hidden border border-hairline bg-gallery-surface ${
                  i === 0 ? "lg:col-span-2 lg:row-span-2" : ""
                }`}
              >
                <div
                  data-collection-media
                  className={`overflow-hidden ${i === 0 ? "aspect-[16/11] lg:aspect-auto lg:h-full lg:min-h-[420px]" : "aspect-[4/3]"}`}
                >
                  <img
                    data-collection-img
                    src={c.image}
                    alt={`${c.name} — קולקציית תמונות זכוכית יהלום לבית`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-obsidian/20 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6 text-gallery-canvas">
                  <h3 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{c.name}</h3>
                  {c.tagline && <p className="mt-1 text-sm text-gallery-canvas/85">{c.tagline}</p>}
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-gallery-canvas underline underline-offset-4">
                    לצפייה בקולקציה ←
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Curated Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="border-t border-hairline bg-gallery-surface/40 py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-4 md:px-8">
            <div className="mb-12">
              <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
                <div>
                  <p className="text-xs font-medium tracking-[0.18em] text-copper-deep">בחירות הגלריה</p>
                  <h2 className="text-display-section mt-2 text-foreground">היצירות המבוקשות ביותר</h2>
                </div>
                <div className="flex gap-5 text-sm">
                  <Link to="/shop/square" className="link-underline text-ink-secondary hover:text-foreground">מרובעות</Link>
                  <Link to="/shop/rectangle" className="link-underline text-ink-secondary hover:text-foreground">מלבניות</Link>
                </div>
              </div>
              <div data-hairline-draw aria-hidden="true" className="hairline-draw" />
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {bestSellers.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Quiet Editorial Brand Story */}
      <section className="mx-auto max-w-4xl px-4 py-16 text-center md:px-8 md:py-24">
        <p className="text-xs font-semibold tracking-[0.18em] text-copper-deep">הפילוסופיה שלנו</p>
        <h2 className="text-display-section mt-3.5 text-foreground">
          לא מוצר מדף. <span className="text-copper-deep">יצירה שמאזנת את החלל.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary md:text-lg">
          <BrandWordmark sparkle={false} className="font-display font-bold" /> מייצרת תמונות זכוכית מחוסמת אקסטרה קליר במפעל במודיעין. כל הזמנה עוברת
          הדפסת UV ישירה, ליטוש קצוות, ובקרת איכות לפני יציאה במשלוח מבוטח עד דלת הבית.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link to="/about" className="link-underline text-sm font-medium text-foreground">
            הסיפור של הסטודיו ←
          </Link>
          <Link to="/guides/glass-art-size-guide" className="link-underline text-sm font-medium text-ink-secondary hover:text-foreground">
            מדריך בחירת מידה לסלון ←
          </Link>
        </div>
      </section>

      {/* Editorial Authority Block — clear entity definition for readers & AI search */}
      <section
        aria-labelledby="what-we-do-heading"
        className="border-t border-hairline bg-gallery-surface/35 py-20 md:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="mb-12">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
              <div>
                <p className="text-xs font-medium tracking-[0.18em] text-copper-deep">סטנדרט ייצור ישראלי</p>
                <h2 id="what-we-do-heading" className="text-display-section mt-2 text-foreground">
                  מה אנחנו עושים ב<BrandWordmark sparklePosition="end" className="font-display font-bold" />
                </h2>
              </div>
              <Link to="/guides/extra-clear-glass-vs-canvas" className="link-underline text-sm text-ink-secondary hover:text-foreground">
                השוואת זכוכית מול קנבס ומסגרות ←
              </Link>
            </div>
            <div data-hairline-draw aria-hidden="true" className="hairline-draw" />
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="border-t border-hairline pt-5">
              <h3 className="font-display text-lg font-bold tracking-tight text-foreground">זכוכית מחוסמת אקסטרה קליר</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                הדפסת UV ישירה על זכוכית אקסטרה קליר בעובי 6 מ״מ המיוצרת בישראל — צבעים חדים ועמוקים ללא הגוון הירקרק של זכוכית רגילה, עמידים בדהייה לאורך שנים.
              </p>
            </div>
            <div className="border-t border-hairline pt-5">
              <h3 className="font-display text-lg font-bold tracking-tight text-foreground">ללא מסגרות כבדות</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                תלייה צפה ונקייה על ברגי סטנד־אוף מנירוסטה (כסוף, זהב או שחור) המחליפה מסגרות עץ עבות ותמונות קנבס שצוברות אבק — מראה ארכיטקטוני מדויק שמתנקה במטלית לחה.
              </p>
            </div>
            <div className="border-t border-hairline pt-5">
              <h3 className="font-display text-lg font-bold tracking-tight text-foreground">התאמה מדויקת לרהיטים</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                כל יצירה מוצעת במבחר מידות שתוכננו להשלים רהיטים בבית — מעל הספה בסלון, מעל המזנון, בפינת האוכל או בחדר השינה, כולל תצוגת קנה מידה חיה לפני ההזמנה.
              </p>
            </div>
            <div className="border-t border-hairline pt-5">
              <h3 className="font-display text-lg font-bold tracking-tight text-foreground">גם למרפסת מקורה ולגינה</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                בזכות חוזק הזכוכית המחוסמת ועמידות הדפסת ה־UV ללחות ולאור, התמונות מתאימות לא רק לסלון ולמטבח אלא גם למרפסות מקורות, פאטיו וחללי אירוח מוגנים מגשם ישיר.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Typographic Reviews */}
      <section aria-label="חוות דעת לקוחות" className="border-t border-hairline py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="grid gap-10 md:grid-cols-3 md:gap-12">
            {[
              { q: "תמונת הזכוכית שינתה את כל האווירה בבית. עומק ונוכחות שקטה ומרשימה.", a: "מאי כ." },
              { q: "התהליך היה אישי, מדויק וסבלני. איכות ההדפסה ברמה הגבוהה ביותר.", a: "יובל ד." },
              { q: "קיבלנו אין סוף מחמאות מאורחים. ההשקעה בפרטים הקטנים מורגשת.", a: "רוני ח." },
            ].map((t, i) => (
              <blockquote key={t.a} className={`flex flex-col justify-between ${i > 0 ? "md:border-s md:border-hairline md:ps-10" : ""}`}>
                <p className="font-artwork text-xl leading-relaxed text-foreground">״{t.q}״</p>
                <footer className="mt-5 text-xs font-medium tracking-wider text-copper-deep">— {t.a}</footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
