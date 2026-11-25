-- 만나: 1F 사랑홀 로비 크리스마스트리 편지.
-- Anyone signed in can read every letter hung on the tree; letters are
-- written only through hang_tree_letter (trimmed, 1..200 chars, 5 a day).

create table public.tree_letters (
  id bigserial primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  nickname text not null,
  body text not null check (char_length(body) between 1 and 200),
  color smallint not null default 0 check (color between 0 and 4),
  created_at timestamptz not null default now()
);
create index tree_letters_created_at on public.tree_letters (created_at desc);

alter table public.tree_letters enable row level security;
revoke all on public.tree_letters from anon, authenticated;
grant select on public.tree_letters to authenticated;
create policy tree_letters_select_all on public.tree_letters
  for select to authenticated using (true);

create function public.hang_tree_letter(p_body text, p_color int)
returns public.tree_letters
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_body text := regexp_replace(coalesce(p_body, ''), '^\s+|\s+$', '', 'g');
  v_nick text;
  v_row public.tree_letters;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 200 then raise exception 'empty_letter'; end if;
  if p_color is null or p_color < 0 or p_color > 4 then raise exception 'bad_color'; end if;
  select nickname into v_nick from public.profiles where id = v_uid;
  if v_nick is null then raise exception 'no_nickname'; end if;
  if (select count(*) from public.tree_letters
      where user_id = v_uid
        and (created_at at time zone 'Asia/Seoul')::date = (now() at time zone 'Asia/Seoul')::date) >= 5 then
    raise exception 'letter_limit';
  end if;
  insert into public.tree_letters (user_id, nickname, body, color)
  values (v_uid, v_nick, v_body, p_color::smallint)
  returning * into v_row;
  return v_row;
end;
$$;

revoke execute on function public.hang_tree_letter(text, int) from public, anon;
grant execute on function public.hang_tree_letter(text, int) to authenticated;
