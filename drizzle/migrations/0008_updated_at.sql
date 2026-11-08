-- Real "last modified" timestamps for the sitemap lastmod.
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Existing rows have not been edited since creation as far as we know.
UPDATE public.stores SET updated_at = created_at;
UPDATE public.products SET updated_at = created_at;

-- Bump updated_at only on content changes. The visit counter and the "store is live" email flag
-- change without altering the page, so they must not move lastmod.
CREATE OR REPLACE FUNCTION public.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE ignored text[] := ARRAY['updated_at', 'visits', 'live_email_sent_at'];
BEGIN
  IF (to_jsonb(NEW) - ignored) IS DISTINCT FROM (to_jsonb(OLD) - ignored) THEN
    NEW.updated_at := now();
  ELSE
    NEW.updated_at := OLD.updated_at;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS touch_stores_updated_at ON public.stores;
CREATE TRIGGER touch_stores_updated_at BEFORE UPDATE ON public.stores FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS touch_products_updated_at ON public.products;
CREATE TRIGGER touch_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
