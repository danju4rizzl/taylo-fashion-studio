-- Shoppers see an "AI photo" label on every Photo Studio image. Keep the flag honest:
-- a studio image is always marked AI, and a photo marked AI can't be unmarked.
CREATE OR REPLACE FUNCTION public.keep_ai_photo_flag() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.url ~ '/api/public/studio/image/[0-9a-fA-F-]{36}$'
     OR EXISTS (SELECT 1 FROM public.ai_generations WHERE result_url = NEW.url)
     OR (TG_OP = 'UPDATE' AND OLD.is_ai) THEN
    NEW.is_ai := true;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.keep_ai_photo_flag() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS keep_ai_photo_flag ON public.product_images;
CREATE TRIGGER keep_ai_photo_flag BEFORE INSERT OR UPDATE ON public.product_images
FOR EACH ROW EXECUTE FUNCTION public.keep_ai_photo_flag();

-- Correct any studio photos already in stores without the flag.
UPDATE public.product_images SET is_ai = true
WHERE NOT is_ai AND (url ~ '/api/public/studio/image/[0-9a-fA-F-]{36}$'
  OR EXISTS (SELECT 1 FROM public.ai_generations g WHERE g.result_url = product_images.url));
