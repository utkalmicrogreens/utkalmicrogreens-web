-- Phase 2: share the existing storefront copy/SEO settings across devices.
-- The singleton row is intentionally not seeded: preserve any legacy browser-local
-- settings until an owner/manager reviews and saves them into the shared record.
CREATE TABLE public.site_settings (
  id text PRIMARY KEY DEFAULT 'global' CHECK (id = 'global'),
  hero_headline text NOT NULL DEFAULT 'Micro-greens grown to order for gyms, cafés, and kitchens across India.',
  hero_subtext text NOT NULL DEFAULT 'Cut-to-order shoots harvested in 5–12 days and packed dry at 2°C–4°C. Supplied in 100 g, 500 g, and 1 kg packs across India.',
  dispatch_notice text NOT NULL DEFAULT 'India-only cold-packed dispatch',
  announcement_text text NOT NULL DEFAULT 'Cut to order · Next harvest dispatch tomorrow 5:00 AM IST',
  seo_title text NOT NULL DEFAULT 'Fresh Microgreens in Bhubaneswar & Pan-India | Utkal Microgreens',
  seo_description text NOT NULL DEFAULT 'Order fresh cut-to-order microgreens from Utkal Microgreens in Bhubaneswar, Odisha. Chilled 2°C–4°C delivery in 100 g, 500 g, and 1 kg packs for homes, gyms, cafés, and commercial kitchens.',
  ga4_measurement_id text NOT NULL DEFAULT '',
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

COMMENT ON TABLE public.site_settings IS
  'Singleton shared public storefront copy and SEO configuration. Never store secrets here.';
COMMENT ON COLUMN public.site_settings.ga4_measurement_id IS
  'Public GA4 measurement identifier, not an API secret.';
COMMENT ON COLUMN public.site_settings.updated_by IS
  'Internal audit metadata; deliberately not granted to the public Data API roles.';

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Only public settings columns are readable. Internal editor metadata stays private.
REVOKE ALL ON TABLE public.site_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  id, hero_headline, hero_subtext, dispatch_notice, announcement_text,
  seo_title, seo_description, ga4_measurement_id, revision, created_at, updated_at
) ON TABLE public.site_settings TO anon, authenticated;
GRANT INSERT (
  id, hero_headline, hero_subtext, dispatch_notice, announcement_text,
  seo_title, seo_description, ga4_measurement_id
) ON TABLE public.site_settings TO authenticated;
GRANT UPDATE (
  hero_headline, hero_subtext, dispatch_notice, announcement_text,
  seo_title, seo_description, ga4_measurement_id
) ON TABLE public.site_settings TO authenticated;
-- Upsert sends the fixed singleton id in its ON CONFLICT update set.
-- The CHECK constraint prevents changing it away from 'global'.
GRANT UPDATE (id) ON TABLE public.site_settings TO authenticated;

CREATE POLICY "Anyone can read public storefront settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Owners and managers can create storefront settings"
  ON public.site_settings FOR INSERT
  TO authenticated
  WITH CHECK (private.current_user_role() = ANY (ARRAY['owner'::text, 'manager'::text]));

CREATE POLICY "Owners and managers can update storefront settings"
  ON public.site_settings FOR UPDATE
  TO authenticated
  USING (private.current_user_role() = ANY (ARRAY['owner'::text, 'manager'::text]))
  WITH CHECK (private.current_user_role() = ANY (ARRAY['owner'::text, 'manager'::text]));

CREATE OR REPLACE FUNCTION public.touch_site_settings_metadata()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, auth
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    NEW.revision := 1;
  ELSE
    NEW.created_at := OLD.created_at;
    NEW.revision := OLD.revision + 1;
  END IF;

  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.touch_site_settings_metadata()
  FROM PUBLIC, anon, authenticated;

CREATE TRIGGER touch_site_settings_metadata
  BEFORE INSERT OR UPDATE ON public.site_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_site_settings_metadata();

NOTIFY pgrst, 'reload schema';
