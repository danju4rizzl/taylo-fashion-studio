ALTER TABLE public.ai_generations ADD COLUMN visibility text NOT NULL DEFAULT 'public', ADD COLUMN storage_path text, ADD COLUMN settings jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN design_name text;
ALTER TABLE public.ai_generations ADD CONSTRAINT generation_visibility CHECK (visibility IN ('public', 'private'));
CREATE OR REPLACE FUNCTION public.validate_generation_privacy() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.visibility = 'private' AND (TG_OP = 'INSERT' OR OLD.visibility IS DISTINCT FROM NEW.visibility) THEN
  IF NOT EXISTS (SELECT 1 FROM public.subscriptions WHERE designer_id = NEW.designer_id AND plan = 'pro') THEN RAISE EXCEPTION 'Private photos are available on Pro.'; END IF;
  IF NEW.storage_path IS NULL THEN RAISE EXCEPTION 'This older photo already has a shared link and cannot be made private.'; END IF;
  IF EXISTS (SELECT 1 FROM public.product_images WHERE url LIKE '%/api/public/studio/image/' || NEW.id::text) THEN RAISE EXCEPTION 'Remove this photo from your store before making it private.'; END IF;
 END IF;
 IF NEW.storage_path IS NOT NULL AND split_part(NEW.storage_path, '/', 1) <> NEW.designer_id::text THEN RAISE EXCEPTION 'Invalid photo folder.'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_generation_privacy BEFORE INSERT OR UPDATE ON public.ai_generations FOR EACH ROW EXECUTE FUNCTION public.validate_generation_privacy();
GRANT SELECT (id, result_url, storage_path, design_name, settings, created_at, visibility, status) ON public.ai_generations TO anon;
CREATE POLICY "public completed generations" ON public.ai_generations FOR SELECT TO anon, authenticated USING (visibility = 'public' AND status = 'done' AND (storage_path IS NOT NULL OR result_url IS NOT NULL));
CREATE POLICY "read public generated files" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'designs' AND EXISTS (SELECT 1 FROM public.ai_generations g WHERE g.storage_path = name AND g.visibility = 'public' AND g.status = 'done'));
CREATE INDEX generations_gallery_created ON public.ai_generations (created_at DESC) WHERE visibility = 'public' AND status = 'done';