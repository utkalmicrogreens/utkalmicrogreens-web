revoke truncate, references, trigger on public.orders, public.products, public.profiles, public.inquiries, public.coupons, public.audit_logs, public.reviews from anon, authenticated;
alter default privileges for role postgres in schema public revoke truncate, references, trigger on tables from anon, authenticated;

revoke update on public.profiles from authenticated;
grant update (full_name, phone, account_kind, business_name, business_type, gstin, default_pin, role) on public.profiles to authenticated;
alter policy "Users can view own profile; staff can view all" on public.profiles
using (id = (select auth.uid()) or private.current_user_role() in ('owner','manager'));

revoke insert on public.inquiries from anon, authenticated;
grant insert (inquiry_type, name, business_name, phone, state_name, weekly_volume, message) on public.inquiries to anon, authenticated;
create function private.check_inquiry_submission() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  contact text := coalesce(nullif(regexp_replace(new.phone, '[^0-9]', '', 'g'), ''), lower(trim(new.name)));
begin
  if nullif(trim(new.name),'') is null or length(new.name)>254 or length(new.business_name)>254
    or length(new.phone)>32 or length(new.message)>5000 or length(new.state_name)>200
    or length(new.weekly_volume)>120 or length(new.inquiry_type)>120 then
    raise exception 'Please check the length of the inquiry fields.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(contact, 9173));
  if (select count(*) from public.inquiries i where i.created_at >= now() - interval '10 minutes'
     and coalesce(nullif(regexp_replace(i.phone,'[^0-9]','','g'),''), lower(trim(i.name))) = contact) >= 5 then
    raise exception 'Too many inquiries for this contact. Please try again later.';
  end if;
  return new;
end $$;
revoke all on function private.check_inquiry_submission() from public, anon, authenticated;
create trigger check_inquiry_submission before insert on public.inquiries for each row execute function private.check_inquiry_submission();
