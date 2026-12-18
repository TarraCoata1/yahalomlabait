import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

import p1 from "@/assets/p1.jpg";
import p2 from "@/assets/p2.jpg";
import p3 from "@/assets/p3.jpg";
import p4 from "@/assets/p4.jpg";
import p5 from "@/assets/p5.jpg";
import p6 from "@/assets/p6.jpg";
import p7 from "@/assets/p7.jpg";
import p8 from "@/assets/p8.jpg";
import catModern from "@/assets/cat-modern.jpg";
import catLandscape from "@/assets/cat-landscape.jpg";
import catAbstract from "@/assets/cat-abstract.jpg";
import catKodesh from "@/assets/cat-kodesh.jpg";
import catCustom from "@/assets/cat-custom.jpg";

/** Map of asset keys (stored in DB) → bundled asset URLs */
const ASSET_MAP: Record<string, string> = {
  p1, p2, p3, p4, p5, p6, p7, p8,
  catModern, catLandscape, catAbstract, catKodesh, catCustom,
};

export const ASSET_KEYS = Object.keys(ASSET_MAP);

export function resolveImage(key: string | null | undefined): string {
  if (!key) return "";
  // Lovable hosts these catalog assets at its production origin; mirror that
  // origin in local development so product previews resolve the real artwork.
  if (import.meta.env.DEV && key.startsWith("/__l5e/assets-v1/")) {
    return "https://www.yahalom-la-bait.com" + key;
  }
  if (key.startsWith("http") || key.startsWith("/") || key.startsWith("data:")) return key;
  return ASSET_MAP[key] ?? "";
}

/** Fallback cover image per category slug when DB image_key is missing/empty. */
export function resolveCategoryCover(slug: string, image: string): string {
  if (image) return image;
  const s = slug.toLowerCase();
  if (s.includes("modern")) return catModern;
  if (s.includes("landscape") || s.includes("nature")) return catLandscape;
  if (s.includes("abstract")) return catAbstract;
  if (s.includes("kodesh") || s.includes("judaica")) return catKodesh;
  if (s.includes("custom")) return catCustom;
  return p1;
}

/** Patterns indicating unsorted/internal import categories that must never be shown publicly. */
const HIDDEN_CATEGORY_NAME_PATTERNS = [/לא ממוין/i, /ייבוא חדש/i, /unsorted/i, /draft/i];

export function isPublicCategory(c: Pick<Category, "is_active" | "name" | "slug">): boolean {
  if (!c.is_active) return false;
  if (HIDDEN_CATEGORY_NAME_PATTERNS.some((re) => re.test(c.name) || re.test(c.slug))) return false;
  return true;
}

/** Deduplicate and canonicalize known duplicate style tag variants. */
const STYLE_TAG_ALIASES: Record<string, string> = {
  "טבעי": "טבע",
  "יהודי": "קודש",
  "יודאיקה": "קודש",
  "ריאליסטי פנטזיה": "ריאליסטי-פנטזיה",
  "פנטזיה-ריאליסטי": "ריאליסטי-פנטזיה",
  "ראליסטי": "ריאליסטי",
  "ראליסטי-פנטזיה": "ריאליסטי-פנטזיה",
  "אופנטי": "אופנתי",
  "בעלי-חיים": "בעלי חיים",
  "קלאסי יוקרתי": "קלאסי-יוקרתי",
  "קלאסי-דרמטי": "דרמטי-קלאסי",
};

export function normalizeStyleTag(style: string | null | undefined): string {
  const cleaned = (style ?? "")
    .replace(/[\s\u200e\u200f]+/g, " ")
    .replace(/\s*[-\u2010-\u2015\u05be]\s*/g, "-")
    .trim();
  if (!cleaned) return "";
  return STYLE_TAG_ALIASES[cleaned] ?? cleaned;
}

/**
 * Canonical artwork orientation — a core, immutable product attribute.
 * An artwork is composed either square or rectangular; it can never be both.
 */
export type Orientation = "square" | "rectangle";

export const ORIENTATIONS: { id: Orientation; label: string; slug: string; ratio: string }[] = [
  { id: "square", label: "מרובע", slug: "square", ratio: "1 / 1" },
  { id: "rectangle", label: "מלבני", slug: "rectangle", ratio: "4 / 5" },
];

export function normalizeOrientation(v: string | null | undefined): Orientation {
  return v === "square" ? "square" : "rectangle";
}

export function orientationLabel(v: Orientation): string {
  return v === "square" ? "מרובע" : "מלבני";
}

export function orientationPluralLabel(v: Orientation): string {
  return v === "square" ? "יצירות מרובעות" : "יצירות מלבניות";
}

/** Canonical collection path for an orientation — used by nav, breadcrumbs, sitemap, SEO. */
export function orientationPath(v: Orientation): "/shop/square" | "/shop/rectangle" {
  return v === "square" ? "/shop/square" : "/shop/rectangle";
}

export type DisplayMode = "square" | "landscape" | "portrait";

export const DISPLAY_MODES: { id: DisplayMode; label: string; ratio: string }[] = [
  { id: "portrait", label: "פורטרט (4:5)", ratio: "4 / 5" },
  { id: "square", label: "מרובע (1:1)", ratio: "1 / 1" },
  { id: "landscape", label: "לרוחב (4:3)", ratio: "4 / 3" },
];

export const DEFAULT_DISPLAY_MODE: DisplayMode = "portrait";

export function normalizeDisplayMode(v: string | null | undefined): DisplayMode {
  return v === "square" || v === "landscape" || v === "portrait" ? v : DEFAULT_DISPLAY_MODE;
}

export function displayModesFor(orientation: Orientation): DisplayMode[] {
  return orientation === "square" ? ["square"] : ["portrait", "landscape"];
}

export function enforceDisplayMode(orientation: Orientation, v: string | null | undefined): DisplayMode {
  const allowed = displayModesFor(orientation);
  const mode = normalizeDisplayMode(v);
  return allowed.includes(mode) ? mode : allowed[0];
}

export function aspectClass(mode: DisplayMode | string | null | undefined): string {
  switch (normalizeDisplayMode(mode as string)) {
    case "square":
      return "aspect-square";
    case "landscape":
      return "aspect-[4/3]";
    default:
      return "aspect-[4/5]";
  }
}

export function aspectDims(mode: DisplayMode | string | null | undefined): { width: number; height: number } {
  switch (normalizeDisplayMode(mode as string)) {
    case "square":
      return { width: 600, height: 600 };
    case "landscape":
      return { width: 640, height: 480 };
    default:
      return { width: 480, height: 600 };
  }
}

/** Deterministic view-transition-name safe across slugs. */
export function artworkTransitionName(slug: string): string {
  return `artwork-${slug.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

export type Category = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  image_key: string;
  image: string;
  is_active: boolean;
  sort_order: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  categoryId: string | null;
  categorySlug: string | null;
  style: string;
  colors: string[];
  image_key: string;
  image: string;
  bestSeller: boolean;
  isHidden: boolean;
  sort_order: number;
  sku: string;
  displayMode: DisplayMode;
  orientation: Orientation;
  stockQuantity: number;
  lowStockThreshold: number;
  createdAt?: string | null;
};

type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  image_key: string;
  is_active: boolean;
  sort_order: number;
};

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category_id: string | null;
  style: string;
  colors: string[];
  image_key: string;
  best_seller: boolean;
  is_hidden: boolean;
  sort_order: number;
  sku: string | null;
  display_mode?: string | null;
  orientation?: string | null;
  stock_quantity?: number | null;
  low_stock_threshold?: number | null;
  created_at?: string | null;
  category?: { slug: string } | null;
};

function toCategory(r: CategoryRow): Category {
  const resolved = resolveImage(r.image_key);
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    tagline: r.tagline ?? "",
    image_key: r.image_key ?? "",
    image: resolveCategoryCover(r.slug, resolved),
    is_active: r.is_active,
    sort_order: r.sort_order,
  };
}

function toProduct(r: ProductRow): Product {
  const orientation = normalizeOrientation(r.orientation);
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description ?? "",
    categoryId: r.category_id,
    categorySlug: r.category?.slug ?? null,
    style: normalizeStyleTag(r.style),
    colors: r.colors ?? [],
    image_key: r.image_key ?? "",
    image: resolveImage(r.image_key),
    bestSeller: r.best_seller,
    isHidden: r.is_hidden,
    sort_order: r.sort_order,
    sku: r.sku ?? "",
    orientation,
    stockQuantity: r.stock_quantity ?? 0,
    lowStockThreshold: r.low_stock_threshold ?? 0,
    createdAt: r.created_at ?? null,
    displayMode: enforceDisplayMode(orientation, r.display_mode),
  };
}

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async (): Promise<Category[]> => {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) return [];
      return (data ?? []).map((r) => toCategory(r as CategoryRow));
    } catch {
      return [];
    }
  },
});

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async (): Promise<Product[]> => {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*, category:categories(slug)")
        .order("sort_order", { ascending: true });
      if (error) return [];
      return (data ?? []).map((r) => toProduct(r as unknown as ProductRow));
    } catch {
      return [];
    }
  },
});

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["product", slug],
    queryFn: async (): Promise<Product | null> => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*, category:categories(slug)")
          .eq("slug", slug)
          .maybeSingle();
        if (error) return null;
        return data ? toProduct(data as unknown as ProductRow) : null;
      } catch {
        return null;
      }
    },
  });

export type StockStatus = "out" | "low" | "in";

export function stockStatus(p: Pick<Product, "stockQuantity" | "lowStockThreshold">): StockStatus {
  if (p.stockQuantity <= 0) return "out";
  if (p.lowStockThreshold > 0 && p.stockQuantity <= p.lowStockThreshold) return "low";
  return "in";
}

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = {
  out: "אזל מהמלאי",
  low: "מלאי נמוך",
  in: "במלאי",
};
