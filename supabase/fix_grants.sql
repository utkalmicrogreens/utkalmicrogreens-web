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
GRANT SELECT, UPDATE ON public.profiles TO authenticated;

-- 5. Orders (guest & logged-in checkout insert; RLS restricts read/update)
GRANT INSERT ON public.orders TO anon, authenticated;
GRANT SELECT, UPDATE ON public.orders TO authenticated;

-- 6. Inquiries (public contact & B2B quote submit; owner/manager read/update via RLS)
GRANT INSERT ON public.inquiries TO anon, authenticated;
GRANT SELECT, UPDATE ON public.inquiries TO authenticated;

-- 7. Immutable Audit Logs (staff append-only; owner/manager read via RLS)
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
