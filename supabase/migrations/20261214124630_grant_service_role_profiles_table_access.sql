-- Add table-level grants required by the Edge Function's PostgREST query and upsert.
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO service_role;
