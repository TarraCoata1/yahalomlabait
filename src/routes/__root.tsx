import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  type ErrorComponentProps,
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { MiniCart } from "@/components/site/MiniCart";
import { FloatingWidgets } from "@/components/site/FloatingWidgets";
import { BackToTop } from "@/components/site/BackToTop";
import { Toaster } from "@/components/ui/sonner";
import { CookieConsent } from "@/components/site/CookieConsent";
import { SmoothScrollProvider } from "@/components/site/SmoothScrollProvider";
import { SITE_SUSPENDED } from "@/lib/suspension";
import { SuspensionScreen } from "@/components/site/SuspensionScreen";
import { BRAND_INFO } from "@/data/pricing";
import { COOKIE_CONSENT_EVENT, readCookiePrefs, type CookiePrefs } from "@/lib/consent";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[55dvh] items-center justify-center px-4 py-20">
      <div className="max-w-md text-center">
        <h1 className="text-display-hero tabular-nums-bidi text-primary">404</h1>
        <h2 className="mt-4 font-display text-2xl">העמוד לא נמצא</h2>
        <p className="mt-3 text-sm text-muted-foreground">העמוד שחיפשת לא קיים או הוסר.</p>
        <Link to="/" className="signature-btn signature-btn-primary mt-8">חזרה לגלריה</Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-[55dvh] items-center justify-center px-4 py-20">
      <div className="max-w-md text-center">
        <h1 className="font-display text-3xl">משהו השתבש</h1>
        <p className="mt-3 text-sm text-muted-foreground">ניתן לנסות לרענן את הדף או לחזור לגלריה.</p>
        <div className="mt-8 flex justify-center gap-3">
          <button onClick={() => { router.invalidate(); reset(); }} className="signature-btn signature-btn-primary">
            נסה שוב
          </button>
          <a href="/" className="signature-btn signature-btn-secondary">לדף הבית</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async ({ context }) => {
    if (SITE_SUSPENDED) return { settings: undefined };
    const { fetchSiteSettings, siteSettingsQuery } = await import("@/lib/site-settings");
    try {
      return { settings: await context.queryClient.ensureQueryData(siteSettingsQuery) };
    } catch {
      return { settings: await fetchSiteSettings() };
    }
  },
  head: ({ loaderData }) => {
    const s = (loaderData as { settings?: import("@/lib/site-settings").SiteSettings } | undefined)?.settings ?? {
      site_title: "יהלום לבית | תמונות זכוכית מחוסמת ואמנות קיר פרימיום",
      site_description:
        "תמונות זכוכית מחוסמת אקסטרה קליר 6 מ״מ בהדפסת UV ישירה במודיעין — אמנות קיר צפה ללא מסגרות כבדות, מותאמת לרהיטי הסלון, פינת האוכל, חדרי הבית ומרפסות מקורות. משלוח מבוטח לכל הארץ ועיצוב אישי.",
      social_image_url: "",
      company_name: BRAND_INFO.name,
      contact_email: BRAND_INFO.email,
      contact_phone: BRAND_INFO.phoneE164,
      address: BRAND_INFO.address,
      facebook_url: BRAND_INFO.socials.facebook,
      instagram_url: BRAND_INFO.socials.instagram,
      tiktok_url: BRAND_INFO.socials.tiktok,
      youtube_url: "",
      ga4_measurement_id: "",
      gtm_container_id: "",
      facebook_pixel_id: "",
      gsc_verification: "",
    };

    const meta: Array<Record<string, string>> = [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      ...(SITE_SUSPENDED ? [{ name: "robots", content: "noindex, nofollow" }] : []),
      { name: "author", content: s.company_name },
      { name: "theme-color", content: "#f9f8f6" },
      { title: s.site_title },
      { name: "description", content: s.site_description },
      { property: "og:site_name", content: s.company_name },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "he_IL" },
      { property: "og:title", content: s.site_title },
      { property: "og:description", content: s.site_description },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: s.site_title },
      { name: "twitter:description", content: s.site_description },
    ];

    meta.push({
      name: "google-site-verification",
      content: s.gsc_verification || "VP38nlGWNpno0uco5fv6vx_Odme8z00P2eWOQJ1IoVc",
    });

    if (s.facebook_pixel_id) {
      meta.push({ name: "facebook-domain-verification", content: s.facebook_pixel_id });
    }

    const sameAs = [
      s.facebook_url || BRAND_INFO.socials.facebook,
      s.instagram_url || BRAND_INFO.socials.instagram,
      s.tiktok_url || BRAND_INFO.socials.tiktok,
      s.youtube_url,
    ].filter(Boolean);

    const jsonLd = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "LocalBusiness",
          "@id": `${BRAND_INFO.siteUrl}/#organization`,
          name: s.company_name,
          alternateName: BRAND_INFO.nameEn,
          url: BRAND_INFO.siteUrl,
          image: s.social_image_url || `${BRAND_INFO.siteUrl}/og-cover.jpg`,
          logo: `${BRAND_INFO.siteUrl}/favicon-192.png`,
          description:
            "יהלום לבית — גלריית בוטיק ישראלית המייצרת תמונות זכוכית מחוסמת אקסטרה קליר 6 מ״מ בהדפסת UV ישירה במודיעין. אמנות קיר צפה ללא מסגרות כבדות, מותאמת לרהיטי הבית (ספה, מזנון, פינת אוכל וחדר שינה) ועמידה ללחות ולאור עבור מרפסות מקורות וגינות מוגנות מגשם.",
          knowsAbout: [
            "תמונות זכוכית לבית",
            "זכוכית מחוסמת אקסטרה קליר 6 מ״מ",
            "הדפסת UV ישירה על זכוכית",
            "אמנות קיר ללא מסגרות",
            "תמונות זכוכית לסלון מעל הספה",
            "התאמת תמונות לרהיטים בבית",
            "תמונות זכוכית למרפסת מקורה ולגינה",
            "הדפסת תמונות בעיצוב אישי",
          ],
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "קטלוג תמונות זכוכית מחוסמת — יהלום לבית",
            itemListElement: [
              { "@type": "OfferCatalog", name: "תמונות זכוכית מלבניות (15×20 עד 100×200 ס״מ)" },
              { "@type": "OfferCatalog", name: "תמונות זכוכית מרובעות (30×30 עד 100×100 ס״מ)" },
              { "@type": "OfferCatalog", name: "הדפסה על זכוכית בעיצוב אישי" },
              { "@type": "OfferCatalog", name: "תמונות זכוכית למטבח, למרפסת מקורה ולגינה" },
            ],
          },
          telephone: s.contact_phone,
          email: BRAND_INFO.email,
          priceRange: "₪₪",
          address: {
            "@type": "PostalAddress",
            addressLocality: BRAND_INFO.city,
            addressCountry: BRAND_INFO.countryCode,
          },
          areaServed: { "@type": "Country", name: "Israel" },
          ...(sameAs.length ? { sameAs } : {}),
          openingHoursSpecification: [
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
              opens: "10:00",
              closes: "18:00",
            },
          ],
        },
        {
          "@type": "WebSite",
          "@id": `${BRAND_INFO.siteUrl}/#website`,
          url: BRAND_INFO.siteUrl,
          name: s.company_name,
          inLanguage: "he-IL",
          publisher: { "@id": `${BRAND_INFO.siteUrl}/#organization` },
          potentialAction: {
            "@type": "SearchAction",
            target: `${BRAND_INFO.siteUrl}/shop?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
      ],
    };

    // Consent Mode v2 Basic default denied BEFORE any optional tag loads.
    const scripts: Array<Record<string, string>> = [
      {
        children: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});`,
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(jsonLd),
      },
    ];

    return {
      meta,
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32.png" },
        { rel: "icon", type: "image/png", sizes: "192x192", href: "/favicon-192.png" },
        { rel: "icon", type: "image/png", sizes: "512x512", href: "/favicon.png" },
        { rel: "apple-touch-icon", sizes: "192x192", href: "/favicon-192.png" },
        { rel: "alternate", hrefLang: "he-IL", href: BRAND_INFO.siteUrl },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Bona+Nova:wght@400;700&family=Frank+Ruhl+Libre:wght@500;700&family=Heebo:wght@400;500;600;700&family=Noto+Serif+Hebrew:wght@400;700&display=swap",
        },
      ],
      scripts,
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function ConsentGatedTrackers() {
  const loaderData = Route.useLoaderData() as
    | { settings?: import("@/lib/site-settings").SiteSettings }
    | undefined;
  const s = loaderData?.settings;

  useEffect(() => {
    if (!s || SITE_SUSPENDED) return;

    const loadApproved = (prefs: CookiePrefs | null) => {
      if (!prefs) return;
      const w = window as unknown as {
        gtag?: (...args: unknown[]) => void;
        dataLayer?: unknown[];
        __ylbGaLoaded?: boolean;
        __ylbGtmLoaded?: boolean;
        __ylbPixelLoaded?: boolean;
      };

      w.gtag?.("consent", "update", {
        analytics_storage: prefs.analytics ? "granted" : "denied",
        ad_storage: prefs.marketing ? "granted" : "denied",
        ad_user_data: prefs.marketing ? "granted" : "denied",
        ad_personalization: prefs.marketing ? "granted" : "denied",
      });

      if (prefs.analytics && s.ga4_measurement_id && !w.__ylbGaLoaded) {
        w.__ylbGaLoaded = true;
        const sc = document.createElement("script");
        sc.async = true;
        sc.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(s.ga4_measurement_id)}`;
        document.head.appendChild(sc);
        w.gtag?.("js", new Date());
        w.gtag?.("config", s.ga4_measurement_id);
      }

      if ((prefs.analytics || prefs.marketing) && s.gtm_container_id && !w.__ylbGtmLoaded) {
        w.__ylbGtmLoaded = true;
        w.dataLayer = w.dataLayer || [];
        w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
        const sc = document.createElement("script");
        sc.async = true;
        sc.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(s.gtm_container_id)}`;
        document.head.appendChild(sc);
      }

      if (prefs.marketing && s.facebook_pixel_id && !w.__ylbPixelLoaded) {
        w.__ylbPixelLoaded = true;
        const inline = document.createElement("script");
        inline.textContent = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(s.facebook_pixel_id)});fbq('track','PageView');`;
        document.head.appendChild(inline);
      }
    };

    loadApproved(readCookiePrefs());
    const onChange = (ev: Event) => {
      loadApproved((ev as CustomEvent<CookiePrefs>).detail ?? readCookiePrefs());
    };
    window.addEventListener(COOKIE_CONSENT_EVENT, onChange);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, onChange);
  }, [s]);

  return null;
}

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <head><HeadContent /></head>
      <body>{SITE_SUSPENDED ? <SuspensionScreen /> : children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAdminRoute = pathname.startsWith("/admin-portal");
  useEffect(() => {
    try {
      document.documentElement.classList.toggle("dark", localStorage.getItem("ylb-theme") === "dark");
    } catch {
      // The default light theme remains available when storage is blocked.
    }
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <SmoothScrollProvider enabled={!isAdminRoute} />
      <ConsentGatedTrackers />
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        {!isAdminRoute && <Header />}
        <main id="main" className="min-w-0 flex-1"><Outlet /></main>
        {!isAdminRoute && <Footer />}
      </div>
      {!isAdminRoute && <MiniCart />}
      {!isAdminRoute && <FloatingWidgets />}
      {!isAdminRoute && <BackToTop />}
      {!isAdminRoute && <CookieConsent />}
      <Toaster position="top-center" dir="rtl" offset={{ top: 88 }} mobileOffset={{ top: 72 }} />
      <div id="live-announcer" aria-live="polite" aria-atomic="true" className="sr-only" />
    </QueryClientProvider>
  );
}
