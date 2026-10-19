-- NomadRun initial schema
create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  full_name text not null default '',
  city text not null default 'Ulaanbaatar',
  avatar_url text,
  weekly_goal_km numeric not null default 20,
  total_distance_meters numeric not null default 0,
  total_runs integer not null default 0,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'Run',
  run_type text not null check (run_type in ('easy', 'tempo', 'long', 'race')),
  distance_meters numeric not null check (distance_meters >= 0),
  duration_seconds integer not null check (duration_seconds >= 0),
  average_pace_seconds_per_km numeric not null default 0,
  best_pace_seconds_per_km numeric not null default 0,
  calories integer not null default 0,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  route_polyline text not null default '',
  gps_points jsonb not null default '[]'::jsonb,
  photo_url text,
  caption text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  constraint runs_time_order check (ended_at >= started_at)
);

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  challenge_type text not null check (
    challenge_type in ('single_distance', 'total_distance', 'streak', 'pace')
  ),
  required_distance_meters numeric,
  required_run_count integer,
  required_max_duration_seconds integer,
  required_max_average_pace_seconds_per_km numeric,
  start_date timestamptz not null,
  end_date timestamptz not null,
  reward_title text not null,
  reward_description text not null,
  discount_percent numeric,
  partner_name text not null,
  partner_logo_url text,
  max_participants integer,
  is_active boolean not null default true,
  filter_tag text not null default '5K',
  created_at timestamptz not null default now()
);

create table if not exists public.challenge_participants (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  progress_distance_meters numeric not null default 0,
  progress_run_count integer not null default 0,
  status text not null default 'joined' check (status in ('joined', 'completed', 'expired')),
  unique (challenge_id, user_id)
);

create table if not exists public.challenge_completions (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  run_id uuid not null references public.runs (id) on delete cascade,
  completed_at timestamptz not null default now(),
  badge_name text not null,
  unique (challenge_id, user_id),
  unique (challenge_id, run_id)
);

create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  code text not null unique,
  qr_payload text not null unique,
  discount_percent numeric,
  partner_name text not null,
  reward_title text not null,
  expires_at timestamptz not null,
  is_redeemed boolean not null default false,
  redeemed_at timestamptz,
  unique (challenge_id, user_id)
);

create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.runs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (run_id, user_id)
);

create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null,
  icon_url text
);

create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_id uuid not null references public.badges (id) on delete cascade,
  awarded_at timestamptz not null default now(),
  unique (user_id, badge_id)
);

create index if not exists runs_user_id_idx on public.runs (user_id, started_at desc);
create index if not exists runs_public_idx on public.runs (is_public, created_at desc);
create index if not exists challenges_active_idx on public.challenges (is_active, end_date);
create index if not exists challenge_participants_user_idx on public.challenge_participants (user_id);
create index if not exists rewards_user_idx on public.rewards (user_id, is_redeemed);
create index if not exists likes_run_idx on public.likes (run_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, full_name, city)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'city', 'Ulaanbaatar')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
