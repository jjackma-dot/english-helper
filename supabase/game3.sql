-- 영어 도우미 · 미션 3(책 속으로) 게임 전용 Supabase 프로젝트용 (선택 사항).
-- 무료 프로젝트는 1주일 동안 DB 사용이 없으면 잠든다. 게임은 실시간 연결(방송)만 쓰므로,
-- 방장 폰이 게임을 열 때마다 이 함수로 '방 기록' 한 줄을 남겨 DB 사용으로 잡히게 한다.
-- 남는 것: 팀 코드와 사람 수, 마지막 시각뿐(이름·녹음·대화 없음). 30일 지난 줄은 지운다.
-- 넣는 법: Supabase 대시보드 → SQL Editor → 이 파일 전체를 붙여 넣고 Run. 여러 번 실행해도 된다.

create table if not exists public.eh3_rooms (
  code       text        primary key,
  players    int         not null default 1,
  last_seen  timestamptz not null default now()
);
alter table public.eh3_rooms enable row level security;
-- 정책을 만들지 않는다: 공개 키로는 표를 직접 읽거나 쓸 수 없고, 아래 함수로만 한 줄을 남긴다.

create or replace function public.eh3_touch(p_code text, p_players int)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if p_code is null or p_code !~ '^[2-9A-HJ-NP-Z]{9}$' then
    return;
  end if;
  insert into public.eh3_rooms (code, players, last_seen)
  values (p_code, greatest(1, least(4, coalesce(p_players, 1))), now())
  on conflict (code) do update set last_seen = now(), players = excluded.players;
  delete from public.eh3_rooms where last_seen < now() - interval '30 days';
end
$$;

revoke all on function public.eh3_touch(text, int) from public;
grant execute on function public.eh3_touch(text, int) to anon, authenticated;
