-- =====================================================================
-- 0010_event_guide.sql — 로비·안내(lobby) 항목 ①: 행사 안내 페이지의 주제 성구와 온라인 참여 방법
-- 행사 한 건에 안내 문구 한 줄. 공개 행사면 누구나 읽고, 쓰기는 행사 주인만 한다.
-- =====================================================================

create table public.event_guides (
  event_id uuid primary key references public.events (id) on delete cascade,
  theme_verse text check (theme_verse is null or char_length(theme_verse) <= 300),
  join_guide text check (join_guide is null or char_length(join_guide) <= 1000),
  updated_at timestamptz not null default now()
);

alter table public.event_guides enable row level security;
grant select on public.event_guides to anon, authenticated;
grant insert, update on public.event_guides to authenticated;

create policy "볼 수 있는 행사의 안내 조회" on public.event_guides
  for select to anon, authenticated
  using (private.is_published_event(event_id) or private.owns_event(event_id));

create policy "내 행사 안내 추가" on public.event_guides
  for insert to authenticated
  with check (private.owns_event(event_id));

create policy "내 행사 안내 수정" on public.event_guides
  for update to authenticated
  using (private.owns_event(event_id))
  with check (private.owns_event(event_id));

create trigger event_guides_touch_updated_at
  before update on public.event_guides
  for each row execute function private.touch_updated_at();
