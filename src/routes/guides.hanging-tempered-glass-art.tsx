import { createFileRoute, Link } from "@tanstack/react-router";
import { BRAND_INFO, INSTALLATION_LARGE_ILS, INSTALLATION_STANDARD_ILS } from "@/data/pricing";
import { breadcrumbSchema, canonicalLink, localizedMeta } from "@/lib/seo";

export const Route = createFileRoute("/guides/hanging-tempered-glass-art")({
  head: () => ({
    meta: localizedMeta({
      title: `תליית תמונות זכוכית כבדות על גבס ובטון | ${BRAND_INFO.name}`,
      description:
        "מה חשוב לדעת לפני תליית תמונת זכוכית מחוסמת על קיר גבס או בטון — דיבלים, משקלים, מרווח סטנד־אוף ועלות מתקין מוסמך.",
      path: "/guides/hanging-tempered-glass-art",
      type: "article",
    }),
    links: canonicalLink("/guides/hanging-tempered-glass-art"),
    scripts: [
      breadcrumbSchema([
        { name: "בית", path: "/" },
        { name: "תליית תמונות זכוכית כבדות", path: "/guides/hanging-tempered-glass-art" },
      ]),
    ],
  }),
  component: HangingHeavyGuidePage,
});

function HangingHeavyGuidePage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 md:px-8 md:py-20">
      <p className="text-xs font-medium tracking-[0.18em] text-copper-deep">בטיחות והתקנה</p>
      <h1 className="text-display-section mt-3 text-foreground">תלייה והתקנה של תמונות זכוכית כבדות על גבס או בטון</h1>
      <p className="mt-4 border-s-2 border-copper-deep ps-4 text-base leading-relaxed text-foreground">
        <strong>תשובה קצרה:</strong> תמונת זכוכית מחוסמת 6 מ״מ שוקלת כ־15 ק״ג למ״ר. על קיר גבס חובה להשתמש בדיבלי פרפר (Butterfly) או עיגון לניצבים, ועל בטון בדיבלים 8 מ״מ. הכובעים של ברגי הסטנד־אוף מהודקים ביד בלבד — ללא מברגה חשמלית.
      </p>

      <div className="mt-8 space-y-4 text-sm leading-relaxed text-ink-secondary md:text-base tabular-nums-bidi">
        <p>
          כל יצירה של {BRAND_INFO.name} כוללת ערכת ברגי סטנד־אוף מנירוסטה בגימור לבחירתכם (כסוף, זהב או שחור).
          במידות גדולות מעל <bdi dir="ltr">70×100 ס״מ</bdi> מומלץ לתלות בשני אנשים או להזמין התקנה מקצועית מבוטחת בעלות של{" "}
          <bdi dir="ltr">₪{INSTALLATION_LARGE_ILS}</bdi> (<bdi dir="ltr">₪{INSTALLATION_STANDARD_ILS}</bdi> למידות עד <bdi dir="ltr">70×100 ס״מ</bdi>, כולל מע״מ).
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/hanging-guide" className="signature-btn signature-btn-primary">למדריך ההתקנה המלא</Link>
        <Link to="/shop" className="signature-btn signature-btn-secondary">חזרה לקטלוג</Link>
      </div>
    </article>
  );
}
