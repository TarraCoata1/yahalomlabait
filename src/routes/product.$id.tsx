import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, ShieldCheck, Truck, Sparkles, Wrench, Pencil, Droplet, Award } from "lucide-react";
import {
  normalizeOrientation,
  orientationLabel,
  orientationPath,
  orientationPluralLabel,
  productQuery,
  productsQuery,
} from "@/lib/catalog";
import {
  BRAND_INFO,
  FREE_SHIPPING_THRESHOLD_ILS,
  INSTALLATION_LARGE_ILS,
  INSTALLATION_STANDARD_ILS,
  LEAD_TIME_TEXT,
  PRODUCT_SPECS,
  SHIPPING_FEE_ILS,
  STANDOFF_OPTIONS,
  sizesFor,
  fromPriceFor,
  maxPriceFor,
  installationFee,
  type StandoffColor,
} from "@/data/pricing";
import { trackAddToCart } from "@/lib/analytics";
import { useCart } from "@/lib/cart";
import { ProductCard } from "@/components/site/ProductCard";
import { WallScalePreview } from "@/components/site/WallScalePreview";
import { SignatureButton } from "@/components/site/SignatureButton";
import { useSession, useIsAdmin } from "@/hooks/use-auth";
import { EditProductDialog } from "@/components/admin/EditProductDialog";
import { localizedMeta, canonicalLink, canonical, jsonLd, breadcrumbSchema } from "@/lib/seo";
import { useRecentlyViewed } from "@/lib/recently-viewed";
import { toast } from "sonner";

export const Route = createFileRoute("/product/$id")({
  loader: async ({ params, context }) => {
    const product = await context.queryClient.ensureQueryData(productQuery(params.id));
    if (!product) throw notFound();
    return product;
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return { meta: [{ title: "המוצר לא נמצא | יהלום לבית" }, { name: "robots", content: "noindex" }] };
    }
    const orientation = normalizeOrientation(loaderData.orientation);
    const sizes = sizesFor(orientation);
    const path = `/product/${params.id}`;
    const title = `${loaderData.name} | תמונות זכוכית — ${BRAND_INFO.name}`;
    const description = `${loaderData.description} החל מ־₪${fromPriceFor(orientation)} כולל מע״מ. ${PRODUCT_SPECS.materialShort}. משלוח מבוטח ${LEAD_TIME_TEXT}.`;

    const shippingDetails = {
      "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: String(SHIPPING_FEE_ILS), currency: "ILS" },
      freeShippingThreshold: {
        "@type": "MonetaryAmount",
        value: String(FREE_SHIPPING_THRESHOLD_ILS),
        currency: "ILS",
      },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "IL" },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        handlingTime: { "@type": "QuantitativeValue", minValue: 7, maxValue: 10, unitCode: "DAY" },
        transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 4, unitCode: "DAY" },
      },
    };

    const returnPolicy = {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "IL",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: PRODUCT_SPECS.returnWindowDays,
      returnMethod: "https://schema.org/ReturnByMail",
      returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
    };

    return {
      meta: localizedMeta({ title, description, path, image: loaderData.image, type: "product" }),
      links: canonicalLink(path),
      scripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "Product",
          "@id": `${canonical(path)}#product`,
          name: loaderData.name,
          description: loaderData.description,
          image: [
            {
              "@type": "ImageObject",
              url: loaderData.image,
              width: 1200,
              height: 1500,
              caption: `${loaderData.name} — ${PRODUCT_SPECS.materialShort} מבית ${BRAND_INFO.name}`,
            },
          ],
          sku: String(loaderData.sku || loaderData.id || params.id),
          mpn: String(loaderData.id || params.id),
          brand: { "@type": "Brand", name: BRAND_INFO.name, url: BRAND_INFO.siteUrl },
          manufacturer: { "@type": "Organization", name: BRAND_INFO.name },
          category: loaderData.style || "אמנות קיר על זכוכית",
          material: PRODUCT_SPECS.material,
          countryOfOrigin: BRAND_INFO.countryCode,
          additionalProperty: [
            { "@type": "PropertyValue", name: "טכנולוגיית הדפסה", value: PRODUCT_SPECS.printing },
            { "@type": "PropertyValue", name: "מערכת תלייה", value: PRODUCT_SPECS.mountingShort },
            { "@type": "PropertyValue", name: "גימור", value: PRODUCT_SPECS.edgeFinish },
            { "@type": "PropertyValue", name: "פורמט היצירה", value: orientationLabel(orientation) },
          ],
          offers: {
            "@type": "AggregateOffer",
            url: canonical(path),
            priceCurrency: "ILS",
            lowPrice: String(fromPriceFor(orientation)),
            highPrice: String(maxPriceFor(orientation)),
            offerCount: sizes.length,
            priceValidUntil: `${new Date().getFullYear() + 1}-12-31`,
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@type": "Organization", name: BRAND_INFO.name },
            hasMerchantReturnPolicy: returnPolicy,
            shippingDetails,
            offers: sizes.map((sz) => ({
              "@type": "Offer",
              sku: `${loaderData.sku || loaderData.id}-${sz.id}`,
              name: `${loaderData.name} (${sz.w}×${sz.h} ס״מ)`,
              price: String(sz.price),
              priceCurrency: "ILS",
              availability: "https://schema.org/InStock",
              url: canonical(path),
              hasMerchantReturnPolicy: returnPolicy,
              shippingDetails,
            })),
          },
        }),
        breadcrumbSchema([
          { name: "בית", path: "/" },
          { name: "קטלוג", path: "/shop" },
          { name: loaderData.name, path },
        ]),
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-3xl">המוצר לא נמצא</h1>
      <Link to="/shop" className="signature-btn signature-btn-secondary mt-6">חזרה לקטלוג</Link>
    </div>
  ),
  errorComponent: () => (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-3xl">שגיאה בטעינת המוצר</h1>
      <Link to="/shop" className="signature-btn signature-btn-secondary mt-6">חזרה לקטלוג</Link>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const params = Route.useParams();
  const { data: product } = useSuspenseQuery(productQuery(params.id));
  const { data: allProducts = [] } = useSuspenseQuery(productsQuery);
  const { user } = useSession();
  const { data: isAdmin } = useIsAdmin(user);

  const [sizeIdx, setSizeIdx] = useState(0);
  const [screwColor, setScrewColor] = useState<StandoffColor>("silver");
  const [withInstall, setWithInstall] = useState(false);
  const [tab, setTab] = useState<"specs" | "shipping" | "care" | "why">("specs");
  const [editing, setEditing] = useState(false);
  const add = useCart((s) => s.add);
  const pushRecent = useRecentlyViewed((s) => s.push);
  const recentIds = useRecentlyViewed((s) => s.ids);

  useEffect(() => {
    if (product?.id) pushRecent(product.id);
  }, [product?.id, pushRecent]);

  if (!product) return null;

  const screw = STANDOFF_OPTIONS.find((s) => s.id === screwColor) ?? STANDOFF_OPTIONS[0];
  const sizeList = sizesFor(product.orientation);
  const size = sizeList[sizeIdx] ?? sizeList[0];
  const installFee = installationFee(size);
  const total = size.price + (withInstall ? installFee : 0);

  const candidates = allProducts.filter((p) => p.id !== product.id && !p.isHidden);
  const related = [
    ...candidates.filter((p) => p.orientation === product.orientation && p.categorySlug === product.categorySlug),
    ...candidates.filter((p) => p.orientation === product.orientation && p.categorySlug !== product.categorySlug),
  ].slice(0, 4);
  const recentlyViewed = recentIds
    .filter((id) => id !== product.id)
    .map((id) => allProducts.find((p) => p.id === id))
    .filter((p): p is (typeof allProducts)[number] => !!p && !p.isHidden)
    .slice(0, 4);

  const handleAdd = () => {
    add({
      productId: product.id,
      sku: product.sku ?? "",
      name: product.name,
      image: product.image,
      orientation: product.orientation,
      sizeId: size.id,
      sizeLabel: size.label,
      basePrice: size.price,
      screwColor,
      screwColorLabel: screw.label,
      withInstallation: withInstall,
      installationFee: withInstall ? installFee : 0,
      unitPrice: total,
    });
    trackAddToCart({
      sku: product.sku,
      name: product.name,
      orientation: product.orientation,
      sizeId: size.id,
      unitPrice: total,
      withInstallation: withInstall,
    });
    toast.success(`${product.name} נוספה לעגלה`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 pb-28 md:px-8 md:py-14 md:pb-16">
      {isAdmin && (
        <div className="mb-6 flex items-center justify-between border border-hairline bg-gallery-surface px-4 py-3">
          <span className="flex items-center gap-2 text-xs text-foreground">
            <Sparkles className="h-4 w-4 text-bronze" aria-hidden="true" />
            מצב ניהול — שינויים מתעדכנים מיידית בקטלוג
          </span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex min-h-9 items-center gap-1.5 border border-obsidian bg-obsidian px-3 text-xs text-gallery-canvas"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            עריכת מוצר
          </button>
        </div>
      )}

      <nav aria-label="פירורי לחם" className="mb-6 text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">בית</Link> /{" "}
        <Link to="/shop" className="hover:text-foreground">קטלוג</Link> /{" "}
        <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-14">
        {/* Interactive Studio Sheen & Wall-Scale Room Preview */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <WallScalePreview
            src={product.image}
            alt={`${product.name} — ${PRODUCT_SPECS.materialShort} מבית ${BRAND_INFO.name}`}
            slug={product.slug}
            size={size}
            displayMode={product.displayMode}
            standoffColor={screwColor}
          />
        </div>

        {/* Product Details & Conversion */}
        <div>
          {product.style && (
            <p className="text-xs font-medium tracking-[0.16em] text-bronze">{product.style}</p>
          )}
          <h1 className="text-display-section mt-2 text-foreground">{product.name}</h1>

          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <div className="tabular-nums-bidi text-3xl font-medium text-foreground">
              <bdi dir="ltr">₪{total.toLocaleString("he-IL")}</bdi>
            </div>
            <span className="text-xs text-muted-foreground">כולל מע״מ (18%)</span>
          </div>
          {withInstall && (
            <p className="mt-1 text-xs text-muted-foreground tabular-nums-bidi">
              יצירה <bdi>₪{size.price.toLocaleString("he-IL")}</bdi> + התקנה מקצועית{" "}
              <bdi>₪{installFee.toLocaleString("he-IL")}</bdi>
            </p>
          )}

          <p className="mt-5 text-sm leading-relaxed text-ink-secondary md:text-base">{product.description}</p>

          {/* Orientation */}
          <div className="mt-7 border-t border-hairline pt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">פורמט היצירה</span>
              <Link to={orientationPath(product.orientation)} className="text-bronze underline underline-offset-4">
                לכל ה{orientationPluralLabel(product.orientation)}
              </Link>
            </div>
            <div className="mt-2 inline-flex items-center gap-2 border border-hairline bg-gallery-surface px-3 py-1.5 text-sm">
              <span
                aria-hidden="true"
                className="block w-3.5 border border-bronze"
                style={{ aspectRatio: product.orientation === "square" ? "1 / 1" : "4 / 5" }}
              />
              <span>{orientationLabel(product.orientation)}</span>
            </div>
          </div>

          {/* Size selector */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between text-sm">
              <h2 className="font-sans text-sm font-medium text-foreground">בחר מידה</h2>
              <span className="tabular-nums-bidi text-xs text-muted-foreground">
                <bdi dir="ltr">{size.w}×{size.h}</bdi> ס״מ · <bdi dir="ltr">₪{size.price.toLocaleString("he-IL")}</bdi>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {sizeList.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSizeIdx(i)}
                  aria-pressed={sizeIdx === i}
                  className={`min-h-14 border px-2.5 py-2 text-center transition-colors active:scale-[0.97] ${
                    sizeIdx === i
                      ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-bronze dark:bg-bronze dark:text-obsidian"
                      : "border-hairline bg-gallery-elevated text-foreground hover:border-bronze"
                  }`}
                >
                  <div className="tabular-nums-bidi text-xs font-medium"><bdi dir="ltr">{s.w}×{s.h}</bdi> ס״מ</div>
                  <div className={`tabular-nums-bidi mt-0.5 text-[11px] ${sizeIdx === i ? "opacity-85" : "text-muted-foreground"}`}>
                    <bdi dir="ltr">₪{s.price.toLocaleString("he-IL")}</bdi>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Reconciled Mounting Hardware: Exposed Stainless-Steel Standoff Bolts */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between text-sm">
              <h2 className="font-sans text-sm font-medium text-foreground">צבע ברגי סטנד־אוף (תלייה)</h2>
              <span className="text-xs text-muted-foreground">{screw.label}</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {STANDOFF_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScrewColor(opt.id)}
                  aria-label={`ברגי סטנד־אוף בגימור ${opt.label}`}
                  aria-pressed={screwColor === opt.id}
                  className={`inline-flex min-h-11 items-center gap-2 border py-1.5 ps-2 pe-4 text-sm transition-colors active:scale-[0.97] ${
                    screwColor === opt.id
                      ? "border-obsidian bg-gallery-surface text-foreground font-medium dark:border-bronze"
                      : "border-hairline hover:border-bronze"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 rounded-full ring-1 ring-black/15"
                    style={{ background: opt.swatch }}
                  />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {PRODUCT_SPECS.mountingDetail}
            </p>
          </div>

          {/* Optional Professional Installation */}
          <label
            className={`mt-6 flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
              withInstall ? "border-bronze bg-bronze-tint/60" : "border-hairline hover:border-bronze"
            }`}
          >
            <input
              type="checkbox"
              checked={withInstall}
              onChange={(e) => setWithInstall(e.target.checked)}
              className="mt-1 h-4 w-4 accent-bronze"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Wrench className="h-4 w-4 text-bronze" aria-hidden="true" />
                <span>הוסף התקנה מקצועית בבית</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground tabular-nums-bidi">
                תיאום מועד והרכבה על ידי מתקין מוסמך: <bdi>₪{INSTALLATION_STANDARD_ILS}</bdi> עד{" "}
                <bdi>70×100 ס״מ</bdi>, ו־<bdi>₪{INSTALLATION_LARGE_ILS}</bdi> מעל{" "}
                <bdi>70×100 ס״מ</bdi> (כולל מע״מ).
              </p>
            </div>
            <div className="shrink-0 text-end tabular-nums-bidi">
              <div className="text-[11px] text-muted-foreground">תוספת</div>
              <div className="text-sm font-semibold text-bronze">
                <bdi>+₪{installFee}</bdi>
              </div>
            </div>
          </label>

          {/* Upfront shipping notice (Zero Negative RPE) */}
          <p className="mt-4 flex items-center gap-2 text-xs text-ink-secondary tabular-nums-bidi">
            <Truck className="h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />
            <span>
              משלוח מבוטח <bdi>₪{SHIPPING_FEE_ILS}</bdi> · חינם מ־<bdi>₪{FREE_SHIPPING_THRESHOLD_ILS.toLocaleString("he-IL")}</bdi> · אספקה {LEAD_TIME_TEXT}
            </span>
          </p>

          <SignatureButton onClick={handleAdd} variant="primary" className="mt-5 w-full">
            <span className="tabular-nums-bidi">
              הוסף לעגלה · <bdi>₪{total.toLocaleString("he-IL")}</bdi>
            </span>
          </SignatureButton>

          <div className="mt-6 grid gap-3 border-t border-hairline pt-5 text-xs text-ink-secondary sm:grid-cols-3">
            <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-bronze" aria-hidden="true" />אקסטרה קליר 6 מ״מ</div>
            <div className="flex items-center gap-2"><Truck className="h-4 w-4 text-bronze" aria-hidden="true" />משלוח מבוטח</div>
            <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-bronze" aria-hidden="true" />ייצור במודיעין</div>
          </div>

          {/* Spec Tabs */}
          <div className="mt-10 border-t border-hairline pt-5">
            <div role="tablist" aria-label="פרטי היצירה" className="flex flex-wrap gap-x-6 gap-y-2 border-b border-hairline text-sm">
              {([
                ["specs", "מפרט"],
                ["why", "למה זכוכית"],
                ["care", "ניקוי וטיפול"],
                ["shipping", "משלוח והחזרות"],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`border-b-2 pb-2.5 text-sm transition-colors ${
                    tab === id ? "border-bronze text-foreground font-medium" : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-2.5 text-sm leading-relaxed text-ink-secondary">
              {tab === "specs" && (
                <>
                  <p className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />{PRODUCT_SPECS.material}</p>
                  <p className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />{PRODUCT_SPECS.printing}</p>
                  <p className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />{PRODUCT_SPECS.mountingShort}</p>
                  <p className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />{PRODUCT_SPECS.edgeFinish}</p>
                </>
              )}
              {tab === "why" && (
                <>
                  <p className="flex gap-2"><Award className="mt-1 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />זכוכית מחוסמת חזקה פי 5 מזכוכית רגילה ובטוחה לבית ולמשפחה.</p>
                  <p className="flex gap-2"><Sparkles className="mt-1 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />אקסטרה קליר משמר צבעים חיים ללא גוון ירקרק.</p>
                  <p className="flex gap-2"><ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />עמידה בפני לחות ושמש — מתאימה לסלון, מטבח וחדרי רחצה.</p>
                </>
              )}
              {tab === "care" && (
                <>
                  <p className="flex gap-2"><Droplet className="mt-1 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />ניקוי במטלית מיקרופייבר לחה בלבד — ללא חומרים שוחקים.</p>
                  <p className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />אם משתמשים בנוזל חלונות — לרסס על המטלית ולא ישירות על הזכוכית.</p>
                </>
              )}
              {tab === "shipping" && (
                <div className="space-y-2 tabular-nums-bidi">
                  <p>אספקה: {LEAD_TIME_TEXT} מרגע אישור ההזמנה.</p>
                  <p>עלות משלוח מבוטח: <bdi>₪{SHIPPING_FEE_ILS}</bdi> (חינם בהזמנת מוצרים מעל <bdi>₪{FREE_SHIPPING_THRESHOLD_ILS.toLocaleString("he-IL")}</bdi>).</p>
                  <p>
                    מדיניות ביטול והחזרות: פריטי קטלוג סטנדרטיים ניתנים לביטול עד 14 יום בהתאם לחוק הגנת הצרכן; הדפסות בעיצוב אישי מיוצרות לפי דרישת לקוח.{" "}
                    <Link to="/cancel-order" className="text-bronze underline underline-offset-4">לטופס ביטול עסקה</Link>.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24 border-t border-hairline pt-14">
          <h2 className="text-display-section mb-8 text-foreground">{orientationPluralLabel(product.orientation)} נוספות</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {recentlyViewed.length > 0 && (
        <section className="mt-20 border-t border-hairline pt-14">
          <h2 className="text-display-section mb-8 text-foreground">צפית לאחרונה</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewed.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {editing && <EditProductDialog product={product} onClose={() => setEditing(false)} />}
    </div>
  );
}
