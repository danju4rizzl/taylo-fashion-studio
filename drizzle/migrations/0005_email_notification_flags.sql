ALTER TABLE public.designers ADD COLUMN IF NOT EXISTS welcome_email_sent_at timestamptz;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS live_email_sent_at timestamptz;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS confirmation_email_sent_at timestamptz;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS last_status_emailed text;