-- Written by `node scripts/setup-sql.ts`. Do not edit it: change the files in supabase/migrations/.

-- Paste all of it into the SQL editor of a new Supabase project, once.

begin;

-- 20261230120000_foundations_profiles.sql
-- Who may do what on this site. Sign-in stays with Clerk: this holds no name and no email address.
-- Everything here runs as the signed-in person, whose ID comes from their token and nowhere else.

create type public.site_role as enum ('member', 'admin', 'super_admin');

create table public.profiles (
  user_id text primary key check (char_length(user_id) between 1 and 255),
  role public.site_role not null default 'member',
  created_at timestamptz not null default now()
);
comment on table public.profiles is 'One row for each person who has signed in, and their role.';

-- Not reachable from outside: only `public` is.
create schema if not exists foundations;
revoke all on schema foundations from public;
grant usage on schema foundations to authenticated;

-- The role of the person asking. It reads past the rules below, or those rules would call themselves.
create function foundations.my_role() returns public.site_role
language sql stable security definer set search_path = ''
as $$
  select role from public.profiles where user_id = (select auth.jwt() ->> 'sub')
$$;

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- There is no rule for adding, changing or removing a row, so nobody can, except through the functions below.
create policy "People read their own row, and admins read every row"
  on public.profiles for select to authenticated
  using (
    user_id = (select auth.jwt() ->> 'sub')
    or (select foundations.my_role()) in ('admin', 'super_admin')
  );

-- Your own row. The first visit makes it, always as a member.
create function public.my_profile() returns public.profiles
language plpgsql security definer set search_path = ''
as $$
declare
  me constant text := auth.jwt() ->> 'sub';
  mine public.profiles;
begin
  if me is null or me = '' then
    raise exception 'Nobody is signed in' using errcode = '42501';
  end if;
  select * into mine from public.profiles where user_id = me;
  if not found then
    -- Two first visits at once make one row: the second waits here, then finds it.
    insert into public.profiles (user_id) values (me) on conflict (user_id) do nothing;
    select * into mine from public.profiles where user_id = me;
  end if;
  return mine;
end
$$;

-- Everyone, oldest first. It says no to a member, where reading the table would only show less.
create function public.list_profiles() returns setof public.profiles
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if foundations.my_role() is null or foundations.my_role() not in ('admin', 'super_admin') then
    raise exception 'Only an admin may see everyone' using errcode = '42501';
  end if;
  return query select * from public.profiles order by created_at, user_id;
end
$$;

-- Stops everyone but a super admin. One change at a time, so two super admins cannot remove each other at once.
create function foundations.begin_change() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if foundations.my_role() is distinct from 'super_admin' then
    raise exception 'Only a super admin may do this' using errcode = '42501';
  end if;
  lock table public.profiles in share row exclusive mode;
  -- Again: it may have changed while this waited.
  if foundations.my_role() is distinct from 'super_admin' then
    raise exception 'Only a super admin may do this' using errcode = '42501';
  end if;
end
$$;

create function foundations.keep_one_super_admin() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select from public.profiles where role = 'super_admin') then
    raise exception 'The site must keep one super admin' using errcode = '42501';
  end if;
end
$$;

create function public.set_role(person text, new_role public.site_role) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform foundations.begin_change();
  update public.profiles set role = new_role where user_id = person;
  if not found then
    raise exception 'There is no such person' using errcode = 'P0002';
  end if;
  perform foundations.keep_one_super_admin();
end
$$;

create function public.remove_profile(person text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform foundations.begin_change();
  delete from public.profiles where user_id = person;
  perform foundations.keep_one_super_admin();
end
$$;

-- Postgres lets everyone call a new function, and Supabase grants it to visitors too. Not these.
revoke all on all functions in schema foundations from public, anon, authenticated;
grant execute on function foundations.my_role() to authenticated;
revoke all on function public.my_profile(), public.list_profiles(), public.set_role(text, public.site_role),
  public.remove_profile(text) from public, anon;
grant execute on function public.my_profile(), public.list_profiles(), public.set_role(text, public.site_role),
  public.remove_profile(text) to authenticated;

-- Remembers what was applied.

create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (
  version text not null primary key,
  statements text[],
  name text
);

insert into supabase_migrations.schema_migrations (version, name) values ('20261230120000', 'foundations_profiles') on conflict do nothing;

commit;

