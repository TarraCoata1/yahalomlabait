import { createFileRoute, Link } from "@tanstack/react-router";
import { jsonLd, canonical } from "@/lib/seo";
import { pageSeoQuery, buildSeoHead } from "@/lib/page-seo";
import {
  INSTALLATION_LARGE_ILS,
  INSTALLATION_STANDARD_ILS,
  PRODUCT_SPECS,
} from "@/data/pricing";

const DESC =
  "מדריך שלב־אחר־שלב לתלייה בטוחה של תמונת זכוכית מחוסמת 6 מ״מ באמצעות ברגי סטנד־אוף מנירוסטה — קיר גבס, בטון, בלוק וקרמיקה.";

export const Route = createFileRoute("/hanging-guide")({
  loader: ({ context }) => context.queryClient.ensureQueryData(pageSeoQuery("/hanging-guide")),
  head: ({ loaderData }) =>
    buildSeoHead({
      routePath: "/hanging-guide",
      seo: loaderData ?? null,
      type: "article",
      extraScripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: "איך תולים תמונת זכוכית מחוסמת על קיר",
          description: DESC,
          inLanguage: "he-IL",
          totalTime: "PT45M",
          tool: [
            { "@type": "HowToTool", name: "מקדחה" },
            { "@type": "HowToTool", name: "פלס" },
            { "@type": "HowToTool", name: "מטר" },
            { "@type": "HowToTool", name: "עיפרון" },
            { "@type": "HowToTool", name: "מברג פיליפס ידני" },
          ],
          supply: [
            { "@type": "HowToSupply", name: "מערכת ברגי סטנד־אוף מנירוסטה (כסוף, זהב או שחור)" },
            { "@type": "HowToSupply", name: "דיבלים מתאימים לסוג הקיר" },
          ],
          step: [
            { "@type": "HowToStep", name: "בחירת מיקום וגובה", text: "מרכז התמונה בגובה 145–155 ס\"מ מהרצפה (גובה עין). מעל ספה: 15–25 ס\"מ מעל משענת." },
            { "@type": "HowToStep", name: "סימון נקודות הקידוח", text: "הצמידו את התבנית לקיר, יישרו עם פלס וסמנו בעיפרון." },
            { "@type": "HowToStep", name: "קידוח לפי סוג הקיר", text: "גבס — מקדח 6 מ\"מ + דיבל פרפר. בטון/בלוק — מקדח וידיה 8 מ\"מ + דיבל מתאים." },
            { "@type": "HowToStep", name: "הברגת בסיסי הסטנד־אוף", text: "הבריגו את הבסיסים עד הסוף וודאו יציבות מלאה." },
            { "@type": "HowToStep", name: "הנחת הזכוכית וסגירה ידנית", text: "בעזרת אדם נוסף הניחו את הזכוכית והבריגו את הכובעים בעדינות ביד בלבד." },
          ],
        }),
        jsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "בית", item: canonical("/") },
            { "@type": "ListItem", position: 2, name: "מדריך תלייה", item: canonical("/hanging-guide") },
          ],
        }),
      ],
    }),
  component: HangingGuidePage,
});

function HangingGuidePage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 md:px-8 md:py-20">
      <header>
        <p className="text-xs font-medium tracking-[0.18em] text-copper-deep">מדריך תלייה והתקנה</p>
        <h1 className="text-display-section mt-3 text-foreground">איך תולים תמונת זכוכית מחוסמת</h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-secondary md:text-base">
          {PRODUCT_SPECS.mountingDetail} המדריך שלהלן מפרט התקנה מדויקת ובטוחה על גבס, בטון, בלוק וקרמיקה.
        </p>
      </header>

      <section className="mt-10 space-y-8 border-t border-hairline pt-8 text-sm leading-relaxed text-ink-secondary md:text-base">
        <div>
          <h2 className="font-display text-2xl text-foreground">מה צריך להכין מראש?</h2>
          <ul className="mt-3 list-disc space-y-1.5 ps-5">
            <li>מקדחה ומקדח מתאים (6 מ״מ לגבס, 8 מ״מ וידיה לבטון/בלוק)</li>
            <li>פלס, מטר ועיפרון סימון</li>
            <li>מברג פיליפס ידני (לעולם לא מברגה חשמלית על הזכוכית)</li>
            <li>אדם נוסף לעזרה במידות <bdi dir="ltr">80×120 ס״מ</bdi> ומעלה</li>
          </ul>
        </div>

        <div>
          <h2 className="font-display text-2xl text-foreground">התאמה לפי סוג קיר</h2>
          <div className="mt-4 overflow-x-auto border border-hairline">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-hairline bg-gallery-surface text-xs font-semibold text-foreground">
                <tr>
                  <th className="px-4 py-3 text-start">סוג קיר</th>
                  <th className="px-4 py-3 text-start">מקדח</th>
                  <th className="px-4 py-3 text-start">דיבל מומלץ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                <tr>
                  <td className="px-4 py-3">קיר גבס</td>
                  <td className="px-4 py-3 tabular-nums-bidi"><bdi>6 מ״מ</bdi></td>
                  <td className="px-4 py-3">דיבל פרפר (Butterfly) לכל יצירה מעל 5 ק״ג</td>
                </tr>
                <tr>
                  <td className="px-4 py-3">בטון / בלוק</td>
                  <td className="px-4 py-3 tabular-nums-bidi"><bdi>8 מ״מ</bdi> וידיה</td>
                  <td className="px-4 py-3">דיבל ניילון/פולימר איכותי לאחר שאיבת אבק</td>
                </tr>
                <tr>
                  <td className="px-4 py-3">קרמיקה / אריחים</td>
                  <td className="px-4 py-3 tabular-nums-bidi"><bdi>8 מ״מ</bdi> וידיה</td>
                  <td className="px-4 py-3">קידוח איטי ללא הקשה דרך הזיגוג עם מסקינגטייפ</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h2 className="font-display text-2xl text-foreground">גובה תלייה מומלץ</h2>
          <p className="mt-2">
            מקמו את מרכז היצירה בגובה <strong>145–155 ס״מ מהרצפה</strong> (גובה עין). מעל ספה השאירו מרווח של{" "}
            <strong className="tabular-nums-bidi"><bdi>15–25 ס״מ</bdi></strong> מעל המשענת.
          </p>
        </div>

        <div className="border border-hairline bg-gallery-surface p-6 text-center">
          <h2 className="font-display text-2xl text-foreground">מעדיפים מתקין מוסמך?</h2>
          <p className="mt-2 text-sm text-ink-secondary tabular-nums-bidi">
            התקנה מקצועית מבוטחת בכל הארץ: <bdi dir="ltr">₪{INSTALLATION_STANDARD_ILS}</bdi> עד <bdi dir="ltr">70×100 ס״מ</bdi>, ו־<bdi dir="ltr">₪{INSTALLATION_LARGE_ILS}</bdi> מעל <bdi dir="ltr">70×100 ס״מ</bdi> (כולל מע״מ).
          </p>
          <Link to="/contact" className="signature-btn signature-btn-primary mt-5">
            תיאום התקנה
          </Link>
        </div>
      </section>
    </article>
  );
}
