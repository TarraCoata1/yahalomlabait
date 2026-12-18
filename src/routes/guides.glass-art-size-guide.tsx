import { createFileRoute, Link } from "@tanstack/react-router";
import { BRAND_INFO, FROM_PRICE } from "@/data/pricing";
import { breadcrumbSchema, canonicalLink, localizedMeta } from "@/lib/seo";

export const Route = createFileRoute("/guides/glass-art-size-guide")({
  head: () => ({
    meta: localizedMeta({
      title: `איך לבחור מידת תמונת זכוכית לסלון | ${BRAND_INFO.name}`,
      description:
        "נוסחת המעצבים לבחירת מידת תמונת זכוכית מעל ספה (60%–75% מרוחב הרהיט), טבלת המרות מהירה והמלצות לפי גודל קיר.",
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
      <p className="text-xs font-medium tracking-[0.18em] text-bronze">מדריך רכישה</p>
      <h1 className="text-display-section mt-3 text-foreground">איך לבחור מידת תמונת זכוכית לסלון מעל הספה</h1>
      <p className="mt-4 border-s-2 border-bronze ps-4 text-base leading-relaxed text-foreground">
        <strong>תשובה קצרה:</strong> רוחב תמונת זכוכית מעל ספה צריך להיות בין 60% ל־75% מרוחב הספה, ותלוי בגובה של 15–25 ס״מ מעל המשענת. כך היצירה מאזנת את הקיר בלי להיבלע ובלי לבלוט מעבר לקווי הרהיט.
      </p>

      <section className="mt-10 space-y-6">
        <h2 className="font-display text-2xl text-foreground">טבלת המידות המומלצות לפי רוחב ספה</h2>
        <div className="overflow-x-auto border border-hairline">
          <table className="w-full text-start text-sm tabular-nums-bidi">
            <thead className="border-b border-hairline bg-gallery-surface text-xs font-semibold text-foreground">
              <tr>
                <th className="px-4 py-3 text-start">רוחב ספה / קונסולה</th>
                <th className="px-4 py-3 text-start">מידה מלבנית מומלצת</th>
                <th className="px-4 py-3 text-start">חלופה מרובעת</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline text-ink-secondary">
              <tr><td className="px-4 py-3"><bdi>140–160 ס״מ</bdi></td><td className="px-4 py-3"><bdi>60×90 ס״מ</bdi> / <bdi>70×100 ס״מ</bdi></td><td className="px-4 py-3"><bdi>80×80 ס״מ</bdi></td></tr>
              <tr><td className="px-4 py-3"><bdi>180–210 ס״מ</bdi></td><td className="px-4 py-3"><bdi>80×120 ס״מ</bdi> / <bdi>70×140 ס״מ</bdi></td><td className="px-4 py-3"><bdi>100×100 ס״מ</bdi></td></tr>
              <tr><td className="px-4 py-3"><bdi>220–260 ס״מ</bdi></td><td className="px-4 py-3"><bdi>100×150 ס״מ</bdi> / <bdi>80×160 ס״מ</bdi></td><td className="px-4 py-3">זוג <bdi>80×80 ס״מ</bdi></td></tr>
              <tr><td className="px-4 py-3"><bdi>270+ ס״מ</bdi></td><td className="px-4 py-3"><bdi>100×200 ס״מ</bdi></td><td className="px-4 py-3">שלישייה <bdi>70×70 ס״מ</bdi></td></tr>
            </tbody>
          </table>
        </div>

        <p className="text-sm leading-relaxed text-ink-secondary">
          בכל עמוד מוצר ב{BRAND_INFO.name} (החל מ־<bdi>₪{FROM_PRICE}</bdi>) תוכלו לעבור ל<strong>תצוגה על קיר</strong> ולראות את המידה הנבחרת ביחס מדויק לספה באורך 240 ס״מ על שלושה גווני קיר.
        </p>

        <div className="flex flex-wrap gap-3 pt-4">
          <Link to="/shop" className="signature-btn signature-btn-primary">לקטלוג היצירות</Link>
          <Link to="/custom" className="signature-btn signature-btn-secondary">שאלון התאמה לחלל</Link>
        </div>
      </section>
    </article>
  );
}
