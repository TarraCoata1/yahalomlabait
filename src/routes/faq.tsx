import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { pageSeoQuery, buildSeoHead } from "@/lib/page-seo";
import {
  BRAND_INFO,
  CUSTOM_SURCHARGE_ILS,
  FREE_SHIPPING_THRESHOLD_ILS,
  INSTALLATION_LARGE_ILS,
  INSTALLATION_STANDARD_ILS,
  LEAD_TIME_TEXT,
  PRODUCT_SPECS,
  SHIPPING_FEE_ILS,
} from "@/data/pricing";

export const Route = createFileRoute("/faq")({
  loader: ({ context }) => context.queryClient.ensureQueryData(pageSeoQuery("/faq")),
  head: ({ loaderData }) => buildSeoHead({ routePath: "/faq", seo: loaderData ?? null }),
  component: FAQPage,
});

function FAQPage() {
  return (
    <InfoPage
      eyebrow="שאלות ותשובות"
      title="שאלות נפוצות"
      intro="תשובות ברורות ומעודכנות על איכות הזכוכית, מחירים, מערכת התלייה, משלוחים, התקנה וביטול עסקה."
      faqSchema
      sections={[
        {
          q: "על איזו זכוכית מודפסות התמונות של יהלום לבית?",
          a: `כל יצירה מודפסת על ${PRODUCT_SPECS.material}, ב${PRODUCT_SPECS.printing}. זכוכית אקסטרה קליר מבטלת את הגוון הירקרק של זכוכית רגילה ושומרת על צלילות צבע מלאה לאורך שנים.`,
        },
        {
          q: "מה כולל מחיר תמונת הזכוכית?",
          a: `המחיר כולל ${PRODUCT_SPECS.material}, ${PRODUCT_SPECS.edgeFinish}, ו${PRODUCT_SPECS.mountingShort}. כל המחירים באתר כוללים מע״מ (18%) ומוצגים בשקיפות לפני התשלום.`,
        },
        {
          q: "כמה עולה התקנה מקצועית בבית?",
          a: `התקנה מקצועית בבית היא שירות אופציונלי מבוטח: ₪${INSTALLATION_STANDARD_ILS} למידות עד 70×100 ס״מ, ו־₪${INSTALLATION_LARGE_ILS} למידות מעל 70×100 ס״מ (כולל מע״מ). ניתן להוסיף את ההתקנה ישירות בעמוד המוצר או בעיצוב האישי.`,
        },
        {
          q: "כמה עולה משלוח ומהו זמן האספקה?",
          a: `משלוח מבוטח עד הבית עולה ₪${SHIPPING_FEE_ILS}, וחינם בהזמנות מוצרים מעל ₪${FREE_SHIPPING_THRESHOLD_ILS.toLocaleString("he-IL")}. זמן הייצור והאספקה הוא ${LEAD_TIME_TEXT} מרגע אישור ההזמנה.`,
        },
        {
          q: "איך מזמינים הדפסה בעיצוב אישי?",
          a: `בעמוד 'הקשבה לחלל / עיצוב אישי' מעלים קובץ ישירות (ללא חובת התחברות), רואים תצוגה מקדימה בקנה מידה מעל ספה, ומוסיפים לעגלה. תוספת ההכנה המקצועית, איזון הצבע וההוכחה הדיגיטלית (Proof) היא ₪${CUSTOM_SURCHARGE_ILS} כולל מע״מ מעבר למחיר המידה.`,
        },
        {
          q: "האם ניתן לבטל הזמנה או להחזיר מוצר?",
          a: `פריטי קטלוג סטנדרטיים ניתנים לביטול בתוך ${PRODUCT_SPECS.returnWindowDays} ימים בהתאם לחוק הגנת הצרכן. הדפסות בעיצוב אישי המיוצרות לפי קובץ או מידה ייחודית אינן ניתנות לביטול לאחר תחילת הייצור. בכל מקרה של נזק במשלוח או פגם ייצור, המוצר מוחלף על חשבוננו.`,
        },
        {
          q: "איך יוצרים קשר עם הסטודיו במודיעין?",
          a: `ניתן לפנות ישירות בטלפון ${BRAND_INFO.phoneDisplay}, בוואטסאפ, או באימייל ${BRAND_INFO.email}. שעות הפעילות: ימים א׳–ה׳, 10:00–18:00.`,
        },
      ]}
    />
  );
}
