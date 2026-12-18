// Lovable-native Supabase Edge Function: guest-checkout
// Recomputes authoritative prices server-side (reading dynamic `site_settings` overrides with
// safe fallback to canonical SSOT values) while keeping `place_order` revoked from `anon`.
// Matches production `public.orders` / `public.order_items` columns and `place_order` validation rules.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const RECT_PRICE: Record<string, { w: number; h: number; price: number }> = {
  "15x20": { w: 15, h: 20, price: 300 },
  "20x30": { w: 20, h: 30, price: 420 },
  "30x40": { w: 30, h: 40, price: 480 },
  "30x45": { w: 30, h: 45, price: 480 },
  "40x60": { w: 40, h: 60, price: 540 },
  "40x80": { w: 40, h: 80, price: 600 },
  "50x70": { w: 50, h: 70, price: 600 },
  "50x100": { w: 50, h: 100, price: 720 },
  "60x90": { w: 60, h: 90, price: 720 },
  "60x120": { w: 60, h: 120, price: 900 },
  "70x100": { w: 70, h: 100, price: 900 },
  "80x120": { w: 80, h: 120, price: 1020 },
  "70x140": { w: 70, h: 140, price: 1140 },
  "100x150": { w: 100, h: 150, price: 1560 },
  "80x160": { w: 80, h: 160, price: 1800 },
  "100x200": { w: 100, h: 200, price: 2400 },
};

const SQUARE_PRICE: Record<string, { w: number; h: number; price: number }> = {
  "30x30": { w: 30, h: 30, price: 420 },
  "40x40": { w: 40, h: 40, price: 420 },
  "50x50": { w: 50, h: 50, price: 480 },
  "60x60": { w: 60, h: 60, price: 600 },
  "70x70": { w: 70, h: 70, price: 720 },
  "80x80": { w: 80, h: 80, price: 840 },
  "90x90": { w: 90, h: 90, price: 960 },
  "100x100": { w: 100, h: 100, price: 1080 },
};

const VALID_PAYMENT_METHODS = new Set(["bank_transfer", "bit", "cash", "online"]);
const VALID_SCREW_COLORS = new Set(["silver", "gold", "black"]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function isIsraeliPhone(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  return /^(05\d{8}|9725\d{8}|0[23489]\d{7}|972[23489]\d{7})$/.test(digits);
}

function sizeOrientation(sizeId: string): "square" | "rectangle" | null {
  const parts = sizeId.split("x");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return parts[0] === parts[1] ? "square" : "rectangle";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateOk(`gc:${ip}`, 10, 15 * 60 * 1000)) {
    return json({ error: "נשלחו יותר מדי בקשות. אנא נסו שוב בעוד מספר דקות." }, 429);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Checkout server unconfigured" }, 503);

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "נתוני ההזמנה אינם תקינים." }, 400);
  }

  const items = Array.isArray(payload.items) ? payload.items : [];
  const customer = (payload.customer ?? {}) as Record<string, string>;
  const rawFulfillment = payload.fulfillment;
  if (rawFulfillment !== "shipping" && rawFulfillment !== "pickup") {
    return json({ error: "אופן האספקה אינו תקין." }, 400);
  }
  const fulfillment = rawFulfillment;
  const paymentMethod = String(payload.payment_method ?? "");
  if (!VALID_PAYMENT_METHODS.has(paymentMethod)) {
    return json({ error: "אמצעי התשלום שנבחר אינו תקין." }, 400);
  }
  const addr = (payload.shipping_address ?? null) as Record<string, string> | null;

  if (items.length === 0) return json({ error: "העגלה ריקה." }, 400);
  if (items.length > 50) return json({ error: "ניתן להזמין עד 50 פריטים בהזמנה אחת." }, 400);
  if (!customer.name?.trim() || !customer.email?.includes("@") || !isIsraeliPhone(customer.phone ?? "")) {
    return json({ error: "אנא בדקו את פרטי הקשר." }, 400);
  }
  if (payload.legal_consent !== true) return json({ error: "יש לאשר את התקנון ומדיניות הפרטיות." }, 400);
  if (fulfillment === "shipping" && (!addr?.street?.trim() || !addr?.city?.trim())) {
    return json({ error: "יש למלא רחוב ועיר למשלוח." }, 400);
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // Read live pricing overrides from site_settings (gracefully fall back if columns aren't migrated yet)
  let shippingFeeStd = 59;
  let freeShippingThreshold = 1800;
  let installStd = 300;
  let installLarge = 420;
  let customSurcharge = 900;

  try {
    const { data: settings } = await admin.from("site_settings").select("*").maybeSingle();
    if (settings) {
      if (typeof settings.shipping_fee_ils === "number") shippingFeeStd = settings.shipping_fee_ils;
      if (typeof settings.free_shipping_threshold_ils === "number") freeShippingThreshold = settings.free_shipping_threshold_ils;
      if (typeof settings.installation_standard_ils === "number") installStd = settings.installation_standard_ils;
      if (typeof settings.installation_large_ils === "number") installLarge = settings.installation_large_ils;
      if (typeof settings.custom_surcharge_ils === "number") customSurcharge = settings.custom_surcharge_ils;
    }
  } catch {
    // Graceful fallback to canonical SSOT defaults.
  }

  let subtotal = 0;
  let instTotal = 0;
  const computedItems: Array<Record<string, unknown>> = [];

  for (const raw of items) {
    const it = raw as Record<string, unknown>;
    const sizeId = String(it.size_id ?? "");
    const screwColor = String(it.screw_color ?? "");
    if (!VALID_SCREW_COLORS.has(screwColor)) {
      return json({ error: "צבע ברגי התלייה אינו תקין.", code: "invalid_screw_color" }, 400);
    }

    const rawQty = Number(it.quantity ?? 0);
    if (!Number.isInteger(rawQty) || rawQty <= 0 || rawQty > 100) {
      return json({ error: "כמות הפריט אינה תקינה.", code: "invalid_quantity" }, 400);
    }
    const qty = rawQty;

    const sizeOrient = sizeOrientation(sizeId);
    if (!sizeOrient) {
      return json({ error: `מידה לא מוכרת: ${sizeId}`, code: "invalid_size" }, 400);
    }

    const productId = String(it.product_id ?? "");
    const isCustom = productId.startsWith("custom-print-");
    let prodName: string;
    let prodImage: string | null;
    let prodSku: string | null;
    let prodOrient: "square" | "rectangle";

    if (isCustom) {
      if (it.orientation && it.orientation !== sizeOrient) {
        return json({ error: `המידה ${sizeId} אינה תואמת לפורמט היצירה.`, code: "orientation_mismatch" }, 400);
      }
      prodName = "הדפסה בעיצוב אישי";
      prodImage = null;
      prodSku = "CUSTOM";
      prodOrient = sizeOrient;
    } else {
      if (!UUID_RE.test(productId)) {
        return json({ error: "מזהה המוצר אינו תקין.", code: "invalid_product" }, 400);
      }
      const { data: prod, error: prodErr } = await admin
        .from("products")
        .select("id, name, image_key, sku, orientation")
        .eq("id", productId)
        .eq("is_hidden", false)
        .maybeSingle();

      if (prodErr || !prod) {
        return json({ error: "המוצר שנבחר אינו זמין.", code: "invalid_product" }, 400);
      }
      if (sizeOrient !== prod.orientation) {
        return json({ error: `המידה ${sizeId} אינה תואמת לפורמט היצירה.`, code: "orientation_mismatch" }, 400);
      }
      prodName = prod.name;
      prodImage = prod.image_key || null;
      prodSku = prod.sku || null;
      prodOrient = prod.orientation as "square" | "rectangle";
    }

    const size = prodOrient === "square" ? SQUARE_PRICE[sizeId] : RECT_PRICE[sizeId];
    if (!size) return json({ error: `מידה לא מוכרת: ${sizeId}`, code: "invalid_size" }, 400);

    const withInst = Boolean(it.with_installation);
    const minDim = Math.min(size.w, size.h);
    const maxDim = Math.max(size.w, size.h);
    const inst = withInst ? (minDim <= 70 && maxDim <= 100 ? installStd : installLarge) : 0;
    const baseUnit = size.price + (isCustom ? customSurcharge : 0);

    subtotal += baseUnit * qty;
    instTotal += inst * qty;
    computedItems.push({
      product_id: productId,
      product_name: prodName,
      product_image: prodImage,
      sku: prodSku,
      size_id: sizeId,
      size_label: String(it.size_label ?? sizeId),
      screw_color: screwColor,
      orientation: prodOrient,
      with_installation: withInst,
      installation_fee: inst,
      quantity: qty,
      unit_price: baseUnit,
      line_total: baseUnit * qty,
      customization: (it.customization ?? {}) as Record<string, unknown>,
    });
  }

  if (paymentMethod === "cash" && fulfillment !== "pickup" && !computedItems.some((ci) => ci.with_installation)) {
    return json({ error: "תשלום במזומן זמין רק באיסוף עצמי או בהזמנה עם התקנה.", code: "cash_requires_handover" }, 400);
  }

  const shippingFee = fulfillment === "pickup" ? 0 : subtotal >= freeShippingThreshold ? 0 : shippingFeeStd;
  const total = subtotal + instTotal + shippingFee;

  const orderNotes = [
    String(payload.notes ?? "").trim(),
    "אישור תקנון ומדיניות פרטיות: כן",
    `הסכמה לדיוור שיווקי (סעיף 30א): ${payload.marketing_consent ? "כן" : "לא"}`,
  ]
    .filter(Boolean)
    .join("\n");

  const { data: order, error: orderErr } = await admin
    .from("orders")
    .insert({
      user_id: null,
      status: "pending_payment",
      payment_method: paymentMethod,
      payment_status: "pending",
      payment_meta: { method_label: String(payload.payment_label ?? paymentMethod) },
      currency: "ILS",
      subtotal,
      shipping_fee: shippingFee,
      installation_fee: instTotal,
      discount: 0,
      total,
      customer_name: customer.name.trim(),
      customer_email: customer.email.trim(),
      customer_phone: customer.phone.trim(),
      shipping_address: fulfillment === "shipping" ? addr : {},
      fulfillment_type: fulfillment,
      notes: orderNotes || null,
    })
    .select("id, order_number")
    .single();

  if (orderErr || !order) return json({ error: "שגיאה בשמירת ההזמנה." }, 500);

  const { error: itemsErr } = await admin
    .from("order_items")
    .insert(computedItems.map((ci) => ({ ...ci, order_id: order.id })));

  if (itemsErr) {
    await admin.from("orders").delete().eq("id", order.id);
    return json({ error: "שגיאה בשמירת פריטי ההזמנה." }, 500);
  }

  return json(
    {
      order_id: order.id,
      order_number: order.order_number,
      subtotal,
      installation_fee: instTotal,
      shipping_fee: shippingFee,
      total,
      payment_redirect_url: null,
    },
    201,
  );
});
