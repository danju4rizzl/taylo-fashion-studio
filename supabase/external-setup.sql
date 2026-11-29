-- Consolidated schema for the external Supabase project (oiqqrfwjmvjrsfzfyrap).
-- Run once in Dashboard > SQL Editor. Generated from drizzle/migrations 0000-0006 + bucket creation.
INSERT INTO storage.buckets (id, name, public) VALUES ('designs', 'designs', false) ON CONFLICT (id) DO UPDATE SET public = false;

-- ===== drizzle/migrations/0000_migration.sql =====

CREATE TABLE public.designers (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.designers TO authenticated;
GRANT ALL ON public.designers TO service_role;
ALTER TABLE public.designers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own designer read" ON public.designers FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "own designer insert" ON public.designers FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "own designer update" ON public.designers FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_designer() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.designers (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'))
  ON CONFLICT DO NOTHING;
  INSERT INTO public.subscriptions (designer_id, plan, ai_credits) VALUES (NEW.id, 'pay_as_you_sell', 10);
  RETURN NEW;
END $$;

CREATE TABLE public.stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  tagline text,
  logo_url text,
  layout text NOT NULL DEFAULT 'grid',
  currency text NOT NULL DEFAULT 'NGN',
  bank_name text,
  account_number text,
  account_name text,
  published boolean NOT NULL DEFAULT false,
  visits integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.stores TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stores TO authenticated;
GRANT ALL ON public.stores TO service_role;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read published stores" ON public.stores FOR SELECT TO anon, authenticated USING (published OR owner_id = auth.uid());
CREATE POLICY "owner insert store" ON public.stores FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "owner update store" ON public.stores FOR UPDATE TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "owner delete store" ON public.stores FOR DELETE TO authenticated USING (owner_id = auth.uid());

-- slug availability without exposing unpublished stores
CREATE OR REPLACE FUNCTION public.is_slug_available(_slug text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NOT EXISTS (SELECT 1 FROM public.stores WHERE slug = lower(_slug));
$$;
GRANT EXECUTE ON FUNCTION public.is_slug_available(text) TO anon, authenticated;

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  price numeric(12,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'NGN',
  sizes text[] NOT NULL DEFAULT '{}',
  category text,
  hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.owns_store(_store uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.stores WHERE id = _store AND owner_id = auth.uid());
$$;
CREATE OR REPLACE FUNCTION public.store_is_published(_store uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.stores WHERE id = _store AND published);
$$;
CREATE POLICY "read products" ON public.products FOR SELECT TO anon, authenticated
  USING ((NOT hidden AND public.store_is_published(store_id)) OR public.owns_store(store_id));
CREATE POLICY "owner write products" ON public.products FOR ALL TO authenticated
  USING (public.owns_store(store_id)) WITH CHECK (public.owns_store(store_id));

CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  is_ai boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
GRANT ALL ON public.product_images TO service_role;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.product_store(_product uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT store_id FROM public.products WHERE id = _product;
$$;
CREATE POLICY "read images" ON public.product_images FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "owner write images" ON public.product_images FOR ALL TO authenticated
  USING (public.owns_store(public.product_store(product_id))) WITH CHECK (public.owns_store(public.product_store(product_id)));

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text,
  address text,
  total numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.orders TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "customers place orders" ON public.orders FOR INSERT TO anon, authenticated WITH CHECK (public.store_is_published(store_id) AND status = 'new');
CREATE POLICY "owner read orders" ON public.orders FOR SELECT TO authenticated USING (public.owns_store(store_id));
CREATE POLICY "owner update orders" ON public.orders FOR UPDATE TO authenticated USING (public.owns_store(store_id));

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  name text NOT NULL,
  size text,
  quantity integer NOT NULL DEFAULT 1,
  price numeric(12,2) NOT NULL DEFAULT 0
);
GRANT INSERT ON public.order_items TO anon;
GRANT SELECT, INSERT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.order_store(_order uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT store_id FROM public.orders WHERE id = _order;
$$;
CREATE POLICY "customers add items" ON public.order_items FOR INSERT TO anon, authenticated WITH CHECK (public.store_is_published(public.order_store(order_id)));
CREATE POLICY "owner read items" ON public.order_items FOR SELECT TO authenticated USING (public.owns_store(public.order_store(order_id)));

CREATE TABLE public.ai_generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  designer_id uuid NOT NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  prompt text,
  source_url text,
  result_url text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_generations TO authenticated;
GRANT ALL ON public.ai_generations TO service_role;
ALTER TABLE public.ai_generations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own generations" ON public.ai_generations FOR ALL TO authenticated USING (designer_id = auth.uid()) WITH CHECK (designer_id = auth.uid());

CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  designer_id uuid NOT NULL UNIQUE,
  plan text NOT NULL DEFAULT 'pay_as_you_sell',
  ai_credits integer NOT NULL DEFAULT 10,
  renews_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own subscription" ON public.subscriptions FOR SELECT TO authenticated USING (designer_id = auth.uid());

CREATE TRIGGER on_auth_user_created_designer AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_designer();

-- Demo store
INSERT INTO public.stores (id, owner_id, name, slug, tagline, layout, published, visits) VALUES
('00000000-0000-0000-0000-000000000001', NULL, 'Adire House', 'adirehouse', 'Hand-dyed pieces from Abeokuta, cut in Lagos.', 'grid', true, 1284);
INSERT INTO public.products (id, store_id, name, description, price, sizes, category) VALUES
('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000001','Ọ̀ṣun Wrap Dress','Indigo adire wrap dress with a sculpted waist and flowing hem. Hand-dyed cotton.',68000,'{XS,S,M,L,XL}','Dresses'),
('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-000000000001','Eko Two-Piece','Boxy shirt and wide-leg trousers in tie-dyed linen.',85000,'{S,M,L,XL}','Sets'),
('00000000-0000-0000-0000-0000000000a3','00000000-0000-0000-0000-000000000001','Agbada Lite','A modern, lightweight agbada with clean pleats.',120000,'{M,L,XL,XXL}','Menswear'),
('00000000-0000-0000-0000-0000000000a4','00000000-0000-0000-0000-000000000001','Kampala Kimono','Oversized kimono jacket in hand-printed cotton.',54000,'{One size}','Outerwear');
INSERT INTO public.product_images (product_id, url, position, is_ai) VALUES
('00000000-0000-0000-0000-0000000000a1','/images/product-1.jpg',0,true),
('00000000-0000-0000-0000-0000000000a1','/images/garment-flat.jpg',1,false),
('00000000-0000-0000-0000-0000000000a2','/images/product-2.jpg',0,true),
('00000000-0000-0000-0000-0000000000a3','/images/product-3.jpg',0,true),
('00000000-0000-0000-0000-0000000000a4','/images/product-4.jpg',0,true);


-- ===== drizzle/migrations/0001_migration.sql =====
CREATE POLICY "designers upload own files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'designs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "designers read own files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'designs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "designers delete own files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'designs' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ===== drizzle/migrations/0002_ai_credit_spend_refund.sql =====
create or replace function public.spend_ai_credit()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  remaining integer;
begin
  if auth.uid() is null then return -1; end if;
  update public.subscriptions
  set ai_credits = ai_credits - 1
  where designer_id = auth.uid() and ai_credits > 0
  returning ai_credits into remaining;
  return coalesce(remaining, -1);
end;
$$;

create or replace function public.refund_ai_credit()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  update public.subscriptions set ai_credits = ai_credits + 1 where designer_id = auth.uid();
end;
$$;

revoke all on function public.spend_ai_credit() from public, anon;
revoke all on function public.refund_ai_credit() from public, anon;
grant execute on function public.spend_ai_credit() to authenticated;
grant execute on function public.refund_ai_credit() to authenticated;

-- ===== drizzle/migrations/0003_studio_gallery_privacy.sql =====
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

-- ===== drizzle/migrations/0004_prevent_private_photo_store_exposure.sql =====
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

-- ===== drizzle/migrations/0005_email_notification_flags.sql =====
ALTER TABLE public.designers ADD COLUMN IF NOT EXISTS welcome_email_sent_at timestamptz;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS live_email_sent_at timestamptz;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS confirmation_email_sent_at timestamptz;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS last_status_emailed text;

-- ===== drizzle/migrations/0006_referrals.sql =====
-- Referrals, phase 1: a referrer earns 10 AI credits when a person they referred
-- signs up and publishes their first store (with at least one product).
-- See docs/referrals.md for the flow and the roadmap.

ALTER TABLE public.designers ADD COLUMN IF NOT EXISTS referral_code text;
ALTER TABLE public.designers ADD COLUMN IF NOT EXISTS referred_by uuid REFERENCES public.designers(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.generate_referral_code() RETURNS text
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE c text;
BEGIN
  LOOP
    c := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.designers WHERE referral_code = c);
  END LOOP;
  RETURN c;
END $$;
REVOKE ALL ON FUNCTION public.generate_referral_code() FROM public, anon, authenticated;

UPDATE public.designers SET referral_code = public.generate_referral_code() WHERE referral_code IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS designers_referral_code_key ON public.designers (referral_code);

CREATE TABLE IF NOT EXISTS public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL REFERENCES public.designers(id) ON DELETE CASCADE,
  referred_id uuid NOT NULL UNIQUE REFERENCES public.designers(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'rewarded')),
  reward_credits integer NOT NULL DEFAULT 0,
  rewarded_at timestamptz,
  reward_email_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (referrer_id <> referred_id)
);
CREATE INDEX IF NOT EXISTS referrals_referrer_idx ON public.referrals (referrer_id);
GRANT SELECT ON public.referrals TO authenticated;
GRANT ALL ON public.referrals TO service_role;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "referrer reads own referrals" ON public.referrals FOR SELECT TO authenticated USING (referrer_id = auth.uid());

-- New accounts: create the designer with a referral code and record who referred them (email signup passes `ref` in user metadata).
CREATE OR REPLACE FUNCTION public.handle_new_designer() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ref_code text; ref_id uuid;
BEGIN
  INSERT INTO public.designers (id, email, full_name, referral_code)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'), public.generate_referral_code())
  ON CONFLICT DO NOTHING;
  INSERT INTO public.subscriptions (designer_id, plan, ai_credits) VALUES (NEW.id, 'pay_as_you_sell', 10);
  BEGIN
    ref_code := upper(trim(COALESCE(NEW.raw_user_meta_data->>'ref', '')));
    IF ref_code <> '' THEN
      SELECT id INTO ref_id FROM public.designers WHERE referral_code = ref_code AND id <> NEW.id;
      IF ref_id IS NOT NULL THEN
        UPDATE public.designers SET referred_by = ref_id WHERE id = NEW.id;
        INSERT INTO public.referrals (referrer_id, referred_id) VALUES (ref_id, NEW.id) ON CONFLICT DO NOTHING;
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    NULL; -- a bad referral code must never block signup
  END;
  RETURN NEW;
END $$;

-- Returns the caller's referral code, creating one if the row predates referrals.
CREATE OR REPLACE FUNCTION public.my_referral_code() RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE code text;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  SELECT referral_code INTO code FROM public.designers WHERE id = auth.uid();
  IF code IS NULL THEN
    code := public.generate_referral_code();
    UPDATE public.designers SET referral_code = code WHERE id = auth.uid() AND referral_code IS NULL;
    SELECT referral_code INTO code FROM public.designers WHERE id = auth.uid();
  END IF;
  RETURN code;
END $$;

-- For Google sign-in, where metadata can't carry the code: attach a referral to a brand-new account that has no store yet.
CREATE OR REPLACE FUNCTION public.apply_referral(_code text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); rid uuid;
BEGIN
  IF me IS NULL THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.referrals WHERE referred_id = me) THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.stores WHERE owner_id = me) THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.designers WHERE id = me AND created_at > now() - interval '2 days') THEN RETURN false; END IF;
  SELECT id INTO rid FROM public.designers WHERE referral_code = upper(trim(COALESCE(_code, ''))) AND id <> me;
  IF rid IS NULL THEN RETURN false; END IF;
  UPDATE public.designers SET referred_by = rid WHERE id = me;
  INSERT INTO public.referrals (referrer_id, referred_id) VALUES (rid, me) ON CONFLICT DO NOTHING;
  RETURN true;
END $$;

-- Called after the caller publishes a store. Rewards the referrer once. Returns the referral id when a reward was just granted, otherwise NULL.
CREATE OR REPLACE FUNCTION public.qualify_referral() RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); r public.referrals%ROWTYPE; rewarded_this_month integer;
BEGIN
  IF me IS NULL THEN RETURN NULL; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.stores s JOIN public.products p ON p.store_id = s.id
    WHERE s.owner_id = me AND s.published
  ) THEN RETURN NULL; END IF;
  SELECT * INTO r FROM public.referrals WHERE referred_id = me AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT count(*) INTO rewarded_this_month FROM public.referrals
    WHERE referrer_id = r.referrer_id AND status = 'rewarded' AND rewarded_at >= date_trunc('month', now());
  IF rewarded_this_month >= 50 THEN RETURN NULL; END IF; -- monthly cap per referrer; stays pending
  UPDATE public.referrals SET status = 'rewarded', rewarded_at = now(), reward_credits = 10 WHERE id = r.id;
  UPDATE public.subscriptions SET ai_credits = ai_credits + 10 WHERE designer_id = r.referrer_id;
  RETURN r.id;
END $$;

REVOKE ALL ON FUNCTION public.my_referral_code() FROM public, anon;
REVOKE ALL ON FUNCTION public.apply_referral(text) FROM public, anon;
REVOKE ALL ON FUNCTION public.qualify_referral() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_referral_code() TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_referral(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.qualify_referral() TO authenticated;

-- 0009_store_customization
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

-- 0010_ai_photo_label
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
