-- 만나 MVP: schema, seed, RLS and reward RPCs.
-- Trust boundary: talents change only through the security definer RPCs below.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.outfits (
  id text primary key,
  name text not null,
  price int not null check (price >= 0),
  body_color text not null,
  accent_color text not null
);

insert into public.outfits (id, name, price, body_color, accent_color) values
  ('basic',       '기본 옷',      0, '#8fa3b8', '#5b6f84'),
  ('white_robe',  '흰 세마포',   30, '#f5f3ee', '#c9b98f'),
  ('choir_gown',  '성가대 가운', 80, '#5a2a6e', '#e3c76b'),
  ('shepherd',    '목자 옷',    150, '#8b6a45', '#3f6b3a'),
  ('golden_robe', '황금 예복',  500, '#e2b33c', '#fff4c2');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text check (nickname is null or char_length(nickname) between 2 and 12),
  talents int not null default 0 check (talents >= 0),
  lifetime_talents int not null default 0,
  attendance_count int not null default 0,
  prayer_count int not null default 0,
  equipped_outfit text not null default 'basic' references public.outfits (id)
);

-- Real services (admin-inserted via dashboard). Attendance can only be
-- entered for a service that is live right now.
create table public.services (
  video_id text primary key,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  check (ends_at > starts_at)
);

create table public.attendance_sessions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  video_id text not null,
  entered_at timestamptz not null default now(),
  claimed boolean not null default false,
  primary key (user_id, video_id)
);

create table public.prayers (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  prayed_at timestamptz not null default now()
);
create index prayers_user_prayed_at_idx on public.prayers (user_id, prayed_at);

create table public.owned_outfits (
  user_id uuid not null references public.profiles (id) on delete cascade,
  outfit_id text not null references public.outfits (id),
  primary key (user_id, outfit_id)
);

create table public.sermons (
  id bigint generated always as identity primary key,
  title text not null,
  preacher text not null,
  youtube_id text not null,
  preached_on date not null
);

-- ---------------------------------------------------------------------------
-- RLS and grants (Supabase grants ALL on public tables to anon/authenticated
-- by default, so we revoke and re-grant explicitly)
-- ---------------------------------------------------------------------------

alter table public.outfits enable row level security;
alter table public.profiles enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.prayers enable row level security;
alter table public.owned_outfits enable row level security;
alter table public.sermons enable row level security;
alter table public.services enable row level security;

revoke all on public.outfits, public.profiles, public.attendance_sessions,
  public.prayers, public.owned_outfits, public.sermons, public.services
  from public, anon, authenticated;

-- Catalogue tables: readable by everyone.
grant select on public.outfits, public.sermons to anon, authenticated;
create policy outfits_select_all on public.outfits for select using (true);
create policy sermons_select_all on public.sermons for select using (true);

-- services: readable by signed-in users; no client writes.
grant select on public.services to authenticated;
create policy services_select_all on public.services for select to authenticated using (true);

-- profiles: own row select; only nickname is updatable, only on own row.
grant select, update (nickname) on public.profiles to authenticated;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Reward tables: own rows readable; no direct writes (RPCs only).
grant select on public.attendance_sessions, public.prayers, public.owned_outfits to authenticated;
create policy attendance_sessions_select_own on public.attendance_sessions
  for select to authenticated using (user_id = auth.uid());
create policy prayers_select_own on public.prayers
  for select to authenticated using (user_id = auth.uid());
create policy owned_outfits_select_own on public.owned_outfits
  for select to authenticated using (user_id = auth.uid());

-- Public view of other users: runs with the owner's rights (bypasses
-- profiles RLS) but only exposes non-sensitive columns.
create view public.public_profiles as
  select id, nickname, equipped_outfit from public.profiles;
revoke all on public.public_profiles from public, anon, authenticated;
grant select on public.public_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- New auth user -> profile (+ implicit ownership of 'basic')
-- ---------------------------------------------------------------------------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.owned_outfits (user_id, outfit_id) values (new.id, 'basic');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Reward RPCs (security definer; each returns the updated profiles row)
-- ---------------------------------------------------------------------------

create function public.enter_service(p_video_id text)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if not exists (
    select 1 from public.services
    where video_id = p_video_id and now() between starts_at and ends_at
  ) then
    raise exception 'not_live';
  end if;

  insert into public.attendance_sessions (user_id, video_id, entered_at)
  values (v_uid, p_video_id, now())
  on conflict (user_id, video_id) do nothing;

  select * into v_profile from public.profiles where id = v_uid;
  return v_profile;
end;
$$;

create function public.claim_attendance(p_video_id text)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_session public.attendance_sessions;
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  -- Lock the session row so concurrent claims serialize; the loser then
  -- sees claimed = true and fails with already_claimed.
  select * into v_session
  from public.attendance_sessions
  where user_id = v_uid and video_id = p_video_id
  for update;

  if not found
     or v_session.entered_at > now() - interval '10 minutes' then
    raise exception 'not_eligible';
  end if;

  if v_session.claimed then
    raise exception 'already_claimed';
  end if;

  update public.attendance_sessions
  set claimed = true
  where user_id = v_uid and video_id = p_video_id;

  update public.profiles
  set talents = talents + 10,
      lifetime_talents = lifetime_talents + 10,
      attendance_count = attendance_count + 1
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

create function public.complete_prayer()
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today int;
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  -- Lock the profile row so concurrent prayers serialize on the count check.
  perform 1 from public.profiles where id = v_uid for update;

  select count(*) into v_today
  from public.prayers
  where user_id = v_uid
    and (prayed_at at time zone 'Asia/Seoul')::date = (now() at time zone 'Asia/Seoul')::date;

  if v_today >= 3 then
    raise exception 'daily_limit';
  end if;

  insert into public.prayers (user_id, prayed_at) values (v_uid, now());

  update public.profiles
  set talents = talents + 2,
      lifetime_talents = lifetime_talents + 2,
      prayer_count = prayer_count + 1
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

create function public.buy_outfit(p_outfit_id text)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_price int;
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;

  select price into v_price from public.outfits where id = p_outfit_id;
  if not found then
    raise exception 'unknown_outfit';
  end if;

  if exists (
    select 1 from public.owned_outfits where user_id = v_uid and outfit_id = p_outfit_id
  ) then
    raise exception 'already_owned';
  end if;

  if v_profile.talents < v_price then
    raise exception 'insufficient';
  end if;

  insert into public.owned_outfits (user_id, outfit_id) values (v_uid, p_outfit_id);

  update public.profiles
  set talents = talents - v_price
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

create function public.equip_outfit(p_outfit_id text)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if not exists (
    select 1 from public.owned_outfits where user_id = v_uid and outfit_id = p_outfit_id
  ) then
    raise exception 'not_owned';
  end if;

  update public.profiles
  set equipped_outfit = p_outfit_id
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

revoke all on function public.enter_service(text) from public, anon;
revoke all on function public.claim_attendance(text) from public, anon;
revoke all on function public.complete_prayer() from public, anon;
revoke all on function public.buy_outfit(text) from public, anon;
revoke all on function public.equip_outfit(text) from public, anon;

grant execute on function public.enter_service(text) to authenticated;
grant execute on function public.claim_attendance(text) to authenticated;
grant execute on function public.complete_prayer() to authenticated;
grant execute on function public.buy_outfit(text) to authenticated;
grant execute on function public.equip_outfit(text) to authenticated;
