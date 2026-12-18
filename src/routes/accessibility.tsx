import { createFileRoute, Link } from "@tanstack/react-router";
import { BRAND_INFO } from "@/data/pricing";
import { breadcrumbSchema, canonicalLink, localizedMeta } from "@/lib/seo";

export const Route = createFileRoute("/accessibility")({
  head: () => ({
    meta: localizedMeta({
      title: `הצהרת נגישות | ${BRAND_INFO.name}`,
      description: `הצהרת נגישות נייטיב בהתאם לתקן ישראלי ת״י 5568 ו־WCAG 2.2 AA באתר ${BRAND_INFO.name}.`,
      path: "/accessibility",
    }),
    links: canonicalLink("/accessibility"),
    scripts: [
      breadcrumbSchema([
        { name: "בית", path: "/" },
        { name: "הצהרת נגישות", path: "/accessibility" },
      ]),
    ],
  }),
  component: AccessibilityPage,
});

function AccessibilityPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 md:px-8 md:py-20">
      <p className="text-xs font-medium tracking-[0.18em] text-copper-deep">ת״י 5568 · WCAG 2.2 AA</p>
      <h1 className="text-display-section mt-3 text-foreground">הצהרת נגישות</h1>
      <p className="mt-4 text-sm leading-relaxed text-ink-secondary md:text-base">
        ב<strong>{BRAND_INFO.name}</strong> אנו רואים חשיבות עליונה במתן חוויית גלישה נגישה ושוויונית לכל אדם. הנגישות באתר מוטמעת באופן ישיר (Native) בקוד, במבנה הסמנטי ובמערכת הצבעים — ללא תוספי צד־שלישי מסוג Overlay.
      </p>

      <section className="mt-10 space-y-6 border-t border-hairline pt-8 text-sm leading-relaxed text-ink-secondary">
        <div>
          <h2 className="font-display text-2xl text-foreground">התאמות הנגישות שבוצעו באתר</h2>
          <ul className="mt-3 list-disc space-y-2 ps-5">
            <li>עמידה בהנחיות WCAG 2.2 ברמה AA ובתקן הישראלי ת״י 5568.</li>
            <li>ניווט מלא במקלדת, כולל קישור דילוג לתוכן המרכזי, מיקוד גלוי וברור, וסגירת מגירות במקש Esc.</li>
            <li>שפה עברית מלאה ותמיכה טבעית בכיווניות RTL עם CSS Logical Properties.</li>
            <li>תמיכה בהגדלה עד 200% באמצעות הדפדפן ללא אובדן תוכן או גלילה אופקית.</li>
            <li>ניגודיות צבעים מכוילת לטקסט ולרכיבי ממשק, והודעות מערכת מונגשות באמצעות אזורי <code>aria-live</code>.</li>
            <li>כיבוד מלא של הגדרת המערכת להפחתת תנועה (<code>prefers-reduced-motion</code>).</li>
            <li>שטחי לחיצה מינימליים נוחים במובייל ובדסקטופ.</li>
          </ul>
        </div>

        <div>
          <h2 className="font-display text-2xl text-foreground">מצאתם תקלת נגישות?</h2>
          <p className="mt-2">
            נשמח לקבל כל פנייה ולתקן בהקדם האפשרי. ניתן לפנות ישירות לסטודיו:
          </p>
          <ul className="mt-3 space-y-1.5">
            <li>טלפון: <a href={`tel:${BRAND_INFO.phoneE164}`} className="text-copper-deep underline underline-offset-4"><bdi dir="ltr">{BRAND_INFO.phoneDisplay}</bdi></a></li>
            <li>אימייל: <a href={`mailto:${BRAND_INFO.email}`} className="text-copper-deep underline underline-offset-4"><bdi dir="ltr">{BRAND_INFO.email}</bdi></a></li>
            <li>או דרך <Link to="/contact" className="text-copper-deep underline underline-offset-4">עמוד יצירת הקשר</Link>.</li>
          </ul>
        </div>

        <p className="border-t border-hairline pt-4 text-xs text-muted-foreground">
          הצהרת הנגישות עודכנה לאחרונה בדצמבר 2026.
        </p>
      </section>
    </article>
  );
}
