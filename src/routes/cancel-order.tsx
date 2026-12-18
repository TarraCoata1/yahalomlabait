import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Loader2, AlertCircle } from "lucide-react";
import { BRAND_INFO, PRODUCT_SPECS } from "@/data/pricing";
import { breadcrumbSchema, canonicalLink, localizedMeta } from "@/lib/seo";
import { SignatureButton } from "@/components/site/SignatureButton";

export const Route = createFileRoute("/cancel-order")({
  head: () => ({
    meta: localizedMeta({
      title: `ביטול עסקה | ${BRAND_INFO.name}`,
      description: `טופס ומידע על ביטול עסקה בהתאם לחוק הגנת הצרכן באתר ${BRAND_INFO.name}.`,
      path: "/cancel-order",
    }),
    links: canonicalLink("/cancel-order"),
    scripts: [
      breadcrumbSchema([
        { name: "בית", path: "/" },
        { name: "ביטול עסקה", path: "/cancel-order" },
      ]),
    ],
  }),
  component: CancelOrderPage,
});

function CancelOrderPage() {
  const [form, setForm] = useState({
    orderNumber: "",
    name: "",
    email: "",
    phone: "",
    itemType: "standard_catalog" as "standard_catalog" | "custom_print" | "unsure",
    reason: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/cancel-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; request_id?: string };
      if (!res.ok) throw new Error(body.error || "שליחת בקשת הביטול נכשלה.");
      setSentId(body.request_id ?? "ok");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 md:px-8 md:py-20">
      <p className="text-xs font-medium tracking-[0.18em] text-copper-deep">חוק הגנת הצרכן</p>
      <h1 className="text-display-section mt-3 text-foreground">ביטול עסקה</h1>
      <p className="mt-4 text-sm leading-relaxed text-ink-secondary md:text-base">
        בהתאם להוראות חוק הגנת הצרכן, ניתן להגיש בקשת ביטול עסקה ישירות כאן, במייל{" "}
        <a href={`mailto:${BRAND_INFO.email}`} className="text-copper-deep underline underline-offset-4"><bdi dir="ltr">{BRAND_INFO.email}</bdi></a>{" "}
        או בטלפון{" "}
        <a href={`tel:${BRAND_INFO.phoneE164}`} className="text-copper-deep underline underline-offset-4"><bdi dir="ltr">{BRAND_INFO.phoneDisplay}</bdi></a>.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-hairline bg-gallery-surface p-5 text-sm">
          <h2 className="font-display text-lg text-foreground">פריטי קטלוג סטנדרטיים</h2>
          <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
            ניתן לבטל רכישת פריט קטלוג סטנדרטי בתוך {PRODUCT_SPECS.returnWindowDays} ימים מיום קבלת המוצר או קבלת מסמך הגילוי, לפי המאוחר, בהתאם לחוק הגנת הצרכן.
          </p>
        </div>
        <div className="rounded-2xl border border-hairline bg-gallery-surface p-5 text-sm">
          <h2 className="font-display text-lg text-foreground">הדפסות בעיצוב אישי</h2>
          <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
            מוצרים שיוצרו במיוחד לפי קובץ או מידות ייחודיות שהעלה הלקוח אינם ניתנים לביטול לאחר תחילת הייצור, בהתאם לחריגים הקבועים בחוק. בכל מקרה של פגם ייצור או נזק במשלוח — אנו מחליפים על חשבוננו.
          </p>
        </div>
      </div>

      {sentId ? (
        <div className="rounded-3xl mt-10 border border-copper-deep bg-copper-tint/50 p-8 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-copper-deep text-copper-deep">
            <Check className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl text-foreground">בקשת הביטול התקבלה</h2>
          <p className="mt-2 text-sm text-ink-secondary">
            צוות הסטודיו ייצור עמכם קשר להשלמת הטיפול. מספר פנייה:{" "}
            <bdi className="font-medium text-foreground">{sentId.slice(0, 8)}</bdi>
          </p>
          <Link to="/" className="signature-btn signature-btn-secondary mt-6">חזרה לדף הבית</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="rounded-3xl mt-10 space-y-4 border border-hairline bg-gallery-elevated p-6 sm:p-8">
          <h2 className="font-display text-2xl text-foreground">טופס הודעת ביטול עסקה</h2>
          {error && (
            <div role="alert" className="rounded-xl flex items-start gap-2 border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1.5 block text-xs font-medium text-ink-secondary">מספר הזמנה *</span>
              <input
                required
                value={form.orderNumber}
                onChange={(e) => setForm((f) => ({ ...f, orderNumber: e.target.value }))}
                className="rounded-xl h-11 w-full border border-hairline bg-gallery-canvas px-3 outline-none focus:border-copper-deep"
                dir="ltr"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block text-xs font-medium text-ink-secondary">שם מלא *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="rounded-xl h-11 w-full border border-hairline bg-gallery-canvas px-3 outline-none focus:border-copper-deep"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block text-xs font-medium text-ink-secondary">אימייל *</span>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="rounded-xl h-11 w-full border border-hairline bg-gallery-canvas px-3 outline-none focus:border-copper-deep"
                dir="ltr"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block text-xs font-medium text-ink-secondary">טלפון *</span>
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="rounded-xl h-11 w-full border border-hairline bg-gallery-canvas px-3 outline-none focus:border-copper-deep"
                dir="ltr"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="mb-1.5 block text-xs font-medium text-ink-secondary">סוג הפריט</span>
            <select
              value={form.itemType}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  itemType: e.target.value as "standard_catalog" | "custom_print" | "unsure",
                }))
              }
              className="rounded-xl h-11 w-full border border-hairline bg-gallery-canvas px-3 outline-none focus:border-copper-deep"
            >
              <option value="standard_catalog">פריט מהקטלוג</option>
              <option value="custom_print">הדפסה בעיצוב אישי</option>
              <option value="unsure">לא בטוח</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="mb-1.5 block text-xs font-medium text-ink-secondary">הערות נוספות (אופציונלי)</span>
            <textarea
              rows={3}
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              className="rounded-xl w-full border border-hairline bg-gallery-canvas p-3 outline-none focus:border-copper-deep"
            />
          </label>

          <SignatureButton type="submit" disabled={submitting} className="w-full sm:w-auto">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {submitting ? "שולח בקשה…" : "שליחת הודעת ביטול עסקה"}
          </SignatureButton>
        </form>
      )}
    </article>
  );
}
