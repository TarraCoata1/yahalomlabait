DROP POLICY IF EXISTS "legal docs public read" ON public.legal_documents;
CREATE POLICY "legal docs public read" ON public.legal_documents
  FOR SELECT TO anon, authenticated
  USING (published_at IS NOT NULL);