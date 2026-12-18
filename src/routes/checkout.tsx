import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Lock, Check, Truck, Store, Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import { useCart, cartTotal, cartInstallationTotal } from "@/lib/cart";
import { siteSettingsQuery, type PaymentMethodConfig } from "@/lib/site-settings";
import { pageSeoQuery, buildSeoHead } from "@/lib/page-seo";
import { orientationLabel } from "@/lib/catalog";
import {
  FREE_SHIPPING_THRESHOLD_ILS,
  SHIPPING_FEE_ILS,
  calculateShippingFee,
} from "@/data/pricing";
import { LegalConsentCheckbox, MarketingConsentCheckbox } from "@/components/site/ConsentCheckboxes";
import { readMarketingConsent, writeMarketingConsent } from "@/lib/consent";
import { SignatureButton } from "@/components/site/SignatureButton";
import { BrandWordmark } from "@/components/site/BrandWordmark";
import { toast } from "sonner";

export const Route = createFileRoute("/checkout")({
  loader: ({ context }) => context.queryClient.ensureQueryData(pageSeoQuery("/checkout")),
  head: ({ loaderData }) => buildSeoHead({ routePath: "/checkout", seo: loaderData ?? null }),
  component: Checkout,
});

type FulfillmentType = "shipping" | "pickup";

function Checkout() {
  const { items, clear } = useCart();
  const { data: settings } = useQuery(siteSettingsQuery);

  const pickupEnabled = !!settings?.pickup_enabled;
  const [fulfillment, setFulfillment] = useState<FulfillmentType>("shipping");

  // Cash needs an in-person handover: self-pickup or an installation visit (mirrored in guest-checkout).
  const hasInstall = items.some((i) => i.withInstallation);
  const cashAllowed = fulfillment === "pickup" || hasInstall;
  const enabledMethods: PaymentMethodConfig[] = useMemo(() => {
    const base = settings?.payment_methods ?? [];
    return base.filter((m) => {
      if (!m.enabled) return false;
      if (m.id === "cash" && !cashAllowed) return false;
      return true;
    });
  }, [settings, cashAllowed]);

  const subtotal = cartTotal(items);
  const installationTotal = cartInstallationTotal(items);
  const productSubtotal = subtotal - installationTotal;
  const shippingFee = calculateShippingFee(productSubtotal, fulfillment);
  const total = subtotal + shippingFee;

  const [method, setMethod] = useState<string>("");
  const selected = enabledMethods.find((m) => m.id === method) ?? enabledMethods[0] ?? null;

  useEffect(() => {
    if (!method && enabledMethods[0]) setMethod(enabledMethods[0].id);
  }, [enabledMethods, method]);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    street: "",
    city: "",
    zip: "",
    notes: "",
  });
  const setField = <K extends keyof typeof form>(k: K, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const [legalConsent, setLegalConsent] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  useEffect(() => {
    setMarketingConsent(readMarketingConsent());
  }, []);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<null | {
    method: PaymentMethodConfig | null;
    orderNumber: number | null;
    total: number;
  }>(null);

  if (done) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-copper-deep bg-copper-tint text-copper-deep">
          <Check className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-display-section mt-6 text-foreground">ההזמנה התקבלה</h1>
        {done.orderNumber != null && (
          <p className="mt-2 text-sm text-muted-foreground tabular-nums-bidi">
            מספר הזמנה:{" "}
            <span className="font-medium text-foreground">
              <bdi dir="ltr">#{done.orderNumber}</bdi>
            </span>
          </p>
        )}
        <p className="mt-2 text-sm text-muted-foreground tabular-nums-bidi">
          סה״כ לתשלום (כולל מע״מ): <bdi className="font-semibold text-foreground">₪{done.total.toLocaleString("he-IL")}</bdi>
        </p>
        <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
          תודה על ההזמנה מ<BrandWordmark sparkle={false} className="font-display font-bold" />. צוות הסטודיו ייצור עמך קשר בהקדם לאישור הפרטים ולתחילת הייצור.
        </p>
        {done.method?.instructions && (
          <div className="rounded-2xl mt-6 border border-hairline bg-gallery-surface p-5 text-start">
            <p className="text-xs font-medium text-copper-deep">הנחיות לתשלום — {done.method.label}</p>
            <p className="mt-2 whitespace-pre-line text-sm text-ink-secondary">{done.method.instructions}</p>
          </div>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <SignatureButton to="/shop" variant="primary">חזרה לקטלוג</SignatureButton>
          <SignatureButton to="/" variant="secondary">לדף הבית</SignatureButton>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-foreground">העגלה ריקה</h1>
        <p className="mt-2 text-sm text-muted-foreground">הוסיפו יצירות מהקטלוג לפני המעבר לתשלום.</p>
        <SignatureButton to="/shop" variant="primary" className="mt-6">לקטלוג היצירות</SignatureButton>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selected) {
      setErrorMsg("יש לבחור אמצעי תשלום.");
      return;
    }
    if (!legalConsent) {
      setErrorMsg("יש לאשר את התקנון ומדיניות הפרטיות להמשך.");
      return;
    }
    if (fulfillment === "shipping" && (!form.street.trim() || !form.city.trim())) {
      setErrorMsg("יש למלא כתובת מלאה (רחוב ועיר) למשלוח.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/guest-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((it) => ({
            product_id: it.productId,
            orientation: it.orientation,
            size_id: it.sizeId,
            size_label: it.sizeLabel,
            screw_color: it.screwColor,
            with_installation: it.withInstallation,
            quantity: it.qty,
            customization: {
              orientation: it.orientation,
              screw_color_label: it.screwColorLabel,
              attachments: it.attachments ?? [],
            },
          })),
          customer: {
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
          },
          fulfillment,
          shipping_address:
            fulfillment === "shipping"
              ? { street: form.street.trim(), city: form.city.trim(), zip: form.zip.trim() }
              : null,
          payment_method: selected.id,
          payment_label: selected.label,
          notes: form.notes.trim(),
          legal_consent: true,
          marketing_consent: marketingConsent,
        }),
      });

      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        order_number?: number;
        total?: number;
        payment_redirect_url?: string | null;
      };

      if (!res.ok) {
        throw new Error(body.error || "שליחת ההזמנה נכשלה. הפרטים נשמרו — נסו שוב.");
      }

      writeMarketingConsent(marketingConsent);
      clear();

      if (body.payment_redirect_url) {
        window.location.href = body.payment_redirect_url;
        return;
      }

      setDone({
        method: selected,
        orderNumber: body.order_number ?? null,
        total: body.total ?? total,
      });
    } catch (err) {
      const msg = (err as Error).message;
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:px-8 md:py-16">
      <h1 className="text-display-section text-foreground">השלמת הזמנה (אורח)</h1>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="h-3.5 w-3.5 text-copper-deep" aria-hidden="true" />
        רכישה מאובטחת ללא צורך ביצירת חשבון
      </p>

      {errorMsg && (
        <div role="alert" className="rounded-xl mt-6 flex items-start gap-2.5 border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={submit} className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          {/* Contact (3 fields) */}
          <section aria-labelledby="contact-h" className="rounded-2xl border border-hairline bg-gallery-elevated p-6">
            <h2 id="contact-h" className="font-display text-xl text-foreground">פרטי קשר</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="שם מלא" required value={form.name} onChange={(v) => setField("name", v)} autoComplete="name" />
              <Field label="טלפון" type="tel" required placeholder="050-000-0000" value={form.phone} onChange={(v) => setField("phone", v)} autoComplete="tel" dir="ltr" />
              <Field label="אימייל" type="email" required className="sm:col-span-2" value={form.email} onChange={(v) => setField("email", v)} autoComplete="email" dir="ltr" />
            </div>
          </section>

          {/* Fulfillment & Address (3-4 fields) */}
          <section aria-labelledby="fulfill-h" className="rounded-2xl border border-hairline bg-gallery-elevated p-6">
            <h2 id="fulfill-h" className="font-display text-xl text-foreground">שיטת אספקה</h2>
            <div className={`mt-4 grid gap-2 ${pickupEnabled ? "sm:grid-cols-2" : ""}`} role="radiogroup" aria-labelledby="fulfill-h">
              <FulfillmentOption
                selected={fulfillment === "shipping"}
                onClick={() => setFulfillment("shipping")}
                icon={Truck}
                title="משלוח מבוטח"
                subtitle={
                  productSubtotal >= FREE_SHIPPING_THRESHOLD_ILS
                    ? "משלוח חינם להזמנה זו"
                    : `₪${SHIPPING_FEE_ILS} · חינם מ־₪${FREE_SHIPPING_THRESHOLD_ILS.toLocaleString("he-IL")}`
                }
              />
              {pickupEnabled && (
                <FulfillmentOption
                  selected={fulfillment === "pickup"}
                  onClick={() => setFulfillment("pickup")}
                  icon={Store}
                  title="איסוף עצמי ממודיעין"
                  subtitle={settings?.pickup_address || "ללא עלות (₪0)"}
                />
              )}
            </div>
            {fulfillment === "shipping" && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="רחוב ומספר" required className="sm:col-span-2" value={form.street} onChange={(v) => setField("street", v)} autoComplete="street-address" />
                <Field label="עיר" required value={form.city} onChange={(v) => setField("city", v)} autoComplete="address-level2" />
                <Field label="מיקוד (אופציונלי)" value={form.zip} onChange={(v) => setField("zip", v)} autoComplete="postal-code" dir="ltr" />
                <Field label="הערות לסטודיו או לשליח (אופציונלי)" className="sm:col-span-2" value={form.notes} onChange={(v) => setField("notes", v)} />
              </div>
            )}
          </section>

          {/* Payment */}
          <section aria-labelledby="pay-h" className="rounded-2xl border border-hairline bg-gallery-elevated p-6">
            <h2 id="pay-h" className="font-display text-xl text-foreground">אמצעי תשלום</h2>
            {enabledMethods.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">אין כרגע אמצעי תשלום פעילים. יש לפנות אלינו להשלמת ההזמנה.</p>
            ) : (
              <div className="mt-4 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-labelledby="pay-h">
                {enabledMethods.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={selected?.id === m.id}
                    onClick={() => setMethod(m.id)}
                    className={`rounded-2xl flex min-h-16 flex-col items-start justify-center gap-1 border p-3.5 text-start text-sm transition-colors ${
                      selected?.id === m.id
                        ? "border-obsidian bg-gallery-surface font-medium dark:border-copper-deep"
                        : "border-hairline hover:border-copper-deep"
                    }`}
                  >
                    <span>{m.label}</span>
                    {m.instructions && <span className="line-clamp-2 text-[11px] font-normal text-muted-foreground">{m.instructions}</span>}
                  </button>
                ))}
              </div>
            )}
            <p className="mt-4 text-xs text-muted-foreground">
              תשלום בכרטיס אשראי / Apple Pay / Google Pay יופעל מיידית עם חיבור סליקת Grow/Meshulam; עד אז ההזמנה נשמרת ונציג הסטודיו מאשר עמכם את התשלום.
            </p>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-hairline bg-gallery-surface p-6">
            <h2 className="font-display text-xl text-foreground">סיכום ההזמנה</h2>
            <ul className="mt-4 max-h-72 divide-y divide-hairline overflow-y-auto">
              {items.map((it) => (
                <li key={it.key} className="flex gap-3 py-3">
                  <img src={it.image} alt="" className="rounded-xl h-14 w-14 shrink-0 border border-hairline object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-foreground">{it.name}</div>
                    <div className="tabular-nums-bidi text-xs text-muted-foreground">
                      {orientationLabel(it.orientation)} · <bdi dir="ltr">{it.sizeLabel}</bdi> · סטנד־אוף {it.screwColorLabel} · ×{it.qty}
                    </div>
                    {it.withInstallation && <div className="text-xs text-copper-deep">כולל התקנה מקצועית</div>}
                  </div>
                  <div className="tabular-nums-bidi text-sm font-medium text-foreground">
                    <bdi dir="ltr">₪{(it.unitPrice * it.qty).toLocaleString("he-IL")}</bdi>
                  </div>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2 border-t border-hairline pt-4 text-sm tabular-nums-bidi">
              <div className="flex justify-between text-muted-foreground">
                <dt>מוצרים</dt>
                <dd className="text-foreground"><bdi dir="ltr">₪{productSubtotal.toLocaleString("he-IL")}</bdi></dd>
              </div>
              {installationTotal > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <dt>התקנה מקצועית</dt>
                  <dd className="text-foreground"><bdi dir="ltr">₪{installationTotal.toLocaleString("he-IL")}</bdi></dd>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <dt>{fulfillment === "pickup" ? "איסוף עצמי" : "משלוח מבוטח"}</dt>
                <dd className={shippingFee === 0 ? "font-medium text-success" : "text-foreground"}>
                  {shippingFee === 0 ? "חינם" : <bdi dir="ltr">₪{shippingFee}</bdi>}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-hairline pt-3 text-base font-medium text-foreground">
                <dt>סה״כ לתשלום (כולל מע״מ)</dt>
                <dd className="text-xl"><bdi dir="ltr">₪{total.toLocaleString("he-IL")}</bdi></dd>
              </div>
            </dl>

            <div className="mt-5 space-y-2">
              <LegalConsentCheckbox checked={legalConsent} onChange={setLegalConsent} context="purchase" />
              <MarketingConsentCheckbox checked={marketingConsent} onChange={setMarketingConsent} />
            </div>

            <SignatureButton
              type="submit"
              disabled={submitting || !selected || !legalConsent}
              className="mt-5 w-full"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="tabular-nums-bidi">
                {submitting ? (
                  "שולח הזמנה…"
                ) : (
                  <>
                    להשלמת הזמנה מאובטחת · <bdi dir="ltr">₪{total.toLocaleString("he-IL")}</bdi>
                  </>
                )}
              </span>
              {!submitting && <ArrowLeft className="cta-arrow h-4 w-4" aria-hidden="true" />}
            </SignatureButton>

            <p className="mt-3 text-center text-xs text-muted-foreground">
              למידע על ביטול עסקה:{" "}
              <Link to="/cancel-order" className="text-copper-deep underline underline-offset-4">
                מדיניות וטופס ביטול
              </Link>
              .
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

function FulfillmentOption({
  selected, onClick, icon: Icon, title, subtitle,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`rounded-2xl flex min-h-16 items-start gap-3 border p-4 text-start transition-colors ${
        selected ? "border-obsidian bg-gallery-surface dark:border-copper-deep" : "border-hairline hover:border-copper-deep"
      }`}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-copper-deep" aria-hidden />
      <div>
        <div className="text-sm font-medium text-foreground">{title}</div>
        <div className="tabular-nums-bidi text-xs text-muted-foreground">{subtitle}</div>
      </div>
    </button>
  );
}

function Field({
  label, className = "", value, onChange, ...rest
}: {
  label: string;
  className?: string;
  value?: string;
  onChange?: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-ink-secondary">
        {label}
        {rest.required && <span className="text-copper-deep"> *</span>}
      </span>
      <input
        {...rest}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="rounded-xl h-11 w-full border border-hairline bg-gallery-canvas px-3 text-sm outline-none transition-colors focus:border-copper-deep"
      />
    </label>
  );
}
