-- Track E: Flagship Admin Portal support (100% idempotent — safe to re-run)
-- 1. Automatic 301 redirect registry for product slug changes.
-- 2. Admin snapshot table for 1-click rollback of site_settings / Hero / FAQ.
-- 3. Dynamic pricing, Hero, and FAQ columns on site_settings (with safe SSOT defaults).

CREATE TABLE IF NOT EXISTS public.url_redirects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_path text NOT NULL UNIQUE,
  to_path text NOT NULL,
  status_code integer NOT NULL DEFAULT 301 CHECK (status_code IN (301, 302)),
  created_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.url_redirects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "url_redirects public read" ON public.url_redirects;
CREATE POLICY "url_redirects public read"
  ON public.url_redirects FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "url_redirects admin write" ON public.url_redirects;
CREATE POLICY "url_redirects admin write"
  ON public.url_redirects FOR ALL TO authenticated
  USING (app_private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (app_private.has_role(auth.uid(), 'admin'::app_role));

-- Version snapshots for 1-click rollback
CREATE TABLE IF NOT EXISTS public.admin_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (entity_type IN ('site_settings', 'hero_config', 'faq_items', 'legal_document')),
  entity_key text NOT NULL DEFAULT 'global',
  snapshot jsonb NOT NULL,
  created_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_snapshots admin all" ON public.admin_snapshots;
CREATE POLICY "admin_snapshots admin all"
  ON public.admin_snapshots FOR ALL TO authenticated
  USING (app_private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (app_private.has_role(auth.uid(), 'admin'::app_role));

-- Dynamic pricing, Hero, and FAQ columns on site_settings (safe defaults matching src/data/pricing.ts)
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS shipping_fee_ils integer NOT NULL DEFAULT 59,
  ADD COLUMN IF NOT EXISTS free_shipping_threshold_ils integer NOT NULL DEFAULT 1800,
  ADD COLUMN IF NOT EXISTS installation_standard_ils integer NOT NULL DEFAULT 300,
  ADD COLUMN IF NOT EXISTS installation_large_ils integer NOT NULL DEFAULT 420,
  ADD COLUMN IF NOT EXISTS custom_surcharge_ils integer NOT NULL DEFAULT 900,
  ADD COLUMN IF NOT EXISTS hero_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS faq_items jsonb NOT NULL DEFAULT '[]'::jsonb;
