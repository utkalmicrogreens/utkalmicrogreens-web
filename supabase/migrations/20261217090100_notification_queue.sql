create schema if not exists private;
create table private.notification_jobs (
  id uuid primary key default gen_random_uuid(),
  source_table text not null,
  source_id uuid not null,
  audience text not null,
  attempts integer not null default 0,
  available_at timestamptz not null default now(),
  started_at timestamptz,
  sent_at timestamptz,
  unique(source_table,source_id,audience)
);
revoke all on private.notification_jobs from public,anon,authenticated;
create function private.queue_notification() returns trigger language plpgsql security definer
set search_path='' as $$
begin
  if tg_table_name='orders' then
    if new.checkout_attempt is null then return new; end if;
  end if;
  insert into private.notification_jobs(source_table,source_id,audience)
    values(tg_table_name,new.id,'staff');
  if tg_table_name='orders' then
    insert into private.notification_jobs(source_table,source_id,audience)
      values('orders',new.id,'buyer');
  end if;
  return new;
end $$;
create trigger queue_order_notice after insert on public.orders for each row execute function private.queue_notification();
create trigger queue_inquiry_notice after insert on public.inquiries for each row execute function private.queue_notification();

-- A worker leases one recipient at a time. Retry ambiguous deliveries only within
-- the provider's idempotency window. Older unsent events expire to avoid stale mail.
create function public.claim_notification() returns jsonb language plpgsql security definer
set search_path='' as $$
declare job private.notification_jobs; payload jsonb;
begin
  select * into job from private.notification_jobs where sent_at is null
    and available_at between now()-interval '23 hours' and now() and attempts<5
    and (started_at is null or started_at>now()-interval '23 hours')
    order by available_at,id limit 1 for update skip locked;
  if not found then return null; end if;
  update private.notification_jobs set attempts=attempts+1,started_at=coalesce(started_at,now()),
    available_at=now()+interval '5 minutes' where id=job.id;
  if job.source_table='orders' then
    select jsonb_build_object('reference',order_number,'total',total_inr,'email',customer_email)
      into payload from public.orders where id=job.source_id;
  else
    select jsonb_build_object('reference',id,'type',inquiry_type)
      into payload from public.inquiries where id=job.source_id;
  end if;
  return jsonb_build_object('id',job.id,'kind',job.source_table,'audience',job.audience,'record',payload);
end $$;
create function public.finish_notification(job_id uuid) returns void language sql security definer
set search_path='' as $$
  update private.notification_jobs set sent_at=now() where id=job_id and attempts>0 and sent_at is null;
$$;
revoke all on function private.queue_notification() from public,anon,authenticated;
revoke all on function public.claim_notification(),public.finish_notification(uuid) from public,anon,authenticated;
grant execute on function public.claim_notification(),public.finish_notification(uuid) to service_role;
