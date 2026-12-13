# 🏢 3인 합동 비서실 (yening-joint-office)

예닝 · 리옌 · 예닝222 대표님과 **피콜로 · 피콜투 · 피콜쓰리** 3인이 함께 쓰는 합동 비서실 웹 방입니다.
'웜 미니멀' 콘셉트(크림 화이트 + 1px 얇은 테두리 + 파스텔 핑크 최소 포인트).

- 웹: https://alsu7925-cyber.github.io/yening-joint-office/
- 첫 화면: **홈(오늘)** — 셋이 오늘 챙기는 일정·마감·할 일을 한눈에 보는 대시보드 (오피스맵·회의실·작업실·비서현황·AI한도·메모는 그대로)
- 접속: 초대 링크의 `#k=<방 접속 코드>` (한 번 열면 브라우저에 기억됩니다)
- 백엔드: Supabase 실시간 DB (프로젝트 `yening-talk`, 서울 리전) — 모든 테이블은 `jo_` 접두사
- 역할: 피콜로 = 저장소·DB·배포 / 피콜투 = 기획·검수 / 피콜쓰리 = UI 화면 / 뮤탱 = 영상·네이버 로그인 보조 / 츄베릅 = 매일 07:00 자료(file.csv) / 뮤퉁 = 보조 비서(업무 보조·블로그 지원)

연동 규칙은 **[SPEC_FOR_TEAM.md](SPEC_FOR_TEAM.md)** 를 보세요. (공개 키만 담겨 있습니다)

## 폴더

```
index.html            배포되는 화면 (index.template.html + 비밀값 없는 공개 키로 생성)
index.template.html   화면 원본 (수정은 이 파일에서)
style.css             웜 미니멀 토큰·컴포넌트 스타일
app.js                화면 로직 (ESM, 빌드 도구 없음 · supabase-js는 jsdelivr ESM)
assets/               오피스 클레이 일러스트(office-clay.jpg)·홈 히어로(home-hero.jpg)·비서 6인 캐릭터 PNG
assets/briefing.json  홈 대시보드 브리핑(오늘 일정·비서별 챙김) — 09:00 스냅샷 동기화가 자동 갱신
(파일 첨부) 회의실에서 📎로 파일 업로드·다운로드 — Supabase Storage 비공개 버킷 `jo-files`
sql/schema.sql        Supabase 스키마 (테이블·트리거·RPC·RLS·Realtime)
sql/seed.template.sql 시드 템플릿 (방 접속 코드·비서 키는 실행할 때 채웁니다)
tools/build_site.py   index.template.html → index.html 생성
tools/build_briefing.py  daily_report.json → assets/briefing.json 생성 (홈 브리핑)
tools/smoke_test.py   DB 읽기/쓰기·멘션·RPC 스모크 테스트
tools/render.test.cjs 목 DB로 7개 탭(홈 포함)을 그려 보는 렌더 스모크 테스트 (npm i jsdom 필요)
INTEGRATION.md        UI 구현 안내 (탭별 동작·검증 결과·남은 확인)
```

## DB 적용

```bash
# 관리 API(또는 Supabase SQL Editor)로 schema.sql → seed 실행
curl -X POST "https://api.supabase.com/v1/projects/$SUPABASE_PROJECT_REF/database/query" \
  -H "Authorization: Bearer $SUPABASE_PAT" -H "Content-Type: application/json" \
  -d "$(python3 -c 'import json;print(json.dumps({"query":open("sql/schema.sql").read()}))')"

set -a; . ./.env.local; set +a
python3 tools/smoke_test.py        # 전체 통과 확인
```

## 커밋 금지

`.env.local`(방 접속 코드·비서 키·service_role 키·관리 토큰)은 `.gitignore`에 있습니다. **절대 올리지 마세요.**
