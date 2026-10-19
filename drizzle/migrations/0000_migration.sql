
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
