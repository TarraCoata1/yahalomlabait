/**
 * Single source of truth for pricing, shipping, installation, hardware,
 * contact metadata, and legal policy constants for יהלום לבית (Yahalom LaBait).
 *
 * ALL ILS prices below are VAT-INCLUSIVE (Israeli 18% VAT baked in).
 * Client and Supabase `app_private.size_price` / `installation_fee_for` / `place_order`
 * MUST match byte-for-byte (see `supabase/migrations/20261218220000_sync_pricing_and_cancellations.sql`).
 */

export type ArtworkOrientation = "square" | "rectangle";

export type Size = {
  id: string;
  label: string;
  price: number;
  w: number;
  h: number;
};

export type StandoffColor = "silver" | "gold" | "black";

export type StandoffOption = {
  id: StandoffColor;
  label: string;
  swatch: string;
};

export const BRAND_INFO = {
  name: "יהלום לבית",
  nameEn: "Yahalom LaBait",
  tagline: "הקשבה לחלל — מתאימים יצירה למקום שלך.",
  siteUrl: "https://www.yahalom-la-bait.com",
  email: "info@yahalom-la-bait.com",
  phoneDisplay: "053-320-6500",
  phoneE164: "+972-53-320-6500",
  whatsappNumber: "972533206500",
  whatsappUrl: "https://api.whatsapp.com/send?phone=972533206500",
  city: "מודיעין",
  country: "ישראל",
  countryCode: "IL",
  address: "מודיעין, ישראל",
  socials: {
    instagram: "https://www.instagram.com/yahalomlabait",
    facebook: "https://www.facebook.com/share/18re8TBvB9/?mibextid=wwXIfr",
    tiktok: "https://www.tiktok.com/@yahalom_la_bait?_r=1&_t=ZS-97yzFuVFgB8",
  },
} as const;

/** Israeli statutory VAT rate baked into all displayed ILS prices. */
export const ISRAEL_VAT_RATE = 0.18;

/** Rectangular sizes — absolute VAT-inclusive price in ILS. */
export const RECT_SIZES: Size[] = [
  { id: "15x20", label: "15×20 ס״מ", price: 300, w: 15, h: 20 },
  { id: "20x30", label: "20×30 ס״מ", price: 420, w: 20, h: 30 },
  { id: "30x40", label: "30×40 ס״מ", price: 480, w: 30, h: 40 },
  { id: "30x45", label: "30×45 ס״מ", price: 480, w: 30, h: 45 },
  { id: "40x60", label: "40×60 ס״מ", price: 540, w: 40, h: 60 },
  { id: "40x80", label: "40×80 ס״מ", price: 600, w: 40, h: 80 },
  { id: "50x70", label: "50×70 ס״מ", price: 600, w: 50, h: 70 },
  { id: "50x100", label: "50×100 ס״מ", price: 720, w: 50, h: 100 },
  { id: "60x90", label: "60×90 ס״מ", price: 720, w: 60, h: 90 },
  { id: "60x120", label: "60×120 ס״מ", price: 900, w: 60, h: 120 },
  { id: "70x100", label: "70×100 ס״מ", price: 900, w: 70, h: 100 },
  { id: "80x120", label: "80×120 ס״מ", price: 1020, w: 80, h: 120 },
  { id: "70x140", label: "70×140 ס״מ", price: 1140, w: 70, h: 140 },
  { id: "100x150", label: "100×150 ס״מ", price: 1560, w: 100, h: 150 },
  { id: "80x160", label: "80×160 ס״מ", price: 1800, w: 80, h: 160 },
  { id: "100x200", label: "100×200 ס״מ", price: 2400, w: 100, h: 200 },
];

/** Square sizes — absolute VAT-inclusive price in ILS. */
export const SQUARE_SIZES: Size[] = [
  { id: "30x30", label: "30×30 ס״מ", price: 420, w: 30, h: 30 },
  { id: "40x40", label: "40×40 ס״מ", price: 420, w: 40, h: 40 },
  { id: "50x50", label: "50×50 ס״מ", price: 480, w: 50, h: 50 },
  { id: "60x60", label: "60×60 ס״מ", price: 600, w: 60, h: 60 },
  { id: "70x70", label: "70×70 ס״מ", price: 720, w: 70, h: 70 },
  { id: "80x80", label: "80×80 ס״מ", price: 840, w: 80, h: 80 },
  { id: "90x90", label: "90×90 ס״מ", price: 960, w: 90, h: 90 },
  { id: "100x100", label: "100×100 ס״מ", price: 1080, w: 100, h: 100 },
];

/** Every size the studio produces — rectangular first, then square. */
export const ALL_SIZES: Size[] = [...RECT_SIZES, ...SQUARE_SIZES];

export const FROM_PRICE = RECT_SIZES[0].price; // ₪300

/**
 * Custom print studio prep, color-proofing & digital proof surcharge (VAT-inclusive ILS).
 * Matches the live storefront price shown to customers in `/custom` (BASE = 900)
 * and synced in Supabase `place_order`.
 */
export const CUSTOM_SURCHARGE_ILS = 900;

/** Insured delivery pricing (VAT-inclusive ILS). Free at >= ₪1,800 product subtotal. */
export const SHIPPING_FEE_ILS = 59;
export const FREE_SHIPPING_THRESHOLD_ILS = 1800;

/** Professional home installation fees (VAT-inclusive ILS). */
export const INSTALLATION_STANDARD_ILS = 300; // <= 70x100 cm
export const INSTALLATION_LARGE_ILS = 420; // > 70x100 cm

/** Estimated production & insured delivery lead time. */
export const LEAD_TIME_BUSINESS_DAYS = 14;
export const LEAD_TIME_TEXT = `עד ${LEAD_TIME_BUSINESS_DAYS} ימי עסקים`;

/** Glass & mounting hardware specification (source of truth across all pages & schemas). */
export const PRODUCT_SPECS = {
  material: "זכוכית מחוסמת אקסטרה קלירית בעובי 6 מ״מ",
  materialShort: "זכוכית מחוסמת אקסטרה קליר 6 מ״מ",
  printing: "הדפסה דיגיטלית UV ישירה — עמידה בדהייה",
  edgeFinish: "ליטוש קצוות מקצועי",
  mountingShort: "ברגי סטנד־אוף מנירוסטה (כסוף, זהב או שחור) — כלול במחיר",
  mountingDetail:
    "מערכת ברגי סטנד־אוף (Standoff) מנירוסטה המרחיקה את הזכוכית 18 מ״מ מהקיר לאפקט צף נקי. ניתן לבחור כובעי ברגים בגימור כסוף, זהב או שחור ללא תוספת מחיר.",
  standoffMm: 18,
  originCountry: "ישראל",
  returnWindowDays: 14,
} as const;

export const STANDOFF_OPTIONS: StandoffOption[] = [
  { id: "silver", label: "כסוף", swatch: "linear-gradient(135deg, #e8e8ea 0%, #b8b8bd 50%, #9a9aa1 100%)" },
  { id: "gold", label: "זהב", swatch: "linear-gradient(135deg, #f7e3a8 0%, #d4a85a 50%, #8c6a2d 100%)" },
  { id: "black", label: "שחור", swatch: "linear-gradient(135deg, #3a3a3c 0%, #1a1a1c 50%, #050505 100%)" },
];

export const sizesFor = (orientation: ArtworkOrientation): Size[] =>
  orientation === "square" ? SQUARE_SIZES : RECT_SIZES;

export const fromPriceFor = (orientation: ArtworkOrientation): number => sizesFor(orientation)[0].price;

export const maxPriceFor = (orientation: ArtworkOrientation): number =>
  Math.max(...sizesFor(orientation).map((s) => s.price));

export const sizeOrientation = (sizeId: string): ArtworkOrientation => {
  const [w, h] = sizeId.split("x");
  return w && h && w === h ? "square" : "rectangle";
};

export const findSize = (orientation: ArtworkOrientation, sizeId: string): Size | undefined =>
  sizesFor(orientation).find((s) => s.id === sizeId);

export const findAnySize = (sizeId: string): Size | undefined =>
  ALL_SIZES.find((s) => s.id === sizeId);

export const installationFee = (size: Pick<Size, "w" | "h">): number => {
  const maxDim = Math.max(size.w, size.h);
  const minDim = Math.min(size.w, size.h);
  if (minDim <= 70 && maxDim <= 100) return INSTALLATION_STANDARD_ILS;
  return INSTALLATION_LARGE_ILS;
};

/** Shipping fee for product subtotal (free at >= ₪1,800; ₪0 for self-pickup). */
export const calculateShippingFee = (
  productSubtotal: number,
  fulfillment: "shipping" | "pickup" = "shipping",
): number => {
  if (fulfillment === "pickup") return 0;
  return productSubtotal >= FREE_SHIPPING_THRESHOLD_ILS ? 0 : SHIPPING_FEE_ILS;
};

export const remainingForFreeShipping = (productSubtotal: number): number =>
  Math.max(0, FREE_SHIPPING_THRESHOLD_ILS - productSubtotal);

export const customUnitPrice = (size: Pick<Size, "price">): number =>
  CUSTOM_SURCHARGE_ILS + size.price;
