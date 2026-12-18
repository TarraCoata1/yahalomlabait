import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { z } from "zod";
import {
  CUSTOM_SURCHARGE_ILS,
  FREE_SHIPPING_THRESHOLD_ILS,
  INSTALLATION_LARGE_ILS,
  INSTALLATION_STANDARD_ILS,
  SHIPPING_FEE_ILS,
  findSize,
} from "@/data/pricing";
import { createOnlinePaymentSession } from "@/lib/payments";
import {
  checkRateLimit,
  getAdminSupabase,
  getClientIp,
  isValidIsraeliPhone,
  jsonResponse,
} from "@/lib/server-utils";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function strictSizeOrientation(sizeId: string): "square" | "rectangle" | null {
  const parts = sizeId.split("x");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return parts[0] === parts[1] ? "square" : "rectangle";
}

const itemSchema = z.object({
  product_id: z.string().min(1).max(160),
  orientation: z.enum(["square", "rectangle"]),
  size_id: z.string().min(3).max(20),
  size_label: z.string().min(1).max(40),
  screw_color: z.enum(["silver", "gold", "black"]),
  with_installation: z.boolean(),
  quantity: z.number().int().min(1).max(100),
  customization: z
    .object({
      orientation: z.string().optional(),
      screw_color_label: z.string().optional(),
      attachments: z
        .array(
          z.object({
            path: z.string().max(300),
            name: z.string().max(180),
            size: z.number().int().nonnegative(),
            type: z.string().max(120),
          }),
        )
        .max(8)
        .optional(),
    })
    .optional(),
});

const checkoutSchema = z.object({
  items: z.array(itemSchema).min(1).max(50),
  customer: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(160),
    phone: z.string().trim().refine(isValidIsraeliPhone, "מספר טלפון ישראלי לא תקין"),
  }),
  fulfillment: z.enum(["shipping", "pickup"]),
  shipping_address: z
    .object({
      street: z.string().trim().max(160).optional(),
      city: z.string().trim().max(100).optional(),
      zip: z.string().trim().max(12).optional(),
    })
    .nullable()
    .optional(),
  payment_method: z.enum(["bank_transfer", "bit", "cash", "online"]),
  payment_label: z.string().max(80).optional(),
  notes: z.string().max(1000).optional(),
  legal_consent: z.literal(true),
  marketing_consent: z.boolean(),
});

/**
 * Validated server-side Guest Checkout endpoint.
 * Matches production `public.orders` / `public.order_items` columns and `place_order` validation rules.
 * Delegates to Lovable-native Supabase Edge Function `guest-checkout` when
 * `SUPABASE_SERVICE_ROLE_KEY` is not injected into the Cloudflare Worker.
 */
export const Route = createFileRoute("/api/guest-checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = getClientIp(request);
        if (!checkRateLimit(`guest-checkout:${ip}`, 10, 15 * 60 * 1000)) {
          return jsonResponse({ error: "נשלחו יותר מדי בקשות. אנא נסו שוב בעוד מספר דקות." }, 429);
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return jsonResponse({ error: "נתוני ההזמנה אינם תקינים." }, 400);
        }

        const parsed = checkoutSchema.safeParse(raw);
        if (!parsed.success) {
          return jsonResponse(
            { error: "בדקו את שדות הטופס ונסו שוב.", issues: parsed.error.flatten() },
            400,
          );
        }

        const d = parsed.data;
        if (d.fulfillment === "shipping" && (!d.shipping_address?.street || !d.shipping_address?.city)) {
          return jsonResponse({ error: "יש למלא רחוב ועיר למשלוח." }, 400);
        }

        const admin = getAdminSupabase();
        if (!admin) {
          const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
          const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
          if (supabaseUrl && anonKey) {
            try {
              const fnRes = await fetch(`${supabaseUrl}/functions/v1/guest-checkout`, {
                method: "POST",
                headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: `Bearer ${anonKey}` },
                body: JSON.stringify(d),
              });
              const data = await fnRes.json().catch(() => ({ error: "שגיאה בשמירת ההזמנה." }));
              return jsonResponse(data, fnRes.status);
            } catch {
              // Fall through to clear 503
            }
          }
          return jsonResponse(
            {
              error: "השרת ממתין לפריסת פונקציית השרת (guest-checkout) לשמירת הזמנות אורחים.",
              code: "CHECKOUT_SERVER_UNCONFIGURED",
            },
            503,
          );
        }

        // Read live pricing overrides from site_settings (gracefully fall back to SSOT defaults)
        let shippingFeeStd = SHIPPING_FEE_ILS;
        let freeShippingThreshold = FREE_SHIPPING_THRESHOLD_ILS;
        let installStd = INSTALLATION_STANDARD_ILS;
        let installLarge = INSTALLATION_LARGE_ILS;
        let customSurcharge = CUSTOM_SURCHARGE_ILS;

        try {
          const { data: settings } = await admin.from("site_settings").select("*").maybeSingle();
          if (settings) {
            if (typeof settings.shipping_fee_ils === "number") shippingFeeStd = settings.shipping_fee_ils;
            if (typeof settings.free_shipping_threshold_ils === "number") {
              freeShippingThreshold = settings.free_shipping_threshold_ils;
            }
            if (typeof settings.installation_standard_ils === "number") {
              installStd = settings.installation_standard_ils;
            }
            if (typeof settings.installation_large_ils === "number") installLarge = settings.installation_large_ils;
            if (typeof settings.custom_surcharge_ils === "number") customSurcharge = settings.custom_surcharge_ils;
          }
        } catch {
          // Graceful fallback to canonical SSOT defaults.
        }

        let subtotal = 0;
        let instTotal = 0;
        const computedItems: Array<{
          product_id: string;
          product_name: string;
          product_image: string | null;
          sku: string | null;
          size_id: string;
          size_label: string;
          screw_color: "silver" | "gold" | "black";
          orientation: "square" | "rectangle";
          with_installation: boolean;
          installation_fee: number;
          quantity: number;
          unit_price: number;
          line_total: number;
          customization: Record<string, unknown>;
        }> = [];

        for (const it of d.items) {
          const sizeOrient = strictSizeOrientation(it.size_id);
          if (!sizeOrient) {
            return jsonResponse({ error: `מידה לא מוכרת: ${it.size_id}`, code: "invalid_size" }, 400);
          }

          const isCustom = it.product_id.startsWith("custom-print-");
          let prodName: string;
          let prodImage: string | null;
          let prodSku: string | null;
          let prodOrient: "square" | "rectangle";

          if (isCustom) {
            if (it.orientation !== sizeOrient) {
              return jsonResponse(
                { error: `המידה ${it.size_id} אינה תואמת לפורמט היצירה.`, code: "orientation_mismatch" },
                400,
              );
            }
            prodName = "הדפסה בעיצוב אישי";
            prodImage = null;
            prodSku = "CUSTOM";
            prodOrient = sizeOrient;
          } else {
            if (!UUID_RE.test(it.product_id)) {
              return jsonResponse({ error: "מזהה המוצר אינו תקין.", code: "invalid_product" }, 400);
            }
            const { data: prod, error: prodErr } = await admin
              .from("products")
              .select("id, name, image_key, sku, orientation")
              .eq("id", it.product_id)
              .eq("is_hidden", false)
              .maybeSingle();

            if (prodErr || !prod) {
              return jsonResponse({ error: "המוצר שנבחר אינו זמין.", code: "invalid_product" }, 400);
            }
            if (sizeOrient !== prod.orientation) {
              return jsonResponse(
                { error: `המידה ${it.size_id} אינה תואמת לפורמט היצירה.`, code: "orientation_mismatch" },
                400,
              );
            }
            prodName = prod.name;
            prodImage = prod.image_key || null;
            prodSku = prod.sku || null;
            prodOrient = prod.orientation as "square" | "rectangle";
          }

          const size = findSize(prodOrient, it.size_id);
          if (!size) {
            return jsonResponse({ error: `מידה לא מוכרת: ${it.size_id}`, code: "invalid_size" }, 400);
          }

          const minDim = Math.min(size.w, size.h);
          const maxDim = Math.max(size.w, size.h);
          const inst = it.with_installation ? (minDim <= 70 && maxDim <= 100 ? installStd : installLarge) : 0;
          const baseUnit = size.price + (isCustom ? customSurcharge : 0);

          subtotal += baseUnit * it.quantity;
          instTotal += inst * it.quantity;
          computedItems.push({
            product_id: it.product_id,
            product_name: prodName,
            product_image: prodImage,
            sku: prodSku,
            size_id: it.size_id,
            size_label: it.size_label,
            screw_color: it.screw_color,
            orientation: prodOrient,
            with_installation: it.with_installation,
            installation_fee: inst,
            quantity: it.quantity,
            unit_price: baseUnit,
            line_total: baseUnit * it.quantity,
            customization: it.customization ?? {},
          });
        }

        const shippingFee =
          d.fulfillment === "pickup" ? 0 : subtotal >= freeShippingThreshold ? 0 : shippingFeeStd;
        const total = subtotal + instTotal + shippingFee;

        const orderNotes = [
          d.notes?.trim() || "",
          "אישור תקנון ומדיניות פרטיות: כן",
          `הסכמה לדיוור שיווקי (סעיף 30א): ${d.marketing_consent ? "כן" : "לא"}`,
        ]
          .filter(Boolean)
          .join("\n");

        const { data: order, error: orderErr } = await admin
          .from("orders")
          .insert({
            user_id: null,
            status: "pending_payment",
            payment_method: d.payment_method,
            payment_status: "pending",
            payment_meta: { method_label: d.payment_label ?? d.payment_method },
            currency: "ILS",
            subtotal,
            shipping_fee: shippingFee,
            installation_fee: instTotal,
            discount: 0,
            total,
            customer_name: d.customer.name,
            customer_email: d.customer.email,
            customer_phone: d.customer.phone,
            shipping_address: d.fulfillment === "shipping" ? d.shipping_address : {},
            fulfillment_type: d.fulfillment,
            notes: orderNotes || null,
          })
          .select("id, order_number")
          .single();

        if (orderErr || !order) {
          return jsonResponse({ error: "שגיאה בשמירת ההזמנה. נסו שוב." }, 500);
        }

        const { error: itemsErr } = await admin
          .from("order_items")
          .insert(computedItems.map((ci) => ({ ...ci, order_id: order.id })));

        if (itemsErr) {
          await admin.from("orders").delete().eq("id", order.id);
          return jsonResponse({ error: "שגיאה בשמירת פריטי ההזמנה." }, 500);
        }

        let paymentRedirectUrl: string | null = null;
        if (d.payment_method === "online") {
          const origin = new URL(request.url).origin;
          const session = await createOnlinePaymentSession({
            orderId: order.id,
            orderNumber: order.order_number,
            amountIls: total,
            customer: d.customer,
            successUrl: `${origin}/checkout?status=paid&order=${order.order_number}`,
            cancelUrl: `${origin}/checkout?status=cancelled&order=${order.order_number}`,
            description: `הזמנה #${order.order_number} — יהלום לבית`,
          });
          paymentRedirectUrl = session.redirectUrl;
        }

        return jsonResponse(
          {
            order_id: order.id,
            order_number: order.order_number,
            subtotal,
            installation_fee: instTotal,
            shipping_fee: shippingFee,
            total,
            payment_redirect_url: paymentRedirectUrl,
          },
          201,
        );
      },
    },
  },
});
