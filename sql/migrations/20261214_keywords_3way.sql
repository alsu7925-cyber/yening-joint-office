-- 2026-12-14: 07:15 아침 키워드 4분할 → 3분할 (피콜쓰리 완전 제외) 반영
-- 적용: 2026-12-14 07:13 KST, 방 계정(authenticated) REST PATCH/POST 로 이미 적용됨 — 이 파일은 이력용입니다.
--   PATCH /rest/v1/jo_members?slug=eq.pickolthree  {"area":"..."}
--   PATCH /rest/v1/jo_members?slug=eq.mutang       {"area":"..."}
--   PATCH /rest/v1/jo_tasks?id=eq.14               {"title":"...","detail":"...","due_time":"13:30:00"}
--   PATCH /rest/v1/jo_tasks?id=eq.13               {"title":"...","detail":"..."}
--   POST  /rest/v1/jo_tasks                        (id 28 · 29 신규)
-- 삭제 0건. 화면(app.js `ROLES`·`TIMETABLE`)·README·SPEC·briefing.json 과 같은 내용입니다.

-- 1) 멤버 담당 영역 (jo_members.area)
update public.jo_members set area = $role$티스토리 원고 전담 · KBO FA · 나니비니 — 티스토리 3곳(펫·플랜트·픽모아) 원고 작성 → 13:30·14:30·18:00 발행 전 비서방 전달 · 매 15분 KBO FA 미계약 선수 실시간 감시(스포브리핑 속보) · 매시 20분 나니비니 통합 상태 확인$role$ where slug = 'pickolthree';

update public.jo_members set area = $role$블로그 3곳 실적·통계 · 쇼커 · 클립 — 07:05 크리에이터 어드바이저 트렌드 TOP 20 + 전날 네이버 메인 유입 트렌드 1~20위(제목+URL) 수집·업로드 (비즈니스·경제 / 패션·미용 / 인테리어·DIY·생활 / 스타·연예인) · 07:15 아침 키워드 — 예지브러리·픽모아·세이브데스크 + 긴급 이슈 (중복 검수 먼저 → 전날 TOP 20 위주 · 추천 제목 예시) · 08:00 전날 확정 애드포스트·쇼커 실적 수집·업로드 (08:05 정산 직전) · 쇼커 후보 발굴 → 수수료 검수 · 쇼커 5곳(예브·픽모아·세데·내몸·워드) 링크 발급 · 23:20 예지브러리·픽모아·세이브데스크 당일 통계 수집·업로드 · 09:00·16:00·22:00 하루 3번 미답변 댓글 확인 (답글에 ❤️ 🤍😉💛 :) 활용) · 클립(숏폼) 영상 제작 · PC 크롬 보조$role$ where slug = 'mutang';

-- 2) 작업실 카드 — 피콜쓰리의 07:15 키워드 카드를 티스토리 원고 전담으로 바꾸고, KBO FA·나니비니 카드를 분리
update public.jo_tasks
   set title = '티스토리 3곳 원고 작성·발행 전 전달',
       detail = '13:30 펫 · 14:30 플랜트 · 18:00 픽모아 — 발행 전 비서방 전달 (이미지·검수·예약발행은 피콜로)',
       due_time = '13:30'
 where id = 14;

update public.jo_tasks
   set title = 'KBO FA 미계약 선수 실시간 감시',
       detail = '매 15분 · 계약·이적 속보 → 스포브리핑 글감'
 where id = 13;

insert into public.jo_tasks (room_id, owner_id, title, detail, status, due_time, sort_order)
select 1, (select id from public.jo_members where slug = 'pickolthree'),
       '나니비니 통합 상태 확인', '매시 20분 · 드라이브 INTEGRATION-STATUS.md 변경 시 처리', '대기', null, 34
 where not exists (select 1 from public.jo_tasks where title = '나니비니 통합 상태 확인');

-- 3) 작업실 카드 — 뮤탱이 07:15 아침 키워드(예브·픽모아·세데 + 긴급 이슈)를 맡으므로 카드 추가
insert into public.jo_tasks (room_id, owner_id, title, detail, status, due_time, sort_order)
select 1, (select id from public.jo_members where slug = 'mutang'),
       '아침 키워드 — 예브·픽모아·세데 + 긴급 이슈',
       '07:15 · 츄베릅 file.csv 중복 검수 먼저 → 전날 TOP 20 위주 · 추천 제목 예시', '대기', '07:15', 39
 where not exists (select 1 from public.jo_tasks where title = '아침 키워드 — 예브·픽모아·세데 + 긴급 이슈');
