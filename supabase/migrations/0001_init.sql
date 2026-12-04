-- ResQ initial schema.
-- Run this in the Supabase SQL editor (or `supabase db push`).

create extension if not exists pgcrypto;

create sequence if not exists public.incident_ref_seq start with 2420;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default 'Responder',
  phone text,
  role text not null default 'volunteer' check (role in ('volunteer', 'admin')),
  skills text[] not null default '{}',
  availability boolean not null default true,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now()
);

create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('RSQ-' || nextval('public.incident_ref_seq')::text),
  title text not null,
  description text not null,
  type text not null,
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high', 'critical')),
  status text not null default 'open' check (status in ('open', 'assigned', 'in_progress', 'resolved')),
  latitude double precision,
  longitude double precision,
  address text,
  people_affected integer not null default 0 check (people_affected >= 0),
  image_url text,
  reporter_name text,
  reporter_contact text,
  confirmations integer not null default 1 check (confirmations >= 1),
  triage jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.incident_updates (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_name text not null,
  author_role text not null default 'volunteer' check (author_role in ('volunteer', 'admin')),
  kind text not null default 'note' check (kind in ('note', 'status', 'resource')),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  volunteer_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'assigned' check (status in ('assigned', 'en_route', 'on_scene', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (incident_id, volunteer_id)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text not null,
  action text not null,
  target_type text not null,
  target_id text,
  detail text not null,
  created_at timestamptz not null default now()
);

create index if not exists incidents_status_created_idx on public.incidents (status, created_at desc);
create index if not exists incidents_type_idx on public.incidents (type);
create index if not exists incident_updates_incident_idx on public.incident_updates (incident_id, created_at);
create index if not exists assignments_incident_idx on public.assignments (incident_id);
create index if not exists assignments_volunteer_idx on public.assignments (volunteer_id);
create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists incidents_touch_updated_at on public.incidents;
create trigger incidents_touch_updated_at
  before update on public.incidents
  for each row execute function public.touch_updated_at();

drop trigger if exists assignments_touch_updated_at on public.assignments;
create trigger assignments_touch_updated_at
  before update on public.assignments
  for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_skills text[];
begin
  user_skills := case
    when jsonb_typeof(new.raw_user_meta_data -> 'skills') = 'array'
      then array(select jsonb_array_elements_text(new.raw_user_meta_data -> 'skills'))
    else '{}'::text[]
  end;

  insert into public.profiles (id, email, full_name, phone, skills, latitude, longitude)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    user_skills,
    nullif(new.raw_user_meta_data ->> 'latitude', '')::double precision,
    nullif(new.raw_user_meta_data ->> 'longitude', '')::double precision
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.incidents enable row level security;
alter table public.incident_updates enable row level security;
alter table public.assignments enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "profiles are readable by their owner" on public.profiles;
create policy "profiles are readable by their owner"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

-- All application reads and writes use the service role on the server.
-- No anon policies are defined, so the public API cannot read these tables directly.

insert into storage.buckets (id, name, public)
values ('incident-images', 'incident-images', true)
on conflict (id) do update set public = true;

drop policy if exists "incident images are publicly readable" on storage.objects;
create policy "incident images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'incident-images');
