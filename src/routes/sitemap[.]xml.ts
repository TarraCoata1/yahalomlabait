import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { BRAND_INFO } from "@/data/pricing";

const BASE_URL = BRAND_INFO.siteUrl;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
        const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

        let cats: Array<{ slug: string; name: string }> = [];
        let prods: Array<{ slug: string; name: string; image_key: string | null }> = [];

        if (url && key) {
          const supabase = createClient(url, key, {
            auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
          });
          const [catRes, prodRes] = await Promise.all([
            supabase.from("categories").select("slug, name").eq("is_active", true),
            supabase.from("products").select("slug, name, image_key").eq("is_hidden", false),
          ]);
          cats = (catRes.data ?? []).filter(
            (c) => !/לא ממוין|ייבוא חדש|unsorted/i.test(c.name || c.slug || ""),
          );
          prods = prodRes.data ?? [];
        }

        const staticPaths = [
          "/",
          "/shop",
          "/shop/square",
          "/shop/rectangle",
          "/custom",
          "/about",
          "/contact",
          "/faq",
          "/shipping",
          "/returns",
          "/accessibility",
          "/cancel-order",
          "/privacy",
          "/terms",
          "/cookies",
          "/hanging-guide",
          "/guides/glass-art-size-guide",
          "/guides/extra-clear-glass-vs-canvas",
          "/guides/hanging-tempered-glass-art",
          ...cats.map((c) => `/shop/${c.slug}`),
        ];

        const staticUrls = staticPaths.map(
          (p) => `  <url><loc>${escapeXml(BASE_URL + p)}</loc></url>`,
        );

        const productUrls = prods.map((p) => {
          const loc = escapeXml(`${BASE_URL}/product/${p.slug}`);
          const imageTag =
            p.image_key && p.image_key.startsWith("http")
              ? `\n    <image:image><image:loc>${escapeXml(p.image_key)}</image:loc><image:title>${escapeXml(p.name)}</image:title></image:image>\n  `
              : "";
          return `  <url><loc>${loc}</loc>${imageTag}</url>`;
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${[...staticUrls, ...productUrls].join("\n")}\n</urlset>`;
        return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
      },
    },
  },
});
