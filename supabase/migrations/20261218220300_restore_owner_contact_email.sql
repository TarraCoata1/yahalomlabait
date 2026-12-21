-- Restore the business owner's sole public contact email.
UPDATE public.site_settings
SET contact_email = 'moshemalkaa@gmail.com'
WHERE contact_email IS DISTINCT FROM 'moshemalkaa@gmail.com';
