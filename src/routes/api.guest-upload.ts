import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { z } from "zod";
import { checkRateLimit, getAdminSupabase, getClientIp, jsonResponse } from "@/lib/server-utils";

const ALLOWED_EXT = new Set(["jpg", "jpeg", "png", "webp", "heic", "heif", "svg", "pdf", "ai", "eps"]);
const MAX_BYTES = 30 * 1024 * 1024;

const bodySchema = z.object({
  sessionId: z.string().min(6).max(80).regex(/^[a-zA-Z0-9_-]+$/),
  fileName: z.string().min(1).max(160),
  fileSize: z.number().int().positive().max(MAX_BYTES),
  contentType: z.string().max(120).optional(),
});

function safeFileName(name: string): string {
  return name.replace(/[^\w.-]+/g, "_").slice(0, 120);
}

/**
 * Issues a signed Supabase Storage upload URL for guest `/custom` uploads.
 * Delegates to the Lovable-native Supabase Edge Function `guest-upload` when
 * `SUPABASE_SERVICE_ROLE_KEY` is not injected into the Cloudflare Worker.
 */
export const Route = createFileRoute("/api/guest-upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = getClientIp(request);
        if (!checkRateLimit(`guest-upload:${ip}`, 20, 10 * 60 * 1000)) {
          return jsonResponse({ error: "חרגת ממספר ההעלאות המותר. נסו שוב בעוד מספר דקות." }, 429);
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return jsonResponse({ error: "בקשה לא תקינה." }, 400);
        }

        const parsed = bodySchema.safeParse(raw);
        if (!parsed.success) {
          return jsonResponse({ error: "פרטי הקובץ אינם תקינים או שהקובץ גדול מ־30MB." }, 400);
        }

        const ext = parsed.data.fileName.split(".").pop()?.toLowerCase() ?? "";
        if (!ALLOWED_EXT.has(ext)) {
          return jsonResponse({ error: `סוג קובץ לא נתמך: .${ext}` }, 400);
        }

        const admin = getAdminSupabase();
        if (!admin) {
          // Delegate to Supabase Edge Function (Lovable Cloud native runtime)
          const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
          const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
          if (supabaseUrl && anonKey) {
            try {
              const fnRes = await fetch(`${supabaseUrl}/functions/v1/guest-upload`, {
                method: "POST",
                headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: `Bearer ${anonKey}` },
                body: JSON.stringify(parsed.data),
              });
              const data = await fnRes.json().catch(() => ({ error: "שגיאה בשירות ההעלאה." }));
              return jsonResponse(data, fnRes.status);
            } catch {
              // Fall through to clear 503
            }
          }
          return jsonResponse(
            {
              error: "שירות העלאה לאורחים ממתין לפריסת פונקציית השרת (guest-upload).",
              code: "STORAGE_SERVER_UNCONFIGURED",
            },
            503,
          );
        }

        const path = `guests/${parsed.data.sessionId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeFileName(parsed.data.fileName)}`;
        const { data, error } = await admin.storage.from("custom-uploads").createSignedUploadUrl(path);
        if (error || !data) {
          return jsonResponse({ error: "לא ניתן ליצור קישור העלאה כרגע." }, 500);
        }

        return jsonResponse({ path, signedUrl: data.signedUrl, token: data.token }, 200);
      },
    },
  },
});
