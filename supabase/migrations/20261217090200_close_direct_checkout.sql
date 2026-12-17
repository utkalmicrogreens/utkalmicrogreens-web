-- Apply after the new storefront is serving the RPC checkout.
revoke insert on public.orders from public,anon,authenticated;
drop policy if exists "Authenticated buyers can create own orders" on public.orders;
revoke insert(order_number,user_id,account_kind,customer_name,customer_phone,customer_email,
  business_name,gstin,shipping_address,pin_code,state_name,items,subtotal_inr,discount_inr,
  shipping_inr,total_inr,status) on public.orders from authenticated;
