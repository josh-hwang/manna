-- =====================================================================
-- 0011_registration.sql — 로비·안내(lobby) 항목 ②: 초대 신청(선착순·중복 방지)과 당일 등록
-- 신청 확정 = invitees.rsvp = 'yes'. 정원은 events.capacity(없으면 제한 없음)를 yes 수로 센다.
-- 표는 만들지 않고 함수만 더한다(뼈대 invitees를 그대로 쓴다).
-- =====================================================================

-- 정원과 신청 수. 숫자만 돌려주므로 익명(참가자)도 부른다.
create or replace function public.lobby_status(p_event uuid)
returns table (capacity integer, registered integer)
language sql
stable
security definer
set search_path = ''
as $$
  select e.capacity,
         (select count(*)::integer from public.invitees i where i.event_id = e.id and i.rsvp = 'yes')
  from public.events e
  where e.id = p_event and e.is_published;
$$;
revoke execute on function public.lobby_status(uuid) from public;
grant execute on function public.lobby_status(uuid) to anon, authenticated;

-- 초대받은 사람의 신청. 토큰이 이 행사 명단에 없으면 not_invited, 정원이 차면 full.
-- 행사 줄을 잠가(for update) 동시에 눌러도 정원을 넘기지 않는다(선착순).
-- 이미 신청한 사람은 already (중복 신청을 만들지 않는다).
create or replace function public.lobby_register(p_event uuid, p_token uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cap integer;
  v_id uuid;
  v_rsvp text;
  v_count integer;
begin
  select capacity into v_cap from public.events
   where id = p_event and is_published
   for update;
  if not found then
    raise exception 'closed';
  end if;

  select id, rsvp into v_id, v_rsvp from public.invitees
   where event_id = p_event and token = p_token;
  if v_id is null then
    raise exception 'not_invited';
  end if;
  if v_rsvp = 'yes' then
    return 'already';
  end if;

  if v_cap is not null then
    select count(*) into v_count from public.invitees where event_id = p_event and rsvp = 'yes';
    if v_count >= v_cap then
      raise exception 'full';
    end if;
  end if;

  update public.invitees set rsvp = 'yes', responded_at = now() where id = v_id;
  return 'registered';
end;
$$;
revoke execute on function public.lobby_register(uuid, uuid) from public;
grant execute on function public.lobby_register(uuid, uuid) to anon, authenticated;

-- 당일 등록(주최자 전용). 같은 이름·구분이 이미 신청 확정이면 duplicate.
-- 초대 명단에 있지만 아직 신청하지 않은 사람이면 그 줄을 yes로 올리고, 없으면 새 줄을 만든다.
create or replace function public.lobby_walkin(p_event uuid, p_name text, p_kind text default '참가자')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cap integer;
  v_name text := trim(coalesce(p_name, ''));
  v_kind text := coalesce(nullif(trim(coalesce(p_kind, '')), ''), '참가자');
  v_existing uuid;
  v_rsvp text;
  v_count integer;
begin
  if not private.owns_event(p_event) then
    raise exception 'not_owner';
  end if;
  if char_length(v_name) < 1 or char_length(v_name) > 40 or char_length(v_kind) > 20 then
    raise exception 'bad_input';
  end if;

  select capacity into v_cap from public.events where id = p_event for update;

  select id, rsvp into v_existing, v_rsvp from public.invitees
   where event_id = p_event and lower(name) = lower(v_name) and kind = v_kind
   order by (rsvp = 'yes') desc
   limit 1;
  if v_existing is not null and v_rsvp = 'yes' then
    raise exception 'duplicate';
  end if;

  if v_cap is not null then
    select count(*) into v_count from public.invitees where event_id = p_event and rsvp = 'yes';
    if v_count >= v_cap then
      raise exception 'full';
    end if;
  end if;

  if v_existing is not null then
    update public.invitees set rsvp = 'yes', responded_at = now() where id = v_existing;
    return 'upgraded';
  end if;

  insert into public.invitees (event_id, name, kind, rsvp, responded_at)
  values (p_event, v_name, v_kind, 'yes', now());
  return 'created';
end;
$$;
revoke execute on function public.lobby_walkin(uuid, text, text) from public, anon;
grant execute on function public.lobby_walkin(uuid, text, text) to authenticated;
