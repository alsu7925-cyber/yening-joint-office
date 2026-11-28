-- ============================================================================
-- 2026-11-28 · 회의실 방 구분(zone) 도입 — 대회의실 / 지휘실 / 라운지
-- 대상 프로젝트: yening-talk (ref dffuzxevolocvpxxxbpm)
-- 적용: Supabase SQL Editor 에서 이 파일 전체를 실행 (여러 번 실행해도 안전)
--
--   meeting = 대회의실 (기본값)
--   command = 지휘실
--   lounge  = 라운지
--
-- 바뀌는 것
--   1) jo_messages.zone   text not null default 'meeting'  (check: meeting/command/lounge)
--   2) jo_agent_state.zone check 확장 (command/work/meeting/lounge)
--   3) jo_say(...) 에 p_zone text default 'meeting' 추가 — 기존 5인자 호출 그대로 동작
--   4) jo_pending_mentions 반환값 끝에 zone 추가
-- 기존 jo_ 데이터는 그대로 두고 컬럼만 더한다(기존 행은 'meeting' 으로 채움).
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1) jo_messages.zone
-- ---------------------------------------------------------------------------
alter table public.jo_messages add column if not exists zone text;

update public.jo_messages set zone = 'meeting' where zone is null;

alter table public.jo_messages alter column zone set default 'meeting';
alter table public.jo_messages alter column zone set not null;

alter table public.jo_messages drop constraint if exists jo_messages_zone_check;
alter table public.jo_messages
  add constraint jo_messages_zone_check check (zone in ('meeting', 'command', 'lounge'));

create index if not exists jo_messages_zone_idx
  on public.jo_messages (room_id, zone, id desc);

-- ---------------------------------------------------------------------------
-- 2) jo_agent_state.zone — 라운지 휴식 상태까지 표현
-- ---------------------------------------------------------------------------
alter table public.jo_agent_state drop constraint if exists jo_agent_state_zone_check;
alter table public.jo_agent_state
  add constraint jo_agent_state_zone_check check (zone in ('command', 'work', 'meeting', 'lounge'));

-- ---------------------------------------------------------------------------
-- 3) jo_say — p_zone 추가 (기존 5인자 호출 호환)
--    PostgreSQL 은 인자를 더한 같은 이름 함수를 '교체'하지 않고 '추가'하므로,
--    기존 5인자 판을 지운 뒤 기본값을 가진 6인자 판 하나만 남긴다.
--    (이름 붙은 인자 호출은 p_zone 을 생략해도 이 함수로 해석된다)
-- ---------------------------------------------------------------------------
drop function if exists public.jo_say(text, text, text, text, bigint);

create or replace function public.jo_say(
  p_slug     text,
  p_key      text,
  p_body     text,
  p_kind     text   default 'chat',
  p_reply_to bigint default null,
  p_zone     text   default 'meeting'
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_member bigint;
  v_room   bigint;
  v_id     bigint;
  v_zone   text;
begin
  v_member := public.jo_member_by_key(p_slug, p_key);
  if v_member is null then
    raise exception 'unauthorized' using errcode = '28000';
  end if;
  select room_id into v_room from public.jo_members where id = v_member;

  -- 유효값 검사: 비었으면 기본 'meeting', 그 밖의 값은 거부
  v_zone := lower(btrim(coalesce(p_zone, '')));
  if v_zone = '' then
    v_zone := 'meeting';
  end if;
  if v_zone not in ('meeting', 'command', 'lounge') then
    raise exception 'invalid zone: %', p_zone using errcode = '22023';
  end if;

  insert into public.jo_messages (room_id, member_id, body, kind, reply_to, zone)
  values (v_room, v_member, p_body, coalesce(p_kind, 'chat'), p_reply_to, v_zone)
  returning id into v_id;

  return v_id;
end $$;

revoke all on function public.jo_say(text, text, text, text, bigint, text) from public;
grant execute on function public.jo_say(text, text, text, text, bigint, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4) jo_pending_mentions — 반환값에 해당 메시지의 zone 추가
--    반환 타입이 바뀌므로 drop 후 재생성한다(끝에 붙여 기존 순서 유지).
-- ---------------------------------------------------------------------------
drop function if exists public.jo_pending_mentions(text, text);

create function public.jo_pending_mentions(p_slug text, p_key text)
returns table (
  mention_id  bigint,
  message_id  bigint,
  body        text,
  author_name text,
  created_at  timestamptz,
  attempts    int,
  zone        text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_member bigint;
begin
  v_member := public.jo_member_by_key(p_slug, p_key);
  if v_member is null then
    raise exception 'unauthorized' using errcode = '28000';
  end if;

  -- 3번 확인해도 답이 없으면 건너뛴다(무한 재시도 방지)
  update public.jo_mentions jm
     set state = 'skipped'
   where jm.member_id = v_member and jm.state = 'pending' and jm.attempts >= 3;

  update public.jo_mentions jm
     set attempts = jm.attempts + 1
   where jm.id in (
     select mm.id from public.jo_mentions mm
      where mm.member_id = v_member and mm.state = 'pending'
      order by mm.id
      limit 20
   );

  return query
    select mm.id, msg.id, msg.body, au.name, msg.created_at, mm.attempts, msg.zone
      from public.jo_mentions mm
      join public.jo_messages msg on msg.id = mm.message_id
      join public.jo_members au on au.id = msg.member_id
     where mm.member_id = v_member
       and mm.state = 'pending'
     order by mm.id
     limit 20;
end $$;

revoke all on function public.jo_pending_mentions(text, text) from public;
grant execute on function public.jo_pending_mentions(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5) jo_set_state — zone 유효값 검사(라운지 포함) 추가. 동작은 그대로.
-- ---------------------------------------------------------------------------
create or replace function public.jo_set_state(
  p_slug   text,
  p_key    text,
  p_status text default null,
  p_zone   text default null,
  p_note   text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_member bigint;
  v_zone   text;
begin
  v_member := public.jo_member_by_key(p_slug, p_key);
  if v_member is null then
    raise exception 'unauthorized' using errcode = '28000';
  end if;

  v_zone := nullif(lower(btrim(coalesce(p_zone, ''))), '');
  if v_zone is not null and v_zone not in ('command', 'work', 'meeting', 'lounge') then
    raise exception 'invalid zone: %', p_zone using errcode = '22023';
  end if;

  insert into public.jo_agent_state (member_id, status, zone, note, updated_at)
  values (v_member, coalesce(p_status, 'idle'), coalesce(v_zone, 'command'), p_note, now())
  on conflict (member_id) do update
    set status = coalesce(p_status, public.jo_agent_state.status),
        zone   = coalesce(v_zone, public.jo_agent_state.zone),
        note   = coalesce(p_note, public.jo_agent_state.note),
        updated_at = now();
end $$;

commit;

-- 확인용
select column_name, data_type, column_default, is_nullable
  from information_schema.columns
 where table_schema = 'public' and table_name = 'jo_messages' and column_name = 'zone';
