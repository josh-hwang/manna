-- =====================================================================
-- 0003_invitees.sql — 로그인 없는 참여: 참가자 명단과 개인 링크 토큰 (강사 뼈대)
-- 0001, 0002를 실행한 뒤 실행한다. 조원은 이 파일을 고치지 않는다.
--
-- 참가자는 회원가입·로그인을 하지 않는다. 명단(invitees)의 한 줄마다 개인 토큰이 있고,
-- 참가자 화면 주소에 ?t=<token> 을 붙여 본인을 알아본다. 주최자만 로그인한다.
--  - 초대 행사: 주최자가 명단을 올린다 → 사람마다 초대 링크
--  - 누구나 신청: events.open_join 을 켜면 public.invitee_join()으로 스스로 명단에 들어간다
-- 참가자의 쓰기는 모두 토큰을 확인하는 DB 함수(security definer)로만 한다. 표를 직접 열어 주지 않는다.
-- 리허설(11/4)에서 모든 유닛이 이 계약을 먼저 기다린 문제를 없애려고 뼈대에 넣었다.
-- =====================================================================

alter table public.events add column if not exists open_join boolean not null default false;

create table public.invitees (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind text not null default '참가자' check (char_length(kind) between 1 and 20), -- 예: 학생, 간사, 청년, 손님
  seat text check (seat is null or char_length(seat) <= 20),
  token uuid not null unique default gen_random_uuid(),
  rsvp text not null default 'pending' check (rsvp in ('pending', 'yes', 'no')),
  responded_at timestamptz,
  created_at timestamptz not null default now()
);
create index invitees_event_id_idx on public.invitees (event_id);

alter table public.invitees enable row level security;
grant select, insert, update, delete on public.invitees to authenticated;

create policy "주최자가 내 행사 명단 조회" on public.invitees
  for select to authenticated using (private.owns_event(event_id));
create policy "주최자가 명단 추가" on public.invitees
  for insert to authenticated with check (private.owns_event(event_id));
create policy "주최자가 명단 수정" on public.invitees
  for update to authenticated
  using (private.owns_event(event_id)) with check (private.owns_event(event_id));
create policy "주최자가 명단 삭제" on public.invitees
  for delete to authenticated using (private.owns_event(event_id));

-- 유닛의 DB 함수가 "이 토큰이 이 행사 명단에 있는가"를 확인할 때 쓴다. 없으면 null.
create or replace function private.invitee_id(p_event uuid, p_token uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.invitees where event_id = p_event and token = p_token;
$$;
grant execute on function private.invitee_id(uuid, uuid) to anon, authenticated;

-- 참가자 본인 정보 한 줄(토큰이 맞을 때만). 토큰 값은 돌려주지 않는다.
create or replace function public.invitee_by_token(p_token uuid)
returns table (id uuid, event_id uuid, name text, kind text, seat text, rsvp text)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.event_id, i.name, i.kind, i.seat, i.rsvp
  from public.invitees i
  where i.token = p_token;
$$;
grant execute on function public.invitee_by_token(uuid) to anon, authenticated;

-- 참석 응답. 한 번 답하면 바꾸지 못한다(바뀐 응답은 주최자가 명단에서 고친다).
create or replace function public.invitee_rsvp(p_token uuid, p_answer text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rsvp text;
begin
  if p_answer not in ('yes', 'no') then
    raise exception 'bad answer';
  end if;
  update public.invitees
     set rsvp = p_answer, responded_at = now()
   where token = p_token and rsvp = 'pending'
  returning rsvp into v_rsvp;
  if v_rsvp is null then
    select rsvp into v_rsvp from public.invitees where token = p_token;
    if v_rsvp is null then
      raise exception 'not invited';
    end if;
  end if;
  return v_rsvp;
end;
$$;
grant execute on function public.invitee_rsvp(uuid, text) to anon, authenticated;

-- 누구나 신청(open_join이 켜진 공개 행사): 이름을 넣으면 명단에 들어가고 개인 토큰을 돌려준다.
-- 정원(events.capacity)이 차면 'full' 오류. 같은 사람의 중복 신청은 막지 않는다(이름만 받으므로).
create or replace function public.invitee_join(p_event uuid, p_name text, p_kind text default '참가자')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cap integer;
  v_count integer;
  v_token uuid;
begin
  select capacity into v_cap from public.events
   where id = p_event and is_published and open_join;
  if not found then
    raise exception 'closed';
  end if;
  if v_cap is not null then
    select count(*) into v_count from public.invitees where event_id = p_event and rsvp <> 'no';
    if v_count >= v_cap then
      raise exception 'full';
    end if;
  end if;
  insert into public.invitees (event_id, name, kind, rsvp, responded_at)
  values (p_event, trim(p_name), coalesce(nullif(trim(p_kind), ''), '참가자'), 'yes', now())
  returning token into v_token;
  return v_token;
end;
$$;
grant execute on function public.invitee_join(uuid, text, text) to anon, authenticated;
