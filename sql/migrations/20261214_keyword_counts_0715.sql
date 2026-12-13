-- 2026-12-14 (4차): 07:15 아침 키워드 블로그별 목표 개수 반영
-- 기준: 예닝 대표님 지시(2026-12-14 07:24) — "07:15 키워드 카드·시간표 문구에 블로그별 목표 개수도 짧게"
--   뮤탱 = 세이브 30 · 픽모아 22 · 예브 12~15 + 긴급 이슈
--   뮤퉁 = 워드 15 · 내몸 15 · 스포 10
--   피콜로 = 티스토리 3곳 + 찐찡 3 + 전체 취합 → 07:40 노션 8곳
--
-- 적용: 2026-12-14 07:24 KST, 방 계정(authenticated) REST PATCH 로 이미 적용됨 — 이 파일은 이력용입니다.
--   PATCH /rest/v1/jo_members?slug=eq.mutang   {"area":"... 07:15 아침 키워드 — 세이브 30 · 픽모아 22 · 예브 12~15 + 긴급 이슈 ..."}
--   PATCH /rest/v1/jo_members?slug=eq.mutoong  {"area":"... 07:15 워드 15 · 내몸 15 · 스포 10 키워드 수집·전달 ..."}
--   PATCH /rest/v1/jo_members?slug=eq.piccolo  {"area":"... 07:15 티스토리 3곳 + 찐찡 3 키워드·전체 취합 ..."}
--   PATCH /rest/v1/jo_tasks?id=eq.29           {"title":"아침 키워드 — 세이브 30 · 픽모아 22 · 예브 12~15 + 긴급 이슈"}
--   PATCH /rest/v1/jo_tasks?id=eq.23           {"detail":"07:15 · 워드 15 · 내몸 15 · 스포 10 (중복 검수 먼저)"}
--   PATCH /rest/v1/jo_tasks?id=eq.15           {"detail":"07:15 · 티스토리 3곳(펫·플랜트·픽모아) + 찐찡 3건 → 전체 취합 → 07:40 노션 8곳"}
-- 삭제 0건. 화면(app.js `ROLES`·`TIMETABLE`)·README·SPEC·briefing.json 과 같은 내용입니다.

update public.jo_members set area = replace(area,
         '07:15 아침 키워드 — 예지브러리·픽모아·세이브데스크 + 긴급 이슈',
         '07:15 아침 키워드 — 세이브 30 · 픽모아 22 · 예브 12~15 + 긴급 이슈')
 where slug = 'mutang';

update public.jo_members set area = replace(area,
         '07:15 워드데스크·내몸데스크·스포브리핑 키워드 수집·전달',
         '07:15 워드 15 · 내몸 15 · 스포 10 키워드 수집·전달')
 where slug = 'mutoong';

update public.jo_members set area = replace(area,
         '07:15 키워드 취합', '07:15 티스토리 3곳 + 찐찡 3 키워드·전체 취합')
 where slug = 'piccolo';

update public.jo_tasks
   set title = '아침 키워드 — 세이브 30 · 픽모아 22 · 예브 12~15 + 긴급 이슈'
 where id = 29;

update public.jo_tasks
   set detail = '07:15 · 워드 15 · 내몸 15 · 스포 10 (중복 검수 먼저)'
 where id = 23;

update public.jo_tasks
   set detail = '07:15 · 티스토리 3곳(펫·플랜트·픽모아) + 찐찡 3건 → 전체 취합 → 07:40 노션 8곳'
 where id = 15;
