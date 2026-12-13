-- 2026-12-14: 비서실 이름 변경(내 꼬붕들 ❤️) + 6인 최종 업무 분장·정기 시간표 반영
-- 적용: 2026-12-14 KST, 방 계정(authenticated) REST PATCH 로 이미 적용됨 — 이 파일은 이력용입니다.
--   PATCH /rest/v1/jo_rooms?slug=eq.main   {"name":"내 꼬붕들 ❤️"}
--   PATCH /rest/v1/jo_members?slug=eq.<slug> {"area": "..."}

update public.jo_rooms set name = '내 꼬붕들 ❤️' where slug = 'main';

update public.jo_members set area = $role$메인 비서 · 총괄 — 07:15 티스토리 3곳(펫·플랜트·픽모아) 키워드 수집 → 전체 취합 · 07:40 노션 8곳 업로드 · 티스토리 3곳 매일 발행·검수 · 체험단 · 노션 마스터 센터 · 07:00 아침 브리핑 · 08:05 수익 정산 · 23:30 최종 브리핑 (오피스·장부 반영) · 예브 챌린지 · 나니비니 배포$role$ where slug = 'piccolo';
update public.jo_members set area = $role$네이버 원고·소통 보조 — 07:25 청약·지역개발 글감 브리핑 전달 · 원고 작성 · 댓글 소통 보조 · 마감 통계 · 수익 연동$role$ where slug = 'pickoltwo';
update public.jo_members set area = $role$이슈 키워드 · 검수 보조 — 07:15 예지브러리·픽모아(네이버)·세이브데스크 키워드 수집·전달 · 긴급 이슈 선별 · 나니비니 검수 보조$role$ where slug = 'pickolthree';
update public.jo_members set area = $role$블로그 3곳 실적·통계 · 쇼커 · 클립 — 07:05 크리에이터 어드바이저 트렌드 TOP 20 수집·업로드 (비즈니스·경제 / 패션·미용 / 인테리어·DIY·생활 / 스타·연예인) · 08:00 전날 확정 애드포스트·쇼커 실적 수집·업로드 (08:05 정산 직전) · 쇼커 후보 발굴 → 수수료 검수 · 요청 시 블로그별(예브·픽모아·세데) 링크 발급 · 23:20 예지브러리·픽모아·세이브데스크 당일 통계 수집·업로드 · 클립(숏폼) 영상 제작 · PC 크롬 보조$role$ where slug = 'mutang';
update public.jo_members set area = $role$서브 3곳 키워드 · 통계 담당 — 07:05 크리에이터 어드바이저 트렌드 TOP 20 수집·업로드 (교육·학문 / 건강·의학 / 스포츠) · 07:15 워드데스크·내몸데스크·스포브리핑 키워드 수집·전달 · 23:20 워드데스크·내몸데스크·스포브리핑 당일 통계 수집·업로드 · 블로그·크리에이터 어드바이저 통계만 열람 · 메일·쪽지 등 타 서비스는 하지 않음$role$ where slug = 'mutoong';
update public.jo_members set area = $role$자료 담당 (Cue AI) — 매일 07:00 전날 글 목록 file.csv 생성 · 드라이브 · 비서실 업로드$role$ where slug = 'chubereup';

-- 작업실 카드도 새 분장에 맞춤 (같은 방식으로 REST PATCH 적용됨)
--  · 쇼커 후보 카드: 피콜쓰리 → 뮤탱 전담으로 이동
--  · 피콜로 수익 정산 시간: 08:30 → 08:05
update public.jo_tasks
   set owner_id = (select id from public.jo_members where slug = 'mutang'),
       title = '쇼커 후보 발굴·수수료 검수',
       detail = '뮤탱 전담 · 요청 시 블로그별(예브·픽모아·세데) 링크 발급',
       due_time = '08:00'
 where id = 11;

update public.jo_tasks set due_time = '08:05', detail = '08:05' where id = 3;
