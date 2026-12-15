-- Narrow profile column grants applied before discovering PostgREST required
-- table-level grants for this Edge Function's profile query/upsert.
GRANT SELECT (id, role) ON TABLE public.profiles TO service_role;
GRANT INSERT (id, email, full_name, account_kind, role) ON TABLE public.profiles TO service_role;
GRANT UPDATE (id, email, full_name, account_kind, role) ON TABLE public.profiles TO service_role;

-- The fixed singleton key participates in the upsert conflict update set.
GRANT UPDATE (id) ON TABLE public.site_settings TO authenticated;

NOTIFY pgrst, 'reload schema';
