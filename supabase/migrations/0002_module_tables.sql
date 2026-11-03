-- =====================================================================
-- 0002_module_tables.sql — 모듈 C, D가 쓰는 표의 초안: 입장, 질문, 공감, 설문
-- 0001을 실행한 뒤 SQL Editor에서 실행한다.
-- 3주차 통합 약속 정하기에서 조의 행사에 맞게 고쳐 확정한다.
-- =====================================================================

-- ---------------------------------------------------------------------
-- checkins: 입장 기록 (C 담당). 신청 한 건당 한 번만 입장 처리된다.
-- 주최자가 QR(registrations.qr_token)을 찍어 신청을 찾은 뒤 한 줄 넣는다.
-- ---------------------------------------------------------------------
create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.registrations (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  checked_in_by uuid not null default auth.uid() references public.profiles (id),
  checked_in_at timestamptz not null default now()
);

create index checkins_event_id_idx on public.checkins (event_id);

-- ---------------------------------------------------------------------
-- questions: 행사 중 질문 (C 담당)
-- ---------------------------------------------------------------------
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  is_answered boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index questions_event_id_idx on public.questions (event_id, created_at);

-- question_votes: 공감 투표. 한 사람이 한 질문에 한 번만.
create table public.question_votes (
  question_id uuid not null references public.questions (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (question_id, user_id)
);

-- 질문별 공감 수. 보는 사람의 권한(RLS)이 그대로 적용된다.
create view public.question_vote_counts
with (security_invoker = true) as
  select q.id as question_id, q.event_id, count(v.user_id)::int as votes
  from public.questions q
  left join public.question_votes v on v.question_id = q.id
  group by q.id, q.event_id;

-- ---------------------------------------------------------------------
-- survey_responses: 만족도 설문 응답 (D 담당). 한 사람이 행사당 한 번.
-- 질문 문항을 늘리려면 answers(jsonb)에 담거나 칸을 추가한다.
-- ---------------------------------------------------------------------
create table public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

-- 표 접근 권한. 이 표들은 로그인한 사람만 쓴다.
grant select, insert, update, delete
  on public.checkins, public.questions, public.question_votes, public.survey_responses
  to authenticated;
grant select on public.question_vote_counts to authenticated;
revoke all on public.checkins, public.questions, public.question_votes,
  public.survey_responses, public.question_vote_counts from anon;

-- ---------------------------------------------------------------------
-- 데이터 보안 규칙 (RLS)
-- ---------------------------------------------------------------------
alter table public.checkins enable row level security;
alter table public.questions enable row level security;
alter table public.question_votes enable row level security;
alter table public.survey_responses enable row level security;

-- checkins: 주최자가 자기 행사에서만 입장 처리. 참가자는 자기 입장 기록만 본다.
create policy "내 행사 입장 기록 또는 내 입장 조회" on public.checkins
  for select to authenticated
  using (
    private.owns_event(event_id)
    or exists (
      select 1 from public.registrations r
      where r.id = registration_id and r.user_id = (select auth.uid())
    )
  );

create policy "주최자가 입장 처리" on public.checkins
  for insert to authenticated
  with check (
    private.owns_event(event_id)
    and checked_in_by = (select auth.uid())
    and exists (
      select 1 from public.registrations r
      where r.id = registration_id and r.event_id = checkins.event_id and r.status = 'registered'
    )
  );

create policy "주최자가 입장 취소" on public.checkins
  for delete to authenticated
  using (private.owns_event(event_id));

-- questions: 신청자와 주최자만 보고, 신청자만 올린다. 답변 완료·숨김은 주최자가 표시한다.
create policy "신청자와 주최자 질문 조회" on public.questions
  for select to authenticated
  using (private.is_registered(event_id) or private.owns_event(event_id));

create policy "신청자가 질문 작성" on public.questions
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_registered(event_id));

create policy "주최자가 질문 상태 변경" on public.questions
  for update to authenticated
  using (private.owns_event(event_id))
  with check (private.owns_event(event_id));

create policy "본인 또는 주최자가 질문 삭제" on public.questions
  for delete to authenticated
  using (user_id = (select auth.uid()) or private.owns_event(event_id));

revoke update on public.questions from anon, authenticated;
grant update (is_answered, is_hidden) on public.questions to authenticated;

-- question_votes: 볼 수 있는 질문에만 공감한다.
create policy "볼 수 있는 질문의 공감 조회" on public.question_votes
  for select to authenticated
  using (exists (select 1 from public.questions q where q.id = question_id));

create policy "본인 공감" on public.question_votes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.questions q where q.id = question_id)
  );

create policy "본인 공감 취소" on public.question_votes
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- survey_responses: 신청자가 응답하고 자기 것만 본다. 주최자는 자기 행사 응답을 모두 본다.
create policy "내 응답 또는 내 행사 응답 조회" on public.survey_responses
  for select to authenticated
  using (user_id = (select auth.uid()) or private.owns_event(event_id));

create policy "신청자가 응답" on public.survey_responses
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_registered(event_id));

create policy "본인 응답 수정" on public.survey_responses
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- 실시간: 질문, 공감, 입장 기록이 바뀌면 화면이 바로 갱신되게 한다. (C의 현황판, 질문 화면)
-- 실시간으로 받는 데이터에도 위 보안 규칙이 적용된다.
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.questions, public.question_votes, public.checkins;
