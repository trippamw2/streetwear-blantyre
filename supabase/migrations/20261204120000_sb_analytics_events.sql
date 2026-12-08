-- SB storefront/client funnel events (real captured events only; no seeded/fake metrics)
CREATE TABLE IF NOT EXISTS public.sb_analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL DEFAULT '11111111-1111-1111-1111-111111111111' REFERENCES public.brands(id),
  event_name text NOT NULL,
  page_path text,
  session_id text,
  product_id text,
  order_id uuid,
  value_mwk numeric,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sb_analytics_events_brand_created_idx
  ON public.sb_analytics_events (brand_id, created_at DESC);
CREATE INDEX IF NOT EXISTS sb_analytics_events_event_idx
  ON public.sb_analytics_events (brand_id, event_name, created_at DESC);

ALTER TABLE public.sb_analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert SB analytics events" ON public.sb_analytics_events;
CREATE POLICY "Public can insert SB analytics events"
  ON public.sb_analytics_events
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    brand_id = '11111111-1111-1111-1111-111111111111'
    AND event_name IN (
      'view_product','add_to_bag','begin_checkout','purchase',
      'print_design_start','print_design_save','print_design_share'
    )
  );

DROP POLICY IF EXISTS "SB admins can read SB analytics events" ON public.sb_analytics_events;
CREATE POLICY "SB admins can read SB analytics events"
  ON public.sb_analytics_events
  FOR SELECT
  TO authenticated
  USING (
    brand_id = '11111111-1111-1111-1111-111111111111'
    AND public.has_role(auth.uid(), 'admin')
  );
