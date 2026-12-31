-- A.R.HOT Reference PostgreSQL Schema (for optional Supabase deployment)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text not null default '',
  photo_url text not null default '',
  role text not null default 'viewer' check (role in ('viewer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('super_admin', 'admin')),
  display_name text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  description text not null default '',
  color char(7) not null default '#00F5FF',
  sort_order integer not null default 0,
  owner_id uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.videos (
  id text primary key,
  title text not null,
  description text not null default '',
  thumbnail_url text not null default '',
  video_url text not null,
  category_id text not null references public.categories (id) on delete restrict,
  category_name text not null,
  duration text not null default '00:00',
  views integer not null default 0 check (views >= 0),
  status text not null default 'published' check (status in ('published', 'draft')),
  featured boolean not null default false,
  owner_id uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.website_settings (
  id text primary key check (id in ('general', 'background')),
  payload jsonb not null,
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.categories enable row level security;
alter table public.videos enable row level security;
alter table public.website_settings enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.admin_roles ar where ar.user_id = auth.uid()
  );
$$;

create policy "Public reads published videos" on public.videos for select using (status = 'published' or public.is_admin());
create policy "Admins manage videos" on public.videos for all using (public.is_admin()) with check (public.is_admin());
create policy "Public reads categories" on public.categories for select using (true);
create policy "Admins manage categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "Public reads website settings" on public.website_settings for select using (true);
create policy "Admins update website settings" on public.website_settings for all using (public.is_admin()) with check (public.is_admin());
create policy "Users read own profile or admin" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "Admins manage admin roles" on public.admin_roles for all using (public.is_admin()) with check (public.is_admin());
