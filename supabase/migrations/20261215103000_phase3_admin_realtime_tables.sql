-- Phase 3: publish shared catalog, review, staff, audit, and storefront changes
-- so authorized browser sessions can refresh after another session writes.
ALTER PUBLICATION supabase_realtime
  ADD TABLE public.products,
             public.coupons,
             public.reviews,
             public.profiles,
             public.audit_logs,
             public.site_settings;
