-- Run with: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

-- Becomes a visitor with this ID, as a request from the site does.
create function pg_temp.visit_as(id text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true);
end $$;

-- A change made by one test must not decide the next, so the table starts empty.
delete from public.profiles;
insert into public.profiles (user_id, role) values
  ('super', 'super_admin'), ('admin', 'admin'), ('member', 'member'), ('other', 'member');

set local role authenticated;

select pg_temp.visit_as('member');
select results_eq('select user_id from public.profiles', array['member'], 'a member reads only their own row');
select throws_ok($$insert into public.profiles (user_id, role) values ('new', 'super_admin')$$, '42501', null,
  'a member cannot add a row');
select throws_ok($$update public.profiles set role = 'super_admin' where user_id = 'member'$$, '42501', null,
  'a member cannot change a role in the table');
select throws_ok($$delete from public.profiles where user_id = 'super'$$, '42501', null,
  'a member cannot remove a row');
select throws_ok($$truncate public.profiles$$, '42501', null, 'a member cannot empty the table');
select throws_ok($$select public.set_role('member', 'super_admin')$$, '42501', null,
  'a member cannot raise their own role');
select throws_ok($$select public.remove_profile('super')$$, '42501', null, 'a member cannot remove people');
select throws_ok($$select public.list_profiles()$$, '42501', null, 'a member cannot list people');
select throws_ok($$select foundations.begin_change()$$, '42501', null, 'the inner functions are closed');

select pg_temp.visit_as('new');
select is((public.my_profile()).role::text, 'member', 'a first visit makes a member');
select is((public.my_profile()).user_id, 'new', 'and it is their own row');
select throws_ok($$select public.list_profiles()$$, '42501', null, 'someone new cannot list people');

select pg_temp.visit_as('nobody-yet');
select throws_ok($$select public.list_profiles()$$, '42501', null, 'nor can someone with no row');
select throws_ok($$select public.set_role('nobody-yet', 'admin')$$, '42501', null,
  'someone with no row cannot set roles');

select pg_temp.visit_as('admin');
select is((select count(*) from public.list_profiles())::int, 5, 'an admin lists everyone');
select is((select count(*) from public.profiles)::int, 5, 'and reads every row');
select throws_ok($$select public.set_role('admin', 'super_admin')$$, '42501', null,
  'an admin cannot raise their own role');
select throws_ok($$select public.remove_profile('member')$$, '42501', null, 'an admin cannot remove people');

select pg_temp.visit_as('super');
select lives_ok($$select public.set_role('other', 'admin')$$, 'a super admin sets a role');
select is((select role::text from public.profiles where user_id = 'other'), 'admin', 'and it is saved');
select throws_ok($$select public.set_role('nobody', 'admin')$$, 'P0002', null, 'the person must exist');
select throws_ok($$select public.set_role('super', 'member')$$, '42501', null,
  'the last super admin cannot step down');
select throws_ok($$select public.remove_profile('super')$$, '42501', null,
  'the last super admin cannot be removed');
select lives_ok($$select public.set_role('other', 'super_admin')$$, 'there can be two');
select lives_ok($$select public.remove_profile('super')$$, 'then one of them can go');

select pg_temp.visit_as('');
select throws_ok($$select public.my_profile()$$, '42501', null, 'a token with no person makes no row');

set local role anon;
select throws_ok($$select * from public.profiles$$, '42501', null, 'a visitor reads nothing');
select throws_ok($$select public.my_profile()$$, '42501', null, 'and can call nothing');

select * from finish();
rollback;
