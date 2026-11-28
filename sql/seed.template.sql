-- ============================================================================
-- 🏢 3인 합동 비서실 — 시드 (2026-11-28 재분담 확정안 기준)
-- 주의: 방 접속 코드·비서 키 원문은 저장소에 넣지 않는다.
--       이 파일은 템플릿이며, 실제 적용은 아래 값을 채워 실행한다.
--         __ROOM_CODE__  방 접속 코드 (링크 #k= 값)
--         __KEY_PICCOLO__ / __KEY_PICKOLTWO__ / __KEY_PICKOLTHREE__
--       DB 에는 sha256 해시만 남는다(jo_hash).
-- ============================================================================

-- 0) 방 ---------------------------------------------------------------------
insert into public.jo_rooms (slug, name, join_code_hash)
values ('main', '🏢 3인 합동 비서실', public.jo_hash('__ROOM_CODE__'))
on conflict (slug) do update
  set name = excluded.name,
      join_code_hash = excluded.join_code_hash;

-- 1) 구성원 ----------------------------------------------------------------
with r as (select id from public.jo_rooms where slug = 'main')
insert into public.jo_members (room_id, name, handle, slug, kind, is_admin, area, agent_key_hash, sort_order)
select r.id, v.name, v.handle, v.slug, v.kind, v.is_admin, v.area, v.key_hash, v.sort_order
  from r, (values
    ('예닝 대표님',    '@yening7', null,           'human', true,  '본캐 · 오피스 · 티스토리 발행',                 null,                        1),
    ('리옌 대표님',    '@liyen6',  null,           'human', true,  '피콜투 측 대표',                                 null,                        2),
    ('예닝222 대표님', '@yening2', null,           'human', true,  '피콜쓰리 측 대표',                               null,                        3),
    ('피콜로',         '@yening7', 'piccolo',      'agent', false, '이슈 키워드 · 노션 체험단·캘린더 · 오피스(수익정산·스냅샷·브리핑) · 티스토리 발행', public.jo_hash('__KEY_PICCOLO__'),    10),
    ('피콜투',         '@liyen6',  'pickoltwo',    'agent', false, '통계 엑셀 · 어제 글 순위 추적 · 저녁 브리핑 · 댓글 답글',                        public.jo_hash('__KEY_PICKOLTWO__'),  11),
    ('피콜쓰리',       '@yening2', 'pickolthree',  'agent', false, '쇼핑커넥트 추천 · 사진·인스타 수집/캡처 · 픽모아 신규 원고 · 키워드 레이더',      public.jo_hash('__KEY_PICKOLTHREE__'),12)
  ) as v(name, handle, slug, kind, is_admin, area, key_hash, sort_order)
on conflict (room_id, name) do update
  set handle = excluded.handle,
      slug = excluded.slug,
      kind = excluded.kind,
      is_admin = excluded.is_admin,
      area = excluded.area,
      agent_key_hash = coalesce(excluded.agent_key_hash, public.jo_members.agent_key_hash),
      sort_order = excluded.sort_order;

-- 2) 비서 상태 (오피스맵 초기값) -------------------------------------------
insert into public.jo_agent_state (member_id, status, zone, note)
select m.id, 'idle', 'command', '대기 중'
  from public.jo_members m
 where m.kind = 'agent'
on conflict (member_id) do nothing;

-- 3) 작업실 초기 카드 (재분담 확정안) --------------------------------------
insert into public.jo_tasks (room_id, owner_id, title, detail, status, due_time, sort_order)
select r.id, m.id, t.title, t.detail, '대기', t.due_time, t.sort_order
  from public.jo_rooms r
  join (values
    ('피콜로',   '아침 이슈 키워드 (노션 업로드)',        '07:40 · 노션 업로드까지',                      '07:40'::time, 10),
    ('피콜로',   '노션 체험단·캘린더 정리',               '수시',                                        null,          11),
    ('피콜로',   '수익 정산',                            '08:30',                                       '08:30'::time, 12),
    ('피콜로',   '오피스 스냅샷',                         '09:00',                                       '09:00'::time, 13),
    ('피콜로',   '메인 유입 브리핑',                       '23:30',                                       '23:30'::time, 14),
    ('피콜로',   '티스토리 발행',                          '회차별',                                      null,          15),
    ('피콜투',   '전날 확정 통계 엑셀',                     '09:15',                                       '09:15'::time, 20),
    ('피콜투',   '어제 글 순위 추적',                       '09:00',                                       '09:00'::time, 21),
    ('피콜투',   '저녁 브리핑',                            '22:00',                                       '22:00'::time, 22),
    ('피콜투',   '댓글 답글 양식',                          '수시',                                        null,          23),
    ('피콜쓰리', '쇼핑커넥트 추천',                          '07:30',                                       '07:30'::time, 30),
    ('피콜쓰리', '사진·인스타 수집/캡처',                    '요청 시',                                     null,          31),
    ('피콜쓰리', '픽모아 신규 원고 26건',                    '비공개 글 재작성',                              null,          32),
    ('피콜쓰리', '키워드 레이더',                            '네이버 홈판 실시간 수집·누적',                    null,          33)
  ) as t(owner_name, title, detail, due_time, sort_order) on true
  join public.jo_members m on m.room_id = r.id and m.name = t.owner_name
 where r.slug = 'main'
   and not exists (select 1 from public.jo_tasks x where x.room_id = r.id);
