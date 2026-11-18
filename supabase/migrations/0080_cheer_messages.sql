-- 0080: 갤러리 — 응원·감사 메시지 벽
-- gallery 유닛 (0080~0089)

create table public.cheer_messages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  invitee_id uuid not null references public.invitees (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 200),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index cheer_messages_event_idx on public.cheer_messages (event_id, created_at desc);

alter table public.cheer_messages enable row level security;

-- 누구나(anon) 숨기지 않은 메시지를 볼 수 있다 (참가자 화면, 송출 화면)
grant select on public.cheer_messages to anon, authenticated;
grant update on public.cheer_messages to authenticated;

create policy "누구나 공개 메시지 조회"
  on public.cheer_messages for select to anon
  using (is_hidden = false);

create policy "주최자 전체 메시지 조회"
  on public.cheer_messages for select to authenticated
  using (private.owns_event(event_id));

create policy "주최자 메시지 숨기기"
  on public.cheer_messages for update to authenticated
  using (private.owns_event(event_id))
  with check (private.owns_event(event_id));

-- 참가자 메시지 보내기 (토큰 확인, security definer)
create or replace function public.gallery_send_message(
  p_event uuid,
  p_token uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitee uuid;
  v_id uuid;
begin
  v_invitee := private.invitee_id(p_event, p_token);
  if v_invitee is null then
    raise exception 'not_invited';
  end if;
  insert into public.cheer_messages (event_id, invitee_id, body)
  values (p_event, v_invitee, trim(p_body))
  returning id into v_id;
  return v_id;
end;
$$;

grant execute on function public.gallery_send_message(uuid, uuid, text) to anon, authenticated;

-- Realtime: 송출 화면이 새 메시지를 구독
alter publication supabase_realtime add table public.cheer_messages;
