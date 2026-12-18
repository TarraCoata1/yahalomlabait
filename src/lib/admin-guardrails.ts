import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

/**
 * Controlled style taxonomy prevents duplicate tags (`טבע`/`טבעי`, `קודש`/`יהודי`).
 */
export const CONTROLLED_STYLE_TAGS = [
  "מודרני",
  "מופשט",
  "טבע",
  "קודש",
  "פופ ארט",
  "אופנה",
  "ריאליסטי-פנטזיה",
  "מינימליסטי",
  "יוקרתי",
] as const;

export const safeSlug = (raw: string): string =>
  raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

export const isLegacySlug = (slug: string): boolean =>
  /^item-[a-z0-9]+/i.test(slug) || /[-_]$/.test(slug);

export const pricingSettingsSchema = z.object({
  shipping_fee_ils: z.number().int().min(0).max(500),
  free_shipping_threshold_ils: z.number().int().min(0).max(50000),
  installation_standard_ils: z.number().int().min(0).max(5000),
  installation_large_ils: z.number().int().min(0).max(5000),
  custom_surcharge_ils: z.number().int().min(0).max(10000),
  contact_email: z.string().email("כתובת אימייל לא תקינה"),
  contact_phone: z.string().min(7, "מספר טלפון קצר מדי").max(25),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "שם קטגוריה קצר מדי").max(80),
  slug: z
    .string()
    .trim()
    .min(2, "יש להזין slug תקין באנגלית")
    .regex(/^[a-z0-9-]+$/, "מותר להשתמש באותיות אנגליות קטנות, מספרים ומקף בלבד"),
  tagline: z.string().trim().max(200),
  image_key: z.string().trim().min(1, "יש לבחור תמונת כיסוי לקטגוריה"),
});

/** Graceful snapshot save for 1-click rollback (no-op if migration hasn't run yet). */
export async function saveAdminSnapshot(
  entityType: "site_settings" | "hero_config" | "faq_items" | "legal_document",
  entityKey: string,
  snapshot: unknown,
  createdBy: string,
): Promise<boolean> {
  try {
    const client = supabase as unknown as {
      from: (t: string) => {
        insert: (row: Record<string, unknown>) => Promise<{ error: unknown }>;
      };
    };
    const { error } = await client.from("admin_snapshots").insert({
      entity_type: entityType,
      entity_key: entityKey,
      snapshot,
      created_by: createdBy,
    });
    return !error;
  } catch {
    return false;
  }
}

export type AdminSnapshotRow = {
  id: string;
  entity_type: string;
  entity_key: string;
  snapshot: Record<string, unknown>;
  created_by: string;
  created_at: string;
};

export async function fetchAdminSnapshots(
  entityType: "site_settings" | "hero_config" | "faq_items" | "legal_document",
  limit = 10,
): Promise<AdminSnapshotRow[]> {
  try {
    const client = supabase as unknown as {
      from: (t: string) => {
        select: (cols: string) => {
          eq: (k: string, v: string) => {
            order: (col: string, opts: { ascending: boolean }) => {
              limit: (n: number) => Promise<{ data: AdminSnapshotRow[] | null; error: unknown }>;
            };
          };
        };
      };
    };
    const { data, error } = await client
      .from("admin_snapshots")
      .select("*")
      .eq("entity_type", entityType)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

/** Records a permanent 301 redirect when an admin updates a product slug. */
export async function recordSlugRedirect(
  oldSlug: string,
  newSlug: string,
  createdBy: string,
): Promise<boolean> {
  if (!oldSlug || !newSlug || oldSlug === newSlug) return false;
  try {
    const client = supabase as unknown as {
      from: (t: string) => {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<{ error: unknown }>;
      };
    };
    const { error } = await client.from("url_redirects").upsert(
      {
        from_path: `/product/${oldSlug}`,
        to_path: `/product/${newSlug}`,
        status_code: 301,
        created_by: createdBy,
      },
      { onConflict: "from_path" },
    );
    return !error;
  } catch {
    return false;
  }
}

export type CancellationRequestRow = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  item_type: "standard_catalog" | "custom_print" | "unsure";
  reason: string;
  status: "pending" | "reviewed" | "approved" | "rejected";
  created_at: string;
};

export async function fetchCancellationRequests(): Promise<CancellationRequestRow[]> {
  try {
    const client = supabase as unknown as {
      from: (t: string) => {
        select: (cols: string) => {
          order: (col: string, opts: { ascending: boolean }) => Promise<{
            data: CancellationRequestRow[] | null;
            error: unknown;
          }>;
        };
      };
    };
    const { data, error } = await client
      .from("cancellation_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

/** Builds a safe pre-filled WhatsApp message link for customer follow-up. */
export function whatsappCustomerHref(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const intl = digits.startsWith("0") ? `972${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}
