-- 만나 2차: QT, mentors, 1:1 mentoring sessions and notes, and the Realtime
-- channel authorisation for private mentoring chats.
-- Trust boundary (same as init): talents and all mentoring state change only
-- through the security definer RPCs below. Chat messages are never stored:
-- they travel over Realtime broadcast; only channel access is checked here.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

alter table public.profiles add column qt_count int not null default 0;

-- Admin-entered (dashboard) daily passage, keyed by the Asia/Seoul date.
create table public.qt_passages (
  day date primary key,
  book text not null,
  chapter int not null,
  verse_from int not null,
  verse_to int not null,
  check (verse_from <= verse_to)
);

create table public.qt_logs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  note text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table public.mentors (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- One-time mentor registration codes, created by an admin in the dashboard.
create table public.mentor_invites (
  code text primary key,
  used_by uuid references public.profiles (id) on delete set null,
  used_at timestamptz
);
-- Codes are compared case-insensitively, so 'ab12cd34' and 'AB12CD34' are
-- the same code and can't both exist.
create unique index mentor_invites_code_upper_idx on public.mentor_invites (upper(code));

-- Failed code attempts (mentor invite codes and table codes alike).
-- Only failures are recorded; successes never reset the count. `kind` keeps
-- table-code failures apart for the global cap in join_mentoring.
create table public.code_attempts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('invite', 'table')),
  at timestamptz not null default now()
);
create index code_attempts_user_at_idx on public.code_attempts (user_id, at);
create index code_attempts_kind_at_idx on public.code_attempts (kind, at);

-- A session is live while heartbeat_at >= now() - 2 minutes. Expired rows are
-- ignored everywhere and swept by open_mentoring.
create table public.mentoring_sessions (
  id uuid primary key default gen_random_uuid(),
  table_no int unique check (table_no in (1, 2)),
  mentor_id uuid unique not null references public.profiles (id) on delete cascade,
  mentee_id uuid references public.profiles (id) on delete set null,
  code text not null,
  heartbeat_at timestamptz not null default now()
);

create table public.mentoring_notes (
  mentor_id uuid not null references public.profiles (id) on delete cascade,
  mentee_id uuid not null references public.profiles (id) on delete cascade,
  lesson text not null default '',
  next_meeting text not null default '',
  prayer text not null default '',
  updated_at timestamptz not null default now(),
  primary key (mentor_id, mentee_id),
  check (char_length(lesson) <= 500 and char_length(next_meeting) <= 500 and char_length(prayer) <= 500)
);

-- ---------------------------------------------------------------------------
-- RLS and grants
-- ---------------------------------------------------------------------------

alter table public.qt_passages enable row level security;
alter table public.qt_logs enable row level security;
alter table public.mentors enable row level security;
alter table public.mentor_invites enable row level security;
alter table public.code_attempts enable row level security;
alter table public.mentoring_sessions enable row level security;
alter table public.mentoring_notes enable row level security;

revoke all on public.qt_passages, public.qt_logs, public.mentors, public.mentor_invites,
  public.code_attempts, public.mentoring_sessions, public.mentoring_notes
  from public, anon, authenticated;

-- qt_passages: readable by signed-in users; written only from the dashboard.
grant select on public.qt_passages to authenticated;
create policy qt_passages_select_all on public.qt_passages
  for select to authenticated using (true);

-- qt_logs: own rows only; written by complete_qt.
grant select on public.qt_logs to authenticated;
create policy qt_logs_select_own on public.qt_logs
  for select to authenticated using (user_id = auth.uid());

-- mentors: a user can only see whether they themselves are a mentor.
grant select on public.mentors to authenticated;
create policy mentors_select_own on public.mentors
  for select to authenticated using (user_id = auth.uid());

-- mentor_invites, code_attempts, mentoring_sessions: no client access at all.

-- mentoring_notes: the two people of the pair can read; writes via RPC only.
grant select on public.mentoring_notes to authenticated;
create policy mentoring_notes_select_pair on public.mentoring_notes
  for select to authenticated using (auth.uid() in (mentor_id, mentee_id));

-- ---------------------------------------------------------------------------
-- QT
-- ---------------------------------------------------------------------------

create function public.complete_qt(p_note text)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_note text := regexp_replace(coalesce(p_note, ''), '^\s+|\s+$', '', 'g');
  v_today date := (now() at time zone 'Asia/Seoul')::date;
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if char_length(v_note) not between 1 and 200 then
    raise exception 'empty_note';
  end if;

  -- Lock the profile row so concurrent completions serialize on the check.
  perform 1 from public.profiles where id = v_uid for update;

  if exists (select 1 from public.qt_logs where user_id = v_uid and day = v_today) then
    raise exception 'already_done';
  end if;

  insert into public.qt_logs (user_id, day, note) values (v_uid, v_today, v_note);

  update public.profiles
  set talents = talents + 2,
      lifetime_talents = lifetime_talents + 2,
      qt_count = qt_count + 1
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

-- ---------------------------------------------------------------------------
-- Code attempt limiting (shared by mentor invite codes and table codes)
--
-- A raised exception rolls back the whole call, so a failure could never be
-- recorded if wrong codes raised `invalid_code`. Wrong codes therefore
-- return normally after recording the failure: redeem_mentor_code returns
-- false and join_mentoring returns no row. Clients show ERRORS.invalid_code
-- for those results.
-- ---------------------------------------------------------------------------

-- Locks the caller's profile row (serializing their attempts) and raises
-- too_many_attempts after 5 failures (either kind) within 10 minutes.
-- Also sweeps failures older than a day (nothing reads them any more).
create function public.check_code_attempts(p_uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.profiles where id = p_uid for update;

  delete from public.code_attempts where at < now() - interval '1 day';

  if (
    select count(*) from public.code_attempts
    where user_id = p_uid and at > now() - interval '10 minutes'
  ) >= 5 then
    raise exception 'too_many_attempts';
  end if;
end;
$$;

revoke all on function public.check_code_attempts(uuid) from public, anon, authenticated;

create function public.redeem_mentor_code(p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_invite public.mentor_invites;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  perform public.check_code_attempts(v_uid);

  select * into v_invite from public.mentor_invites
  where upper(code) = upper(trim(p_code))
  for update;

  if not found or v_invite.used_by is not null then
    insert into public.code_attempts (user_id, kind) values (v_uid, 'invite');
    return false; -- invalid_code (see note above)
  end if;

  update public.mentor_invites set used_by = v_uid, used_at = now() where code = v_invite.code;
  insert into public.mentors (user_id) values (v_uid) on conflict (user_id) do nothing;
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Mentoring sessions
-- ---------------------------------------------------------------------------

create function public.open_mentoring(p_table int)
returns table (session_id uuid, code text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_mine public.mentoring_sessions;
  v_code text;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if not exists (select 1 from public.mentors m where m.user_id = v_uid) then
    raise exception 'not_mentor';
  end if;

  if p_table is null or p_table not in (1, 2) then
    raise exception 'invalid_table';
  end if;

  -- Serialize every session change so table/code checks can't race.
  perform pg_advisory_xact_lock(hashtext('public.mentoring_sessions'));

  delete from public.mentoring_sessions s
  where s.heartbeat_at < now() - interval '2 minutes';

  -- One session per person: a seated mentee can't also open a table.
  if exists (select 1 from public.mentoring_sessions s where s.mentee_id = v_uid) then
    raise exception 'already_open';
  end if;

  select * into v_mine from public.mentoring_sessions s where s.mentor_id = v_uid;
  if found then
    if v_mine.table_no <> p_table then
      raise exception 'already_open';
    end if;
    update public.mentoring_sessions s set heartbeat_at = now() where s.id = v_mine.id;
    return query select v_mine.id, v_mine.code;
    return;
  end if;

  if exists (select 1 from public.mentoring_sessions s where s.table_no = p_table) then
    raise exception 'table_busy';
  end if;

  -- 4-digit code, distinct from every live session's code (at most one other
  -- session exists, so a couple of tries always suffice).
  for i in 1..10 loop
    v_code := lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists (select 1 from public.mentoring_sessions s where s.code = v_code);
  end loop;

  insert into public.mentoring_sessions (table_no, mentor_id, code)
  values (p_table, v_uid, v_code)
  returning id into v_id;

  return query select v_id, v_code;
end;
$$;

create function public.join_mentoring(p_code text)
returns table (session_id uuid, table_no int)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_session public.mentoring_sessions;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  perform public.check_code_attempts(v_uid);
  perform pg_advisory_xact_lock(hashtext('public.mentoring_sessions'));

  -- Global cap: table codes have only 10,000 values and fresh anonymous
  -- accounts bypass the per-user limit, so 30 failed table codes across
  -- everyone in 10 minutes closes joining for all until the window passes.
  if (
    select count(*) from public.code_attempts a
    where a.kind = 'table' and a.at > now() - interval '10 minutes'
  ) >= 30 then
    raise exception 'too_many_attempts';
  end if;

  -- One session per person: a mentor with a live table can't also join one.
  if exists (
    select 1 from public.mentoring_sessions s
    where s.mentor_id = v_uid and s.heartbeat_at >= now() - interval '2 minutes'
  ) then
    raise exception 'own_table';
  end if;

  select * into v_session from public.mentoring_sessions s
  where s.code = trim(p_code) and s.heartbeat_at >= now() - interval '2 minutes';

  if not found then
    insert into public.code_attempts (user_id, kind) values (v_uid, 'table');
    return; -- no row = invalid_code (see note above)
  end if;

  if v_session.mentor_id = v_uid then
    raise exception 'own_table';
  end if;

  if v_session.mentee_id is not null and v_session.mentee_id <> v_uid then
    raise exception 'table_full';
  end if;

  -- One table at a time: leave any other seat first.
  update public.mentoring_sessions s set mentee_id = null
  where s.mentee_id = v_uid and s.id <> v_session.id;

  update public.mentoring_sessions s set mentee_id = v_uid where s.id = v_session.id;

  return query select v_session.id, v_session.table_no;
end;
$$;

-- Called every 30 s by both people at a table. Returns true while the caller
-- still has a live session: the mentor's call refreshes it; the mentee's call
-- only checks it (the table belongs to the mentor, so a mentee alone must not
-- keep it open). false tells the client the table is gone and to close it.
create function public.mentoring_heartbeat()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  -- Only a live session is kept alive; an expired one stays expired.
  update public.mentoring_sessions
  set heartbeat_at = now()
  where mentor_id = v_uid and heartbeat_at >= now() - interval '2 minutes';
  if found then
    return true;
  end if;

  return exists (
    select 1 from public.mentoring_sessions
    where mentee_id = v_uid and heartbeat_at >= now() - interval '2 minutes'
  );
end;
$$;

create function public.leave_mentoring()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  perform pg_advisory_xact_lock(hashtext('public.mentoring_sessions'));
  delete from public.mentoring_sessions where mentor_id = v_uid;
  update public.mentoring_sessions set mentee_id = null where mentee_id = v_uid;
end;
$$;

-- Used by the realtime.messages policies: is the caller the mentor or mentee
-- of the live session whose channel topic is 'mentoring:<session id>'?
create function public.is_mentoring_member(p_topic text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.mentoring_sessions
    where p_topic = 'mentoring:' || id::text
      and heartbeat_at >= now() - interval '2 minutes'
      and auth.uid() in (mentor_id, mentee_id)
  )
$$;

-- A null field means "not changed by me": the saved value is kept, so two
-- people editing different fields don't overwrite each other.
create function public.save_mentoring_note(p_lesson text, p_next text, p_prayer text)
returns public.mentoring_notes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_session public.mentoring_sessions;
  v_note public.mentoring_notes;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_session from public.mentoring_sessions
  where v_uid in (mentor_id, mentee_id)
    and mentee_id is not null
    and heartbeat_at >= now() - interval '2 minutes';

  if not found then
    raise exception 'no_session';
  end if;

  insert into public.mentoring_notes (mentor_id, mentee_id, lesson, next_meeting, prayer, updated_at)
  values (v_session.mentor_id, v_session.mentee_id,
          coalesce(p_lesson, ''), coalesce(p_next, ''), coalesce(p_prayer, ''), now())
  on conflict (mentor_id, mentee_id) do update
  set lesson = coalesce(p_lesson, public.mentoring_notes.lesson),
      next_meeting = coalesce(p_next, public.mentoring_notes.next_meeting),
      prayer = coalesce(p_prayer, public.mentoring_notes.prayer),
      updated_at = excluded.updated_at
  returning * into v_note;

  return v_note;
end;
$$;

-- The note of the caller's current pair (from their live session with a
-- mentee), or null. The pair is never taken from the client.
create function public.get_mentoring_note()
returns public.mentoring_notes
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_session public.mentoring_sessions;
  v_note public.mentoring_notes;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_session from public.mentoring_sessions
  where v_uid in (mentor_id, mentee_id)
    and mentee_id is not null
    and heartbeat_at >= now() - interval '2 minutes';

  if not found then
    return null;
  end if;

  select * into v_note from public.mentoring_notes n
  where n.mentor_id = v_session.mentor_id and n.mentee_id = v_session.mentee_id;

  return v_note;
end;
$$;

revoke all on function public.complete_qt(text) from public, anon;
revoke all on function public.redeem_mentor_code(text) from public, anon;
revoke all on function public.open_mentoring(int) from public, anon;
revoke all on function public.join_mentoring(text) from public, anon;
revoke all on function public.mentoring_heartbeat() from public, anon;
revoke all on function public.leave_mentoring() from public, anon;
revoke all on function public.is_mentoring_member(text) from public, anon;
revoke all on function public.save_mentoring_note(text, text, text) from public, anon;
revoke all on function public.get_mentoring_note() from public, anon;

grant execute on function public.complete_qt(text) to authenticated;
grant execute on function public.redeem_mentor_code(text) to authenticated;
grant execute on function public.open_mentoring(int) to authenticated;
grant execute on function public.join_mentoring(text) to authenticated;
grant execute on function public.mentoring_heartbeat() to authenticated;
grant execute on function public.leave_mentoring() to authenticated;
grant execute on function public.is_mentoring_member(text) to authenticated;
grant execute on function public.save_mentoring_note(text, text, text) to authenticated;
grant execute on function public.get_mentoring_note() to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime: private 'mentoring:<session id>' broadcast channels.
-- On Supabase realtime.messages already exists with RLS on; the guards keep
-- this migration valid there and re-runnable.
-- ---------------------------------------------------------------------------

do $$
begin
  if to_regclass('realtime.messages') is null then
    return;
  end if;

  if not (select relrowsecurity from pg_class where oid = 'realtime.messages'::regclass) then
    execute 'alter table realtime.messages enable row level security';
  end if;

  execute 'drop policy if exists mentoring_select on realtime.messages';
  execute $p$
    create policy mentoring_select on realtime.messages
      for select to authenticated
      using (realtime.messages.extension = 'broadcast'
             and public.is_mentoring_member(realtime.topic()))
  $p$;

  execute 'drop policy if exists mentoring_insert on realtime.messages';
  execute $p$
    create policy mentoring_insert on realtime.messages
      for insert to authenticated
      with check (realtime.messages.extension = 'broadcast'
                  and public.is_mentoring_member(realtime.topic()))
  $p$;
end;
$$;
