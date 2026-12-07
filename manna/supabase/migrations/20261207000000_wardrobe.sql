-- 아바타 꾸미기 확장 (추가 의복 + 헤어/손 소품/가방/머리 장식 저장용)
insert into public.outfits (id, name, price, body_color, accent_color) values
  ('casual_shirt', '주일 단정 셔츠', 0, '#f3f1ec', '#2e4568'),
  ('hoodie_mint', '민트 후드티', 0, '#8cc0ae', '#eef3f0'),
  ('denim_jacket', '청재킷 캐주얼', 60, '#4c709c', '#f6f3eb'),
  ('service_vest', '안내 봉사 조끼', 90, '#e9e5dc', '#8f3045'),
  ('christmas_knit', '성탄 노르딕 니트', 220, '#b8373e', '#2c6848'),
  ('hanbok_royal', '전통 한복 예복', 350, '#e8a8b8', '#347d78')
on conflict (id) do nothing;

alter table public.profiles
  add column if not exists avatar_custom jsonb not null default '{}'::jsonb;

create table if not exists public.owned_wardrobe_items (
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id text not null,
  purchased_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.owned_wardrobe_items enable row level security;

drop policy if exists owned_wardrobe_select_own on public.owned_wardrobe_items;
create policy owned_wardrobe_select_own on public.owned_wardrobe_items
  for select using (auth.uid() = user_id);

grant select on public.owned_wardrobe_items to authenticated;

create or replace function public.save_wardrobe_custom(p_custom jsonb)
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

  update public.profiles
  set avatar_custom = coalesce(p_custom, '{}'::jsonb)
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

create or replace function public.buy_wardrobe_item(p_item_id text, p_price int, p_custom jsonb default null)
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
  if p_price < 0 then
    raise exception 'invalid_price';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;

  if not exists (
    select 1 from public.owned_wardrobe_items where user_id = v_uid and item_id = p_item_id
  ) then
    if v_profile.talents < p_price then
      raise exception 'insufficient';
    end if;
    insert into public.owned_wardrobe_items (user_id, item_id) values (v_uid, p_item_id);
    update public.profiles
    set talents = talents - p_price
    where id = v_uid;
  end if;

  update public.profiles
  set avatar_custom = coalesce(p_custom, avatar_custom)
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

revoke all on function public.save_wardrobe_custom(jsonb) from public, anon;
revoke all on function public.buy_wardrobe_item(text, int, jsonb) from public, anon;
grant execute on function public.save_wardrobe_custom(jsonb) to authenticated;
grant execute on function public.buy_wardrobe_item(text, int, jsonb) to authenticated;
