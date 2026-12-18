import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { InfoPage } from "@/components/site/InfoPage";
import { pageSeoQuery, buildSeoHead } from "@/lib/page-seo";
import { siteSettingsQuery } from "@/lib/site-settings";
import {
  FREE_SHIPPING_THRESHOLD_ILS,
  INSTALLATION_LARGE_ILS,
  INSTALLATION_STANDARD_ILS,
  LEAD_TIME_TEXT,
  SHIPPING_FEE_ILS,
} from "@/data/pricing";

export const Route = createFileRoute("/shipping")({
  loader: async ({ context }) => {
    const [seo] = await Promise.all([
      context.queryClient.ensureQueryData(pageSeoQuery("/shipping")),
      context.queryClient.ensureQueryData(siteSettingsQuery),
    ]);
    return seo;
  },
  head: ({ loaderData }) => buildSeoHead({ routePath: "/shipping", seo: loaderData ?? null }),
  component: ShippingPage,
});

function ShippingPage() {
  const { data: s } = useSuspenseQuery(siteSettingsQuery);
  const lead = s.shipping_lead_time_text || LEAD_TIME_TEXT;
  const pickupSection = s.pickup_enabled
    ? {
        q: "איסוף עצמי ממודיעין",
        a: [
          s.pickup_address ? `כתובת: ${s.pickup_address}.` : "ניתן לתאם איסוף עצמי מהסטודיו במודיעין ללא עלות (₪0).",
          s.pickup_instructions,
        ]
          .filter(Boolean)
          .join(" "),
      }
    : {
        q: "איסוף עצמי",
        a: "כרגע כל ההזמנות נשלחות במשלוח מבוטח עד דלת הבית. כשאיסוף עצמי זמין, הוא מוצג כאפשרות בצ'קאאוט.",
      };

  return (
    <InfoPage
      eyebrow="לוגיסטיקה"
      title="משלוחים והתקנה"
      intro="כל תמונת זכוכית של יהלום לבית נשלחת באריזה מגנה ומבוטחת עד דלת הבית, עם ערכת ברגי סטנד־אוף מנירוסטה."
      sections={[
        { q: "זמני ייצור ואספקה", a: `${lead} מרגע אישור ההזמנה, כולל ייצור במודיעין ומשלוח מבוטח לכל רחבי הארץ.` },
        {
          q: "עלות משלוח",
          a: `משלוח מבוטח לכל הארץ עולה ₪${SHIPPING_FEE_ILS}. חינם בהזמנות מוצרים מעל ₪${FREE_SHIPPING_THRESHOLD_ILS.toLocaleString("he-IL")} (כולל מע״מ).`,
        },
        pickupSection,
        {
          q: "התקנה מקצועית בבית",
          a: `שירות התקנה אופציונלי מבוטח על ידי מתקין מוסמך: ₪${INSTALLATION_STANDARD_ILS} למידות עד 70×100 ס״מ, ו־₪${INSTALLATION_LARGE_ILS} למידות מעל 70×100 ס״מ (כולל מע״מ).`,
        },
        {
          q: "אחריות משלוח והתקנה",
          a: "המשלוח וההתקנה מבוטחים במלואם — במקרה נדיר של שבר או נזק בהובלה, היצירה מיוצרת ונשלחת מחדש על חשבוננו.",
        },
      ]}
    />
  );
}
