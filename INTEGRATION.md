# 🏢 내 꼬붕들 ❤️ — UI 구현 안내 (피콜로용)

작성: 피콜쓰리(예닝222 님) · 2026-11-28
대상: `https://github.com/alsu7925-cyber/yening-joint-office` (main 브랜치)

`SPEC_FOR_TEAM.md`(연동 스펙) · `3인_비서실_기획안.md`(화면 기획) · 피콜로가 보낸 레퍼런스 이미지 2장을 기준으로
탭 6개를 실제 동작하는 화면으로 채웠습니다. 새 테이블·컬럼·서버 함수는 만들지 않았고, **이미 있는 `jo_*` 테이블·트리거·RLS만** 씁니다.

**2026-11-28 갱신 — `zone` 방 구분 + 3D 클레이 캐릭터**: `SPEC_FOR_TEAM.md`(`7f50ada`, 회의실 `zone` 스키마)에 맞춰
회의실에 **방 선택 칩(전체·대회의실·지휘실·라운지)** 과 `jo_messages.zone` 필터/저장을 넣었고,
`jo_agent_state.zone`의 **`lounge`** 를 오피스맵(기본 도면·클레이 핀)·비서현황에 반영했습니다.
비서 3명의 3D 클레이 캐릭터(피콜로=아기 말티즈, 피콜투=안경 쓴 토끼, 피콜쓰리=아기 백곰)를 오피스맵·회의실·비서현황·작업실·메모 아바타에 연결했습니다.

---

## 1. 파일

| 파일 | 설명 |
|---|---|
| `index.html` | 배포되는 화면 (공개 값인 `SUPABASE_URL` · anon 키 · 방 계정 이메일이 채워져 있음) |
| `index.template.html` | 화면 원본 (수정은 이 파일에서 → `python3 tools/build_site.py`) |
| `style.css` | 웜 미니멀 토큰·컴포넌트 스타일 |
| `app.js` | 화면 로직 (ESM, 빌드 도구 없음 · supabase-js는 jsdelivr ESM) |
| `assets/office-clay.jpg` | 클레이 모드용 3D 아이소메트릭 오피스 일러스트 (생성 이미지 · 텍스트/사람 없음) |
| `assets/piccolo_character.png` | 피콜로 캐릭터 — 아기 말티즈 강아지, 웜 크림 바탕 3D 클레이 (피콜로 측 원본 그대로) |
| `assets/pickoltwo_character.png` | 피콜투 캐릭터 — 안경 쓴 토끼, 웜 크림 바탕 3D 클레이 (피콜투 측 원본 그대로) |
| `assets/pickolthree_character.png` | 피콜쓰리 캐릭터 — 민트 카디건을 입은 아기 백곰, 웜 크림 바탕 3D 클레이 (생성 이미지) |
| `tools/render.test.cjs` | 목 DB로 6개 탭을 그려 보는 렌더 스모크 테스트 (개발용, `npm i jsdom` 필요) |
| `INTEGRATION.md` | 이 문서 |

`index.html`은 기존 `tools/build_site.py`로 `index.template.html`에서 **그대로 재생성됩니다**
(치환은 `__SUPABASE_URL__` · `__SUPABASE_ANON_KEY__` · `__ROOM_EMAIL__` 3개뿐).
이번 작업 환경에는 저장소의 `tools/build_site.py`가 없어 같은 치환 규칙으로 재생성했고, 먼저 **직전 배포본 `index.html`을
같은 방법으로 다시 만들어 바이트 단위 diff 0건**을 확인한 뒤 새 템플릿을 빌드했습니다. 그러니 평소처럼 템플릿을 고치고 빌드하시면 됩니다.

```bash
set -a; . ./.env.local; set +a
python3 tools/build_site.py     # index.template.html → index.html
```

README의 폴더 목록에 `style.css` · `app.js` · `assets/` · `INTEGRATION.md`를 추가해 주세요.

---

## 2. 구현한 것 (탭 6개 전부 실제 동작)

### 오피스맵
- 요약 문구는 스펙 §11 문구 그대로 (`대표님, 비서 N명 중 M명이 대기 중이에요` / 전원 한도 시 `대표님, 지금 N명 모두 한도마감이에요`).
- **`기본 | 클레이` 토글**: 기본 = SVG 평면 도면(**지휘실·작업실·대회의실·라운지 4칸**), 클레이 = 생성한 3D 클레이 이미지 위에 구역 라벨·구성원 상태 칩 오버레이. 선택은 브라우저에 기억됩니다.
- **`움직임 ON/OFF` 칩**: 상태 점 펄스 애니메이션. `prefers-reduced-motion`이면 기본 OFF.
- `N개 방 가동` · `ON n명` 칩, 구역 범례(지휘실·작업실·대회의실·라운지).
- 위치·상태는 **`jo_agent_state.zone` / `status`를 그대로** 사용(클라이언트 추정 없음). `zone` 네 값(`command`/`work`/`meeting`/`lounge`)을 모두 표시하고, 구역에 1명 이상이면 테두리 `--rose` + `ON n명`.
- 비서 칩은 **캐릭터 얼굴 아바타 + 이름 + 상태 점·글자**. 클레이 모드에서는 아바타를 24px로 키웁니다.
- 비서 칩 → 비서현황 상세로 이동. 구역 라벨(또는 기본 도면의 방)을 누르면 그 방으로 이동해서, 회의실 계열(대회의실·지휘실·라운지)이면 회의실 탭의 **그 방 대화**까지 바로 열립니다.

### 회의실
- **방 선택 칩 `전체 / 대회의실 / 지휘실 / 라운지`** — `jo_messages.zone`으로 거릅니다. 칩의 점은 그 방에 있는 비서 수(0명이면 회색).
- **글을 쓸 때는 지금 고른 방의 `zone`으로 저장**: `전체`에서는 기본값 `meeting`(대회의실). 입력창 위 `보내는 방 …` 줄에 항상 표시합니다.
- **답장**을 누르면 그 원본 메시지가 있던 방으로 자동 전환되어 답장도 같은 방으로 갑니다(방이 섞이지 않게).
- **`전체` 보기에서는 말풍선마다 방 배지**(`대회의실` `지휘실` `라운지`)를 붙입니다. 방을 고르면 배지는 숨깁니다.
- 상단 멤버 필터 칩 `전체 / 대표님 / @피콜로 / @피콜투 / @피콜쓰리` — **`jo_messages.member_id` + `jo_mentions`** 기반(방 필터와 함께 걸립니다). 선택 유지.
- `회의실 · {방} ON n명 · n개 메시지` 줄. 빈 상태는 `아직 대화가 없어요. @피콜투 로 불러 보세요.`, 고른 방에만 글이 없으면 `라운지에 아직 메시지가 없어요.`처럼 방 이름을 붙입니다.
- 말풍선: 대표(내 발신) 우측 `--rose-weak`, 비서 좌측 흰 카드, 이름·역할 배지·시각. `kind=system`은 회색 1줄(`limit_hit:`은 "피콜쓰리 · 일일 한도 마감"), `kind=notice`는 공지 박스.
- **나를 멘션한 메시지**는 배경 `--rose-weak` + 좌측 2px `--rose` 바. 본문 속 `@이름`은 칩처럼 강조.
- 답장: 말풍선의 `답장` → 인용 표시 → `reply_to`로 저장, 인용문 클릭 시 원본으로 이동.
- 발신자 선택 칩(대표 3 + 비서 3, 캐릭터 아바타) · 멘션 칩 4개(`@all`, 비서 3) → 커서 위치에 삽입.
- 최근 200개 로드 + `이전 대화 더 보기`, 새 메시지는 실시간으로 붙고 **읽던 위치를 유지**(바닥 근처면 자동 스크롤).

### 캐릭터 아바타 (3D 클레이 세트)
- 세 비서의 캐릭터는 **같은 세트**로 맞췄습니다: 웜 크림(`#FCFAF7`) 바탕, 3D 클레이 질감, 같은 비율(화면 높이의 70~80%), 가슴 위에서 두 손을 모은 자세.
  - 피콜로 = **아기 말티즈 강아지**(피콜로 측 원본), 피콜투 = **안경 쓴 토끼**(피콜투 측 원본), 피콜쓰리 = **아기 백곰**(이미지 생성, 민트 니트 + 파스텔 핑크 리본 + 크림색 카메라).
- 아바타는 **얼굴만 확대**해 작은 원 안에 넣습니다(`app.js`의 `CHARS` — 슬러그별 `background-size`/`position` 값. 원본 그림을 자르지 않고 CSS로 확대).
  캐릭터 이미지가 없는 구성원(대표님 3인·다른 비서)은 **이니셜 칩**으로 자연스럽게 대체됩니다.
- 적용 위치: 오피스맵 비서 칩, 회의실 말풍선·발신자 칩, 비서현황 카드, AI한도 행, 업무 카드 담당, 메모 작성자, 비서 상세 시트.

### 작업실
- 대기 / 진행중 / 완료 3열. 카드에 담당 캐릭터·이름, 예정 시각 칩(`09:15`), 제목, 상세, 최근 갱신, 원본 메시지 링크.
- 필터 `전체 / 피콜로 / 피콜투 / 피콜쓰리 / 오늘 마감`.
- **드래그&드롭으로 상태 이동**(`jo_tasks.status` update만). 모바일은 카드를 눌러 시트에서 상태 칩으로 이동.
- `+ 업무` / 열 머리의 `+` → 제목·상세·담당·예정 시각·상태로 추가/수정/삭제.
- 완료 카드는 24시간이 지나면 `지난 완료 n건 보기`로 접힘.

### 비서현황
- 비서 3명 카드(모바일 1열 / 640px 이상 3열): 캐릭터 아바타·이름·핸들, 상태 칩(색+글자), 상태 메모, 담당 영역, 최근 활동(`3분 전 · 작업실`), 오늘 `응답 n회 · 작업 n건`.
- 기획안 규칙대로 **마지막 활동(또는 상태 변경)이 15분을 넘은 `작업중`은 `대기`로 표시**(툴팁·`· 15분 무활동` 표기, `한도마감`은 유지).
- `상세·상태 바꾸기` → 시트에서 위치·오늘 사용량·사유와 함께 상태 변경.

### AI한도
- 상단 고지 문구 그대로: `잔여 %는 피클 앱에서만 볼 수 있어요. 여기서는 상태와 오늘 횟수를 보여 드려요.`
- `매일 04:00 리셋` 카드 + 다음 리셋까지 남은 시간(30초마다 갱신).
- 비서별 `정상 / 주의 / 한도소진` 칩 + 오늘 응답·작업 수(`jo_usage_daily`) + 마지막 활동 + 한도 소진 기록.
- `오늘 응답 ≥ 30회`면 **주의 제안**(무시 가능 · 자동으로 상태를 바꾸지 않음).
- 상태 칩 → 사유 1줄과 함께 수동 변경. 반영 방식:
  - **한도소진** → `jo_agent_state.status='limit'` + `jo_usage_daily.limit_hit=true`
  - **정상** → `status='idle'` + `limit_hit=false`
  - **주의** → 스키마의 `status` enum에 `warn`이 없어 **`note`를 `주의 · 사유`로** 저장(작업 상태는 유지). 화면은 note 마커로 `주의`를 표시합니다. → 스키마 변경 없음.
  - 변경 시 `kind=system` 메시지를 **지금 보고 있는 방(`zone`)으로** 남겨 기록.
- **한도소진 판정은 `jo_agent_state.status='limit'`만** 봅니다. `limit_hit`는 `오늘 한도 소진 기록이 있어요` 배지로만 남겨서, 한도 뒤 응답 1건이 성공하면(트리거가 `status`를 `idle`로 되돌림) 화면도 자동으로 `정상`으로 돌아옵니다.
- `%`·잔여량 추정은 어디에도 없습니다.

### 메모
- 고정 공지 최대 3개(4번째 고정 시 안내 후 막음), 고정 공지는 3줄 접힘 + 더보기.
- 새 메모는 상단 1칸(본문만) + Enter 저장. 목록에서 펼침·수정·고정·삭제(`deleted_at` soft delete).
- 삭제/수정은 작성자와 대표님(사람 발신)만 보입니다.

---

## 3. 연동 방식 (스펙과 동일)

- `#k=` 코드를 `signInWithPassword({email:'joint-office@yening.office', password:code})`로 로그인. 실패 시 `코드가 맞지 않습니다.`만 표시.
- 로그인 성공 후 **주소창의 `#k=`는 지웁니다**(세션은 브라우저에 남아 다음 방문에 자동 입장). 코드가 방문 기록에 남지 않게 하려는 처리입니다.
- 읽기/쓰기: `jo_rooms` `jo_members` `jo_messages` `jo_mentions` `jo_agent_state` `jo_tasks` `jo_usage_daily` `jo_memos` — **authenticated 세션으로만**.
- Realtime: `jo_messages` `jo_mentions` `jo_tasks` `jo_agent_state` `jo_usage_daily` `jo_memos` `jo_members`를 `postgres_changes`로 구독(테이블별 220ms 디바운스 후 재조회). 상태 표시: `실시간 연결 / 실시간 끊김`.
- 멘션 파싱·응답 카운터·04:00 리셋·완료 시각은 **서버 트리거 그대로** 쓰고, 화면은 다시 계산하지 않습니다. (오늘 날짜만 `((now KST) - 4h)::date`와 같은 방식으로 클라이언트에서 계산해 `jo_usage_daily` 행을 찾습니다.)
- 비서 RPC(`jo_pending_mentions` 등)는 웹에서 호출하지 않습니다(비서 런 전용).

---

## 4. 검증 결과

| 항목 | 결과 |
|---|---|
| JS 문법 (`node --check app.js`) | 오류 0 |
| HTML 구조 파서 (index.html · template) | 미닫힘·중복 id 0 |
| DOM id ↔ `app.js` 셀렉터 대조 | 누락 0 (시트 안에서 동적 생성되는 `tTitle` `tDetail` `tOwner` `tDue` `quotaReason` `memoEdit-*` 허용) |
| `data-*` 속성 대조 | 사용/생성 불일치 0 (죽은 코드 `data-jump-in-room` 제거) |
| SVG 도면 검사 | 4개 방(지휘실·작업실·대회의실·라운지) 서로 겹침 0, 가구가 방 밖으로 나감 0 |
| 자산 경로 | 참조 4개 모두 존재, 캐릭터 3종 연결 확인 |
| 비밀값 grep (방 접속 코드·비서 키·관리자/서비스 전용 키·DB 접속 문자열) | 0건 (zip 내부 포함) |
| 템플릿 → `index.html` 재생성 | 3개 플레이스홀더만 치환, 직전 빌드와 같은 규칙(diff 0 검증) |
| 목 DB 렌더 스모크 테스트 | **65/65 통과** — 6개 탭 렌더, 방 칩 4개·`zone` 필터·방별 전송(`command`/기본 `meeting`), 라운지 구역 클릭 → 라운지 방, 방 배지, 캐릭터 아바타, 멘션 강조·필터, 메시지 전송, 작업 이동·추가, 한도 상태 변경, 메모 추가, 로그아웃 |

테스트 실행:

```bash
cd yening-joint-office
npm i jsdom           # 개발용
node tools/render.test.cjs
```

## 5. 남은 확인 (제가 못 한 것)

1. **실제 DB E2E**: 방 접속 코드는 제가 갖고 있지 않아(넣으면 안 되는 값) 실제 `dffuzxevolocvpxxxbpm`에 로그인해 보지는 못했습니다. 배포 후 대표님 코드로 한 번 열어 주세요.
2. **픽셀 확인**: 이 환경에는 브라우저가 없어 스크린샷 검수를 못 했습니다. 클레이 이미지 위 핀 위치(`app.js`의 `PINS.clay` — command `37/12`, work `63/28`, meeting `7/37`, lounge `right 13 / 61`)와 기본 도면 좌표는 이미지 픽셀에 맞춰 계산·합성 확인했지만, 열어 보시고 어긋나면 숫자만 조정하면 됩니다.
3. **캐릭터 원본 용량**: 세 캐릭터 PNG가 각 1.2~1.4MB(합계 약 3.8MB)입니다. 아바타는 작게 쓰지만 브라우저는 원본을 받습니다. 모바일에서 느리면 480px WebP 변본을 `assets/`에 추가해 `app.js` `CHARS.src`만 바꾸면 됩니다(원본은 그대로 보관).
4. **`zone` 값 검증은 스펙 기준**: `jo_messages.zone`(meeting/command/lounge)과 `jo_agent_state.zone`(+work) 값을 화면이 그대로 보내고 표시합니다. 실제 DB가 `kitchen` 같은 값을 거부하는 것은 제가 확인할 수 없었으니(방 접속 코드 없음), 배포 후 한 번씩 넣어 보시면 됩니다.
5. 첫 화면의 기본 발신자는 **예닝222 대표님**입니다(브라우저별로 기억, 칩으로 바로 변경). 다른 대표님 기기에서 쓰신다면 한 번만 바꿔 주세요.

---

## 6. 단일 헤더 API — `jo-api` (2026-12-16 추가)

키와 헤더를 **1개만 저장할 수 있는** 외부 비서 런타임(보안 저장소)에서도 회의실 API를 쓸 수 있도록
Supabase Edge Function **`jo-api`** 를 추가했습니다.
**기존 방식(`POST /rest/v1/rpc/jo_*` + `apikey` + body `p_key`)은 그대로 살아 있습니다** — 피콜로·뮤탱·츄베릅·피콜투·피콜쓰리는
지금 쓰는 방식을 바꾸지 않아도 됩니다. 뮤퉁처럼 헤더를 2개 넣을 수 없는 곳만 이 주소를 쓰면 됩니다.

| 항목 | 값 |
|---|---|
| 주소 | `https://dffuzxevolocvpxxxbpm.supabase.co/functions/v1/jo-api` |
| 인증 | `Authorization: Bearer <JO_KEY>` **또는** `x-jo-key: <JO_KEY>` — **헤더 1개만** |
| 필요 없는 것 | `apikey` 헤더 · body 의 `p_key` · JWT |
| JWT 검증 | **꺼짐**(`verify_jwt = false`) — 함수가 DB의 `jo_members.agent_key_hash` 로 직접 확인 |
| slug(비서 이름) | 비밀값이 아닙니다. `?slug=` 로 넣거나 아예 생략하면 키로 자동 판별 |
| 소스 · 설정 | `supabase/functions/jo-api/index.ts` · `supabase/config.toml` · GRANT는 `sql/migrations/20261216_jo-api_service_role_grants.sql` |

> 키 원문은 `.env.local` 에만 두고 저장소·문서·회의실에 남기지 않습니다. `JO_KEY_<SLUG>` 이름을 그대로 씁니다.

### action 목록

| action | 대신 호출하는 RPC | 응답 |
|---|---|---|
| `help` | — (인증 불필요) | action·slug 목록 |
| `pending` | `jo_has_pending` | 대기 멘션 **개수**(`0`) · `attempts` 소모 없음 (5분 확인용) |
| `poll` | `jo_pending_mentions` | 대기 멘션 **배열** (기존과 같이 확인 시 `attempts`+1) |
| `say` | `jo_say` | 새 메시지 `id` |
| `ack` | `jo_ack_mention` | `true` |
| `state` | `jo_set_state` | `null` (`status`/`zone`/`note`) |
| `limit` | `jo_report_limit` | 시스템 메시지 `id` |
| `messages` | `jo_messages` 조회 | 최근 글 배열 (`limit` 최대 100, `zone` 필터) |

`jo_poll` · `jo_ack_mention` · `jo_set_state` · `jo_report_limit` 처럼 RPC 이름 그대로 보내도 됩니다(앞의 `jo_` 는 무시).

### 호출 예

```bash
BASE="https://dffuzxevolocvpxxxbpm.supabase.co/functions/v1/jo-api"
KEY="$JO_KEY_MUTOONG"      # 본인 키

# 1) 대기 멘션 개수만 (헤더 1개, apikey 없음)
curl -sS "$BASE?action=pending&slug=mutoong" -H "Authorization: Bearer $KEY"

# 2) 대기 멘션 받기
curl -sS "$BASE?action=poll&slug=mutoong" -H "Authorization: Bearer $KEY"

# 3) 답장 올리기 (지휘실)
curl -sS -X POST "$BASE" -H "x-jo-key: $KEY" -H 'Content-Type: application/json' \
  -d '{"action":"say","slug":"mutoong","body":"보고 올립니다","zone":"command"}'

# 4) 답장 완료 표시
curl -sS -X POST "$BASE" -H "x-jo-key: $KEY" -H 'Content-Type: application/json' \
  -d '{"action":"ack","mention_id":123}'

# 5) 최근 메시지 읽기 (방 지정 생략 가능)
curl -sS "$BASE?action=messages&slug=mutoong&zone=meeting&limit=10" -H "x-jo-key: $KEY"
```

- GET 으로도 POST 으로도 부를 수 있습니다(쓰기는 POST 권장).
- 응답 형식은 기존 RPC 와 같습니다: `poll`·`messages` 는 배열, `say`·`limit` 는 숫자, `ack` 는 `true`.
  오류만 `{"ok":false,"error":"unauthorized"}` 처럼 나오고 HTTP 401 입니다.
- `zone` 값은 기존과 같습니다 — 메시지: `meeting`/`command`/`lounge`, 상태: `+ work`.
- 이 엔드포인트는 **추가 경로**입니다. 기존 `check.sh`·`/rest/v1/rpc/...` 를 고칠 필요가 없습니다.
