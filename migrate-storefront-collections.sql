-- Run on a STAGING database before deployment. Additive only; existing IDs,
-- products, orders, payments and existing category relationships are preserved.
BEGIN;
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS storefront_style text CHECK (storefront_style IN ('gym','streetwear','graphic','acid-wash')),
  ADD COLUMN IF NOT EXISTS storefront_order integer CHECK (storefront_order >= 0);
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS audience text CHECK (audience IN ('men','women','unisex')),
  ADD COLUMN IF NOT EXISTS collection_keys text[] NOT NULL DEFAULT '{}' CHECK (collection_keys <@ ARRAY['gym','streetwear','graphic','acid-wash']::text[]),
  ADD COLUMN IF NOT EXISTS published_at timestamptz;

UPDATE public.products SET published_at = created_at WHERE is_active = true AND published_at IS NULL;
CREATE OR REPLACE FUNCTION public.rawflex_set_published_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.is_active = true AND NEW.published_at IS NULL THEN
    NEW.published_at := now();
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS rawflex_product_published_at ON public.products;
CREATE TRIGGER rawflex_product_published_at BEFORE INSERT OR UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.rawflex_set_published_at();
ALTER TABLE public.settings ADD COLUMN IF NOT EXISTS homepage_section_order text[];
-- The global chart is introduced by the existing migrate-size-charts.sql migration.
ALTER TABLE IF EXISTS public.size_charts ADD COLUMN IF NOT EXISTS measurements jsonb NOT NULL DEFAULT '[]'::jsonb;
COMMIT;
