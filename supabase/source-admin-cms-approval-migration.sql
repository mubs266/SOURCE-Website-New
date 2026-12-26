-- SOURCE: admin-managed page content + secure member approval + persistent image storage
-- Run ONCE in the EXISTING Supabase project after reviewing/backing up the database.
-- Additive migration: preserves existing content and existing admin roles.

create extension if not exists pgcrypto;

-- 1) Normalize the existing profiles table before using any columns.
-- Older SOURCE installations may have id/role but no email or full_name columns.
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists role text not null default 'member';
alter table public.profiles add column if not exists status text not null default 'approved';
alter table public.profiles add column if not exists created_at timestamptz not null default now();

-- Preserve legacy administrator labels before standardizing role checks.
-- The role column is intentionally left without a new restrictive CHECK so a
-- pre-existing production role value cannot make this migration fail.
alter table public.profiles alter column role set default 'member';
alter table public.profiles drop constraint if exists profiles_role_check;
update public.profiles set role='super_admin' where lower(coalesce(role,'')) in ('admin','administrator','owner');
alter table public.profiles drop constraint if exists profiles_status_check;
-- Normalize legacy status values BEFORE adding the new constraint.
update public.profiles set status='approved' where status is null or status not in ('pending','approved','rejected');
alter table public.profiles add constraint profiles_status_check
  check (status in ('pending','approved','rejected'));

-- Existing accounts remain approved; only newly-created Auth users become pending.

-- Recreate the role helper used by every RLS policy in this migration.
create or replace function public.is_source_admin()
returns boolean language sql stable security definer set search_path=public
as $$
  select exists (select 1 from public.profiles p where p.id=auth.uid()
    and p.role in ('super_admin','president','general_secretary','editor'));
$$;
revoke all on function public.is_source_admin() from public;
grant execute on function public.is_source_admin() to anon, authenticated;

create or replace function public.is_source_super_admin()
returns boolean language sql stable security definer set search_path=public
as $$
  select exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='super_admin');
$$;
revoke all on function public.is_source_super_admin() from public;
grant execute on function public.is_source_super_admin() to authenticated;
insert into public.profiles(id,email,full_name,role,status)
select u.id,u.email,coalesce(u.raw_user_meta_data->>'full_name',''),'member','approved'
from auth.users u on conflict(id) do nothing;
create or replace function public.handle_new_source_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,email,full_name,role,status)
  values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name',''),'member','pending')
  on conflict(id) do update set email=excluded.email,
    full_name=coalesce(nullif(public.profiles.full_name,''),excluded.full_name),
    status=case when public.profiles.role in ('super_admin','president','general_secretary','editor')
      then public.profiles.status else 'pending' end;
  return new;
end; $$;
drop trigger if exists on_auth_user_created_source on auth.users;
create trigger on_auth_user_created_source after insert on auth.users
for each row execute procedure public.handle_new_source_user();

-- Admins can review accounts; a member can read only their own approval state.
alter table public.profiles enable row level security;
-- Rebuild profile policies explicitly to remove any legacy broad self-update policy.
do $$
declare pol record;
begin
  for pol in select policyname from pg_policies where schemaname='public' and tablename='profiles' loop
    execute format('drop policy if exists %I on public.profiles', pol.policyname);
  end loop;
end $$;
create policy "SOURCE users read own and admins read all profiles" on public.profiles
for select to authenticated using (id=auth.uid() or public.is_source_admin());
create policy "SOURCE super admins manage profiles" on public.profiles
for all to authenticated using (public.is_source_super_admin()) with check (public.is_source_super_admin());
-- Non-super-admins must not be able to change role values through a broad UPDATE policy.
-- Approval is performed through this narrow SECURITY DEFINER RPC instead.
create or replace function public.approve_source_member(p_user_id uuid, p_status text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_source_admin() then raise exception 'Not authorized'; end if;
  if p_status is null or p_status not in ('approved','rejected') then raise exception 'Invalid approval status'; end if;
  update public.profiles set status=p_status where id=p_user_id and role='member' and status='pending';
  if not found then raise exception 'Pending member account not found'; end if;
end; $$;
revoke all on function public.approve_source_member(uuid,text) from public;
grant execute on function public.approve_source_member(uuid,text) to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;

-- 2) Editable page-level content for Home/About/Research/Pillars/Events/Eccentric/
-- Publications/Committee/Gallery/Join Us. Existing structured entries remain in their tables.
create table if not exists public.page_content (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('home','about','research','pillars','events','eccentric','publications','committee','gallery','join','footer')),
  title text not null default '',
  description text not null default '',
  body text not null default '',
  vision text not null default '', mission text not null default '', objectives text not null default '',
  contact_email text not null default '', facebook_url text not null default '', location_text text not null default '',
  footer_text text not null default '', privacy_text text not null default '', instagram_url text not null default '',
  published boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.page_content add column if not exists title text not null default '';
alter table public.page_content add column if not exists description text not null default '';
alter table public.page_content add column if not exists body text not null default '';
alter table public.page_content add column if not exists vision text not null default '';
alter table public.page_content add column if not exists mission text not null default '';
alter table public.page_content add column if not exists objectives text not null default '';
alter table public.page_content add column if not exists contact_email text not null default '';
alter table public.page_content add column if not exists facebook_url text not null default '';
alter table public.page_content add column if not exists location_text text not null default '';
alter table public.page_content add column if not exists footer_text text not null default '';
alter table public.page_content add column if not exists privacy_text text not null default '';
alter table public.page_content add column if not exists instagram_url text not null default '';
alter table public.page_content add column if not exists published boolean not null default true;
alter table public.page_content add column if not exists updated_at timestamptz not null default now();
create unique index if not exists page_content_slug_unique_idx on public.page_content(slug);
alter table public.page_content enable row level security;
drop policy if exists "Public reads published page content" on public.page_content;
create policy "Public reads published page content" on public.page_content
for select to anon,authenticated using (published=true or public.is_source_admin());
drop policy if exists "Admins insert page content" on public.page_content;
create policy "Admins insert page content" on public.page_content
for insert to authenticated with check (public.is_source_admin());
drop policy if exists "Admins update page content" on public.page_content;
create policy "Admins update page content" on public.page_content
for update to authenticated using (public.is_source_admin()) with check (public.is_source_admin());
drop policy if exists "Admins delete page content" on public.page_content;
create policy "Admins delete page content" on public.page_content
for delete to authenticated using (public.is_source_admin());
grant select on public.page_content to anon, authenticated;
grant insert, update, delete on public.page_content to authenticated;

-- 3) Member profiles: self-service only; admins can view/manage all.
create table if not exists public.member_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null default '', batch text not null default '', season text not null default '',
  email text not null default '', phone text not null default '', facebook_url text not null default '',
  linkedin_url text not null default '', profile_picture text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.member_profiles add column if not exists full_name text not null default '';
alter table public.member_profiles add column if not exists batch text not null default '';
alter table public.member_profiles add column if not exists season text not null default '';
alter table public.member_profiles add column if not exists email text not null default '';
alter table public.member_profiles add column if not exists phone text not null default '';
alter table public.member_profiles add column if not exists facebook_url text not null default '';
alter table public.member_profiles add column if not exists linkedin_url text not null default '';
alter table public.member_profiles add column if not exists profile_picture text not null default '';
alter table public.member_profiles add column if not exists created_at timestamptz not null default now();
alter table public.member_profiles add column if not exists updated_at timestamptz not null default now();
create unique index if not exists member_profiles_user_id_unique_idx on public.member_profiles(user_id);
alter table public.member_profiles enable row level security;
drop policy if exists "Members read own profile" on public.member_profiles;
create policy "Members read own profile" on public.member_profiles for select to authenticated
using (user_id=auth.uid() or public.is_source_admin());
drop policy if exists "Members create own profile" on public.member_profiles;
create policy "Members create own profile" on public.member_profiles for insert to authenticated
with check (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.status='approved'));
drop policy if exists "Members update own profile" on public.member_profiles;
create policy "Members update own profile" on public.member_profiles for update to authenticated
using (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.status='approved'))
with check (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.status='approved'));
drop policy if exists "Admins manage member profiles" on public.member_profiles;
create policy "Admins manage member profiles" on public.member_profiles for all to authenticated
using (public.is_source_admin()) with check (public.is_source_admin());
grant select, insert, update, delete on public.member_profiles to authenticated;
grant select on public.profiles to authenticated;

create or replace function public.create_source_member_profile()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.member_profiles(user_id,full_name,email)
  values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),coalesce(new.email,''))
  on conflict(user_id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created_member_profile on auth.users;
create trigger on_auth_user_created_member_profile after insert on auth.users
for each row execute procedure public.create_source_member_profile();
insert into public.member_profiles(user_id,full_name,email)
select u.id,coalesce(p.full_name,u.raw_user_meta_data->>'full_name',''),coalesce(u.email,'')
from auth.users u left join public.profiles p on p.id=u.id
on conflict(user_id) do nothing;

-- 4) Persistent image storage bucket. Public read is intentional for published website images.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('source-images','source-images',true,5242880,array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict(id) do update set public=true,file_size_limit=5242880,
allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif','image/avif'];
drop policy if exists "Public view SOURCE images" on storage.objects;
create policy "Public view SOURCE images" on storage.objects for select to anon,authenticated
using(bucket_id='source-images');
drop policy if exists "SOURCE admins upload images" on storage.objects;
create policy "SOURCE admins upload images" on storage.objects for insert to authenticated
with check(bucket_id='source-images' and public.is_source_admin());
drop policy if exists "SOURCE admins update images" on storage.objects;
create policy "SOURCE admins update images" on storage.objects for update to authenticated
using(bucket_id='source-images' and public.is_source_admin()) with check(bucket_id='source-images' and public.is_source_admin());
drop policy if exists "SOURCE admins delete images" on storage.objects;
create policy "SOURCE admins delete images" on storage.objects for delete to authenticated
using(bucket_id='source-images' and public.is_source_admin());
-- Members can upload only to their own folder, and only after approval.
drop policy if exists "Members upload own profile photos" on storage.objects;
create policy "Members upload own profile photos" on storage.objects for insert to authenticated
with check(bucket_id='source-images' and (storage.foldername(name))[1]='member-profiles'
  and (storage.foldername(name))[2]=auth.uid()::text
  and exists(select 1 from public.profiles p where p.id=auth.uid() and p.status='approved'));
drop policy if exists "Members update own profile photos" on storage.objects;
create policy "Members update own profile photos" on storage.objects for update to authenticated
using(bucket_id='source-images' and (storage.foldername(name))[1]='member-profiles'
  and (storage.foldername(name))[2]=auth.uid()::text)
with check(bucket_id='source-images' and (storage.foldername(name))[1]='member-profiles'
  and (storage.foldername(name))[2]=auth.uid()::text
  and exists(select 1 from public.profiles p where p.id=auth.uid() and p.status='approved'));

-- Existing event fields are additive; do not drop any prior event content.
alter table public.events add column if not exists registration_url text;
alter table public.events add column if not exists meeting_url text;
alter table public.events add column if not exists website_url text;
alter table public.gallery add column if not exists event_id uuid references public.events(id) on delete set null;

-- 5) Dedicated editable Pillars and Eccentric content collections.
create table if not exists public.pillars (
  id uuid primary key default gen_random_uuid(), number text not null default '',
  label text not null default '', title text not null, description text not null default '',
  symbol text not null default '◎', category text, image_url text,
  published boolean not null default true, sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.eccentric (
  id uuid primary key default gen_random_uuid(), title text not null, title_bn text,
  description text, description_bn text, category text, image_url text,
  url text, published boolean not null default false, sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.pillars add column if not exists number text not null default '';
alter table public.pillars add column if not exists label text not null default '';
alter table public.pillars add column if not exists title text not null default '';
alter table public.pillars add column if not exists description text not null default '';
alter table public.pillars add column if not exists symbol text not null default '◎';
alter table public.pillars add column if not exists category text;
alter table public.pillars add column if not exists image_url text;
alter table public.pillars add column if not exists published boolean not null default true;
alter table public.pillars add column if not exists sort_order integer not null default 0;
alter table public.pillars add column if not exists created_at timestamptz not null default now();
alter table public.eccentric add column if not exists title text not null default '';
alter table public.eccentric add column if not exists title_bn text;
alter table public.eccentric add column if not exists description text;
alter table public.eccentric add column if not exists description_bn text;
alter table public.eccentric add column if not exists category text;
alter table public.eccentric add column if not exists image_url text;
alter table public.eccentric add column if not exists url text;
alter table public.eccentric add column if not exists published boolean not null default false;
alter table public.eccentric add column if not exists sort_order integer not null default 0;
alter table public.eccentric add column if not exists created_at timestamptz not null default now();
alter table public.pillars enable row level security;
alter table public.eccentric enable row level security;
do $$
declare t text;
begin
 foreach t in array array['pillars','eccentric'] loop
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
grant select on public.pillars, public.eccentric to anon, authenticated;
grant insert, update, delete on public.pillars, public.eccentric to authenticated;

-- Preserve the four existing default SOURCE pillars as editable database records.
insert into public.pillars(number,label,title,description,symbol,published,sort_order)
select v.number,v.label,v.title,v.description,v.symbol,true,v.sort_order
from (values
 ('01','RESEARCH','Research excellence','Developing research and analytical skills through real-world questions, literature and experimentation.','⌕',1),
 ('02','GOVT. JOB PREPARATION','Career readiness','Supporting technical and competitive exam preparation with structured peer learning.','▤',2),
 ('03','SKILLS & DEVELOPMENT','Personal growth','Building communication, leadership, software and professional skills for future engineers.','✳',3),
 ('04','STEWARDSHIP','Community impact','Promoting ethical practice, environmental awareness and service to society.','◎',4)
) as v(number,label,title,description,symbol,sort_order)
where not exists(select 1 from public.pillars);
