CREATE OR REPLACE FUNCTION public.validate_store_photo_privacy() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE generation_uuid uuid;
BEGIN
 IF NEW.url ~ '/api/public/studio/image/[0-9a-fA-F-]{36}$' THEN
  generation_uuid := substring(NEW.url from '/api/public/studio/image/([0-9a-fA-F-]{36})$')::uuid;
  IF NOT EXISTS (SELECT 1 FROM public.ai_generations WHERE id = generation_uuid AND visibility = 'public' AND status = 'done' AND product_id = NEW.product_id) THEN RAISE EXCEPTION 'Only public photos for this design can be added to the store.'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_store_photo_privacy BEFORE INSERT OR UPDATE ON public.product_images FOR EACH ROW EXECUTE FUNCTION public.validate_store_photo_privacy();