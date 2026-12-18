import { ShieldCheck, Sparkles, Truck, MapPin } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD_ILS, LEAD_TIME_TEXT, PRODUCT_SPECS } from "@/data/pricing";

const items = [
  { icon: Sparkles, title: PRODUCT_SPECS.materialShort, sub: "צלילות מלאה ללא גוון ירקרק" },
  { icon: ShieldCheck, title: "הדפסת UV ישירה ברמת גלריה", sub: "צבעים עמידים בדהייה ולחות" },
  {
    icon: Truck,
    title: "משלוח מבוטח עד הבית",
    sub: <>{LEAD_TIME_TEXT} · חינם מ־<bdi dir="ltr">₪{FREE_SHIPPING_THRESHOLD_ILS.toLocaleString("he-IL")}</bdi></>,
  },
  { icon: MapPin, title: "ייצור כחול־לבן במודיעין", sub: "התקנה מקצועית אופציונלית בכל הארץ" },
];

export function USPBar() {
  return (
    <section aria-label="ערכי האיכות של הגלריה" className="border-y border-hairline bg-gallery-surface/60">
      <div className="mx-auto grid max-w-7xl divide-y divide-hairline px-4 sm:grid-cols-2 sm:divide-y-0 md:px-8 lg:grid-cols-4">
        {items.map((it, idx) => (
          <div
            key={it.title}
            className={`flex items-start gap-3.5 py-7 sm:px-5 ${idx > 0 ? "lg:border-s lg:border-hairline" : ""}`}
          >
            <it.icon className="mt-0.5 h-5 w-5 shrink-0 text-copper-deep" strokeWidth={1.5} aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-medium leading-snug text-foreground">{it.title}</div>
              <div className="mt-1 text-xs text-muted-foreground tabular-nums-bidi">{it.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
