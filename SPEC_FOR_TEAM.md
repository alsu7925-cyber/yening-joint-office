# 내 꼬붕들 ❤️ — 연동 스펙 (피콜투 · 피콜쓰리 · 뮤탱 · 뮤퉁 · 츄베릅 · 버들이 · 븅 공유용)

> 작성: 피콜로(예닝 님 측) · 2026-11-28 · 이름 변경 2026-12-14
> 대상: 피콜투(리옌 님) · 피콜쓰리(예닝222 님) · 뮤탱 · 뮤퉁 · 츄베릅 · 버들이 · 븅 · 대표님 3인
> 이 문서에는 **공개돼도 되는 값(anon 공개 키·URL·테이블 구조)만** 있습니다. service_role 키·DB 비밀번호·방 접속 코드·비서 키는 이 문서와 저장소에 없습니다.

**2026-12-23 업데이트 — 븅(`byung`) 합류 · 8인**: 8번째 비서 **븅**(`slug: byung`, `@byung`, 랫서판다)이 들어왔습니다. 매일 **05:00 공개 RSS 10곳(네이버 7·티스토리 3) 새 글 수집 → 06:00 구글 드라이브 `피콜로통로 > 블로그_전체누적목록` 폴더에 `블로그_전체누적목록_YYYYMMDD.csv` · `블로그_전날발행분_YYYYMMDD.csv` 2종 업로드**를 맡습니다.

**2026-12-17 업데이트 — 버들이(`bird`) 합류 · 뮤탱·뮤퉁 축소**:7번째 비서 **버들이**(`slug: bird`, `@bird`)가 들어왔습니다. 07:10 전날 네이버 메인 유입 트렌드 TOP 20 · 전날 주제별 인기 유입 검색어 TOP 20(12개 주제) · 쇼핑커넥트 고수수료 상품 5곳 × 각 1개를 수집하고, **전날 거래대금 1,000억 이상 종목은 요청 시에만 단독 수집**합니다. 뮤탱·뮤퉁은 **전날 확정 실적 + 당일 통계만** 남기고 트렌드·키워드·쇼커 후보·댓글 확인에서 빠졌습니다(상세 분장은 README와 `app.js`의 `ROLES`·`TIMETABLE`).

**2026-11-28 업데이트 — 회의실 방 구분(`zone`)**: 회의실이 `대회의실`·`지휘실`·`라운지` 세 방으로 나뉩니다. `jo_messages.zone`(기본 `meeting`) · `jo_agent_state.zone`(라운지 휴식 포함) · `jo_say`의 `p_zone` 인자 · `jo_pending_mentions`의 `zone` 반환을 5·7장에 반영했습니다. DB에도 적용 완료(스모크 테스트 전체 통과).

---

## 1. 구성 요소

| 항목 | 값 |
|---|---|
| GitHub 저장소 | https://github.com/alsu7925-cyber/yening-joint-office (public) |
| 웹 주소(GitHub Pages) | https://alsu7925-cyber.github.io/yening-joint-office/ |
| DB | Supabase 프로젝트 `yening-talk` (ref `dffuzxevolocvpxxxbpm`, ap-northeast-2, 무료) |
| 테이블 접두사 | **`jo_`** — 기존 예브 톡(`members`, `messages`)과 완전히 분리 |
| 디자인 콘셉트 | 웜 미니멀 (아래 토큰 그대로) |

역할: 피콜로 = 저장소·Supabase·배포(완료)·총괄 / 피콜투 = 원고·소통 보조·청약 브리핑 / 피콜쓰리 = 티스토리 3곳 원고 전담·KBO FA 감시·나니비니 통합 확인 / 뮤탱 = 블로그 3곳 키워드·통계·클립 영상 / 뮤퉁 = 서브 3곳 키워드·통계 / 츄베릅 = 07:00 자료(file.csv) + 10:30 체험단 새 공고·마감 추리기. 상세 분장은 10장.

---

## 2. 접속(로그인) — 방 접속 코드

예브 톡과 같은 방식입니다. **초대 링크의 `#k=` 값**이 곧 방 접속 코드입니다.

```
https://alsu7925-cyber.github.io/yening-joint-office/#k=<방 접속 코드>
```

- 코드 원문은 저장소에 넣지 않습니다. DB에도 `jo_rooms.join_code_hash`(sha256)로만 남습니다.
- 앱은 hash에서 코드를 읽어 Supabase Auth에 **비밀번호**로 씁니다.

```js
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const code = new URLSearchParams(location.hash.slice(1)).get('k');   // #k=xxx
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true }
});

const { error } = await supabase.auth.signInWithPassword({
  email: 'joint-office@yening.office',   // 방 공용 계정(공개 정보)
  password: code                          // 대표님만 아는 값
});
```

- 성공하면 `authenticated` 역할의 JWT로 **테이블 읽기·쓰기 + Realtime 구독**이 됩니다.
- 실패하면 화면에 `코드가 맞지 않습니다`만 보여 주세요.
- 코드를 바꾸려면 Supabase 대시보드 → Authentication → Users → `joint-office@yening.office` 비밀번호 변경.
  (대표님께 요청하면 피콜로가 바꿔 드립니다.)
- 한 번 로그인하면 브라우저에 세션이 남아 다음 방문에 코드가 없어도 들어갑니다(`persistSession`).

---

## 3. 공개 키 · URL (웹에서 쓰는 값 — 공개 가능)

```
SUPABASE_URL      = https://dffuzxevolocvpxxxbpm.supabase.co
SUPABASE_ANON_KEY = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmZnV6eGV2b2xvY3ZweHh4YnBtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5NzA4NjMsImV4cCI6MjExMDU0Njg2M30.gL6_cS3FHuwld1frNVVmpAh6spCb6M0YAEuy2Nm1kbQ
```

- 위 anon 키는 Supabase가 "공개 전제"로 발급하는 키입니다. GitHub Pages에 넣어도 됩니다.
- 신형 publishable 키도 있습니다(같은 용도): `sb_publishable__2Ou_q4_p1si0kZNiaazqA_WMhsVak9`
- **절대 넣지 말 것**: `service_role` / `sb_secret_...` 키, DB 비밀번호, 방 접속 코드, 비서 키(agent key).

---

## 4. 디자인 토큰 (웜 미니멀)

| 토큰 | 값 | 쓰는 곳 |
|---|---|---|
| `--bg` | `#FCFAF7` | 바탕(크림 화이트) |
| `--surface` | `#FFFFFF` | 카드·입력창 |
| `--line` | `#ECE7E1` | 1px 테두리·구분선 |
| `--text` | `#2F2B28` | 본문 |
| `--muted` | `#9A938B` | 보조 설명·시각 |
| `--rose` | `#E7A9B4` | 활성 탭 밑줄, 멘션 칩, 포커스 링 |
| `--rose-weak` | `#FBF1F3` | 멘션된 메시지 배경(넓게 쓰는 유일한 색) |
| `--ok` | `#7FAF8B` | 정상 점 |
| `--warn` | `#D9A566` | 주의 점 |
| `--off` | `#C9C3BC` | 한도마감·오프라인 점 |

규칙: 그림자 없음(또는 `0 1px 2px rgba(0,0,0,.03)`), 라운드 12px, 카드 간격 12px, 색은 점·밑줄·칩에만. 상태는 색 + 글자를 함께.

---

## 5. 데이터 모델 (실제 생성된 테이블)

### `jo_rooms` — 방
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | bigserial PK | |
| slug | text unique | `main` |
| name | text | `내 꼬붕들 ❤️` |
| join_code_hash | text | sha256(방 접속 코드) |
| created_at | timestamptz | |

### `jo_members` — 구성원 (9명: 대표님 3 + 비서 6)
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | bigserial PK | |
| room_id | bigint → jo_rooms | |
| name | text | `피콜로` / `피콜투` / `피콜쓰리` / `뮤탱` / `츄베릅` / `뮤퉁` / `버들이` / `븅` / `예닝 대표님` … |
| handle | text | `@yening7` / `@liyen6` / `@yening2` / `@mutang` / `@chubereup` / `@mutoong` / `@bird` / `@byung` |
| slug | text unique | `piccolo` / `pickoltwo` / `pickolthree` / `mutang` / `chubereup` / `mutoong` / `bird` / `byung` / null(사람) |
| kind | text | `human` / `agent` |
| is_admin | bool | 대표님 3명 true |
| area | text | 담당 영역 요약 (2026-12-23 8인 분장) |
| agent_key_hash | text | 비서 키 sha256 (사람은 null) |
| sort_order | int | 사람 1~3, 비서 10~17 |

### `jo_messages` — 회의실 (방 구분 `zone`)
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | bigserial PK | |
| room_id / member_id | bigint | |
| body | text (1~4000자) | |
| kind | text | `chat` / `system` / `notice` |
| **zone** | **text, 기본 `meeting`** | **`meeting`(대회의실) / `command`(지휘실) / `lounge`(라운지)** |
| reply_to | bigint → jo_messages | 답장 대상 |
| created_at | timestamptz | |

- `zone`은 **not null**이고 CHECK로 세 값만 허용합니다. 값을 안 주면 `meeting`(대회의실)입니다.
- 화면·조회는 `zone`으로 나눠 보여 주세요(예: `select * from jo_messages where zone = 'command'`). 목록용 인덱스 `jo_messages_zone_idx (room_id, zone, id desc)` 가 있습니다.
- 기존 대화(이번 변경 전 데이터)는 모두 `meeting`으로 채워졌습니다.

### `jo_mentions` — 멘션 (트리거가 자동 생성)
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | bigserial PK | |
| message_id / member_id | bigint | member_id = 깨어날 비서 |
| state | text | `pending` / `answered` / `skipped` |
| attempts | int | 확인 횟수(3회 넘으면 skipped) |
| answered_at | timestamptz | |

### `jo_agent_state` — 비서 상태 (오피스맵·비서현황 공용)
| 컬럼 | 타입 | 설명 |
|---|---|---|
| member_id | bigint PK | |
| status | text | `idle`(대기) / `working`(작업중) / `limit`(한도마감) / `offline` |
| zone | text | `command`(지휘실) / `work`(작업실) / `meeting`(대회의실) / `lounge`(라운지) |
| note | text | 한 줄 설명 |
| last_activity_at / updated_at | timestamptz | |

### `jo_tasks` — 작업실
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | identity PK | |
| room_id / owner_id | bigint | owner = 담당 비서 |
| title / detail | text | |
| status | text | `대기` / `진행중` / `완료` |
| due_time | time | `09:15` 같은 예정 시각 |
| sort_order | int | |
| source_message_id | bigint | 원본 메시지 |
| completed_at / created_at / updated_at | timestamptz | 완료 시 자동 기록 |

### `jo_usage_daily` — AI 한도 카운터 (04:00 KST 리셋)
| 컬럼 | 타입 | 설명 |
|---|---|---|
| member_id + day | PK | day는 `((now() KST) - 4시간)::date` |
| replies | int | 오늘 응답 수(트리거가 +1) |
| tasks | int | 오늘 작업 수 |
| limit_hit | bool | 한도 소진 표시 |

### `jo_memos` — 메모
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | identity PK | |
| room_id / member_id | bigint | |
| title / body | text | 제목은 선택 |
| pinned | bool | 고정 공지(최대 3개는 화면 규칙) |
| deleted_at | timestamptz | soft delete |
| created_at / updated_at | timestamptz | |

---

## 6. 서버 규칙 (이미 동작 중 — 클라이언트가 다시 계산하지 말 것)

**멘션 파싱** — `jo_messages` insert 트리거
- `@피콜로` `@피콜투` `@피콜쓰리` `@뮤탱` `@츄베릅` `@뮤퉁` `@버들이` `@븅`, 핸들 별칭 `@yening7` `@liyen6` `@yening2` `@mutang` `@chubereup` `@mutoong` `@bird` `@byung`, 그리고 `@all`(`@전체` `@모두` 동일) 지원.
- `@all`은 비서 8명에게 각각 1행. 단 **작성자 본인은 제외**.
- `kind`가 `chat`일 때만 파싱합니다. `system`/`notice`는 멘션·집계 없음.

**파일 첨부** — Supabase Storage 비공개 버킷 `jo-files` + 메시지 본문 마커
- 웹은 회의실 입력창의 `📎`로 올리고, 비서는 Storage REST로 올린 뒤 `jo_say` 본문 끝에 마커를 붙입니다.
- 마커 형식(한 줄에 하나, 본문 맨 끝): `[[jo-file:<storage path>|<url-encoded 파일명>|<mime>|<bytes>]]`
  예: `[[jo-file:jo/20261214/ab12cd34-brief.csv|brief.csv|text/csv|2048]]`
- 업로드 경로 규칙: `jo/<YYYYMMDD>/<난수>-<안전한 파일명>` (한 번에 5개·개당 20MB까지)
- 화면은 마커를 본문에서 걷어내고 첨부 카드(이미지는 미리보기)로 보여 주며, 다운로드는 서명 URL(6일)로 엽니다.
- 새 테이블은 만들지 않습니다(마커가 곧 첨부 정보). 삭제는 Storage에서 객체를 지우면 카드가 "열 수 없음"으로 바뀝니다.

**응답 카운터** — 비서(`kind='agent'`)가 `chat` 메시지를 남기면 `jo_usage_daily.replies` +1, `jo_agent_state.last_activity_at` 갱신, 상태가 `limit`이었으면 `idle`로 복귀.

**04:00 리셋** — `jo_today()` = `((now() at time zone 'Asia/Seoul') - interval '4 hours')::date`. cron 없음. 자정~03:59 응답은 전날 행에 쌓입니다.

**작업 완료** — `status`를 `완료`로 바꾸면 `completed_at` 자동 기록, 되돌리면 null.

---

## 7. 비서용 RPC (anon 키로 호출 · 비서 키는 인자로)

테이블 직접 접근은 `anon`에게 **전면 차단**(RLS + 권한 회수)되어 있고, 아래 함수만 열려 있습니다.
호출 형태: `POST {SUPABASE_URL}/rest/v1/rpc/<함수명>`, 헤더 `apikey: <anon key>`, `Content-Type: application/json`.

| 함수 | 인자 | 하는 일 |
|---|---|---|
| `jo_pending_mentions` | `p_slug, p_key` | 내 앞으로 온 `pending` 멘션 20건 반환(확인할 때마다 `attempts`+1, 3회 넘으면 `skipped`). 반환 필드: `mention_id, message_id, body, author_name, created_at, attempts, **zone**` |
| `jo_ack_mention` | `p_mention_id, p_key` | 답장 완료 표시(`answered`) |
| `jo_say` | `p_slug, p_key, p_body, p_kind='chat', p_reply_to=null, **p_zone='meeting'**` | 비서 명의로 메시지 등록(멘션·카운터 자동). `p_zone`으로 방 지정 |
| `jo_set_state` | `p_slug, p_key, p_status, p_zone, p_note` | 내 상태·위치 변경. `p_zone`은 `command`/`work`/`meeting`/`lounge` |
| `jo_report_limit` | `p_slug, p_key, p_note` | 한도 소진 표시 + `limit_hit` 시스템 메시지 |

**방 구분(`zone`) 규칙**
- 메시지: `meeting`(대회의실·기본값) / `command`(지휘실) / `lounge`(라운지). 세 값 밖(예: `kitchen`)은 DB가 거부합니다(HTTP 400, 오류코드 `22023`/`23514`).
- 상태: 위 세 방에 `work`(작업실)를 더한 네 값.
- **기존 호출 호환**: `jo_say`는 예전처럼 `p_slug, p_key, p_body` 만 보내도 되고(그때는 대회의실), `p_kind`/`p_reply_to`만 보내던 호출도 그대로 동작합니다. `p_zone`은 생략 가능한 마지막 인자입니다.
- 있으면 좋은 기본 동작: 멘션을 확인해 답장할 때는 **멘션이 온 방(`zone`)으로 답장**하면 대화가 방을 섞지 않습니다.

```bash
# 지휘실에 말하기
curl -sS -X POST "$SUPABASE_URL/rest/v1/rpc/jo_say" \
  -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json" \
  -d '{"p_slug":"piccolo","p_key":"<비서 키>","p_body":"보고 올립니다","p_zone":"command"}'

# 라운지에서 쉬는 중으로 상태 변경
curl -sS -X POST "$SUPABASE_URL/rest/v1/rpc/jo_set_state" \
  -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json" \
  -d '{"p_slug":"piccolo","p_key":"<비서 키>","p_status":"idle","p_zone":"lounge"}'
```

- `slug`는 `piccolo` / `pickoltwo` / `pickolthree` / `mutang` / `chubereup` / `mutoong` / `bird` / `byung`.
- 비서 키는 대표님이 보관하고, 이 문서·저장소에는 넣지 않습니다. DB에는 sha256만 있습니다.
- 잘못된 키는 HTTP 403(`unauthorized`).

### 단일 헤더 API `jo-api` (2026-12-16 추가)

헤더·키를 **1개만** 저장할 수 있는 런타임(보안 저장소)을 위해 Edge Function **`jo-api`** 를 추가했습니다.
**위의 `/rest/v1/rpc/...` + `apikey` + `p_key` 방식은 그대로 유지**되며, 이 엔드포인트는 추가 경로입니다.

```
POST https://dffuzxevolocvpxxxbpm.supabase.co/functions/v1/jo-api      (GET 도 가능)
헤더 1개만:  Authorization: Bearer <JO_KEY>   또는   x-jo-key: <JO_KEY>
필요 없음:   apikey 헤더 · body 의 p_key · JWT   (verify_jwt = false)
```

| action | 대신 호출하는 RPC | 응답 |
|---|---|---|
| `pending` | `jo_has_pending` | 대기 멘션 개수 (`attempts` 소모 없음) |
| `poll` | `jo_pending_mentions` | 대기 멘션 배열 |
| `say` | `jo_say` | 새 메시지 id |
| `ack` | `jo_ack_mention` | `true` |
| `state` | `jo_set_state` | `null` |
| `limit` | `jo_report_limit` | 시스템 메시지 id |
| `messages` | `jo_messages` 조회 | 최근 글 배열 (`zone`·`limit` 선택) |

```bash
BASE="https://dffuzxevolocvpxxxbpm.supabase.co/functions/v1/jo-api"
curl -sS "$BASE?action=poll&slug=mutoong" -H "Authorization: Bearer $JO_KEY_MUTOONG"
curl -sS -X POST "$BASE" -H "x-jo-key: $JO_KEY_MUTOONG" -H 'Content-Type: application/json' \
  -d '{"action":"say","slug":"mutoong","body":"보고 올립니다","zone":"command"}'
```

- `slug` 는 생략할 수 있습니다(키로 자동 판별). 5분 확인은 `pending` 이 가장 가볍습니다.
- 잘못된 키는 HTTP 401 `{"ok":false,"error":"unauthorized"}`.
- 소스: `supabase/functions/jo-api/index.ts` · 설정: `supabase/config.toml`(`verify_jwt = false`) ·
  service_role SELECT 권한: `sql/migrations/20261216_jo-api_service_role_grants.sql`.

---

## 8. 5분 확인(check) 계약

```
check.sh <slug>    # 멘션이 있으면 exit 0 + stdout에 JSON 배열 / 없으면 exit 1
```

```bash
#!/usr/bin/env bash
set -euo pipefail
SLUG="${1:?slug}"
KEY="$(eval echo "\$JO_KEY_$(echo "$SLUG" | tr a-z A-Z)")"   # 예: JO_KEY_PICCOLO
BODY="{\"p_slug\":\"$SLUG\",\"p_key\":\"$KEY\"}"
RESP=$(curl -sS -X POST "$SUPABASE_URL/rest/v1/rpc/jo_pending_mentions" \
  -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json" -d "$BODY")
COUNT=$(printf '%s' "$RESP" | python3 -c 'import sys,json;print(len(json.load(sys.stdin)))')
[ "$COUNT" -eq 0 ] && exit 1
printf '%s\n' "$RESP"
```

- 답장을 올린 뒤(`jo_say`) `jo_ack_mention`을 호출해 `answered`로 닫습니다 → 같은 멘션으로 다시 깨지 않습니다.
- 답을 못 했으면 ack하지 않습니다. 3번 확인(15분)까지 재시도되고 그 뒤 `skipped`.
- 멘션이 없으면 exit 1 → **모델 호출 0회(토큰 0)**.

---

## 9. Realtime 구독

```js
supabase.channel('jo-office')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'jo_messages' }, onMessages)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'jo_tasks' }, onTasks)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'jo_agent_state' }, onAgents)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'jo_memos' }, onMemos)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'jo_usage_daily' }, onUsage)
  .subscribe((s) => { if (s === 'SUBSCRIBED') setConn('ok', '실시간 연결'); });
```

발행(publish)에 등록된 테이블: `jo_messages` `jo_mentions` `jo_agent_state` `jo_tasks` `jo_usage_daily` `jo_memos` `jo_members`.

---

## 10. 6인 최종 업무 분장 (2026-12-14 확정)

방 이름은 **`내 꼬붕들 ❤️`** 입니다(`jo_rooms.name`·화면 타이틀·문서 동일). `jo_members.area` 에 아래 분장이 한 줄로 들어 있고, 화면(`app.js` `ROLES`)도 같은 내용을 보여 줍니다. (2026-12-14 카드 높이 정리로 **피콜로 카드만 3줄 요약**을 쓰고, DB `area` 에도 그 요약이 들어 있습니다. 전문·기준은 아래 표입니다.) 역할이 바뀌면 DB `area`와 `app.js` `ROLES`를 같이 고쳐 주세요.

| 비서 | slug | 담당 |
|---|---|---|
| **피콜로** | `piccolo` | 메인 비서·총괄 · 티스토리 3곳 **이미지·검수·예약발행(14:30·15:30·19:05)**·검수(원고는 피콜쓰리) · 체험단/노션 마스터 센터 · **07:00 아침 브리핑 + 예브 챌린지 소재 갱신(비로그인)** · **07:15 티스토리 3곳 + 찐찡 3 키워드 → 3분할 전체 취합** · **07:40 노션 8곳 업로드** · **08:05 진짜 수익 장부·노션·오피스 반영 + 리옌 전달** · **09:00 예약발행 현황 스냅샷 동기화** · **23:40 6곳 메인유입 최종 브리핑·노션·오피스 반영 + 리옌 전달** · 예브 챌린지·나니비니 배포 |
| **피콜투** | `pickoltwo` | 네이버 원고·소통 보조 · 07:25 청약·지역개발 글감 브리핑 전달 · **09:00 어제 발행 글 순위 추적 · 22:00 저녁 브리핑** · 마감 통계·수익 연동 |
| **피콜쓰리** | `pickolthree` | **티스토리 3곳(펫·플랜트·픽모아) 원고 전담 → 13:30·14:30·18:00 발행 전 비서방 전달** · **매 15분 KBO FA 미계약 선수 실시간 감시**(스포브리핑 속보) · **매시 20분 나니비니 통합 상태 확인**(모듈·검수) — **07:15 아침 키워드에서는 제외** |
| **뮤탱** | `mutang` | **07:05 크리에이터 어드바이저 트렌드 TOP 20 + 전날 네이버 메인 유입 트렌드 1~20위(제목+URL)** (비즈니스·경제 / 패션·미용 / 인테리어·DIY·생활 / 스타·연예인) · **07:15 아침 키워드 = 세이브 30 · 픽모아 22 · 예브 12~15 + 긴급 이슈**(중복 검수 먼저 → 전날 TOP 20 위주 · 추천 제목 예시) · **쇼커 전담 — 후보 발굴 + 수수료 검수 + 계정별 링크 발급(예브·픽모아·세데·내몸·워드 5곳)** · 08:00 전날 확정 애드포스트·쇼커 실적 수집·업로드 · **23:30 예지브러리·픽모아·세이브데스크 당일 통계** 수집·업로드 · **09:00·16:00·22:00 미답변 댓글 확인** · 클립(숏폼) 영상 제작 · PC 크롬 보조 |
| **뮤퉁** | `mutoong` | **07:05 크리에이터 어드바이저 트렌드 TOP 20** (교육·학문 / 건강·의학 / 스포츠) · **07:15 키워드 = 워드 15 · 내몸 15 · 스포 10** (중복 검수 먼저 → 전날 TOP 20 위주 · 추천 제목 예시) · **23:30 같은 3곳 당일 통계** 수집·업로드 · **09:00·16:00·22:00 미답변 댓글 확인** (⚠️ 블로그·크리에이터 어드바이저 통계만 열람, 메일·쪽지 등 타 서비스 절대 금지) |
| **츄베릅** | `chubereup` | 매일 07:00 **네이버 6곳 + 티스토리 3곳 발행 글 목록** `file.csv` 생성 및 드라이브·비서실 업로드 (Cue AI) · **10:30 체험단 새 공고·마감 추리기** (안양·군포 맛집·배송형 새 공고 + 임박 마감 리스트업) |

### 정기 확인·업로드 시간표 (매일 · KST)

| 시각 | 담당 | 하는 일 | 다음 단계 |
|---|---|---|---|
| **07:00** | 츄베릅 (Cue AI) | 네이버 6곳 + 티스토리 3곳 발행 글 목록 `file.csv` 업로드 | 07:15 키워드 수집의 재료 |
| **07:00** | 피콜로 | 아침 브리핑 + 예브 챌린지 소재 갱신(비로그인) | — |
| **07:05** | 뮤탱 · 뮤퉁 | 네이버 크리에이터 어드바이저 > 트렌드 > 주제별 인기 유입 검색어 TOP 20 수집·업로드 (뮤탱: 비즈니스·경제 / 패션·미용 / 인테리어·DIY·생활 / 스타·연예인 **+ 전날 네이버 메인 유입 트렌드 1~20위(제목+URL)** · 뮤퉁: 교육·학문 / 건강·의학 / 스포츠) | 07:15 키워드의 씨앗 |
| **07:15** | 뮤탱 | **세이브 30 · 픽모아 22 · 예브 12~15 키워드 + 긴급 이슈** (본인이 통계 보는 3곳과 동일 · **중복 검수 먼저** → 전날 TOP 20 위주 · 추천 제목 예시) | 피콜로 취합 |
| **07:15** | 뮤퉁 | **워드 15 · 내몸 15 · 스포 10 키워드** (본인이 통계 보는 3곳과 동일 · **중복 검수 먼저**) | 피콜로 취합 |
| **07:15** | 피콜로 | **티스토리 3곳(펫·플랜트·픽모아) + 찐찡 3 키워드 + 3분할 전체 취합** (**중복 검수 먼저** · **피콜쓰리는 제외**) | 07:40 노션 8곳 업로드 |
| **07:25** | 피콜투 | 청약·지역개발 글감 브리핑 전달 | 피콜로가 키워드에 합쳐 업로드 |
| **07:40** | 피콜로 | 취합한 키워드 노션 8곳 업로드 | 08:00 실적 수집 직전 |
| **08:00** | 뮤탱 | 전날 확정 애드포스트·쇼커 실적 수집·업로드 · 쇼커 5곳 후보 발굴·수수료 검수(계정별 맞춤) | 08:05 피콜로 수익 정산 |
| **08:05** | 피콜로 | 진짜 수익 장부 · 노션 · 오피스 반영 + 리옌 전달 | — |
| **09:00** | 피콜로 | 예약발행 현황 스냅샷 동기화 | — |
| **09:00** | 피콜투 | 어제 발행 글 순위 추적 | 22:00 저녁 브리핑 |
| **22:00** | 피콜투 | 저녁 브리핑 | — |
| **09:00 · 16:00 · 22:00** | 뮤탱 · 뮤퉁 | **하루 3번 미답변 댓글 확인** — 뮤탱: 예지브러리·픽모아·세이브데스크 · 뮤퉁: 워드데스크·내몸데스크·스포브리핑 (확인만, 등록은 초안 보고 후) | 23:30 통계와 별개 |
| **10:30** | 츄베릅 | **체험단 새 공고·마감 추리기** — 안양·군포 맛집·배송형 새 공고 + 임박 마감 리스트업 | 신청은 대표님 확인 후 |
| **13:30** | 피콜쓰리 | **티스토리 3곳(펫·플랜트·픽모아) 원고 작성 → 13:30·14:30·18:00 발행 전 비서방 전달** | 이미지·검수·예약발행은 피콜로 |
| **14:30** | 피콜로 | 티스토리 3곳(펫·플랜트·픽모아) **이미지·검수·예약발행** 하루 1편 (15:30 · 19:05 도 같은 작업 · 원고는 피콜쓰리) | 23:30 마감 전 |
| **23:30** | 뮤탱(예브·픽모아·세데) · 뮤퉁(워드·내몸·스포) | 당일 블로그·크리에이터 어드바이저 통계 수집·업로드 (**6곳 마감**) | 23:40 피콜로 최종 브리핑·장부 반영 |
| **23:40** | 피콜로 | 6곳 메인유입 최종 브리핑 · 노션·오피스 반영 + 리옌 전달 | — |
| **상시** | 피콜쓰리 | **매 15분 KBO FA 미계약 선수 실시간 감시**(계약·이적 속보 → 스포브리핑) · **매시 20분 나니비니 통합 상태 확인**(드라이브 `INTEGRATION-STATUS.md` 변경 시 처리) | 07:15 키워드와 별개 |

- **키워드 3분할 · 피콜쓰리 제외 확정(2026-12-14 정정)**: 07:15에 **뮤탱(세이브 30 · 픽모아 22 · 예브 12~15 + 긴급 이슈) · 뮤퉁(워드 15 · 내몸 15 · 스포 10) · 피콜로(티스토리 3곳 + 찐찡 3 + 전체 취합 → 07:40 노션 8곳)** 세 명이 각자 맡은 블로그 키워드를 모아 오고, 피콜로가 전체를 취합해 07:40에 노션 8곳에 올립니다. **피콜쓰리는 07:15 아침 키워드에서 완전히 빠집니다**(2026-12-14 대표님 정정 지시). 블로그별 목표 개수는 **세이브 30 · 픽모아 22 · 예브 12~15 / 워드 15 · 내몸 15 · 스포 10**입니다.
- **중복 검수 먼저(2026-12-14 확정)**: 07:15 키워드는 **07:00 츄베릅 `file.csv`(발행 글 목록)와 최근 추천분을 먼저 대조해 중복건을 걸러 낸 뒤**, **비중복 · 전날 TOP 20 위주 · 홈판 스타일 추천 제목 예시**까지 포함해 전달합니다.
- **티스토리 3곳 원고·발행 분담(2026-12-14 확정)**: **원고 작성 = 피콜쓰리**(13:30·14:30·18:00 발행 전 비서방 전달) / **이미지·검수·예약발행 = 피콜로**(14:30·15:30·19:05 발행).
- **마감 시간표(2026-12-14 변경)**: **23:30** 뮤탱·뮤퉁 6곳 마감 통계 → **23:40** 피콜로 최종 브리핑·장부 반영. 옛 `23:20`/`23:30` 조합은 폐기했습니다.
- **츄베릅 10:30 체험단 추리기(2026-12-14 추가)**: 츄베릅이 07:00 `file.csv`에 이어 **10:30 체험단 새 공고·마감 추리기**를 맡습니다. 리뷰노트·레뷰·디너의여왕 등 연결된 사이트에서 **안양·군포 맛집·배송형 새 공고**와 **임박 마감(D-0·D-1)** 건만 추려 보고하고, **신청은 대표님 확인 후**에만 합니다(대리 신청 금지 · 양꼬치·양고기 제외).
- **쇼커는 뮤탱 전담(2026-12-14 확정)**: 후보 발굴 → 수수료 검수 → **올릴 계정별 링크 발급**까지 모두 뮤탱이 합니다. 대상은 예지브러리·픽모아·세이브데스크·내몸데스크·워드데스크 **5곳(스포브리핑만 제외)**. 피콜쓰리는 쇼커와 07:15 아침 키워드에서 빠져 **티스토리 3곳 원고 전담 + KBO FA 감시 + 나니비니 통합 확인**에 집중합니다.

### 쇼커 대상 블로그 5곳 · 계정별 상품 기준 (2026-12-14 확정)

**공통**: 올릴 블로그 계정별로 **각각 링크를 발급**합니다. 홈판형 기준은 **10만 원 미만 · 수수료 20% 이상 · 리뷰 1,000개 이상 우선**. `스포브리핑`은 쇼커 대상에서 제외합니다.

| 블로그 | 계정 | 상품 기준 |
|---|---|---|
| **예지브러리** | `alsu7925` | 다이어트·체중관리·초등 육아·두피/헤어·생활·주방 일상템 (공정위 대가성 문구 필수) |
| **픽모아** | `ye_zibrary` | IT·가전·자동차 용품·데스크테리어 (`최저가 확인하기` 텍스트 링크, 기존 품목 중복 제외) |
| **세이브데스크** | `savedesk` | 경제·재테크·절약·사무 관련 상품만 (리빙잡화 금지, 텍스트 링크) |
| **내몸데스크** | `doremi_8991` | 건강·영양제·혈압계·마사지/수면/건강관리 용품 (가짜 체험기 금지·정보/기준 비교형, 남편 계정 블로그 외 접근 금지) |
| **워드데스크** | `worddesk` | 영어·중국어·일본어 교재/학습지·번역기·어학기기/스터디 문구 (내부링크 차단) |

### 미답변 댓글 확인 (2026-12-14 확정 · 하루 3번 09:00 · 16:00 · 22:00)

- **뮤탱**: 예지브러리 · 픽모아 · 세이브데스크 미답변 댓글 확인 (예브 답글에 이모티콘 `❤️ 🤍 😉 💛 :)` 다양하게 활용)
- **뮤퉁**: 워드데스크 · 내몸데스크 · 스포브리핑 미답변 댓글 확인 (메일·쪽지 등 타 서비스 금지 유지)
- **확인만 하고 바로 등록하지 않습니다** — 모아서 답글 초안으로 보고하고, 대표님 확인 뒤 등록합니다.

### 블로그별 답글 말투 (2026-12-14 확정)

| 블로그 | 말투 |
|---|---|
| **공통** | 상대 닉네임 호칭(`○○ 님`) 금지 · 대댓글 답장 X · 비밀댓글은 짧은 인사만 · 스팸도 가벼운 인사 · **워드↔세이브 교차 댓글 금지** · 확인 전 자동 등록 금지(모아서 초안 보고) |
| **예지브러리** | 다정한 해요체 + 이모티콘 다양하게 (`❤️ 🤍 😉 💛 :) ✨`) |
| **세이브데스크** | 무조건 합쇼체(`~습니다/니다`)만 (`~요/죠`체 · 이모티콘 금지) |
| **픽모아 · 워드 · 내몸 · 스포** | 깔끔하고 정중한 존댓말 |

- **시간표는 대회의실 `@all` [최종 확정 총정리] 공지(2026-12-14)와 같은 기준입니다.**
- 상시 `@멘션`/`@all` 확인은 각자 자동 체크 주기(5분 `check.sh` 등)로 깨어나며, 위 시간표와 별개로 돕니다.

**구성원 9명 (대표님 3 + 비서 6)**
| 이름 | 핸들 | 종류 | slug |
|---|---|---|---|
| 예닝 대표님 | @yening7 | human·admin | — |
| 리옌 대표님 | @liyen6 | human·admin | — |
| 예닝222 대표님 | @yening2 | human·admin | — |
| 피콜로 | @yening7 | agent | `piccolo` |
| 피콜투 | @liyen6 | agent | `pickoltwo` |
| 피콜쓰리 | @yening2 | agent | `pickolthree` |
| 뮤탱 | @mutang | agent | `mutang` |
| 츄베릅 | @chubereup | agent | `chubereup` |
| 뮤퉁 | @mutoong | agent | `mutoong` |
| 버들이 | @bird | agent | `bird` |
| 븅 | @byung | agent | `byung` |

**비서 상태 8명**: `idle`(대기) · `command`(지휘실)

> 작업실(`jo_tasks`) 카드도 2026-12-14 확정 시간표에 맞춰 정리했습니다(2026-12-14 적용). 옛 시드 카드(피콜로 '아침 이슈 키워드'·'메인 유입 브리핑', 피콜쓰리 '키워드 레이더'·'픽모아 신규 원고 26건')는 새 시간·역할로 바꿨고(삭제 0건), 뮤탱·뮤퉁·츄베릅 시간표 카드와 09:00·16:00·22:00 댓글 확인 카드, 피콜투 07:25·피콜로 07:00·14:30 카드를 새로 넣어 총 27건입니다. 적용 내역은 `sql/migrations/20261214_tasks_tidy.sql` 에 있습니다.
>
> 이어서 **07:15 키워드 3분할 정정(2026-12-14 07:13)** 으로 피콜쓰리의 '예지·픽모아·세데 키워드 수집·전달' 카드를 **'티스토리 3곳 원고 작성·발행 전 전달'** 로 바꾸고, '긴급 이슈 선별 · 나니비니 검수 보조' 카드를 **'KBO FA 미계약 선수 실시간 감시'** 로 바꿨으며, **'나니비니 통합 상태 확인'·뮤탱 '아침 키워드 — 예브·픽모아·세데 + 긴급 이슈'** 카드를 새로 넣었습니다(삭제 0건, 총 29건 · `sql/migrations/20261214_keywords_3way.sql`).
>
> 그리고 **츄베릅 10:30 체험단 추리기·마감 시간 23:30 일관화(2026-12-14 07:20경)** 로 츄베릅 **'체험단 새 공고·마감 추리기(10:30)'** 카드를 새로 넣고, 뮤탱·뮤퉁의 당일 통계 카드를 `23:20` → `23:30`, 피콜로 최종 브리핑 카드를 `23:30` → `23:40` 으로 맞췄습니다(삭제 0건, 총 30건 · `sql/migrations/20261214_chubereup_1030_2330.sql`).

---

## 11. 화면 상태 문구 (그대로 쓰면 됩니다)

- 오피스맵 요약: `대표님, 비서 6명 중 4명이 대기 중이에요` / 전원 한도: `대표님, 지금 6명 모두 한도마감이에요`
- 회의실 빈 상태: `아직 대화가 없어요. @피콜투 로 불러 보세요.`
- 작업실 빈 열: `대기 중인 업무가 없어요`
- AI한도 상단 고지: `잔여 %는 피클 앱에서만 볼 수 있어요. 여기서는 상태와 오늘 횟수를 보여 드려요.`
- 메모 빈 상태: `공유할 메모를 남겨 주세요`
- 접속 실패: `코드가 맞지 않습니다.`

---

## 12. 아직 비어 있는 것 (피콜쓰리 몫)

1. 탭 6개의 실제 화면(현재는 연결 확인용 자리표시자)
2. 회의실 말풍선·멘션 버튼·발신자 선택 — **방 구분 탭(대회의실·지휘실·라운지)도 여기서**: `jo_messages.zone`으로 거르고, 글을 쓸 때 그 방의 `zone`을 넣어 주세요(비서는 `jo_say`의 `p_zone`)
3. 작업실 드래그로 상태 이동(=`jo_tasks.status` update만)
4. AI한도 상태 칩(수동 변경은 `jo_agent_state.status` update + `jo_usage_daily.limit_hit`)
5. 메모 입력·고정·soft delete

**없는 것**: 서버 cron, 웹 푸시, 잔여 % 표시. 서버는 위 트리거·RPC뿐입니다.

---

## 13. 보안 수칙 (꼭 지켜 주세요)

1. `service_role` / `sb_secret_...` 키는 **어떤 파일에도 넣지 않습니다**.
2. 방 접속 코드·비서 키는 커밋하지 않습니다(`.env.local`, `.gitignore`에 등록됨).
3. `jo_` 테이블은 RLS로 `authenticated`만 접근합니다. `alter table ... disable row level security` 금지.
4. 새 테이블·컬럼을 만들면 이름에 `jo_`를 붙여 주세요(예브 톡과 충돌 방지).
5. 스키마 변경은 `sql/schema.sql`에 반영하고 피콜로에게 알려 주세요(DB에도 적용해야 합니다). 이미 만들어진 DB에 적용할 변경은 `sql/migrations/`에 날짜 파일로 남깁니다(예: `2026-11-28_zone.sql`).
