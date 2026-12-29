-- Optional migration for Offer Zone.
-- The app works immediately without running this migration (using private JSON storage fallback),
-- and automatically switches to this table once applied.

CREATE TABLE IF NOT EXISTS public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  badge text,
  description text NOT NULL DEFAULT '',
  coupon_code text,
  discount_text text,
  original_price numeric(10, 2),
  offer_price numeric(10, 2),
  valid_until date,
  cta_label text,
  cta_url text,
  cover_image_url text,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published offers" ON public.offers;
CREATE POLICY "Public can view published offers"
  ON public.offers
  FOR SELECT
  USING (is_published = true);

CREATE INDEX IF NOT EXISTS offers_sort_idx
  ON public.offers (is_published, sort_order, created_at DESC);
