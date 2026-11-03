-- =====================================================================
-- 0001_core.sql — 강사 뼈대 기본 데이터 구조: 사용자, 행사, 순서, 신청
-- Supabase 대시보드 > SQL Editor에 통째로 붙여 넣고 Run 한다. (0002보다 먼저)
--
-- 데이터 보안 설정(RLS)이 모든 표에 켜져 있다. 끄지 않는다.
-- 끄면 주소를 아는 누구나 참가자 명단을 볼 수 있다.
-- 표를 바꾸고 싶으면 B(데이터 구조 변경 창구)에게 요청한다.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 권한 확인용 함수. 보안 규칙 안에서만 쓰므로 바깥에 공개되지 않는 private 영역에 둔다.
-- ---------------------------------------------------------------------
create schema if not exists private;
grant usage on schema private to anon, authenticated;

-- ---------------------------------------------------------------------
-- profiles: 로그인한 사람의 이름과 역할(주최자/참가자)
-- 회원가입하면 아래 트리거가 자동으로 한 줄 만든다.
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role text not null default 'participant' check (role in ('organizer', 'participant')),
  created_at timestamptz not null default now()
);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data ->> 'role' = 'organizer' then 'organizer' else 'participant' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------
-- events: 행사 (A 담당)
-- ---------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text,
  venue text,
  event_date date,
  start_time time,
  end_time time,
  capacity integer check (capacity is null or capacity > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index events_organizer_id_idx on public.events (organizer_id);

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger events_touch_updated_at
  before update on public.events
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- sessions: 순서표의 한 줄 (A 담당). position 순서대로 보여 준다.
-- ---------------------------------------------------------------------
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  position integer not null default 0,
  title text not null check (char_length(title) between 1 and 100),
  speaker text,
  starts_at time,
  ends_at time,
  description text
);

create index sessions_event_id_idx on public.sessions (event_id, position);

-- ---------------------------------------------------------------------
-- registrations: 참가 신청 (B 담당). qr_token이 QR 티켓에 담기는 값이다.
-- ---------------------------------------------------------------------
create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status text not null default 'registered' check (status in ('registered', 'waitlisted', 'cancelled')),
  qr_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create index registrations_user_id_idx on public.registrations (user_id);

-- ---------------------------------------------------------------------
-- 권한 확인 함수
-- ---------------------------------------------------------------------
create or replace function private.is_organizer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'organizer'
  );
$$;

-- 내가 만든 행사인가
create or replace function private.owns_event(target_event uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.events
    where id = target_event and organizer_id = (select auth.uid())
  );
$$;

-- 공개된 행사인가
create or replace function private.is_published_event(target_event uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.events
    where id = target_event and is_published
  );
$$;

-- 내가 신청한(취소하지 않은) 행사인가
create or replace function private.is_registered(target_event uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.registrations
    where event_id = target_event
      and user_id = (select auth.uid())
      and status <> 'cancelled'
  );
$$;

-- 이 사람이 내 행사에 신청했는가 (주최자가 신청자 이름을 보기 위해)
create or replace function private.is_my_attendee(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.registrations r
    join public.events e on e.id = r.event_id
    where r.user_id = target_user and e.organizer_id = (select auth.uid())
  );
$$;

grant execute on all functions in schema private to anon, authenticated;

-- ---------------------------------------------------------------------
-- 표 접근 권한. 누가 어떤 줄을 보는지는 아래 보안 규칙(RLS)이 정한다.
-- 로그인하지 않은 방문자(anon)는 공개 행사와 순서표만 읽는다.
-- ---------------------------------------------------------------------
grant select on public.events, public.sessions to anon;
grant select, insert, update, delete
  on public.profiles, public.events, public.sessions, public.registrations
  to authenticated;
revoke insert, update, delete on public.profiles, public.registrations from anon;

-- ---------------------------------------------------------------------
-- 데이터 보안 규칙 (RLS)
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.sessions enable row level security;
alter table public.registrations enable row level security;

-- profiles: 내 정보, 그리고 주최자는 자기 행사 신청자의 정보만 본다.
create policy "본인 또는 내 행사 신청자 조회" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or private.is_my_attendee(id));

create policy "본인 이름 수정" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 역할(role)은 스스로 바꿀 수 없다. 이름만 고칠 수 있다.
revoke update on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

-- events: 공개된 행사는 누구나(로그인 없이도) 본다. 주최자는 자기 행사를 모두 본다.
create policy "공개 행사 또는 내 행사 조회" on public.events
  for select to anon, authenticated
  using (is_published or organizer_id = (select auth.uid()));

create policy "주최자만 행사 생성" on public.events
  for insert to authenticated
  with check (organizer_id = (select auth.uid()) and private.is_organizer());

create policy "내 행사 수정" on public.events
  for update to authenticated
  using (organizer_id = (select auth.uid()))
  with check (organizer_id = (select auth.uid()));

create policy "내 행사 삭제" on public.events
  for delete to authenticated
  using (organizer_id = (select auth.uid()));

-- sessions: 행사를 볼 수 있으면 순서표도 본다. 수정은 행사 주인만.
create policy "볼 수 있는 행사의 순서 조회" on public.sessions
  for select to anon, authenticated
  using (private.is_published_event(event_id) or private.owns_event(event_id));

create policy "내 행사 순서 추가" on public.sessions
  for insert to authenticated
  with check (private.owns_event(event_id));

create policy "내 행사 순서 수정" on public.sessions
  for update to authenticated
  using (private.owns_event(event_id))
  with check (private.owns_event(event_id));

create policy "내 행사 순서 삭제" on public.sessions
  for delete to authenticated
  using (private.owns_event(event_id));

-- registrations: 참가자는 자기 신청만, 주최자는 자기 행사의 신청만 본다.
create policy "내 신청 또는 내 행사 신청 조회" on public.registrations
  for select to authenticated
  using (user_id = (select auth.uid()) or private.owns_event(event_id));

create policy "공개 행사에 본인 신청" on public.registrations
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_published_event(event_id));

create policy "본인 또는 주최자가 상태 변경" on public.registrations
  for update to authenticated
  using (user_id = (select auth.uid()) or private.owns_event(event_id))
  with check (user_id = (select auth.uid()) or private.owns_event(event_id));

create policy "주최자가 신청 삭제" on public.registrations
  for delete to authenticated
  using (private.owns_event(event_id));

-- 신청 후에는 상태(status)만 바꿀 수 있다. QR 값을 바꿔치기하지 못하게 한다.
revoke update on public.registrations from anon, authenticated;
grant update (status) on public.registrations to authenticated;

-- 참가자는 자기 신청을 '취소'로만 바꿀 수 있다. 대기자 승급 같은 다른 변경은 주최자만 한다.
create or replace function private.guard_registration_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     and new.status <> 'cancelled'
     and auth.uid() is not null
     and not private.owns_event(new.event_id) then
    raise exception '참가자는 신청을 취소만 할 수 있습니다.';
  end if;
  return new;
end;
$$;

create trigger registrations_guard_status
  before update on public.registrations
  for each row execute function private.guard_registration_status();
