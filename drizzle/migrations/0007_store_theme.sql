ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS theme text NOT NULL DEFAULT 'light';
ALTER TABLE public.stores DROP CONSTRAINT IF EXISTS stores_theme_check;
ALTER TABLE public.stores ADD CONSTRAINT stores_theme_check CHECK (theme IN ('light', 'dark'));
