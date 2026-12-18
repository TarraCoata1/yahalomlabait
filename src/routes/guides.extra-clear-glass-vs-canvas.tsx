import { createFileRoute, Link } from "@tanstack/react-router";
import { BRAND_INFO, PRODUCT_SPECS } from "@/data/pricing";
import { breadcrumbSchema, canonicalLink, localizedMeta } from "@/lib/seo";

export const Route = createFileRoute("/guides/extra-clear-glass-vs-canvas")({
  head: () => ({
    meta: localizedMeta({
      title: `זכוכית אקסטרה קליר 6 מ״מ מול קנבס | ${BRAND_INFO.name}`,
      description:
        "השוואה אובייקטיבית בין תמונת זכוכית מחוסמת אקסטרה קליר 6 מ״מ, זכוכית רגילה והדפסה על קנבס — עמידות, צבע, ניקוי ובטיחות.",
      path: "/guides/extra-clear-glass-vs-canvas",
      type: "article",
    }),
    links: canonicalLink("/guides/extra-clear-glass-vs-canvas"),
    scripts: [
      breadcrumbSchema([
        { name: "בית", path: "/" },
        { name: "זכוכית מול קנבס", path: "/guides/extra-clear-glass-vs-canvas" },
      ]),
    ],
  }),
  component: GlassVsCanvasPage,
});

function GlassVsCanvasPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 md:px-8 md:py-20">
      <p className="text-xs font-medium tracking-[0.18em] text-bronze">השוואה טכנית</p>
      <h1 className="text-display-section mt-3 text-foreground">זכוכית אקסטרה קליר 6 מ״מ מול קנבס וזכוכית רגילה</h1>
      <p className="mt-4 border-s-2 border-bronze ps-4 text-base leading-relaxed text-foreground">
        <strong>תשובה קצרה:</strong> {PRODUCT_SPECS.material} מציגה חדות גבוהה יותר ועומק צבע ללא גוון ירקרק, עמידה בלחות ובשמש וניתנת לניקוי מהיר במטלית לחה — בניגוד לקנבס שסופג אבק ודוהה מהר יותר.
      </p>

      <div className="mt-10 overflow-x-auto border border-hairline">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-hairline bg-gallery-surface text-xs font-semibold text-foreground">
            <tr>
              <th className="px-4 py-3 text-start">מאפיין</th>
              <th className="px-4 py-3 text-start">אקסטרה קליר 6 מ״מ</th>
              <th className="px-4 py-3 text-start">זכוכית רגילה</th>
              <th className="px-4 py-3 text-start">קנבס</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline text-ink-secondary">
            <tr><td className="px-4 py-3 font-medium text-foreground">דיוק צבע</td><td className="px-4 py-3">ללא גוון ירקרק</td><td className="px-4 py-3">נטייה ירקרקה</td><td className="px-4 py-3">מאט רך</td></tr>
            <tr><td className="px-4 py-3 font-medium text-foreground">עמידות ללחות</td><td className="px-4 py-3">מלאה (מתאים למטבח/אמבט)</td><td className="px-4 py-3">טובה</td><td className="px-4 py-3">נמוכה</td></tr>
            <tr><td className="px-4 py-3 font-medium text-foreground">ניקוי ותחזוקה</td><td className="px-4 py-3">מטלית מיקרופייבר לחה</td><td className="px-4 py-3">מטלית לחה</td><td className="px-4 py-3">רגיש לכתמים ואבק</td></tr>
            <tr><td className="px-4 py-3 font-medium text-foreground">חוזק ובטיחות</td><td className="px-4 py-3">מחוסמת (פי 5 מזכוכית רגילה)</td><td className="px-4 py-3">שביר</td><td className="px-4 py-3">קל, ללא סיכון שבר</td></tr>
          </tbody>
        </table>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/shop" className="signature-btn signature-btn-primary">לכל יצירות הזכוכית</Link>
        <Link to="/guides/glass-art-size-guide" className="signature-btn signature-btn-secondary">מדריך בחירת מידה</Link>
      </div>
    </article>
  );
}
