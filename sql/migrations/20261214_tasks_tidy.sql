-- 2026-12-14: 작업실(jo_tasks) 옛 시드 정리 + 6인 확정 시간표 카드 + 비서현황 피콜로 카드 축약
-- 적용: 2026-12-14 KST, 방 계정(authenticated) REST 로 이미 적용됨 — 이 파일은 이력·복원용입니다.
--   · 적용 전 14건 백업: handoffs/🧹-내-꼬붕들-카드-시간표-정리/backup_jo_tasks_20261214.json
--   · 삭제 0건 — 옛 카드는 '확정 시간·역할'로 갱신하고, 시간표에 있던 정기 업무 카드를 채웠습니다(총 27건).
--   · 기준: 대회의실 `@all` [최종 확정 총정리] 공지(2026-12-14) + 6인 최종 업무 분장.

-- 1) 비서현황 카드 — 피콜로만 3줄 요약으로 축약(카드 높이를 다른 비서와 맞춤).
--    app.js ROLES[slug] 와 같은 문자열이어야 합니다(roleLine 형식: 제목 — 항목 · 항목).
update public.jo_members set area = $role$메인 비서 · 총괄 — 티스토리 3곳 하루 1편 · 체험단·노션 · 예브 챌린지·나니비니 · 07:00 브리핑 → 07:15 키워드 취합 → 07:40 노션 8곳 · 08:05 정산 · 09:00 스냅샷 · 23:30 최종 브리핑$role$ where slug = 'piccolo';

-- 2) 나머지 카드도 확정 시간표(09:00·22:00·14:30·댓글 3회·메인 유입·쇼커 5곳) 반영
update public.jo_members set area = $role$네이버 원고·소통 보조 — 07:25 청약·지역개발 글감 브리핑 · 09:00 어제 글 순위 · 22:00 저녁 브리핑 · 원고 작성 · 댓글 소통 보조 · 마감 통계$role$ where slug = 'pickoltwo';
update public.jo_members set area = $role$자료 담당 (Cue AI) — 매일 07:00 네이버 6곳 + 티스토리 3곳 발행 글 목록 file.csv 생성 · 드라이브 · 비서실 업로드$role$ where slug = 'chubereup';
update public.jo_members set area = $role$블로그 3곳 실적·통계 · 쇼커 · 클립 — 07:05 크리에이터 어드바이저 트렌드 TOP 20 + 전날 네이버 메인 유입 트렌드 1~20위(제목+URL) 수집·업로드 (비즈니스·경제 / 패션·미용 / 인테리어·DIY·생활 / 스타·연예인) · 08:00 전날 확정 애드포스트·쇼커 실적 수집·업로드 (08:05 정산 직전) · 쇼커 후보 발굴 → 수수료 검수 · 쇼커 5곳(예브·픽모아·세데·내몸·워드) 링크 발급 · 23:20 예지브러리·픽모아·세이브데스크 당일 통계 수집·업로드 · 09:00·16:00·22:00 하루 3번 미답변 댓글 확인 (답글에 ❤️ 🤍😉💛 :) 활용) · 클립(숏폼) 영상 제작 · PC 크롬 보조$role$ where slug = 'mutang';
update public.jo_members set area = $role$서브 3곳 키워드 · 통계 담당 — 07:05 크리에이터 어드바이저 트렌드 TOP 20 수집·업로드 (교육·학문 / 건강·의학 / 스포츠) · 07:15 워드데스크·내몸데스크·스포브리핑 키워드 수집·전달 · 23:20 워드데스크·내몸데스크·스포브리핑 당일 통계 수집·업로드 · 09:00·16:00·22:00 하루 3번 미답변 댓글 확인 (메일·쪽지 등 타 서비스 금지 유지) · 블로그·크리에이터 어드바이저 통계만 열람 · 메일·쪽지 등 타 서비스는 하지 않음$role$ where slug = 'mutoong';

-- 3) 옛 카드 → 확정 시간·역할로 갱신 (id 는 2026-11-28 시드 기준)
update public.jo_tasks set title = '아침 브리핑 · 예브 챌린지 소재 갱신' where id = 27;  -- 신설(피콜로 07:00)
update public.jo_tasks set title = '티스토리 3곳 키워드 수집 · 찐찡이네 3건',
       detail = '07:15 · 펫·플랜트·픽모아 + 찐찡이네 3건 → 전체 취합' where id = 15;
update public.jo_tasks set title = '키워드 취합 → 노션 8곳 업로드',
       detail = '07:40 · 3분할 키워드 취합 후 노션 8곳 업로드', due_time = '07:40', sort_order = 10 where id = 1;  -- 옛 '아침 이슈 키워드 (노션 업로드)'
update public.jo_tasks set title = '진짜 수익 정산 · 장부·노션·오피스 반영',
       detail = '08:05 · 진짜 수익 장부·노션·오피스 반영 + 리옌 전달' where id = 3;
update public.jo_tasks set title = '예약발행 현황 스냅샷 동기화',
       detail = '09:00 · 오피스 스냅샷', sort_order = 13 where id = 4;
update public.jo_tasks set title = '티스토리 3곳 하루 1편 발행',
       detail = '14:30 · 15:30 · 19:05 · 펫·플랜트·픽모아', due_time = '14:30', sort_order = 15 where id = 6;
update public.jo_tasks set title = '6곳 메인유입 최종 브리핑',
       detail = '23:30 · 6곳 메인유입 · 노션·오피스 반영 + 리옌 전달', due_time = '23:30', sort_order = 14 where id = 5;  -- 옛 '메인 유입 브리핑'
update public.jo_tasks set title = '청약·지역개발 글감 브리핑',
       detail = '07:25 · 피콜로 키워드에 합쳐 업로드', due_time = '07:25', sort_order = 19 where id = 26;  -- 신설(피콜투)
update public.jo_tasks set title = '저녁 브리핑', detail = '22:00', due_time = '22:00', sort_order = 20 where id = 9;  -- 22:00 유지(확정)
update public.jo_tasks set sort_order = 21 where id = 8;   -- 피콜투 어제 글 순위 09:00
update public.jo_tasks set sort_order = 22 where id = 7;   -- 피콜투 전날 확정 통계 엑셀 09:15
update public.jo_tasks set title = '예지·픽모아·세데 키워드 수집·전달',
       detail = '07:15 · 긴급 이슈 선별 포함', due_time = '07:15', sort_order = 31 where id = 14;  -- 옛 '키워드 레이더'
update public.jo_tasks set title = '긴급 이슈 선별 · 나니비니 검수 보조',
       detail = '수시 · 예지·픽모아·세데 이슈 / 나니비니 배포 검수', sort_order = 32 where id = 13;  -- 옛 '픽모아 신규 원고 26건'
update public.jo_tasks set sort_order = 33 where id = 12;  -- 피콜쓰리 사진·인스타(수시)
update public.jo_tasks set title = '쇼커 5곳 후보 발굴·수수료 검수',
       detail = '08:00 · 계정별 맞춤, 요청 시 각 계정 링크 발급', sort_order = 42 where id = 11;
update public.jo_tasks set title = '네이버 6곳 + 티스토리 3곳 발행 글 목록 file.csv 업로드',
       detail = '07:00 · 네이버 6곳 + 티스토리 3곳 발행 글 목록 · Cue AI' where id = 21;

-- 4) 확정 시간표 카드 신설 13건 (2026-12-14 시점 id 15~20, 26~27 및 위에서 갱신한 번호)
insert into public.jo_tasks (room_id, owner_id, title, detail, status, due_time, sort_order) values
  (1, (select id from public.jo_members where slug = 'piccolo'),  '티스토리 3곳 키워드 수집 · 찐찡이네 3건', '07:15 · 펫·플랜트·픽모아 + 찐찡이네 3건 → 전체 취합', '대기', '07:15', 9),
  (1, (select id from public.jo_members where slug = 'mutang'),   '크리에이터 어드바이저 트렌드 TOP 20', '07:05 · 비즈니스·경제 / 패션·미용 / 인테리어·DIY·생활 / 스타·연예인 + 전날 네이버 메인 유입 트렌드 1~20위(제목+URL)', '대기', '07:05', 40),
  (1, (select id from public.jo_members where slug = 'mutang'),   '전날 확정 애드포스트·쇼커 실적 수집·업로드', '08:00 · 08:05 피콜로 정산 직전', '대기', '08:00', 41),
  (1, (select id from public.jo_members where slug = 'mutang'),   '예브·픽모아·세데 당일 통계 수집·업로드', '23:20', '대기', '23:20', 43),
  (1, (select id from public.jo_members where slug = 'mutang'),   '미답변 댓글 확인 (09:00·16:00·22:00)', '예지브러리·픽모아·세이브데스크 · 하루 3번 · 답글 말투는 SPEC 10절 · 확인만 하고 초안 보고', '대기', '09:00', 44),
  (1, (select id from public.jo_members where slug = 'mutang'),   '클립(숏폼) 영상 제작', '수시', '대기', null, 45),
  (1, (select id from public.jo_members where slug = 'chubereup'),'네이버 6곳 + 티스토리 3곳 발행 글 목록 file.csv 업로드', '07:00 · 네이버 6곳 + 티스토리 3곳 발행 글 목록 · Cue AI', '대기', '07:00', 50),
  (1, (select id from public.jo_members where slug = 'mutoong'),  '크리에이터 어드바이저 트렌드 TOP 20', '07:05 · 교육·학문 / 건강·의학 / 스포츠', '대기', '07:05', 60),
  (1, (select id from public.jo_members where slug = 'mutoong'),  '워드·내몸·스포 키워드 수집·전달', '07:15', '대기', '07:15', 61),
  (1, (select id from public.jo_members where slug = 'mutoong'),  '워드·내몸·스포 당일 통계 수집·업로드', '23:20', '대기', '23:20', 62),
  (1, (select id from public.jo_members where slug = 'mutoong'),  '미답변 댓글 확인 (09:00·16:00·22:00)', '워드데스크·내몸데스크·스포브리핑 · 하루 3번 · 메일·쪽지 금지 유지 · 확인만 하고 초안 보고', '대기', '09:00', 63),
  (1, (select id from public.jo_members where slug = 'pickoltwo'),'청약·지역개발 글감 브리핑', '07:25 · 피콜로 키워드에 합쳐 업로드', '대기', '07:25', 19),
  (1, (select id from public.jo_members where slug = 'piccolo'),  '아침 브리핑 · 예브 챌린지 소재 갱신', '07:00 · 비로그인', '대기', '07:00', 8);
