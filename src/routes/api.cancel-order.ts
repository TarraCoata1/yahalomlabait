import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { z } from "zod";
import { BRAND_INFO } from "@/data/pricing";
import { normalizeOrderNumber, orderMatchesContact } from "@/lib/cancel-order";
import {
  checkRateLimit,
  getAdminSupabase,
  getClientIp,
  isValidIsraeliPhone,
  jsonResponse,
} from "@/lib/server-utils";

const cancelSchema = z.object({
  orderNumber: z.string().trim().min(1).max(40),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().refine(isValidIsraeliPhone, "מספר טלפון ישראלי לא תקין"),
  itemType: z.enum(["standard_catalog", "custom_print", "unsure"]),
  reason: z.string().trim().max(1000).optional(),
});

/**
 * Israeli Consumer Protection Law transaction cancellation endpoint.
 * Delegates to Lovable-native Supabase Edge Function `cancel-order` when
 * `SUPABASE_SERVICE_ROLE_KEY` is not injected into the Cloudflare Worker.
 */
export const Route = createFileRoute("/api/cancel-order")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = getClientIp(request);
        if (!checkRateLimit(`cancel-order:${ip}`, 8, 15 * 60 * 1000)) {
          return jsonResponse({ error: "נשלחו יותר מדי פניות. אנא נסו שוב מאוחר יותר." }, 429);
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return jsonResponse({ error: "בקשה לא תקינה." }, 400);
        }

        const parsed = cancelSchema.safeParse(raw);
        if (!parsed.success) {
          return jsonResponse({ error: "אנא ודאו שכל השדות מולאו כראוי." }, 400);
        }

        const d = parsed.data;
        const admin = getAdminSupabase();
        if (!admin) {
          const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
          const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
          if (supabaseUrl && anonKey) {
            try {
              const fnRes = await fetch(`${supabaseUrl}/functions/v1/cancel-order`, {
                method: "POST",
                headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: `Bearer ${anonKey}` },
                body: JSON.stringify(d),
              });
              const data = await fnRes.json().catch(() => ({ error: "שגיאה בשליחת בקשת הביטול." }));
              return jsonResponse(data, fnRes.status);
            } catch {
              // Fall through
            }
          }
          return jsonResponse(
            {
              error: `השרת ממתין לפריסת פונקציית השרת (cancel-order). ניתן לשלוח בקשת ביטול ישירות למייל ${BRAND_INFO.email}.`,
              code: "CANCEL_SERVER_UNCONFIGURED",
            },
            503,
          );
        }

        // Only the customer on the order may request its cancellation.
        const orderNumber = normalizeOrderNumber(d.orderNumber);
        const { data: order } = orderNumber
          ? await admin
              .from("orders")
              .select("customer_email, customer_phone")
              .eq("order_number", orderNumber)
              .maybeSingle()
          : { data: null };
        if (!orderNumber || !orderMatchesContact(order, d.email, d.phone)) {
          return jsonResponse(
            {
              error: `לא מצאנו הזמנה התואמת לפרטים שהוזנו. ודאו שמספר ההזמנה והאימייל או הטלפון זהים לאלה שנמסרו בהזמנה, או פנו אלינו במייל ${BRAND_INFO.email}.`,
              code: "ORDER_NOT_MATCHED",
            },
            404,
          );
        }

        const { data, error } = await admin
          .from("cancellation_requests")
          .insert({
            order_number: String(orderNumber),
            customer_name: d.name,
            customer_email: d.email,
            customer_phone: d.phone,
            item_type: d.itemType,
            reason: d.reason ?? "",
            status: "pending",
          })
          .select("id")
          .single();

        if (error || !data) {
          return jsonResponse({ error: "לא ניתן לשמור את הבקשה כרגע." }, 500);
        }

        const webhook = process.env.CANCEL_NOTIFICATION_WEBHOOK_URL;
        if (webhook) {
          try {
            await fetch(webhook, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                type: "cancellation_request",
                to: BRAND_INFO.email,
                requestId: data.id,
                ...d,
                orderNumber: String(orderNumber),
              }),
            });
          } catch {
            // Non-fatal
          }
        }

        return jsonResponse({ ok: true, request_id: data.id }, 201);
      },
    },
  },
});
