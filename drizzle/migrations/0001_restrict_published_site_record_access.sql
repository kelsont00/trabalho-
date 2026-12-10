DROP POLICY IF EXISTS public_sites ON public.published_sites;
CREATE POLICY own_published_sites ON public.published_sites FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE SELECT ON public.published_sites FROM anon;
GRANT SELECT ON public.published_sites TO authenticated;
CREATE OR REPLACE FUNCTION public.read_published_site_html(site_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.html FROM public.published_sites AS s WHERE s.id = site_id LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.read_published_site_html(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.read_published_site_html(uuid) TO anon, authenticated;
COMMENT ON FUNCTION public.read_published_site_html(uuid) IS 'Public shared-link lookup: returns only HTML for one exact published-site UUID; no listing or owner metadata.';