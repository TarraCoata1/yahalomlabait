-- Catalog Hygiene Migration Template (Ready to run on live Supabase DB)
-- 1. Hide unsorted import categories from the public storefront.
UPDATE public.categories
SET is_active = false
WHERE name ILIKE '%לא ממוין%'
   OR name ILIKE '%ייבוא חדש%'
   OR slug ILIKE '%unsorted%';

-- 2. Normalize duplicate style tags.
UPDATE public.products SET style = 'טבע' WHERE trim(style) = 'טבעי';
UPDATE public.products SET style = 'קודש' WHERE trim(style) IN ('יהודי', 'יודאיקה');
UPDATE public.products SET style = 'ריאליסטי-פנטזיה' WHERE trim(style) IN ('ריאליסטי פנטזיה', 'פנטזיה-ריאליסטי');

-- 3. Trim trailing hyphens/underscores on malformed product slugs (skip collisions)
--    (keep legacy -> trimmed pairs in src/data/redirects.ts for HTTP 301).
UPDATE public.products p
SET slug = regexp_replace(regexp_replace(p.slug, '[-_]+$', ''), '^[-_]+', '')
WHERE p.slug ~ '([-_]+$|^[-_]+)'
  AND regexp_replace(regexp_replace(p.slug, '[-_]+$', ''), '^[-_]+', '') <> ''
  AND NOT EXISTS (
    SELECT 1
    FROM public.products existing
    WHERE existing.id <> p.id
      AND existing.slug = regexp_replace(regexp_replace(p.slug, '[-_]+$', ''), '^[-_]+', '')
  );

-- 4. Update site_settings default contact email & stale large install note.
UPDATE public.site_settings
SET contact_email = 'info@yahalom-la-bait.com',
    large_size_install_note = 'למידות מעל 70×100 ס״מ — ₪420 (כולל מע״מ).'
WHERE contact_email = 'moshemalkaa@gmail.com'
   OR large_size_install_note LIKE '%350%';
