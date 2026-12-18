import { createFileRoute, Link } from "@tanstack/react-router";
import { BRAND_INFO, FROM_PRICE } from "@/data/pricing";
import { breadcrumbSchema, canonicalLink, localizedMeta } from "@/lib/seo";

export const Route = createFileRoute("/guides/glass-art-size-guide")({
  head: () => ({
    meta: localizedMeta({
      title: `איך לבחור מידת תמונת זכוכית לרהיטים ולסלון | ${BRAND_INFO.name}`,
      description:
        "נוסחת המעצבים להתאמת תמונות זכוכית לרהיטים בבית — ספה, מזנון, פינת אוכל וחדר שינה (60%–75% מרוחב הרהיט), עם טבלת המרות מלאה.",
      path: "/guides/glass-art-size-guide",
      type: "article",
    }),
    links: canonicalLink("/guides/glass-art-size-guide"),
    scripts: [
      breadcrumbSchema([
        { name: "בית", path: "/" },
        { name: "מדריך בחירת מידה", path: "/guides/glass-art-size-guide" },
      ]),
    ],
  }),
  component: SizeGuidePage,
});

function SizeGuidePage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 md:px-8 md:py-20">
      <p className="text-xs font-medium tracking-[0.18em] text-copper-deep">מדריך רכישה</p>
      <h1 className="text-display-section mt-3 text-foreground">
        איך להתאים תמונת זכוכית לרהיטים בבית — ספה, מזנון, פינת אוכל וחדר שינה
      </h1>
      <p className="mt-4 border-s-2 border-copper-deep ps-4 text-base leading-relaxed text-foreground">
        <strong>תשובה קצרה:</strong> רוחב תמונת זכוכית מעל ספה, מזנון או מיטה צריך להיות בין 60% ל־75% מרוחב הרהיט, ותלוי בגובה של 15–25 ס״מ מעל המשענת או המשטח. כך היצירה משלימה את הרהיטים ומאזנת את הקיר בלי להיבלע ובלי לחרוג מקווי הרהיט.
      </p>

      <section className="mt-10 space-y-6">
        <h2 className="font-display text-2xl text-foreground">טבלת המידות המומלצות לפי רוחב ספה / מזנון</h2>
        <div className="overflow-x-auto border border-hairline">
          <table className="w-full text-start text-sm tabular-nums-bidi">
            <thead className="border-b border-hairline bg-gallery-surface text-xs font-semibold text-foreground">
              <tr>
                <th className="px-4 py-3 text-start">רוחב רהיט (ספה / מזנון / קונסולה)</th>
                <th className="px-4 py-3 text-start">מידה מלבנית מומלצת</th>
                <th className="px-4 py-3 text-start">חלופה מרובעת</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline text-ink-secondary">
              <tr><td className="px-4 py-3"><bdi>140–160 ס״מ</bdi></td><td className="px-4 py-3"><bdi dir="ltr">60×90 ס״מ</bdi> / <bdi dir="ltr">70×100 ס״מ</bdi></td><td className="px-4 py-3"><bdi dir="ltr">80×80 ס״מ</bdi></td></tr>
              <tr><td className="px-4 py-3"><bdi>180–210 ס״מ</bdi></td><td className="px-4 py-3"><bdi dir="ltr">80×120 ס״מ</bdi> / <bdi dir="ltr">70×140 ס״מ</bdi></td><td className="px-4 py-3"><bdi dir="ltr">100×100 ס״מ</bdi></td></tr>
              <tr><td className="px-4 py-3"><bdi>220–260 ס״מ</bdi></td><td className="px-4 py-3"><bdi dir="ltr">100×150 ס״מ</bdi> / <bdi dir="ltr">80×160 ס״מ</bdi></td><td className="px-4 py-3">זוג <bdi dir="ltr">80×80 ס״מ</bdi></td></tr>
              <tr><td className="px-4 py-3"><bdi>270+ ס״מ</bdi></td><td className="px-4 py-3"><bdi dir="ltr">100×200 ס״מ</bdi></td><td className="px-4 py-3">שלישייה <bdi dir="ltr">70×70 ס״מ</bdi></td></tr>
            </tbody>
          </table>
        </div>

        <h2 className="pt-4 font-display text-2xl text-foreground">התאמה לפי חלל וריהוט בבית</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="border border-hairline bg-gallery-surface/40 p-5">
            <h3 className="font-display text-lg text-foreground">סלון — מעל הספה</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
              בחרו יצירה מלבנית אופקית או זוג יצירות מרובעות במרווח של 5–8 ס״מ ביניהן. שמרו על מרחק של כ־20 ס״מ מעל גב הספה.
            </p>
          </div>
          <div className="border border-hairline bg-gallery-surface/40 p-5">
            <h3 className="font-display text-lg text-foreground">מזנון וקונסולת כניסה</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
              מעל מזנון צר (<bdi>120–160 ס״מ</bdi>) מתאימה יצירה במידה <bdi dir="ltr">60×90</bdi> או <bdi dir="ltr">70×100 ס״מ</bdi> — עם מרווח נושם לעציצים ופריטי נוי.
            </p>
          </div>
          <div className="border border-hairline bg-gallery-surface/40 p-5">
            <h3 className="font-display text-lg text-foreground">פינת אוכל</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
              מקמו את מרכז היצירה בגובה העין בעמידה (~<bdi>150 ס״מ</bdi> מהרצפה). זכוכית אקסטרה קליר קלה לניקוי גם בסביבת אירוח ומזון.
            </p>
          </div>
          <div className="border border-hairline bg-gallery-surface/40 p-5">
            <h3 className="font-display text-lg text-foreground">חדר שינה</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
              מעל מיטה זוגית (<bdi>160–180 ס״מ</bdi>) מומלצות מידות <bdi dir="ltr">70×100</bdi>, <bdi dir="ltr">80×120</bdi> או שלישיית יצירות קטנות בגוונים שקטים.
            </p>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-ink-secondary">
          בכל עמוד מוצר ב{BRAND_INFO.name} (החל מ־<bdi dir="ltr">₪{FROM_PRICE}</bdi>) תוכלו לעבור ל<strong>תצוגה על קיר</strong> ולראות את המידה הנבחרת ביחס מדויק לספה באורך 240 ס״מ על שלושה גווני קיר.
        </p>

        <div className="flex flex-wrap gap-3 pt-4">
          <Link to="/shop" className="signature-btn signature-btn-primary">לקטלוג היצירות</Link>
          <Link to="/custom" className="signature-btn signature-btn-secondary">שאלון התאמה לחלל</Link>
        </div>
      </section>
    </article>
  );
}
