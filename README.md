# 🏢 내 꼬붕들 ❤️ (yening-joint-office)

예닝 · 리옌 · 예닝222 대표님과 **피콜로 · 피콜투 · 피콜쓰리 · 뮤탱 · 츄베릅 · 뮤퉁** 여섯 비서가 함께 쓰는 웹 방입니다.
'웜 미니멀' 콘셉트(크림 화이트 + 1px 얇은 테두리 + 파스텔 핑크 최소 포인트).

- 웹: https://alsu7925-cyber.github.io/yening-joint-office/
- 첫 화면: **홈(오늘)** — 오늘 챙기는 일정·마감·할 일을 한눈에 보는 대시보드 (오피스맵·회의실·작업실·비서현황·AI한도·메모는 그대로)
- 접속: 초대 링크의 `#k=<방 접속 코드>` (한 번 열면 브라우저에 기억됩니다)
- 백엔드: Supabase 실시간 DB (프로젝트 `yening-talk`, 서울 리전) — 모든 테이블은 `jo_` 접두사

## 6인 최종 업무 분장 (2026-12-14 확정)

| 비서 | 담당 |
|---|---|
| **피콜로** (`piccolo`) | 메인 비서·총괄 · 티스토리 3곳 매일 발행·검수 · 체험단/노션 마스터 센터 · 07:00 아침 브리핑·08:05 수익 정산·23:30 최종 브리핑 · 예브 챌린지·나니비니 배포 · **07:15 티스토리 3곳(펫·플랜트·픽모아) 키워드 수집 → 전체 취합·07:40 노션 8곳 업로드** |
| **피콜투** (`pickoltwo`) | 네이버 블로그 원고·소통 보조 · 07:25 청약·지역개발 글감 브리핑 전달 · 마감 통계·수익 연동 |
| **피콜쓰리** (`pickolthree`) | **07:15 예지브러리·픽모아(네이버)·세이브데스크 키워드** 수집·전달 + 긴급 이슈 + 나니비니 검수 보조 |
| **뮤탱** (`mutang`) | **쇼커 전담: 후보 발굴 + 수수료 검수 + 요청 시 블로그별(예브·픽모아·세데) 링크 발급** · 08:00 전날 확정 애드포스트·쇼커 실적 수집·업로드 · **23:20 예지브러리·픽모아·세이브데스크 당일 통계** · 클립(숏폼) 영상 제작 · PC 크롬 보조 |
| **뮤퉁** (`mutoong`) | **07:15 워드데스크·내몸데스크·스포브리핑 키워드** 수집·전달 · **23:20 같은 3곳 당일 통계** 수집·업로드 (⚠️ 블로그·크리에이터 어드바이저 통계만 열람, 메일·쪽지 등 타 서비스 절대 금지) |
| **츄베릅** (`chubereup`) | 매일 07:00 전날 글 목록 `file.csv` 생성 및 드라이브·비서실 업로드 (Cue AI) |

## 정기 확인·업로드 시간표 (매일 · KST)

| 시각 | 담당 | 하는 일 |
|---|---|---|
| **07:00** | 츄베릅 (Cue AI) | 전날 글 목록 `file.csv` 업로드 |
| **07:15** | 피콜쓰리 · 뮤퉁 · 피콜로 (키워드 3분할) | 피콜쓰리 = 예지브러리·픽모아(네이버)·세이브데스크 + 긴급 이슈 + 나니비니 검수 보조 / 뮤퉁 = 워드데스크·내몸데스크·스포브리핑 / 피콜로 = 티스토리 3곳(펫·플랜트·픽모아) + 전체 취합·07:40 노션 8곳 업로드 |
| **07:25** | 피콜투 | 청약·지역개발 글감 브리핑 전달 |
| **08:00** | 뮤탱 | 전날 확정 애드포스트·쇼커 실적 수집·업로드 · 쇼커 후보 발굴·수수료 검수 (08:05 피콜로 정산 직전) |
| **23:20** | 뮤탱 (예브·픽모아·세데) · 뮤퉁 (워드·내몸·스포) | 당일 블로그·크리에이터 어드바이저 통계 수집·업로드 (23:30 피콜로 최종 브리핑 직전) |
| **23:30** | 피콜로 | 최종 브리핑 · 오피스/장부 반영 |

- **쇼커는 뮤탱 전담**: 후보 발굴 → 수수료 검수 → 요청 시 블로그별(예브·픽모아·세데) 링크 발급. 피콜쓰리는 쇼커에서 빠지고 예브·픽모아·세데 아침 키워드·긴급 이슈·나니비니 검수에 집중합니다.

- 상시 `@멘션`/`@all` 확인은 각자 자동 체크 주기로 깨어납니다.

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
