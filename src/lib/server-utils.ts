import { createClient } from "@supabase/supabase-js";

/**
 * Server-only utilities for TanStack Start API routes.
 * Keeps `SUPABASE_SERVICE_ROLE_KEY` strictly on the server so `anon` never
 * receives direct INSERT privileges on `orders`, `custom-uploads`, or `cancellation_requests`.
 */

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("cf-connecting-ip") ?? "unknown";
}

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

export function getAdminSupabase() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export function isValidIsraeliPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, "");
  return /^(05\d{8}|9725\d{8}|0[23489]\d{7}|972[23489]\d{7})$/.test(digits);
}
