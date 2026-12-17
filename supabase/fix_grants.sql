-- ============================================================================
-- UTKAL GREENS — TABLE-LEVEL GRANT FIX (Fixes HTTP 401 / Postgres 42501)
-- Note: Row-Level Security (RLS) policies STILL enforce all row-level rules!
-- Paste into Supabase Dashboard → SQL Editor → Run
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- 1. Products (public read; staff write enforced by RLS)
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;

-- 2. Coupons (public read active; owner/manager write enforced by RLS)
GRANT SELECT ON public.coupons TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.coupons TO authenticated;

-- 3. Reviews (public read approved; logged-in insert pending; owner/manager moderate via RLS)
GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.reviews TO authenticated;

-- 4. Profiles (authenticated only; role escalation blocked by DB trigger + RLS)
GRANT SELECT ON public.profiles TO authenticated;
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, phone, account_kind, business_name, business_type, gstin, default_pin, role) ON public.profiles TO authenticated;
-- Edge Function uses the server-only service role to verify owners and upsert staff profiles.
GRANT SELECT, INSERT, UPDATE ON public.profiles TO service_role;

-- 5. Orders (checkout requires a signed-in buyer; RLS restricts read/update)
REVOKE INSERT ON public.orders FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.orders TO authenticated;
REVOKE UPDATE ON public.orders FROM authenticated;
GRANT UPDATE (status) ON public.orders TO authenticated;

-- 6. Inquiries (public contact & B2B quote submit; owner/manager read/update via RLS)
REVOKE INSERT ON public.inquiries FROM anon, authenticated;
GRANT INSERT (inquiry_type, name, business_name, phone, state_name, weekly_volume, message) ON public.inquiries TO anon, authenticated;
GRANT SELECT, UPDATE ON public.inquiries TO authenticated;

-- 7. Immutable Audit Logs (staff append-only; owner/manager read via RLS)
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

-- 8. Shared storefront settings (public content only; writes enforced by RLS)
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
-- Required because the singleton upsert includes id in its conflict update set.
GRANT UPDATE (id) ON TABLE public.site_settings TO authenticated;
