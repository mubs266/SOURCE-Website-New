-- SOURCE database schema. Run this entire file once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'member'
    check (role in ('super_admin','president','general_secretary','editor','member')),
  status text not null default 'approved' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create or replace function public.is_source_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists(select 1 from public.profiles p where p.id = auth.uid()
    and p.role in ('super_admin','president','general_secretary','editor'));
$$;

create or replace function public.is_source_super_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists(select 1 from public.profiles p where p.id = auth.uid() and p.role='super_admin');
$$;

create or replace function public.can_manage_members()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists(select 1 from public.profiles p where p.id = auth.uid()
    and p.role in ('super_admin','president','general_secretary'));
$$;

create or replace function public.handle_new_source_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles(id,email,full_name,role,status)
  values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name',''),'member','pending')
  on conflict(id) do update set email=excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_source on auth.users;
create trigger on_auth_user_created_source after insert on auth.users
for each row execute procedure public.handle_new_source_user();

create table if not exists public.research (
 id uuid primary key default gen_random_uuid(), title text not null, title_bn text,
 description text, description_bn text, category text, image_url text, url text,
 published boolean not null default false, sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.publications (
 id uuid primary key default gen_random_uuid(), title text not null, title_bn text,
 description text, description_bn text, category text, author text, date date,
 image_url text, url text, published boolean not null default false,
 sort_order integer not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.events (
 id uuid primary key default gen_random_uuid(), title text not null, title_bn text,
 description text, description_bn text, category text, date date, location text,
 image_url text, url text, published boolean not null default false,
 sort_order integer not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.team (
 id uuid primary key default gen_random_uuid(), title text not null, title_bn text,
 description text, description_bn text, profile_type text not null default 'General Member',
 designation text, academic_session text, research_interests text, image_url text,
 published boolean not null default false, sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.gallery (
 id uuid primary key default gen_random_uuid(), title text not null, title_bn text,
 description text, description_bn text, category text, image_url text not null,
 published boolean not null default false, sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.membership_applications (
 id uuid primary key default gen_random_uuid(), name text not null, email text not null,
 academic_session text, interests text, message text,
 status text not null default 'pending'
   check(status in ('pending','reviewing','accepted','rejected')),
 created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.research enable row level security;
alter table public.publications enable row level security;
alter table public.events enable row level security;
alter table public.team enable row level security;
alter table public.gallery enable row level security;
alter table public.membership_applications enable row level security;

drop policy if exists "Admins read profiles" on public.profiles;
create policy "Admins read profiles" on public.profiles for select to authenticated
using (id=auth.uid() or public.is_source_admin());
drop policy if exists "Super admins manage profiles" on public.profiles;
create policy "Super admins manage profiles" on public.profiles for all to authenticated
using (public.is_source_super_admin())
with check (public.is_source_super_admin());

do $$
declare t text;
begin
 foreach t in array array['research','publications','events','team','gallery'] loop
  execute format('drop policy if exists "Public reads published %1$s" on public.%1$I',t);
  execute format('create policy "Public reads published %1$s" on public.%1$I for select to anon, authenticated using (published=true or public.is_source_admin())',t);
  execute format('drop policy if exists "Admins insert %1$s" on public.%1$I',t);
  execute format('create policy "Admins insert %1$s" on public.%1$I for insert to authenticated with check (public.is_source_admin())',t);
  execute format('drop policy if exists "Admins update %1$s" on public.%1$I',t);
  execute format('create policy "Admins update %1$s" on public.%1$I for update to authenticated using (public.is_source_admin()) with check (public.is_source_admin())',t);
  execute format('drop policy if exists "Admins delete %1$s" on public.%1$I',t);
  execute format('create policy "Admins delete %1$s" on public.%1$I for delete to authenticated using (public.is_source_admin())',t);
 end loop;
end $$;

drop policy if exists "Anyone can submit membership request" on public.membership_applications;
create policy "Anyone can submit membership request" on public.membership_applications
for insert to anon,authenticated with check (status='pending');
drop policy if exists "Leadership reads applications" on public.membership_applications;
create policy "Leadership reads applications" on public.membership_applications
for select to authenticated using (public.can_manage_members());
drop policy if exists "Leadership updates applications" on public.membership_applications;
create policy "Leadership updates applications" on public.membership_applications
for update to authenticated using (public.can_manage_members()) with check (public.can_manage_members());
drop policy if exists "Leadership deletes applications" on public.membership_applications;
create policy "Leadership deletes applications" on public.membership_applications
for delete to authenticated using (public.can_manage_members());

-- Public image bucket with admin-only write access (5 MB max per image).
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('source-images','source-images',true,5242880,array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict(id) do update set public=true,file_size_limit=5242880,
allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif','image/avif'];
drop policy if exists "Public view SOURCE images" on storage.objects;
create policy "Public view SOURCE images" on storage.objects for select to anon,authenticated using(bucket_id='source-images');
drop policy if exists "SOURCE admins upload images" on storage.objects;
create policy "SOURCE admins upload images" on storage.objects for insert to authenticated with check(bucket_id='source-images' and public.is_source_admin());
drop policy if exists "SOURCE admins update images" on storage.objects;
create policy "SOURCE admins update images" on storage.objects for update to authenticated using(bucket_id='source-images' and public.is_source_admin()) with check(bucket_id='source-images' and public.is_source_admin());
drop policy if exists "SOURCE admins delete images" on storage.objects;
create policy "SOURCE admins delete images" on storage.objects for delete to authenticated using(bucket_id='source-images' and public.is_source_admin());

-- After creating the first admin in Authentication > Users, run this with that user's UUID:
-- update public.profiles set role='super_admin' where id='PASTE-AUTH-USER-UUID-HERE';
