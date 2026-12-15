-- Profiles contain private customer fields (phone, GSTIN, and delivery PIN).
-- Keep team role changes out of the broad Postgres Changes publication.
ALTER PUBLICATION supabase_realtime DROP TABLE public.profiles;
