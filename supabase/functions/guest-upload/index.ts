// Lovable-native Supabase Edge Function: guest-upload
// Keeps `custom-uploads` closed to direct `anon` writes while allowing guest `/custom` uploads
// via short-lived signed upload URLs. `SUPABASE_SERVICE_ROLE_KEY` is natively injected by Supabase.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const ALLOWED_EXT = new Set(["jpg", "jpeg", "png", "webp", "heic", "heif", "svg", "pdf", "ai", "eps"]);
const MAX_BYTES = 30 * 1024 * 1024;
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateOk(`gu:${ip}`, 20, 10 * 60 * 1000)) {
    return json({ error: "חרגת ממספר ההעלאות המותר. נסו שוב בעוד מספר דקות." }, 429);
  }

  let body: { sessionId?: string; fileName?: string; fileSize?: number };
  try {
    body = await req.json();
  } catch {
    return json({ error: "בקשה לא תקינה." }, 400);
  }

  const sessionId = String(body.sessionId ?? "");
  const fileName = String(body.fileName ?? "");
  const fileSize = Number(body.fileSize ?? 0);

  if (!/^[a-zA-Z0-9_-]{6,80}$/.test(sessionId) || !fileName || fileSize <= 0 || fileSize > MAX_BYTES) {
    return json({ error: "פרטי הקובץ אינם תקינים או שהקובץ גדול מ־30MB." }, 400);
  }

  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXT.has(ext)) {
    return json({ error: `סוג קובץ לא נתמך: .${ext}` }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Storage server unconfigured" }, 503);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const safeName = fileName.replace(/[^\w.-]+/g, "_").slice(0, 120);
  const path = `guests/${sessionId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;

  const { data, error } = await admin.storage.from("custom-uploads").createSignedUploadUrl(path);
  if (error || !data) return json({ error: "לא ניתן ליצור קישור העלאה כרגע." }, 500);

  return json({ path, signedUrl: data.signedUrl, token: data.token }, 200);
});
