// Lovable-native Supabase Edge Function: cancel-order
// Persists Israeli Consumer Protection Law cancellation requests and optionally pings webhook.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const buckets = new Map<string, { count: number; resetAt: number }>();
function rateOk(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const cur = buckets.get(key);
  if (!cur || cur.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (cur.count >= max) return false;
  cur.count += 1;
  return true;
}

// Mirrors src/lib/cancel-order.ts: only the customer on the order may request its cancellation.
function normalizeOrderNumber(input: string): number | null {
  const digits = input.trim().replace(/^#/, "").trim();
  if (!/^\d{1,12}$/.test(digits)) return null;
  const n = Number(digits);
  return n > 0 ? n : null;
}

function normalizePhone(phone: string): string {
  let digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("972")) digits = digits.slice(3);
  return digits.replace(/^0+/, "");
}

function orderMatchesContact(
  order: { customer_email: string | null; customer_phone: string | null } | null,
  email: string,
  phone: string,
): boolean {
  if (!order) return false;
  const orderEmail = (order.customer_email ?? "").trim().toLowerCase();
  const orderPhone = normalizePhone(order.customer_phone ?? "");
  const emailOk = orderEmail.length > 0 && orderEmail === email.trim().toLowerCase();
  const phoneOk = orderPhone.length >= 8 && orderPhone === normalizePhone(phone);
  return emailOk || phoneOk;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateOk(`co:${ip}`, 8, 15 * 60 * 1000)) {
    return json({ error: "נשלחו יותר מדי פניות. אנא נסו שוב מאוחר יותר." }, 429);
  }

  let body: Record<string, string>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "בקשה לא תקינה." }, 400);
  }

  const orderNumber = String(body.orderNumber ?? "").trim();
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const itemType = ["standard_catalog", "custom_print", "unsure"].includes(body.itemType) ? body.itemType : "unsure";
  const reason = String(body.reason ?? "").trim().slice(0, 1000);

  if (!orderNumber || name.length < 2 || !email.includes("@") || phone.replace(/[^\d]/g, "").length < 9) {
    return json({ error: "אנא ודאו שכל השדות מולאו כראוי." }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "info@yahalom-la-bait.com" }, 503);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const orderNo = normalizeOrderNumber(orderNumber);
  const { data: order } = orderNo
    ? await admin.from("orders").select("customer_email, customer_phone").eq("order_number", orderNo).maybeSingle()
    : { data: null };
  if (!orderNo || !orderMatchesContact(order, email, phone)) {
    return json(
      {
        error:
          "לא מצאנו הזמנה התואמת לפרטים שהוזנו. ודאו שמספר ההזמנה והאימייל או הטלפון זהים לאלה שנמסרו בהזמנה, או פנו אלינו במייל info@yahalom-la-bait.com.",
        code: "ORDER_NOT_MATCHED",
      },
      404,
    );
  }

  const { data, error } = await admin
    .from("cancellation_requests")
    .insert({
      order_number: String(orderNo),
      customer_name: name,
      customer_email: email,
      customer_phone: phone,
      item_type: itemType,
      reason,
      status: "pending",
    })
    .select("id")
    .single();

  if (error || !data) return json({ error: "לא ניתן לשמור את הבקשה כרגע." }, 500);

  const webhook = Deno.env.get("CANCEL_NOTIFICATION_WEBHOOK_URL");
  if (webhook) {
    try {
      await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "cancellation_request", to: "info@yahalom-la-bait.com", requestId: data.id, orderNumber: String(orderNo), name, email, phone, itemType, reason }),
      });
    } catch {
      // Non-fatal
    }
  }

  return json({ ok: true, request_id: data.id }, 201);
});
