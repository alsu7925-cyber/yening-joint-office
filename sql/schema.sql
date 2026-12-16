-- ============================================================================
-- 🏢 3인 합동 비서실 (yening-joint-office) — Supabase 스키마
-- 대상 프로젝트: yening-talk (ref dffuzxevolocvpxxxbpm, ap-northeast-2)
-- 원칙
--   · 모든 객체는 jo_ 접두사 — 기존 예브 톡 테이블(members/messages)과 절대 겹치지 않는다.
--   · 웹앱은 Supabase Auth(방 접속 코드)로 로그인한 authenticated 역할만 테이블을 읽고 쓴다.
--   · 비서(에이전트)는 anon 키 + 자기 전용 키로 RPC(jo_*)만 호출한다. 테이블 직접 접근 불가.
--   · 04:00(KST) 기준으로 하루가 바뀐다(jo_today()). 별도 cron 없음.
-- 적용: management API POST /v1/projects/{ref}/database/query  (또는 SQL Editor)
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 0) 공통 함수
-- ---------------------------------------------------------------------------
-- 04:00 KST 리셋 기준 '오늘'
create or replace function public.jo_today()
returns date
language sql
immutable
as $$
  select ((now() at time zone 'Asia/Seoul') - interval '4 hours')::date
$$;

-- sha256(hex) — 접속 코드/비서 키는 원문을 저장하지 않는다.
create or replace function public.jo_hash(p text)
returns text
language sql
immutable
as $$
  select encode(extensions.digest(coalesce(p, ''), 'sha256'), 'hex')
$$;

create or replace function public.jo_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- 1) 방
-- ---------------------------------------------------------------------------
create table if not exists public.jo_rooms (
  id             bigserial primary key,
  slug           text not null unique,              -- 'main'
  name           text not null,                     -- '🏢 3인 합동 비서실'
  join_code_hash text,                              -- sha256(hex) 방 접속 코드
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2) 구성원 (대표님 3명 + 비서 3명)
-- ---------------------------------------------------------------------------
create table if not exists public.jo_members (
  id             bigserial primary key,
  room_id        bigint not null references public.jo_rooms(id) on delete cascade,
  name           text not null,                     -- 피콜로 / 피콜투 / 피콜쓰리 / 예닝 대표님 ...
  handle         text,                              -- @yening7 / @liyen6 / @yening2
  slug           text,                              -- piccolo / pickoltwo / pickolthree / null(사람)
  kind           text not null check (kind in ('human', 'agent')),
  is_admin       boolean not null default false,
  area           text,                              -- 담당 영역 요약
  agent_key_hash text,                              -- sha256(hex) 비서 전용 키
  sort_order     int not null default 0,
  created_at     timestamptz not null default now(),
  unique (room_id, name),
  unique (slug)
);

-- ---------------------------------------------------------------------------
-- 3) 회의실 대화 (방 구분 zone: meeting=대회의실 / command=지휘실 / lounge=라운지)
-- ---------------------------------------------------------------------------
create table if not exists public.jo_messages (
  id         bigserial primary key,
  room_id    bigint not null references public.jo_rooms(id) on delete cascade,
  member_id  bigint not null references public.jo_members(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 4000),
  kind       text not null default 'chat' check (kind in ('chat', 'system', 'notice')),
  zone       text not null default 'meeting' check (zone in ('meeting', 'command', 'lounge')),
  reply_to   bigint references public.jo_messages(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists jo_messages_room_idx on public.jo_messages (room_id, id desc);
create index if not exists jo_messages_zone_idx on public.jo_messages (room_id, zone, id desc);

-- 이미 만들어진 DB용 (기존 jo_ 데이터 유지). 여러 번 실행해도 안전.
alter table public.jo_messages add column if not exists zone text;
update public.jo_messages set zone = 'meeting' where zone is null;
alter table public.jo_messages alter column zone set default 'meeting';
alter table public.jo_messages alter column zone set not null;
alter table public.jo_messages drop constraint if exists jo_messages_zone_check;
alter table public.jo_messages
  add constraint jo_messages_zone_check check (zone in ('meeting', 'command', 'lounge'));

-- ---------------------------------------------------------------------------
-- 4) 멘션 (메시지 트리거가 자동 생성)
-- ---------------------------------------------------------------------------
create table if not exists public.jo_mentions (
  id          bigserial primary key,
  message_id  bigint not null references public.jo_messages(id) on delete cascade,
  member_id   bigint not null references public.jo_members(id) on delete cascade,  -- 깨어날 비서
  state       text not null default 'pending' check (state in ('pending', 'answered', 'skipped')),
  attempts    int not null default 0,
  answered_at timestamptz,
  created_at  timestamptz not null default now()
);
create unique index if not exists jo_mentions_unique on public.jo_mentions (message_id, member_id);
create index if not exists jo_mentions_pending_idx on public.jo_mentions (member_id, state) where state = 'pending';

-- ---------------------------------------------------------------------------
-- 5) 비서 현재 상태 (오피스맵 · 비서현황 공용)
-- ---------------------------------------------------------------------------
create table if not exists public.jo_agent_state (
  member_id        bigint primary key references public.jo_members(id) on delete cascade,
  status           text not null default 'idle' check (status in ('idle', 'working', 'limit', 'offline')),
  zone             text not null default 'command' check (zone in ('command', 'work', 'meeting', 'lounge')),
  note             text,
  last_activity_at timestamptz,
  updated_at       timestamptz not null default now()
);

-- 이미 만들어진 DB용: zone 체크에 라운지(lounge) 추가
alter table public.jo_agent_state drop constraint if exists jo_agent_state_zone_check;
alter table public.jo_agent_state
  add constraint jo_agent_state_zone_check check (zone in ('command', 'work', 'meeting', 'lounge'));

-- ---------------------------------------------------------------------------
-- 6) 작업실
-- ---------------------------------------------------------------------------
create table if not exists public.jo_tasks (
  id                bigint generated always as identity primary key,
  room_id           bigint not null references public.jo_rooms(id) on delete cascade,
  owner_id          bigint not null references public.jo_members(id) on delete cascade,
  title             text not null,
  detail            text,
  status            text not null default '대기' check (status in ('대기', '진행중', '완료')),
  due_time          time,
  sort_order        int not null default 0,
  source_message_id bigint references public.jo_messages(id) on delete set null,
  completed_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists jo_tasks_owner_idx on public.jo_tasks (room_id, owner_id, status);

-- ---------------------------------------------------------------------------
-- 7) AI 한도 탭 — 오늘 사용량 (04:00 KST 리셋)
-- ---------------------------------------------------------------------------
create table if not exists public.jo_usage_daily (
  member_id  bigint not null references public.jo_members(id) on delete cascade,
  day        date not null,
  replies    int not null default 0,
  tasks      int not null default 0,
  limit_hit  boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (member_id, day)
);

-- ---------------------------------------------------------------------------
-- 8) 메모 (soft delete)
-- ---------------------------------------------------------------------------
create table if not exists public.jo_memos (
  id         bigint generated always as identity primary key,
  room_id    bigint not null references public.jo_rooms(id) on delete cascade,
  member_id  bigint not null references public.jo_members(id) on delete cascade,
  title      text,
  body       text not null,
  pinned     boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists jo_memos_room_idx on public.jo_memos (room_id, pinned desc, id desc);

-- ---------------------------------------------------------------------------
-- 9) 트리거
-- ---------------------------------------------------------------------------
-- updated_at 자동 갱신
drop trigger if exists jo_tasks_touch on public.jo_tasks;
create trigger jo_tasks_touch before update on public.jo_tasks
  for each row execute function public.jo_touch();

drop trigger if exists jo_memos_touch on public.jo_memos;
create trigger jo_memos_touch before update on public.jo_memos
  for each row execute function public.jo_touch();

drop trigger if exists jo_agent_state_touch on public.jo_agent_state;
create trigger jo_agent_state_touch before update on public.jo_agent_state
  for each row execute function public.jo_touch();

-- 작업이 '완료'가 되면 completed_at 기록
create or replace function public.jo_task_complete_stamp()
returns trigger
language plpgsql
as $$
begin
  if new.status = '완료' and (old.status is distinct from '완료') then
    new.completed_at := now();
  elsif new.status <> '완료' then
    new.completed_at := null;
  end if;
  return new;
end $$;

drop trigger if exists jo_tasks_complete_stamp on public.jo_tasks;
create trigger jo_tasks_complete_stamp before update on public.jo_tasks
  for each row execute function public.jo_task_complete_stamp();

-- 메시지 → 멘션 자동 생성 + 비서 응답 카운터
--   @피콜로 @피콜투 @피콜쓰리 @all(전체/모두) 와 핸들 별칭(@yening7/@liyen6/@yening2) 지원
--   작성자 본인은 깨우지 않는다. kind <> 'chat' 은 집계하지 않는다.
create or replace function public.jo_on_message()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_author_kind text;
  v_all boolean := false;
  v_m record;
begin
  select kind into v_author_kind from public.jo_members where id = new.member_id;

  if new.kind = 'chat' then
    v_all := new.body ~* '(^|[^0-9A-Za-z가-힣_])@(all|전체|모두)([^0-9A-Za-z가-힣_]|$)';

    for v_m in
      select m.id
        from public.jo_members m
       where m.room_id = new.room_id
         and m.kind = 'agent'
         and m.id <> new.member_id
         and (
              v_all
              or new.body ~* (
                   '(^|[^0-9A-Za-z가-힣_])@(' || m.name || '|' ||
                   replace(coalesce(m.handle, ''), '@', '') || ')([^0-9A-Za-z가-힣_]|$)'
                 )
             )
    loop
      insert into public.jo_mentions (message_id, member_id)
      values (new.id, v_m.id)
      on conflict (message_id, member_id) do nothing;
    end loop;
  end if;

  if v_author_kind = 'agent' and new.kind = 'chat' then
    insert into public.jo_usage_daily (member_id, day, replies)
    values (new.member_id, public.jo_today(), 1)
    on conflict (member_id, day)
      do update set replies = public.jo_usage_daily.replies + 1, updated_at = now();

    insert into public.jo_agent_state (member_id, status, last_activity_at, updated_at)
    values (new.member_id, 'idle', now(), now())
    on conflict (member_id) do update
      set status = case when public.jo_agent_state.status = 'limit' then 'idle'
                        else public.jo_agent_state.status end,
          last_activity_at = now(),
          updated_at = now();
  end if;

  return new;
end $$;

drop trigger if exists jo_messages_after_insert on public.jo_messages;
create trigger jo_messages_after_insert after insert on public.jo_messages
  for each row execute function public.jo_on_message();

-- ---------------------------------------------------------------------------
-- 10) RPC — 비서(에이전트) 전용. anon 키 + 비서 키로만 호출된다.
-- ---------------------------------------------------------------------------
create or replace function public.jo_member_by_key(p_slug text, p_key text)
returns bigint
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select id from public.jo_members
   where slug = p_slug
     and kind = 'agent'
     and agent_key_hash = public.jo_hash(p_key)
$$;

-- 1) 내 앞으로 온 대기 멘션 (5분 확인용). 반환값 끝에 해당 메시지의 zone 이 함께 온다.
--    반환 타입이 바뀔 수 있으므로 drop 후 재생성한다.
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

-- 2) 답장 완료 표시
create or replace function public.jo_ack_mention(p_mention_id bigint, p_key text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_member bigint;
begin
  select m.id into v_member
    from public.jo_mentions mm
    join public.jo_members m on m.id = mm.member_id
   where mm.id = p_mention_id and m.agent_key_hash = public.jo_hash(p_key);

  if v_member is null then
    raise exception 'unauthorized' using errcode = '28000';
  end if;

  update public.jo_mentions
     set state = 'answered', answered_at = now()
   where id = p_mention_id and state <> 'answered';

  return true;
end $$;

-- 3) 비서 명의로 말하기 (p_zone: meeting=대회의실(기본) / command=지휘실 / lounge=라운지)
--    기존 5인자 호출(p_slug, p_key, p_body, p_kind, p_reply_to)은 그대로 동작한다.
--    PostgreSQL 은 인자를 더한 함수를 교체하지 않고 추가하므로, 기존 5인자 판은 drop 한다.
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
  v_room bigint;
  v_id bigint;
  v_zone text;
begin
  v_member := public.jo_member_by_key(p_slug, p_key);
  if v_member is null then
    raise exception 'unauthorized' using errcode = '28000';
  end if;
  select room_id into v_room from public.jo_members where id = v_member;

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

-- 4) 내 상태/위치 바꾸기 (오피스맵)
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
  v_zone text;
begin
  v_member := public.jo_member_by_key(p_slug, p_key);
  if v_member is null then
    raise exception 'unauthorized' using errcode = '28000';
  end if;

  -- command=지휘실 / work=작업실 / meeting=대회의실 / lounge=라운지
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

-- 5) 한도 소진 알림 (AI 한도 탭 → 상태 '한도마감')
create or replace function public.jo_report_limit(
  p_slug text,
  p_key  text,
  p_note text default null
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_member bigint;
  v_room bigint;
  v_id bigint;
begin
  v_member := public.jo_member_by_key(p_slug, p_key);
  if v_member is null then
    raise exception 'unauthorized' using errcode = '28000';
  end if;
  select room_id into v_room from public.jo_members where id = v_member;

  insert into public.jo_usage_daily (member_id, day, limit_hit)
  values (v_member, public.jo_today(), true)
  on conflict (member_id, day) do update
    set limit_hit = true, updated_at = now();

  insert into public.jo_agent_state (member_id, status, note, updated_at)
  values (v_member, 'limit', coalesce(p_note, '일일 한도 마감'), now())
  on conflict (member_id) do update
    set status = 'limit',
        note = coalesce(p_note, '일일 한도 마감'),
        updated_at = now();

  insert into public.jo_messages (room_id, member_id, body, kind)
  values (v_room, v_member, 'limit_hit: ' || coalesce(p_note, '일일 한도 마감'), 'system')
  returning id into v_id;

  return v_id;
end $$;

revoke all on function public.jo_member_by_key(text, text) from anon, authenticated;
grant execute on function public.jo_pending_mentions(text, text) to anon, authenticated;
grant execute on function public.jo_ack_mention(bigint, text)      to anon, authenticated;
grant execute on function public.jo_say(text, text, text, text, bigint, text) to anon, authenticated;
grant execute on function public.jo_set_state(text, text, text, text, text) to anon, authenticated;
grant execute on function public.jo_report_limit(text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 11) RLS — 테이블은 '로그인한 방 구성원(authenticated)'만, anon 은 전면 차단
-- ---------------------------------------------------------------------------
alter table public.jo_rooms       enable row level security;
alter table public.jo_members     enable row level security;
alter table public.jo_messages    enable row level security;
alter table public.jo_mentions    enable row level security;
alter table public.jo_agent_state enable row level security;
alter table public.jo_tasks       enable row level security;
alter table public.jo_usage_daily enable row level security;
alter table public.jo_memos       enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'jo_rooms', 'jo_members', 'jo_messages', 'jo_mentions',
    'jo_agent_state', 'jo_tasks', 'jo_usage_daily', 'jo_memos'
  ]
  loop
    execute format('drop policy if exists %I_sel on public.%I', t, t);
    execute format('drop policy if exists %I_ins on public.%I', t, t);
    execute format('drop policy if exists %I_upd on public.%I', t, t);
    execute format('drop policy if exists %I_del on public.%I', t, t);

    execute format('create policy %I_sel on public.%I for select to authenticated using (true)', t, t);
    execute format('create policy %I_ins on public.%I for insert to authenticated with check (true)', t, t);
    execute format('create policy %I_upd on public.%I for update to authenticated using (true) with check (true)', t, t);
    execute format('create policy %I_del on public.%I for delete to authenticated using (true)', t, t);

    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

grant usage, select on sequence public.jo_rooms_id_seq    to authenticated;
grant usage, select on sequence public.jo_members_id_seq  to authenticated;
grant usage, select on sequence public.jo_messages_id_seq to authenticated;
grant usage, select on sequence public.jo_mentions_id_seq to authenticated;
grant usage, select on sequence public.jo_tasks_id_seq    to authenticated;
grant usage, select on sequence public.jo_memos_id_seq    to authenticated;

-- jo-api Edge Function(단일 헤더 API)이 service role 로 비서 키를 확인하고 최근 글을 읽는 데 쓰는 최소 권한.
-- anon 은 그대로 전면 차단, authenticated 정책도 그대로다. (2026-12-16)
grant select on public.jo_members  to service_role;
grant select on public.jo_messages to service_role;

-- ---------------------------------------------------------------------------
-- 12) Realtime — 바뀌면 화면이 바로 따라온다
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'jo_messages', 'jo_mentions', 'jo_agent_state', 'jo_tasks', 'jo_usage_daily', 'jo_memos', 'jo_members'
  ]
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception
      when duplicate_object then null;
      when others then null;
    end;
  end loop;
end $$;
