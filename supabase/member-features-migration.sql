-- SOURCE member portal + event enhancements.
-- Run once in Supabase SQL Editor AFTER backing up the project.
-- This is additive: it does not delete existing content, admin users or profiles.

-- Public signups must never inherit the existing admin default role.
alter table public.profiles alter column role set default 'member';
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('super_admin','president','general_secretary','editor','member'));

create or replace function public.handle_new_source_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles(id,email,full_name,role)
  values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name',''),'member')
  on conflict(id) do update set email=excluded.email;
  return new;
end;
$$;

create table if not exists public.member_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null default '',
  batch text not null default '',
  season text not null default '',
  email text not null default '',
  phone text not null default '',
  facebook_url text not null default '',
  linkedin_url text not null default '',
  profile_picture text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.member_profiles enable row level security;
drop policy if exists "Members read own profile" on public.member_profiles;
create policy "Members read own profile" on public.member_profiles
  for select to authenticated using (user_id = auth.uid() or public.is_source_admin());
drop policy if exists "Members create own profile" on public.member_profiles;
create policy "Members create own profile" on public.member_profiles
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Members update own profile" on public.member_profiles;
create policy "Members update own profile" on public.member_profiles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "Admins manage member profiles" on public.member_profiles;
create policy "Admins manage member profiles" on public.member_profiles
  for all to authenticated using (public.is_source_admin()) with check (public.is_source_admin());

alter table public.events add column if not exists registration_url text;
alter table public.events add column if not exists meeting_url text;
alter table public.events add column if not exists website_url text;
alter table public.gallery add column if not exists event_id uuid references public.events(id) on delete set null;

-- Create a private-profile row automatically for future signups.
create or replace function public.create_source_member_profile()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.member_profiles(user_id,full_name,email)
  values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),coalesce(new.email,''))
  on conflict(user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_member_profile on auth.users;
create trigger on_auth_user_created_member_profile after insert on auth.users
for each row execute procedure public.create_source_member_profile();

-- Backfill current authenticated users so existing accounts can open My Profile.
insert into public.member_profiles(user_id,full_name,email)
select u.id,coalesce(p.full_name,u.raw_user_meta_data->>'full_name',''),coalesce(u.email,'')
from auth.users u left join public.profiles p on p.id=u.id
on conflict(user_id) do nothing;

-- Let signed-in members upload only to their own member-profiles/<auth.uid>/ folder.
drop policy if exists "Members upload own profile photos" on storage.objects;
create policy "Members upload own profile photos" on storage.objects
  for insert to authenticated
  with check (bucket_id='source-images' and (storage.foldername(name))[1]='member-profiles' and (storage.foldername(name))[2]=auth.uid()::text);
drop policy if exists "Members update own profile photos" on storage.objects;
create policy "Members update own profile photos" on storage.objects
  for update to authenticated
  using (bucket_id='source-images' and (storage.foldername(name))[1]='member-profiles' and (storage.foldername(name))[2]=auth.uid()::text)
  with check (bucket_id='source-images' and (storage.foldername(name))[1]='member-profiles' and (storage.foldername(name))[2]=auth.uid()::text);
