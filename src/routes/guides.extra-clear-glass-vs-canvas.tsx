import { createFileRoute, Link } from "@tanstack/react-router";
import { BRAND_INFO, PRODUCT_SPECS } from "@/data/pricing";
import { breadcrumbSchema, canonicalLink, jsonLd, localizedMeta } from "@/lib/seo";

export const Route = createFileRoute("/guides/extra-clear-glass-vs-canvas")({
  head: () => ({
    meta: localizedMeta({
      title: `תמונות זכוכית אקסטרה קליר מול קנבס ומסגרות | ${BRAND_INFO.name}`,
      description:
        "השוואה מקצועית בין תמונות זכוכית לבית (אקסטרה קליר 6 מ״מ ללא מסגרת), תמונות ממוסגרות, זכוכית רגילה והדפסה על קנבס — חדות, עמידות ללחות ולשמש, וניקוי.",
      path: "/guides/extra-clear-glass-vs-canvas",
      type: "article",
    }),
    links: canonicalLink("/guides/extra-clear-glass-vs-canvas"),
    scripts: [
      breadcrumbSchema([
        { name: "בית", path: "/" },
        { name: "זכוכית מול קנבס ומסגרות", path: "/guides/extra-clear-glass-vs-canvas" },
      ]),
      jsonLd({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "האם תמונת זכוכית עדיפה על תמונה ממוסגרת או קנבס?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "למראה מודרני, חד ונקי ללא מסגרת כבדה, תמונות זכוכית מחוסמת אקסטרה קליר 6 מ״מ מציעות עומק צבע גבוה יותר, עמידות ללחות ואפס הצטברות אבק בין הזכוכית לתמונה — בניגוד לתמונות ממוסגרות מסורתיות או קנבס.",
            },
          },
          {
            "@type": "Question",
            name: "האם תמונות זכוכית מתאימות גם למרפסת מקורה ולגינה?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "כן, תמונות זכוכית מחוסמת בהדפסת UV ישירה עמידות ללחות ולאור שמש, ולכן מתאימות לחללי פנים, מטבח, אמבט וכן למרפסות מקורות ופאטיו המוגנים מחשיפה ישירה לגשם.",
            },
          },
        ],
      }),
    ],
  }),
  component: GlassVsCanvasPage,
});

function GlassVsCanvasPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 md:px-8 md:py-20">
      <p className="text-xs font-medium tracking-[0.18em] text-copper-deep">השוואה טכנית</p>
      <h1 className="text-display-section mt-3 text-foreground">
        תמונות זכוכית לבית מול קנבס, זכוכית רגילה ומסגרות
      </h1>
      <p className="mt-4 border-s-2 border-copper-deep ps-4 text-base leading-relaxed text-foreground">
        <strong>תשובה קצרה:</strong> {PRODUCT_SPECS.material} מחליפה בהצלחה מסגרות עבות וקנבס — היא מציגה חדות גבוהה יותר ועומק צבע ללא גוון ירקרק, עמידה בלחות ובאור UV וניתנת לניקוי מהיר במטלית לחה, במראה צף וארכיטקטוני.
      </p>

      <div className="mt-10 overflow-x-auto border border-hairline">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-hairline bg-gallery-surface text-xs font-semibold text-foreground">
            <tr>
              <th className="px-4 py-3 text-start">מאפיין</th>
              <th className="px-4 py-3 text-start">אקסטרה קליר 6 מ״מ (ללא מסגרת)</th>
              <th className="px-4 py-3 text-start">תמונות ממוסגרות</th>
              <th className="px-4 py-3 text-start">זכוכית רגילה</th>
              <th className="px-4 py-3 text-start">קנבס</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline text-ink-secondary">
            <tr>
              <td className="px-4 py-3 font-medium text-foreground">נראות וגימור</td>
              <td className="px-4 py-3">צף, נקי וחסר מסגרת</td>
              <td className="px-4 py-3">מסגרת עץ/מתכת תופסת נפח</td>
              <td className="px-4 py-3">נטייה ירקרקה בשוליים</td>
              <td className="px-4 py-3">מאט רך על עץ</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-foreground">דיוק צבע וחדות</td>
              <td className="px-4 py-3">מקסימלי, ללא גוון ירקרק</td>
              <td className="px-4 py-3">תלוי בסוג הנייר והזכוכית</td>
              <td className="px-4 py-3">מעוות גוונים בהירים</td>
              <td className="px-4 py-3">סופג צבע, פחות חד</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-foreground">עמידות ללחות ולחללי חוץ מקורים</td>
              <td className="px-4 py-3">מלאה (מטבח, אמבט, מרפסת מקורה)</td>
              <td className="px-4 py-3">לחות חודרת מאחורי המסגרת</td>
              <td className="px-4 py-3">טובה</td>
              <td className="px-4 py-3">נמוכה — מתקמט ומתעפש</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-foreground">ניקוי ותחזוקה</td>
              <td className="px-4 py-3">מטלית מיקרופייבר לחה</td>
              <td className="px-4 py-3">צובר אבק בפינות המסגרת</td>
              <td className="px-4 py-3">מטלית לחה</td>
              <td className="px-4 py-3">רגיש לכתמים ואבק</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-foreground">חוזק ובטיחות</td>
              <td className="px-4 py-3">מחוסמת (פי 5 מזכוכית רגילה)</td>
              <td className="px-4 py-3">זכוכית דקה ושבירה</td>
              <td className="px-4 py-3">שביר</td>
              <td className="px-4 py-3">קל, ללא סיכון שבר</td>
            </tr>
          </tbody>
        </table>
      </div>

      <section className="mt-10 space-y-4 text-sm leading-relaxed text-ink-secondary">
        <h2 className="font-display text-2xl text-foreground">למה לבחור בזכוכית ללא מסגרת במקום תמונות ממוסגרות?</h2>
        <p>
          כשמחפשים <strong>מסגרות</strong> או <strong>תמונות ממוסגרות</strong> לסלון, לעיתים המטרה היא להעניק מראה מסודר ויוקרתי לקיר. עם זאת, מסגרות עץ או פלסטיק מכבידות על החלל, משאירות רווח שאוגר אבק ונפגעות מלחות לאורך זמן.
        </p>
        <p>
          ב{BRAND_INFO.name} ההדפסה מתבצעת ישירות בגב זכוכית מחוסמת אקסטרה קליר 6 מ״מ, עם ליטוש קצוות מקצועי וברגי סטנד־אוף מנירוסטה המרחיקים את היצירה 18 מ״מ מהקיר. כך מתקבל אפקט גלריה נקי שמחמיא לכל סגנון עיצוב וריהוט.
        </p>
        <h2 className="pt-4 font-display text-2xl text-foreground">תמונות זכוכית למרפסת מקורה ולגינה</h2>
        <p>
          הודות לשילוב של זכוכית מחוסמת ודיו UV עמיד, ניתן לשלב את היצירות גם ב<strong>מרפסת מקורה, פרגולה סגורה או פאטיו מוגן מגשם ישיר</strong> — מבלי לדאוג שהלחות או השמש הרכה יהרסו מסגרת עץ או בד קנבס.
        </p>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/shop" className="signature-btn signature-btn-primary">לכל יצירות הזכוכית</Link>
        <Link to="/guides/glass-art-size-guide" className="signature-btn signature-btn-secondary">מדריך בחירת מידה לרהיטים</Link>
      </div>
    </article>
  );
}
