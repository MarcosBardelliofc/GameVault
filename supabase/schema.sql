create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  bio text default '',
  avatar_url text,
  banner_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  cover text,
  description text,
  release_date date,
  genres text[] default '{}',
  platforms text[] default '{}'
);

create table if not exists public.user_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id uuid references public.games(id) on delete cascade,
  custom_title text,
  status text not null default 'wishlist',
  rating numeric not null default 0,
  started_at date,
  completed_at date,
  hours numeric not null default 0,
  notes text default '',
  favorite boolean not null default false,
  created_at timestamptz default now()
);

-- Keep the database values aligned with GameStatus in src/types/index.ts.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'user_games_status_check' and conrelid = 'public.user_games'::regclass) then
    alter table public.user_games add constraint user_games_status_check
      check (status in ('completed', 'playing', 'wishlist', 'abandoned', 'paused'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_games_rating_check' and conrelid = 'public.user_games'::regclass) then
    alter table public.user_games add constraint user_games_rating_check
      check (rating between 0 and 10);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_games_hours_check' and conrelid = 'public.user_games'::regclass) then
    alter table public.user_games add constraint user_games_hours_check
      check (hours >= 0);
  end if;
end
$$;

-- A catalog game can appear only once in a user's library.
create unique index if not exists user_games_user_game_unique_idx
  on public.user_games(user_id, game_id);
create index if not exists user_games_user_id_idx on public.user_games(user_id);
create index if not exists user_games_status_idx on public.user_games(status);

-- Create a profile automatically after Supabase Auth creates a user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, bio)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'gamer'
    ),
    ''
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
alter table public.games enable row level security;
alter table public.user_games enable row level security;

-- Recreating these named policies makes this script safe to run again.
drop policy if exists "profiles own" on public.profiles;
create policy "profiles own" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "games public read" on public.games;
create policy "games public read" on public.games
  for select using (true);

drop policy if exists "user games own" on public.user_games;
create policy "user games own" on public.user_games
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select on public.games to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.user_games to authenticated;
revoke insert, update, delete on public.games from anon, authenticated;
