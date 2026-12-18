import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { pageSeoQuery, buildSeoHead } from "@/lib/page-seo";
import { BRAND_INFO, PRODUCT_SPECS } from "@/data/pricing";

export const Route = createFileRoute("/returns")({
  loader: ({ context }) => context.queryClient.ensureQueryData(pageSeoQuery("/returns")),
  head: ({ loaderData }) => buildSeoHead({ routePath: "/returns", seo: loaderData ?? null }),
  component: () => (
    <InfoPage
      eyebrow="מדיניות"
      title="החזרות וביטולים"
      intro="מדיניות הביטולים וההחזרות של יהלום לבית בהתאם לחוק הגנת הצרכן."
      sections={[
        {
          q: "ביטול עסקה — פריטי קטלוג סטנדרטיים",
          a: `ניתן לבטל רכישת פריט קטלוג סטנדרטי בתוך ${PRODUCT_SPECS.returnWindowDays} ימים מיום קבלת המוצר או קבלת מסמך הגילוי, לפי המאוחר, בהתאם להוראות חוק הגנת הצרכן. להגשת בקשת ביטול עברו לעמוד 'ביטול עסקה' בתחתית האתר.`,
        },
        {
          q: "הדפסות בעיצוב אישי",
          a: "בהתאם לחריגים הקבועים בחוק הגנת הצרכן, טובין שיוצרו במיוחד עבור הצרכן לפי קבצים או מידות ייחודיות אינם ניתנים לביטול לאחר תחילת הייצור.",
        },
        {
          q: "פגם בייצור או נזק במשלוח",
          a: "המשלוח וההתקנה מבוטחים. במקרה נדיר של פגם ייצור או נזק במעמד הקבלה — פנו אלינו תוך 48 שעות עם תמונות, ואנו נטפל בהחלפה מלאה על חשבוננו.",
        },
        {
          q: "דרכי פנייה לביטול או החלפה",
          a: `אימייל: ${BRAND_INFO.email} · טלפון: ${BRAND_INFO.phoneDisplay} · או באמצעות טופס ביטול עסקה הייעודי באתר.`,
        },
      ]}
    />
  ),
});
