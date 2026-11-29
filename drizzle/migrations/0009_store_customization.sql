-- Store customisation: more layouts (three are Pro-only), a featured design,
-- an announcement bar and a short brand story.
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS announcement text;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS about text;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS featured_product_id uuid REFERENCES public.products(id) ON DELETE SET NULL;

ALTER TABLE public.stores DROP CONSTRAINT IF EXISTS stores_announcement_length;
ALTER TABLE public.stores ADD CONSTRAINT stores_announcement_length CHECK (announcement IS NULL OR char_length(announcement) <= 120);
ALTER TABLE public.stores DROP CONSTRAINT IF EXISTS stores_about_length;
ALTER TABLE public.stores ADD CONSTRAINT stores_about_length CHECK (about IS NULL OR char_length(about) <= 600);

UPDATE public.stores SET layout = 'grid' WHERE layout NOT IN ('grid', 'editorial', 'minimal', 'boutique', 'lookbook', 'magazine');
ALTER TABLE public.stores DROP CONSTRAINT IF EXISTS stores_layout_check;
ALTER TABLE public.stores ADD CONSTRAINT stores_layout_check CHECK (layout IN ('grid', 'editorial', 'minimal', 'boutique', 'lookbook', 'magazine'));

-- Keep in sync with PRO_LAYOUTS in src/lib/store-layouts.ts.
CREATE OR REPLACE FUNCTION public.is_pro_layout(_layout text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = public AS $$ SELECT _layout IN ('boutique', 'lookbook', 'magazine') $$;

-- Only Pro owners may switch to a Pro layout, and the featured design must be one of the store's own.
-- A store that keeps a Pro layout after its plan lapses can still edit everything else;
-- the storefront shows the free Gallery layout instead (see storefront_layout below).
CREATE OR REPLACE FUNCTION public.validate_store_customization() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.is_pro_layout(NEW.layout)
     AND (TG_OP = 'INSERT' OR NEW.layout IS DISTINCT FROM OLD.layout)
     AND NOT EXISTS (SELECT 1 FROM public.subscriptions WHERE designer_id = NEW.owner_id AND plan = 'pro') THEN
    RAISE EXCEPTION 'This layout is part of Pro. Upgrade to use it.';
  END IF;
  IF NEW.featured_product_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.featured_product_id IS DISTINCT FROM OLD.featured_product_id)
     AND NOT EXISTS (SELECT 1 FROM public.products WHERE id = NEW.featured_product_id AND store_id = NEW.id) THEN
    RAISE EXCEPTION 'The featured design must belong to this store.';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS validate_store_customization ON public.stores;
CREATE TRIGGER validate_store_customization BEFORE INSERT OR UPDATE ON public.stores
FOR EACH ROW EXECUTE FUNCTION public.validate_store_customization();

-- The layout shoppers actually see. The public storefront can't read subscriptions,
-- so this answers for it: Pro layouts fall back to 'grid' when the owner isn't on Pro.
CREATE OR REPLACE FUNCTION public.storefront_layout(_store uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN public.is_pro_layout(s.layout)
         AND NOT EXISTS (SELECT 1 FROM public.subscriptions WHERE designer_id = s.owner_id AND plan = 'pro') THEN 'grid'
    ELSE s.layout END
  FROM public.stores s WHERE s.id = _store AND s.published
$$;
REVOKE ALL ON FUNCTION public.validate_store_customization() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.storefront_layout(uuid) TO anon, authenticated;
