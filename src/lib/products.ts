/**
 * Re-export shim for backwards compatibility across existing imports.
 * The single source of truth lives in `src/data/pricing.ts`.
 */
export {
  type Size,
  type StandoffColor,
  type StandoffOption,
  RECT_SIZES,
  SQUARE_SIZES,
  ALL_SIZES,
  FROM_PRICE,
  CUSTOM_SURCHARGE_ILS,
  SHIPPING_FEE_ILS,
  FREE_SHIPPING_THRESHOLD_ILS,
  INSTALLATION_STANDARD_ILS,
  INSTALLATION_LARGE_ILS,
  STANDOFF_OPTIONS,
  PRODUCT_SPECS,
  LEAD_TIME_TEXT,
  sizesFor,
  fromPriceFor,
  maxPriceFor,
  sizeOrientation,
  findSize,
  findAnySize,
  installationFee,
  calculateShippingFee,
  remainingForFreeShipping,
  customUnitPrice,
} from "@/data/pricing";

export type { Product, Category, Orientation } from "@/lib/catalog";
