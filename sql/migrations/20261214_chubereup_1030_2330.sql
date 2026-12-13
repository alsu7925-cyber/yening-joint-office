-- 2026-12-14 (3차): 츄베릅 10:30 체험단 새 공고·마감 추리기 카드 + 마감 시간 23:30/23:40 일관화
-- 기준: 예닝 대표님 지시(2026-12-14 07:18 "츄베릅아래카드도 10시 그거써놔")
--   · 대회의실 지시(212번)에서 츄베릅 추가 배정으로 올린 `10:30 체험단 새 공고·마감 추리기`를 카드·시간표·DB에 반영
--   · 작업실(jo_tasks)에 남아 있던 옛 23:20(뮤탱·뮤퉁 당일 통계)과 23:30(피콜로 최종 브리핑)을 확정 시간표로 정리
--
-- 적용: 2026-12-14 07:21 KST, 방 계정(authenticated) REST PATCH/POST 로 이미 적용됨 — 이 파일은 이력용입니다.
--   PATCH /rest/v1/jo_members?slug=eq.chubereup   {"area":"..."}
--   PATCH /rest/v1/jo_members?slug=eq.mutang      {"area":"... 23:30 ..."}
--   PATCH /rest/v1/jo_members?slug=eq.mutoong     {"area":"... 23:30 ..."}
--   PATCH /rest/v1/jo_tasks?id=eq.18              {"due_time":"23:30:00","detail":"23:30"}
--   PATCH /rest/v1/jo_tasks?id=eq.24              {"due_time":"23:30:00","detail":"23:30"}
--   PATCH /rest/v1/jo_tasks?id=eq.5               {"due_time":"23:40:00","detail":"23:40 · 6곳 메인유입 ..."}
--   POST  /rest/v1/jo_tasks                       (id 30 · 츄베릅 체험단 새 공고·마감 추리기)
-- 삭제 0건. 화면(app.js `ROLES`·`TIMETABLE`)·README·SPEC·briefing.json 과 같은 내용입니다.

-- 1) 멤버 담당 영역 (jo_members.area) — app.js roleLine 형식(제목 — 항목 · 항목)
update public.jo_members set area = $role$자료 담당 (Cue AI) — 매일 07:00 네이버 6곳 + 티스토리 3곳 발행 글 목록 file.csv 생성 · 드라이브 · 비서실 업로드 · 10:30 체험단 새 공고·마감 추리기 (안양·군포 맛집·배송형 + 임박 마감)$role$ where slug = 'chubereup';

-- 2) 작업실(jo_tasks) — 츄베릅 10:30 카드 (중복 방지: 같은 제목 카드가 없을 때만 추가)
insert into public.jo_tasks (room_id, owner_id, title, detail, status, due_time, sort_order)
select 1, (select id from public.jo_members where slug = 'chubereup'),
       '체험단 새 공고·마감 추리기',
       '10:30 · 안양·군포 맛집·배송형 새 공고 + 임박 마감 리스트업 (신청은 대표님 확인 후)',
       '대기', '10:30', 51
 where not exists (
   select 1 from public.jo_tasks t
     join public.jo_members m on m.id = t.owner_id
    where m.slug = 'chubereup' and t.title = '체험단 새 공고·마감 추리기');

-- 3) 옛 23:20 → 23:30 (뮤탱·뮤퉁 6곳 당일 통계)
update public.jo_tasks
   set due_time = '23:30',
       detail = replace(detail, '23:20', '23:30')
 where due_time = '23:20';

-- 4) 피콜로 최종 브리핑 23:30 → 23:40 (23:30 통계 마감 직후)
update public.jo_tasks
   set due_time = '23:40',
       detail = replace(detail, '23:30', '23:40')
 where due_time = '23:30'
   and title like '%최종 브리핑%';

-- 5) 남은 23:20 문구 정리(멤버 카드)
update public.jo_members set area = replace(area, '23:20', '23:30')
 where slug in ('mutang', 'mutoong');
