-- 2026-12-14 (2차): 마감 시간표 23:30 · 23:40 / 07:15 뮤탱 키워드 합류 + 중복건 선검수 / 티스토리 3곳 원고·발행 분담
-- 기준: 예닝 대표님 지시(2026-12-14 06:30 KST) + 대회의실 @뮤탱 @뮤퉁 @피콜쓰리 @피콜투 [시간표·키워드 분담 추가 변경 공지]
--   1) 23:20(뮤탱·뮤퉁 통계) / 23:30(피콜로 최종 브리핑)  →  23:30(뮤탱·뮤퉁 6곳 마감 통계) / 23:40(피콜로 최종 브리핑)
--   2) 07:15 키워드: 뮤탱도 합류(07:05 트렌드·전날 메인 유입 1~20위 기반)
--      + 츄베릅 file.csv·최근 추천분 대조 중복건 검수를 먼저 → 비중복 · 전날 TOP 20 위주 · 홈판 스타일 추천 제목 예시 포함
--   3) 티스토리 3곳(펫라이프·플랜트·픽모아): 원고 작성 = 피콜쓰리(13:30·14:30·18:00 발행 전 전달) / 이미지·검수·예약발행 = 피콜로(14:30·15:30·19:05)
--
-- ⚠️ 참고용 SQL입니다. 아직 DB에는 적용하지 않았습니다(웹 정적 파일 app.js·assets/briefing.json·README·SPEC 기준 반영 완료).
--    적용하면 작업실(jo_tasks) 카드의 옛 23:20·23:30 시각이 새 시간표로 바뀝니다.
--    적용은 방 계정(authenticated) 또는 관리 API로 대표님 확인 후 실행하세요.

-- 1) 비서현황 카드(jo_members.area) — app.js ROLES[slug] 와 같은 문자열(roleLine 형식: 제목 — 항목 · 항목)
update public.jo_members set area = $role$메인 비서 · 총괄 — 티스토리 3곳 이미지·검수·예약발행(14:30·15:30·19:05) · 체험단·노션 · 예브 챌린지·나니비니 · 07:00 브리핑 → 07:15 키워드 취합 → 07:40 노션 8곳 · 08:05 정산 · 09:00 스냅샷 · 23:40 최종 브리핑$role$ where slug = 'piccolo';

update public.jo_members set area = $role$이슈 키워드 · 티스토리 원고 · 검수 보조 — 07:15 예지브러리·픽모아(네이버)·세이브데스크 키워드 수집·전달 · 티스토리 3곳(펫·플랜트·픽모아) 원고 작성 → 13:30·14:30·18:00 전 전달 · 긴급 이슈 선별 · 나니비니 검수 보조$role$ where slug = 'pickolthree';

update public.jo_members set area = $role$블로그 3곳 실적·통계 · 쇼커 · 클립 — 07:05 크리에이터 어드바이저 트렌드 TOP 20 + 전날 네이버 메인 유입 트렌드 1~20위(제목+URL) 수집·업로드 (비즈니스·경제 / 패션·미용 / 인테리어·DIY·생활 / 스타·연예인) · 07:15 아침 키워드 추출 합류 — 트렌드·전날 메인 유입 1~20위 기반 · 08:00 전날 확정 애드포스트·쇼커 실적 수집·업로드 (08:05 정산 직전) · 쇼커 후보 발굴 → 수수료 검수 · 쇼커 5곳(예브·픽모아·세데·내몸·워드) 링크 발급 · 23:30 예지브러리·픽모아·세이브데스크 당일 통계 수집·업로드 · 09:00·16:00·22:00 하루 3번 미답변 댓글 확인 (답글에 ❤️ 🤍😉💛 :) 활용) · 클립(숏폼) 영상 제작 · PC 크롬 보조$role$ where slug = 'mutang';

update public.jo_members set area = $role$서브 3곳 키워드 · 통계 담당 — 07:05 크리에이터 어드바이저 트렌드 TOP 20 수집·업로드 (교육·학문 / 건강·의학 / 스포츠) · 07:15 워드데스크·내몸데스크·스포브리핑 키워드 수집·전달 · 23:30 워드데스크·내몸데스크·스포브리핑 당일 통계 수집·업로드 · 09:00·16:00·22:00 하루 3번 미답변 댓글 확인 (메일·쪽지 등 타 서비스 금지 유지) · 블로그·크리에이터 어드바이저 통계만 열람 · 메일·쪽지 등 타 서비스는 하지 않음$role$ where slug = 'mutoong';

-- 2) 작업실(jo_tasks) — 옛 23:20 마감 카드를 23:30으로 (뮤탱·뮤퉁 6곳 통계)
update public.jo_tasks
   set due_time = '23:30',
       detail = replace(detail, '23:20', '23:30')
 where due_time = '23:20';

-- 3) 작업실 — 피콜로 최종 브리핑 카드를 23:40으로 (옛 23:20/23:30 두 경우 모두)
update public.jo_tasks
   set due_time = '23:40',
       detail = replace(replace(detail, '23:30', '23:40'), '23:20', '23:40')
 where title like '%메인유입%' or title like '%최종 브리핑%';

-- 4) 07:15 키워드 카드 — 중복건 선검수·전날 TOP 20·홈판 제목 예시 규칙을 상세에 남긴다
update public.jo_tasks
   set detail = '07:15 · 츄베릅 file.csv·최근 추천분 중복건 검수 먼저 → 비중복 · 전날 TOP 20 위주 · 홈판 스타일 추천 제목 예시'
 where due_time = '07:15' and (title like '%키워드%' or title like '%찐찡이네%');

-- 5) 뮤탱 07:15 키워드 합류 카드 (없을 때만 1건)
insert into public.jo_tasks (room_id, owner_id, title, detail, status, due_time, sort_order)
select 1, m.id, '아침 키워드 추출 합류', '07:15 · 07:05 트렌드·전날 메인 유입 1~20위 기반 · 중복건 검수 먼저', '대기', '07:15', 46
  from public.jo_members m
 where m.slug = 'mutang'
   and not exists (
     select 1 from public.jo_tasks t
      where t.owner_id = m.id and t.title = '아침 키워드 추출 합류'
   );

-- 6) 피콜쓰리 티스토리 원고 작성 카드 (없을 때만 1건)
insert into public.jo_tasks (room_id, owner_id, title, detail, status, due_time, sort_order)
select 1, m.id, '티스토리 3곳 원고 작성 전달', '13:30·14:30·18:00 발행 전 전달 · 펫·플랜트·픽모아', '대기', '13:30', 34
  from public.jo_members m
 where m.slug = 'pickolthree'
   and not exists (
     select 1 from public.jo_tasks t
      where t.owner_id = m.id and t.title = '티스토리 3곳 원고 작성 전달'
   );

-- 7) 피콜로 티스토리 카드 — '하루 1편 발행' → 이미지·검수·예약발행(원고는 피콜쓰리)
update public.jo_tasks
   set title = '티스토리 3곳 이미지·검수·예약발행',
       detail = '14:30 · 15:30 · 19:05 · 펫·플랜트·픽모아 · 원고는 피콜쓰리(13:30·14:30·18:00 전 전달)',
       due_time = '14:30'
 where title like '%티스토리 3곳%' and title like '%발행%';
