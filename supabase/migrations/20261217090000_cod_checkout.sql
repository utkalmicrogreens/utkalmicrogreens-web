-- Deploy this RPC before switching the storefront. Retire the old insert policy after cutover.
alter table public.orders add column checkout_attempt uuid,
  add column delivery_schedule text, add column delivery_city text;
create unique index orders_buyer_attempt on public.orders(user_id,checkout_attempt);

create function public.place_cod_order(attempt uuid, cart jsonb, delivery jsonb,
  promo text, expected_total integer)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare
  buyer uuid := auth.uid();
  saved public.orders;
  product public.products;
  coupon public.coupons;
  line jsonb;
  lines jsonb := '[]';
  priced jsonb := '[]';
  pack text;
  cadence text;
  tag text;
  qty integer;
  unit integer;
  effective integer;
  weight integer := 0;
  list_sum integer := 0;
  net integer := 0;
  shipping integer;
  tier integer;
  kit_count integer := 0;
  kit_sets integer := 0;
  kit_price integer := 0;
  kind text;
  account_email text;
begin
  if buyer is null or attempt is null then raise exception 'Sign in to place your order.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(buyer::text || attempt::text,0));
  select * into saved from public.orders where user_id=buyer and checkout_attempt=attempt;
  if found then return saved; end if;
  select p.account_kind,u.email into kind,account_email from auth.users u
    join public.profiles p on p.id=u.id where u.id=buyer;
  if not found then raise exception 'Your account profile is unavailable.'; end if;
  if jsonb_typeof(delivery) is distinct from 'object' or length(delivery::text)>6000
    or coalesce(trim(delivery->>'name'),'')='' or coalesce(trim(delivery->>'address'),'')=''
    or coalesce(trim(delivery->>'city'),'')='' or coalesce(trim(delivery->>'state'),'')=''
    or coalesce(delivery->>'phone','') !~ '^[6-9][0-9]{9}$'
    or coalesce(delivery->>'pin','') !~ '^[1-8][0-9]{5}$'
    or (kind='business' and coalesce(trim(delivery->>'business'),'')='')
    then raise exception 'Check your contact and delivery details.'; end if;
  if jsonb_typeof(cart) is distinct from 'array' then raise exception 'Check your bag.'; end if;
  if jsonb_array_length(cart) not between 1 and 200 then raise exception 'Check your bag size.'; end if;
  for line in select value from jsonb_array_elements(cart) loop
    pack := coalesce(line->>'packSize','');
    tag := coalesce(line->>'offerTag','standard');
    cadence := coalesce(line->>'cadence','one-time');
    if pack not in ('100g','500g','1kg') or tag not in ('standard','sample-kit','wholesale')
      or cadence not in ('one-time','weekly','twice-weekly')
      or coalesce(line->>'quantity','') !~ '^[1-9][0-9]{0,3}$'
      then raise exception 'Check pack sizes and quantities.'; end if;
    qty := (line->>'quantity')::integer;
    select * into product from public.products where id=line->>'productId' for share;
    if not found or product.in_stock is not true
      or coalesce(product.prices->>pack,'') !~ '^[1-9][0-9]{0,6}$'
      then raise exception 'An item is unavailable. Review your bag.'; end if;
    unit := (product.prices->>pack)::integer;
    if tag='sample-kit' then
      if product.id not in ('broccoli','sunflower','radish','pea-shoots') or pack<>'100g'
        or cadence<>'one-time' or exists(select from jsonb_array_elements(lines) l
          where l->>'offerTag'=tag and l->>'productId'=product.id)
        then raise exception 'Check the tasting kit items.'; end if;
      kit_sets := case when kit_count=0 then qty else least(qty,kit_sets) end;
      kit_count := kit_count+1;
      kit_price := kit_price+unit;
    else
      weight := weight+qty*(case pack when '1kg' then 1000 when '500g' then 500 else 100 end);
    end if;
    lines := lines || jsonb_build_object('productId',product.id,'productName',product.name,
      'packSize',pack,'quantity',qty,'cadence',cadence,'offerTag',tag,'listUnitPriceINR',unit);
    list_sum := list_sum+qty*unit;
  end loop;
  tier := case when weight>=10000 then 22 when weight>=6000 then 16 when weight>=3000 then 10 else 0 end;
  for line in select value from jsonb_array_elements(lines) loop
    unit := (line->>'listUnitPriceINR')::integer;
    effective := case when kit_count=4 and line->>'offerTag'='sample-kit' then unit
      else round(unit*(100-greatest(tier,case when line->>'cadence'='one-time' then 0 else 10 end))/100.0) end;
    priced := priced || (line || jsonb_build_object('unitPriceINR',effective));
    net := net+effective*(line->>'quantity')::integer;
  end loop;
  if kit_count=4 then net := net-kit_sets*greatest(0,kit_price-499); end if;
  promo := upper(trim(coalesce(promo,'')));
  if promo<>'' then
    select * into coupon from public.coupons where code=promo and active for share;
    if not found or net<coupon.min_order_inr or coupon.discount_percent not between 0 and 100
      then raise exception 'This promo no longer applies. Review your bag.'; end if;
    net := net-round(net*coupon.discount_percent::numeric/100);
  end if;
  shipping := case when net=0 or net>=999 then 0 else 69 end;
  if expected_total is distinct from net+shipping then raise exception 'Prices changed. Refresh and review your total.'; end if;
  insert into public.orders(order_number,user_id,checkout_attempt,account_kind,customer_name,
    customer_phone,customer_email,business_name,gstin,shipping_address,delivery_city,pin_code,state_name,
    delivery_schedule,items,subtotal_inr,discount_inr,shipping_inr,total_inr,coupon_code,payment_method,status)
  values ('UG-'||upper(replace(gen_random_uuid()::text,'-','')),buyer,attempt,kind,delivery->>'name',
    delivery->>'phone',account_email,coalesce(delivery->>'business',''),coalesce(delivery->>'gstin',''),
    concat_ws(', ',delivery->>'address',delivery->>'city'),delivery->>'city',delivery->>'pin',delivery->>'state',
    delivery->>'schedule',priced,list_sum,list_sum-net,shipping,net+shipping,promo,'COD','Received')
  returning * into saved;
  return saved;
end $$;
revoke all on function public.place_cod_order(uuid,jsonb,jsonb,text,integer) from public,anon;
grant execute on function public.place_cod_order(uuid,jsonb,jsonb,text,integer) to authenticated;

-- Legacy storefronts can submit the original fields during rollout. Only the
-- checkout function can set checkout_attempt, which identifies verified COD orders.
revoke insert on public.orders from public,anon,authenticated;
grant insert(order_number,user_id,account_kind,customer_name,customer_phone,customer_email,
  business_name,gstin,shipping_address,pin_code,state_name,items,subtotal_inr,discount_inr,
  shipping_inr,total_inr,status) on public.orders to authenticated;
