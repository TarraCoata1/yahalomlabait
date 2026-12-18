import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import {
  BRAND_INFO,
  CUSTOM_SURCHARGE_ILS,
  FREE_SHIPPING_THRESHOLD_ILS,
  INSTALLATION_LARGE_ILS,
  INSTALLATION_STANDARD_ILS,
  LEAD_TIME_TEXT,
  SHIPPING_FEE_ILS,
} from "@/data/pricing";

export type PaymentMethodConfig = {
  id: "bank_transfer" | "bit" | "cash" | "online" | string;
  label: string;
  enabled: boolean;
  instructions?: string;
};

export type HeroConfig = {
  eyebrow?: string;
  headline?: string;
  headlineAccent?: string;
  subtitle?: string;
  primaryCtaLabel?: string;
  secondaryCtaLabel?: string;
  imageUrl?: string;
};

export type FaqItemConfig = {
  q: string;
  a: string;
};

export type SiteSettings = {
  site_title: string;
  site_description: string;
  social_image_url: string;
  company_name: string;
  logo_url: string;
  contact_email: string;
  contact_phone: string;
  whatsapp_number: string;
  address: string;
  google_maps_url: string;
  google_business_url: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  youtube_url: string;
  ga4_measurement_id: string;
  gtm_container_id: string;
  facebook_pixel_id: string;
  gsc_verification: string;
  business_hours: NonNullable<Json>;
  pickup_enabled: boolean;
  pickup_address: string;
  pickup_instructions: string;
  shipping_lead_time_text: string;
  large_size_install_note: string;
  show_warranty: boolean;
  payment_methods: PaymentMethodConfig[];
  // Dynamic pricing & storefront overrides (optional columns — fallback to src/data/pricing.ts)
  shipping_fee_ils: number;
  free_shipping_threshold_ils: number;
  installation_standard_ils: number;
  installation_large_ils: number;
  custom_surcharge_ils: number;
  hero_config: HeroConfig;
  faq_items: FaqItemConfig[];
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  site_title: "יהלום לבית | תמונות זכוכית מחוסמת ואמנות קיר פרימיום",
  site_description:
    "תמונות זכוכית מחוסמת אקסטרה קליר 6 מ״מ בהדפסה דיגיטלית UV ברמת גלריה. ייצור ישראלי במודיעין, משלוח מבוטח לכל הארץ ועיצוב אישי.",
  social_image_url: "",
  company_name: BRAND_INFO.name,
  logo_url: "",
  contact_email: BRAND_INFO.email,
  contact_phone: BRAND_INFO.phoneE164,
  whatsapp_number: BRAND_INFO.whatsappNumber,
  address: BRAND_INFO.address,
  google_maps_url: "",
  google_business_url: "",
  facebook_url: BRAND_INFO.socials.facebook,
  instagram_url: BRAND_INFO.socials.instagram,
  tiktok_url: BRAND_INFO.socials.tiktok,
  youtube_url: "",
  ga4_measurement_id: "",
  gtm_container_id: "",
  facebook_pixel_id: "",
  gsc_verification: "",
  business_hours: [],
  pickup_enabled: false,
  pickup_address: "",
  pickup_instructions: "",
  shipping_lead_time_text: LEAD_TIME_TEXT,
  large_size_install_note: `למידות מעל 70×100 ס״מ — ₪${INSTALLATION_LARGE_ILS} (כולל מע״מ).`,
  show_warranty: false,
  payment_methods: [
    { id: "bank_transfer", label: "העברה בנקאית", enabled: true, instructions: "פרטי חשבון יישלחו במייל לאחר ההזמנה." },
    { id: "bit", label: "ביט (Bit)", enabled: true, instructions: "מספר לתשלום ב־Bit יישלח לאחר ההזמנה." },
    { id: "cash", label: "מזומן במעמד האיסוף/ההתקנה", enabled: true, instructions: "תשלום במזומן במעמד האיסוף העצמי או ההתקנה בבית." },
  ],
  shipping_fee_ils: SHIPPING_FEE_ILS,
  free_shipping_threshold_ils: FREE_SHIPPING_THRESHOLD_ILS,
  installation_standard_ils: INSTALLATION_STANDARD_ILS,
  installation_large_ils: INSTALLATION_LARGE_ILS,
  custom_surcharge_ils: CUSTOM_SURCHARGE_ILS,
  hero_config: {
    eyebrow: "YAHALOM LA BAIT · MODI'IN",
    headline: "הקשבה לחלל.",
    headlineAccent: "אמנות קיר על זכוכית",
    subtitle: "זכוכית מחוסמת אקסטרה קליר 6 מ״מ בהדפסת UV ישירה ברמת גלריה, בהתאמה מדויקת לפרופורציית הקיר שלך.",
    primaryCtaLabel: "לצפייה בקולקציה",
    secondaryCtaLabel: "התאמה לחלל / עיצוב אישי",
  },
  faq_items: [],
};

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .maybeSingle();
    if (error || !data) return DEFAULT_SITE_SETTINGS;
    const merged = {
      ...DEFAULT_SITE_SETTINGS,
      ...Object.fromEntries(
        Object.entries(data).filter(([, v]) => v !== null && v !== undefined),
      ),
    } as SiteSettings;
    if (merged.contact_email === "moshemalkaa@gmail.com") {
      merged.contact_email = BRAND_INFO.email;
    }
    return merged;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export const siteSettingsQuery = queryOptions({
  queryKey: ["site_settings"],
  queryFn: fetchSiteSettings,
  staleTime: 60_000,
});

const SOCIAL_IMAGE_EXPIRY = 60 * 60 * 24 * 365 * 10;

export async function uploadSocialImage(file: File): Promise<string> {
  const ext = (file.name.split(".").pop() || "png").toLowerCase();
  const path = `social/og-${Date.now()}.${ext}`;
  const up = await supabase.storage.from("site-assets").upload(path, file, {
    cacheControl: "3600",
    upsert: true,
    contentType: file.type || undefined,
  });
  if (up.error) throw up.error;
  const signed = await supabase.storage
    .from("site-assets")
    .createSignedUrl(path, SOCIAL_IMAGE_EXPIRY);
  if (signed.error || !signed.data?.signedUrl) throw signed.error ?? new Error("signed url failed");
  return signed.data.signedUrl;
}

export async function saveSiteSettings(patch: Partial<SiteSettings>) {
  // Cast gently so optional new columns save cleanly once the migration runs.
  const { error } = await supabase
    .from("site_settings")
    .update(patch as never)
    .eq("id", true);
  if (error) throw error;
}
