-- Phase 1: read-only combined audit of public-table RLS and API-role grants.
-- Run this as a single statement in Supabase SQL Editor.
-- It reads metadata only; it does not inspect or modify customer data.

with table_policies as (
  select
    c.relname::text as table_name,
    jsonb_build_object(
      'rls_enabled', c.relrowsecurity,
      'rls_forced', c.relforcerowsecurity,
      'policies', coalesce(
        jsonb_agg(
          jsonb_build_object(
            'name', p.polname,
            'command', case p.polcmd
              when '*' then 'ALL'
              when 'r' then 'SELECT'
              when 'a' then 'INSERT'
              when 'w' then 'UPDATE'
              when 'd' then 'DELETE'
              else p.polcmd::text
            end,
            'roles', p.polroles::text,
            'using', pg_get_expr(p.polqual, p.polrelid),
            'with_check', pg_get_expr(p.polwithcheck, p.polrelid)
          ) order by p.polname
        ) filter (where p.polname is not null),
        '[]'::jsonb
      )
    ) as details
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  left join pg_policy p on p.polrelid = c.oid
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')
  group by c.relname, c.relrowsecurity, c.relforcerowsecurity
),
audit_rows as (
  select 'RLS_POLICIES'::text as section, table_name, details
  from table_policies
  union all
  select
    'TABLE_GRANT'::text as section,
    table_name::text,
    jsonb_build_object(
      'grantee', grantee,
      'privilege', privilege_type,
      'grantable', is_grantable
    ) as details
  from information_schema.role_table_grants
  where table_schema = 'public'
    and grantee in ('anon', 'authenticated', 'service_role')
)
select section, table_name, details
from audit_rows
order by section, table_name, details::text;
