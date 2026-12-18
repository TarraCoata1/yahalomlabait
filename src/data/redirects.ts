/**
 * Permanent 301 redirect map from legacy `/product/item-*` slugs and old URLs
 * to semantic kebab-case URLs.
 *
 * Populate additional exact legacy → semantic mappings here once the live
 * database export of `products` slugs is available (see SQL template in
 * `supabase/migrations/20261218220100_catalog_hygiene_template.sql`).
 */
export const EXACT_PATH_REDIRECTS: Record<string, string> = {
  "/shop/all": "/shop",
  "/products": "/shop",
  "/collection": "/shop",
  "/collections": "/shop",
};

/**
 * Legacy product slug redirects (`item-*` → semantic slug).
 * Add rows as `"item-xxxxx": "semantic-kebab-slug"` without leading slashes.
 */
export const LEGACY_PRODUCT_SLUG_REDIRECTS: Record<string, string> = {};

/**
 * Trailing hyphen/underscore normalization for malformed legacy product slugs
 * (e.g., `/product/item-15nc8s_` or `/product/item-15nc8s-` → `/product/item-15nc8s`).
 */
export function resolveRedirectTarget(pathname: string): string | null {
  const normalized = pathname !== "/" ? pathname.replace(/\/+$/, "") : pathname;

  if (EXACT_PATH_REDIRECTS[normalized]) {
    return EXACT_PATH_REDIRECTS[normalized];
  }

  if (normalized.startsWith("/product/")) {
    const rawSlug = decodeURIComponent(normalized.slice("/product/".length));
    const trimmedSlug = rawSlug.replace(/[-_]+$/g, "").replace(/^[-_]+/g, "");

    if (LEGACY_PRODUCT_SLUG_REDIRECTS[trimmedSlug]) {
      return `/product/${LEGACY_PRODUCT_SLUG_REDIRECTS[trimmedSlug]}`;
    }

    if (LEGACY_PRODUCT_SLUG_REDIRECTS[rawSlug]) {
      return `/product/${LEGACY_PRODUCT_SLUG_REDIRECTS[rawSlug]}`;
    }

    if (trimmedSlug && trimmedSlug !== rawSlug) {
      return `/product/${trimmedSlug}`;
    }
  }

  return null;
}
