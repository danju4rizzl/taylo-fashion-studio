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
