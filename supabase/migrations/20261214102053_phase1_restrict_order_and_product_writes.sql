-- Lock production writes to the website's intended role capabilities.
-- Authenticated checkout only; order updates may touch status only.
REVOKE INSERT ON public.orders FROM anon;
REVOKE UPDATE ON public.orders FROM authenticated;
GRANT UPDATE (status) ON public.orders TO authenticated;

DROP POLICY IF EXISTS "Authenticated or guest checkout can create order" ON public.orders;
CREATE POLICY "Authenticated buyers can create own orders"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) IS NOT NULL AND (select auth.uid()) = user_id);

-- Editors can update product content, but cannot set prices or stock.
CREATE OR REPLACE FUNCTION public.guard_editor_product_pricing_and_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF public.current_user_role() = 'editor'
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
DROP TRIGGER IF EXISTS guard_editor_product_pricing_and_stock ON public.products;
CREATE TRIGGER guard_editor_product_pricing_and_stock
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_editor_product_pricing_and_stock();

-- Editors do not have create/delete permission in the app role matrix.
DROP POLICY IF EXISTS "Owner, Manager, Editor can insert/update products" ON public.products;
CREATE POLICY "Owner and Manager can insert products"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (public.current_user_role() = ANY (ARRAY['owner'::text, 'manager'::text]));

-- The app permission matrix allows both owners and managers to create/delete products.
DROP POLICY IF EXISTS "Only Owner can delete products" ON public.products;
CREATE POLICY "Owner and Manager can delete products"
  ON public.products
  FOR DELETE
  TO authenticated
  USING (public.current_user_role() = ANY (ARRAY['owner'::text, 'manager'::text]));

-- Trigger functions are not public RPC endpoints; existing triggers remain attached.
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_role_self_escalation() FROM PUBLIC, anon, authenticated;
