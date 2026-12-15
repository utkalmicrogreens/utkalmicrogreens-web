CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated;

ALTER FUNCTION public.current_user_role() SET SCHEMA private;
ALTER FUNCTION private.current_user_role()
  SET search_path = pg_catalog, public, auth;

REVOKE ALL ON FUNCTION private.current_user_role() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.current_user_role() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, private
AS $function$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND private.current_user_role() <> 'owner' THEN
      RAISE EXCEPTION 'Only an owner can change user roles.';
    END IF;
  END IF;
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.prevent_role_self_escalation() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.guard_editor_product_pricing_and_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, auth, private
AS $function$
BEGIN
  IF private.current_user_role() = 'editor'
     AND (
       NEW.prices IS DISTINCT FROM OLD.prices
       OR NEW.in_stock IS DISTINCT FROM OLD.in_stock
     )
  THEN
    RAISE EXCEPTION USING
      ERRCODE = '42501',
      MESSAGE = 'Editor role cannot modify product prices or stock.';
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.guard_editor_product_pricing_and_stock()
  FROM PUBLIC, anon, authenticated;

NOTIFY pgrst, 'reload schema';
