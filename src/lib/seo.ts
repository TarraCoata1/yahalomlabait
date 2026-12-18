import { BRAND_INFO } from "@/data/pricing";

export const SITE_URL = BRAND_INFO.siteUrl;
export const SITE_NAME = BRAND_INFO.name;
export const SITE_NAME_EN = BRAND_INFO.nameEn;

export const canonical = (path: string) =>
  `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

export const localizedMeta = (opts: {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article" | "product";
}) => {
  const url = canonical(opts.path);
  const type = opts.type ?? "website";
  const base = [
    { title: opts.title },
    { name: "description", content: opts.description },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:type", content: type },
    { property: "og:locale", content: "he_IL" },
    { property: "og:url", content: url },
    { property: "og:title", content: opts.title },
    { property: "og:description", content: opts.description },
    { name: "twitter:card", content: opts.image ? "summary_large_image" : "summary" },
    { name: "twitter:title", content: opts.title },
    { name: "twitter:description", content: opts.description },
  ];
  if (opts.image) {
    base.push({ property: "og:image", content: opts.image });
    base.push({ name: "twitter:image", content: opts.image });
  }
  return base;
};

export const canonicalLink = (path: string) => [
  { rel: "canonical", href: canonical(path) },
  { rel: "alternate", hrefLang: "he-IL", href: canonical(path) },
];

export const jsonLd = (data: unknown) => ({
  type: "application/ld+json" as const,
  children: JSON.stringify(data),
});

export const breadcrumbSchema = (items: Array<{ name: string; path: string }>) =>
  jsonLd({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: canonical(it.path),
    })),
  });

export const organizationSchema = jsonLd({
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  alternateName: SITE_NAME_EN,
  url: SITE_URL,
  description:
    "יהלום לבית — גלריית בוטיק ישראלית המייצרת תמונות זכוכית מחוסמת אקסטרה קליר 6 מ״מ בהדפסת UV ישירה במודיעין. אמנות קיר צפה ללא מסגרות כבדות, המותאמת לרהיטים בסלון, מזנון, פינת אוכל וחדר שינה, וכן למרפסות מקורות וגינות מוגנות מגשם.",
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
  telephone: BRAND_INFO.phoneE164,
  email: BRAND_INFO.email,
  priceRange: "₪₪",
  address: {
    "@type": "PostalAddress",
    addressLocality: BRAND_INFO.city,
    addressCountry: BRAND_INFO.countryCode,
  },
  areaServed: { "@type": "Country", name: "Israel" },
  sameAs: Object.values(BRAND_INFO.socials),
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
      opens: "10:00",
      closes: "18:00",
    },
  ],
});

export const websiteSchema = jsonLd({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: SITE_URL,
  name: SITE_NAME,
  inLanguage: "he-IL",
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/shop?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
});
