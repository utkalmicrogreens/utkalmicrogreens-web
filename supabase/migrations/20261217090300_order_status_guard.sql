alter table public.orders add column cancelled_from text;
create function private.guard_order_transition() returns trigger
language plpgsql security definer set search_path='' as $$
declare actor text := private.current_user_role();
begin
  if new.status=old.status then return new; end if;
  if new.status='Cancelled' and (
      (auth.uid()=old.user_id and old.status='Received') or
      (actor in ('owner','manager') and old.status in ('Received','Harvesting'))) then
    new.cancelled_from := old.status;
    return new;
  end if;
  if actor in ('owner','manager','fulfillment') and (old.status,new.status) in
    (('Received','Harvesting'),('Harvesting','Dispatched'),('Dispatched','Delivered')) then return new; end if;
  raise exception 'This status change is unavailable.' using errcode='42501';
end $$;
revoke all on function private.guard_order_transition() from public,anon,authenticated;
create trigger guard_order_transition before update of status on public.orders
for each row execute function private.guard_order_transition();
