import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { z } from "zod";
import {
  CUSTOM_SURCHARGE_ILS,
  calculateShippingFee,
  findSize,
  installationFee,
  sizeOrientation,
} from "@/data/pricing";
import { createOnlinePaymentSession } from "@/lib/payments";
import {
  checkRateLimit,
  getAdminSupabase,
  getClientIp,
  isValidIsraeliPhone,
  jsonResponse,
} from "@/lib/server-utils";

const itemSchema = z.object({
  product_id: z.string().min(1).max(160),
  orientation: z.enum(["square", "rectangle"]),
  size_id: z.string().min(3).max(20),
  size_label: z.string().min(1).max(40),
  screw_color: z.enum(["silver", "gold", "black"]),
  with_installation: z.boolean(),
  quantity: z.number().int().min(1).max(20),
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
  items: z.array(itemSchema).min(1).max(30),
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
  payment_method: z.string().min(1).max(40),
  payment_label: z.string().max(80).optional(),
  notes: z.string().max(1000).optional(),
  legal_consent: z.literal(true),
  marketing_consent: z.boolean(),
});

/**
 * Validated server-side Guest Checkout endpoint.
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

        let subtotal = 0;
        let instTotal = 0;
        const computedItems: Array<{
          product_id: string;
          size_id: string;
          size_label: string;
          orientation: "square" | "rectangle";
          with_installation: boolean;
          installation_fee: number;
          quantity: number;
          unit_price: number;
          line_total: number;
          customization: Record<string, unknown>;
        }> = [];

        for (const it of d.items) {
          const expectedOrient = sizeOrientation(it.size_id);
          if (it.orientation !== expectedOrient) {
            return jsonResponse({ error: `המידה ${it.size_id} אינה תואמת לפורמט היצירה.` }, 400);
          }
          const size = findSize(it.orientation, it.size_id);
          if (!size) {
            return jsonResponse({ error: `מידה לא מוכרת: ${it.size_id}` }, 400);
          }
          const isCustom = it.product_id.startsWith("custom-print-");
          const baseUnit = size.price + (isCustom ? CUSTOM_SURCHARGE_ILS : 0);
          const inst = it.with_installation ? installationFee(size) : 0;
          const unitPrice = baseUnit + inst;
          subtotal += baseUnit * it.quantity;
          instTotal += inst * it.quantity;
          computedItems.push({
            product_id: it.product_id,
            size_id: it.size_id,
            size_label: it.size_label,
            orientation: it.orientation,
            with_installation: it.with_installation,
            installation_fee: inst,
            quantity: it.quantity,
            unit_price: unitPrice,
            line_total: unitPrice * it.quantity,
            customization: it.customization ?? {},
          });
        }

        const shippingFee = calculateShippingFee(subtotal, d.fulfillment);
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
            customer_name: d.customer.name,
            customer_email: d.customer.email,
            customer_phone: d.customer.phone,
            payment_method: d.payment_method,
            payment_meta: { method_label: d.payment_label ?? d.payment_method },
            fulfillment: d.fulfillment,
            shipping_address: d.fulfillment === "shipping" ? d.shipping_address : {},
            notes: orderNotes,
            subtotal,
            shipping_fee: shippingFee,
            installation_fee: instTotal,
            discount: 0,
            total,
            status: "new",
            payment_status: "pending",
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
