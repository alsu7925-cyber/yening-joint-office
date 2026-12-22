/* ============================================================================
   🏢 내 꼬붕들 ❤️ — app.js
   · Supabase Auth(방 접속 코드)로 로그인한 authenticated 역할만 테이블을 읽고 쓴다.
   · 멘션 파싱·카운터·04:00 리셋은 전부 서버(트리거·RPC)가 한다. 화면은 그리기만 한다.
   · 공개 값(SUPABASE_URL · anon 키 · 방 계정 이메일)만 쓴다. 비밀값은 이 파일에 없다.
   ========================================================================== */

const CFG = Object.assign({
  supabaseUrl: '',
  supabaseAnonKey: '',
  roomEmail: 'joint-office@yening.office',
  roomSlug: 'main',
  supabaseModule: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm',
}, window.JO_CONFIG || {});

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const PAGE = 200;
const TZ = 9 * 3600e3;                       // Asia/Seoul
const LS = {
  sender: 'jo.sender',
  meeting: 'jo.meetingFilter',
  room: 'jo.meetingRoom',
  board: 'jo.boardFilter',
  map: 'jo.mapMode',
  motion: 'jo.motion',
};

const STATUS = {
  idle:    { key: 'idle',    label: '대기',     dot: 'ok'   },
  working: { key: 'working', label: '작업중',   dot: 'warn' },
  limit:   { key: 'limit',   label: '한도마감', dot: 'off'  },
  offline: { key: 'offline', label: '오프라인', dot: 'off'  },
};
const ZONE = {
  command: { key: 'command', label: '지휘실',   goto: 'agents'  },
  work:    { key: 'work',    label: '작업실',   goto: 'work'    },
  meeting: { key: 'meeting', label: '대회의실', goto: 'meeting' },
  lounge:  { key: 'lounge',  label: '라운지',   goto: 'meeting' },
};
const ZONE_ORDER = ['command', 'work', 'meeting', 'lounge'];

/* 회의실 탭의 방 구분(jo_messages.zone) — 작업실(work)은 채팅방이 아니다 */
const CHAT_ROOMS = [
  { key: 'all',     label: '전체' },
  { key: 'meeting', label: '대회의실' },
  { key: 'command', label: '지휘실' },
  { key: 'lounge',  label: '라운지' },
];
const CHAT_ZONES = ['meeting', 'command', 'lounge'];

/* 오피스맵 핀 위치(%) — 기본 도면 / 클레이 이미지. right 값을 주면 오른쪽 기준으로 붙는다. */
const PINS = {
  basic: {
    command: { left: 7,  top: 7 },
    work:    { left: 54, top: 7 },
    meeting: { left: 7,  top: 51 },
    lounge:  { right: 4, top: 51 },
  },
  clay: {
    /* assets/office-clay.jpg(정사각) 위 실제 방 안쪽에 라벨이 오도록 이미지 픽셀 기준으로 맞춤 */
    command: { left: 37, top: 12 },   // 뒤쪽 큰 책상·모니터 자리
    work:    { left: 72, top: 34 },   // 오른쪽 책상 구역
    meeting: { left: 17, top: 45 },   // 유리벽 대회의실 타원 테이블
    lounge:  { left: 62, top: 65 },   // 소파·라운드 테이블
  },
};

/* 3D 클레이 캐릭터 아바타 — 슬러그별 이미지와 얼굴 확대 값(작은 원 안에 얼굴이 오게) */
const CHARS = {
  piccolo:     { src: 'assets/piccolo_character.png',     size: '238%', x: '49.2%', y: '31.7%' },
  pickoltwo:   { src: 'assets/pickoltwo_character.png',   size: '238%', x: '48.2%', y: '39.4%' },
  pickolthree: { src: 'assets/pickolthree_character.png', size: '238%', x: '48.2%', y: '19.6%' },
  mutang:      { src: 'assets/mutaeng_character.png',     size: '238%', x: '47%',   y: '30%' },
  chubereup:   { src: 'assets/chubereup_character.png',   size: '238%', x: '46.5%', y: '24%' },
  mutoong:     { src: 'assets/mutoong_character.png',     size: '238%', x: '49.5%', y: '37%' },
  bird:        { src: 'assets/bird_character.png',        size: '238%', x: '50%',   y: '44%' },
  byung:       { src: 'assets/byung_character.png',       size: '206%', x: '47%',   y: '13%' },
};

/* 8인 업무 분장 (2026-12-23 븅 합류 · 랫서판다) — 비서현황 카드·상세 시트의 '담당 영역' 표시.
   DB jo_members.area 에도 같은 내용이 들어 있고, DB 값이 비어 있으면 이 맵을 쓴다. */
const ROLES = {
  piccolo: {
    title: '메인 비서 · 총괄',
    /* 2026-12-14: 카드 높이를 다른 비서와 맞추려고 3줄 요약으로 줄였다(전문은 README·SPEC 표). */
    items: [
      '티스토리 3곳 이미지·검수·예약발행(14:30·15:30·19:05) · 체험단·노션 · 예브 챌린지·나니비니',
      '07:00 브리핑 → 07:15 버들이 06:30 데이터로 키워드 추천·전체 취합 → 07:40 노션 8곳',
      '08:30 정산 · 09:00 스냅샷 · 23:40 최종 브리핑',
    ],
  },
  pickoltwo: {
    title: '네이버 원고·소통 보조',
    items: [
      '07:25 청약·지역개발 글감 브리핑',
      '09:00 어제 글 순위 · 22:00 저녁 브리핑',
      '원고 작성 · 댓글 소통 보조 · 마감 통계',
    ],
  },
  pickolthree: {
    title: '티스토리 원고 전담 · KBO FA · 나니비니',
    /* 2026-12-14 정정: 07:15 아침 키워드에서 완전히 제외(뮤탱·뮤퉁·피콜로 3분할) — 남은 업무 3개만. */
    items: [
      '티스토리 3곳(펫·플랜트·픽모아) 원고 작성 → 13:30·14:30·18:00 발행 전 비서방 전달 (이미지·검수·예약발행은 피콜로)',
      '매 15분 KBO FA 미계약 선수 실시간 감시 → 스포브리핑 속보',
      '매시 20분 나니비니 통합 상태 확인 → 모듈·검수 요청 처리',
    ],
  },
  /* 2026-12-17 업무 축소: 트렌드 수집·키워드 추천·쇼커 후보 탐색은 버들이/피콜로로 넘어가고,
     뮤탱은 '전날 확정 실적 + 당일 통계'만 본다. */
  mutang: {
    title: '블로그 3곳 실적·통계 전담',
    items: [
      '08:15 이후 전날 애드포스트(예지브러리·픽모아·세이브데스크) 수익(원·노출·클릭) + 쇼커 3곳 전날 클릭·수익만 확인 → 회의실 보고 (후보 탐색 금지)',
      '23:30~23:40 예지브러리·픽모아·세이브데스크 당일 통계 — 조회수·검색·메인유입·TODAY·검색어 1~10위·메인유입 글·조회수 1위·유입경로%·성별연령% 수집·보고',
      '트렌드 수집·키워드 추천·쇼커 후보 탐색은 제외 (07:10 버들이 · 07:15 피콜로 담당)',
    ],
  },
  mutoong: {
    title: '워드데스크 애드포스트 · 3곳 통계 전담',
    items: [
      '08:10 이후 워드데스크 전날 애드포스트 예상수익(원)만 확인 → 회의실 보고 (내몸데스크 승인 시 함께)',
      '23:30~23:40 워드데스크·내몸데스크·스포브리핑 당일 통계 — 조회수·검색·메인유입·방문횟수·조회순위·검색어·유입경로% 수집·보고',
      '아침 트렌드 수집·키워드 추천은 제외 · 블로그·크리에이터 어드바이저 통계만 열람 (메일·쪽지 등 타 서비스 금지)',
    ],
  },
  bird: {
    title: '트렌드·거래대금·쇼커 수집 (네이버 버드)',
    items: [
      '06:00 전날 KRX 일별 시세 거래대금 1,000억 이상 주요 종목 수집·보고',
      '06:30 전날 네이버 메인 유입 트렌드 TOP 20 (순위·제목·실제 URL) 수집·보고',
      '06:30 전날 주제별 인기 유입 검색어 TOP 20 (12개 주제) + 쇼핑커넥트 고수수료 상품 5곳 × 각 1개(수수료 15% 이상·3만 원 이상)',
    ],
  },
  chubereup: {
    title: '자료 담당 (Cue AI)',
    items: [
      '매일 07:00 네이버 6곳 + 티스토리 3곳 발행 글 목록 file.csv 생성',
      '드라이브 · 비서실 업로드',
      '10:30 체험단 새 공고·마감 추리기 (안양·군포 맛집·배송형 + 임박 마감)',
    ],
  },
  byung: {
    title: 'RSS 누적목록 수집·드라이브 업로드 (랫서판다)',
    items: [
      '매일 05:00 공개 RSS 10곳(네이버 7·티스토리 3) 새 글 수집 → 누적목록·전날발행분 CSV 2종 생성 (URL 기준 중복 제거)',
      '06:00 구글 드라이브 피콜로통로 > 블로그_전체누적목록 폴더에 블로그_전체누적목록_YYYYMMDD.csv · 블로그_전날발행분_YYYYMMDD.csv 업로드',
      '로그인 없이 공개 RSS만 사용 · 실패 시 어제 파일을 오늘 날짜로 덮어쓰지 않고 실패 보고',
    ],
  },
};

function roleOf(member) {
  const r = member && member.slug ? ROLES[member.slug] : null;
  if (r) return r;
  return { title: member?.area || '—', items: [] };
}

/* DB jo_members.area 에 넣는 한 줄 요약 (제목 — 항목 · 항목) */
function roleLine(member) {
  const r = roleOf(member);
  return r.items.length ? `${r.title} — ${r.items.join(' · ')}` : r.title;
}

/* 정기 확인·업로드 시간표 (2026-12-23 븅 합류 · 2026-12-17 버들이 합류·뮤탱·뮤퉁 축소 반영 · 대회의실 기준) — 비서현황 맨 위에 그대로 보여 준다.
   b 칸 폭이 40px 이라 time 은 HH:MM 하나만 넣고, 같은 작업을 여러 번 하는 시각은 what 에 적는다.
   시각 없이 계속 도는 감시·확인 업무(피콜쓰리 KBO FA·나니비니)는 time 에 '상시'를 쓴다. */
const TIMETABLE = [
  { time: '05:00', who: '븅', what: '공개 RSS 10곳(네이버 7·티스토리 3) 새 글 수집 → 블로그_전체누적목록·블로그_전날발행분 CSV 2종 생성' },
  { time: '06:00', who: '븅', what: '구글 드라이브 피콜로통로 > 블로그_전체누적목록 폴더에 블로그_전체누적목록_YYYYMMDD.csv · 블로그_전날발행분_YYYYMMDD.csv 업로드' },
  { time: '06:00', who: '버들이', what: '전날 KRX 일별 시세 거래대금 1,000억 이상 주요 종목 수집·보고' },
  { time: '06:30', who: '버들이', what: '전날 네이버 메인 유입 트렌드 TOP 20(순위·제목·실제 URL) + 전날 주제별 인기 유입 검색어 TOP 20(12개 주제) + 쇼핑커넥트 고수수료 상품 5곳 × 각 1개(수수료 15% 이상·3만 원 이상) 수집·보고' },
  { time: '07:00', who: '츄베릅', what: '네이버 6곳 + 티스토리 3곳 발행 글 목록 file.csv 업로드 (Cue AI)' },
  { time: '07:00', who: '피콜로', what: '아침 브리핑 + 예브 챌린지 소재 갱신 (비로그인)' },
  { time: '07:15', who: '피콜로', what: '버들이가 06:30에 올린 전날 TOP 20·주제별 인기 검색어로 키워드 추천 (츄베릅 file.csv·최근 추천분 중복 검수 → 비중복 · 전날 TOP 20 위주 · 홈판 스타일 추천 제목) — 티스토리 3곳 + 찐찡 3 + 전체 취합 → 07:40 노션 8곳 (뮤탱·뮤퉁·피콜쓰리는 키워드에서 제외)' },
  { time: '07:25', who: '피콜투', what: '청약·지역개발 글감 브리핑 전달' },
  { time: '07:40', who: '피콜로', what: '취합한 키워드 노션 8곳 업로드' },
  { time: '08:10', who: '뮤퉁', what: '워드데스크 전날 애드포스트 예상수익 확인 → 회의실 보고 (내몸데스크 승인 시 함께)' },
  { time: '08:15', who: '뮤탱', what: '예지브러리·픽모아·세이브데스크 전날 애드포스트 수익 + 쇼커 3곳 전날 클릭·수익 확인 → 회의실 보고 (후보 탐색 금지)' },
  { time: '08:30', who: '피콜로', what: '진짜 수익 장부 · 노션 · 오피스 반영 + 리옌 전달' },
  { time: '09:00', who: '피콜로', what: '예약발행 현황 스냅샷 동기화' },
  { time: '09:00', who: '피콜투', what: '어제 발행 글 순위 추적 (22:00 저녁 브리핑도 같은 날)' }, 
  { time: '10:30', who: '츄베릅', what: '체험단 새 공고·마감 추리기 — 안양·군포 맛집·배송형 새 공고 + 임박 마감 리스트업' },
  { time: '13:30', who: '피콜쓰리', what: '티스토리 3곳(펫·플랜트·픽모아) 원고 작성 → 13:30·14:30·18:00 발행 전 비서방 전달 (이미지·검수·예약발행은 피콜로)' },
  { time: '14:30', who: '피콜로', what: '티스토리 3곳(펫·플랜트·픽모아) 이미지·검수·예약발행 (15:30 · 19:05 도 같은 작업 · 원고는 피콜쓰리)' },
  { time: '23:30', who: '뮤탱 · 뮤퉁', what: '6곳 당일 통계 마감 업로드 — 뮤탱: 예브·픽모아·세데 / 뮤퉁: 워드·내몸·스포 (23:40 피콜로 최종 브리핑 직전)' },
  { time: '23:40', who: '피콜로', what: '6곳 메인유입 최종 브리핑 · 노션·오피스 반영 + 리옌 전달' },
  { time: '상시', who: '피콜쓰리', what: '매 15분 KBO FA 미계약 선수 실시간 감시 (계약·이적 속보 → 스포브리핑) · 매시 20분 나니비니 통합 상태 확인 (드라이브 INTEGRATION-STATUS.md)' },
];

const MENTION_RE = /@(피콜로|피콜투|피콜쓰리|뮤탱|츄베릅|뮤퉁|버들이|븅|all|전체|모두|yening7|liyen6|yening2|mutang|chubereup|mutoong|bird|byung)/gi;
const CAN_DRAG = !!(window.matchMedia && window.matchMedia('(hover: hover)').matches);
const NAME_RE = { yening7: '피콜로', liyen6: '피콜투', yening2: '피콜쓰리', mutang: '뮤탱', chubereup: '츄베릅', mutoong: '뮤퉁', bird: '버들이', byung: '븅' };

/* 파일 첨부 — Supabase Storage 비공개 버킷 + 메시지 본문 끝 마커
   (테이블을 새로 만들지 않고 기존 jo_messages 한 줄에 첨부 정보를 담는다) */
const FILE_BUCKET = 'jo-files';
const FILE_MARK = /\[\[jo-file:([^|\]]+)\|([^|\]]*)\|([^|\]]*)\|(\d+)\]\]/g;
const FILE_MAX_MB = 20;
const FILE_MAX_COUNT = 5;
const DRIVE_URL = 'https://drive.google.com/drive/folders/1vSmIW3sY27MHESbJuz-qv0t54MJr1YHm';

const S = {
  client: null,
  session: null,
  ready: false,
  room: null,
  members: [],
  agents: [],
  humans: [],
  byId: new Map(),
  state: new Map(),      // member_id → jo_agent_state
  usage: new Map(),      // member_id → jo_usage_daily(오늘)
  tasks: [],
  memos: [],
  briefing: null,        // assets/briefing.json (홈 대시보드용 · 없으면 Supabase 값만 쓴다)
  messages: [],
  msgById: new Map(),
  mentionsByMessage: new Map(),
  msgHasMore: false,
  msgLoaded: false,
  day: joToday(),
  tab: 'home',
  senderId: null,
  meetingFilter: 'all',
  meetingZone: 'all',
  boardFilter: 'all',
  mapMode: 'basic',
  motion: true,
  replyTo: null,
  picked: [],            // 전송 전에 고른 파일
  fileUrls: new Map(),   // storage path → { url, exp }
  showOlderDone: false,
  editingMemo: null,
  expandedMemo: null,
  dragId: null,
  conn: 'off',
  forceScroll: false,
  reloadTimers: new Map(),
};

/* ── 작은 도구들 ────────────────────────────────────────────────────────── */

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function joToday(now = new Date()) {
  const t = new Date(now.getTime() + TZ);
  t.setUTCHours(t.getUTCHours() - 4);
  return t.toISOString().slice(0, 10);
}

function nextResetAt() {
  const now = new Date();
  const kst = new Date(now.getTime() + TZ);
  const reset = new Date(kst);
  reset.setUTCHours(4, 0, 0, 0);
  if (kst.getUTCHours() >= 4) reset.setUTCDate(reset.getUTCDate() + 1);
  return new Date(reset.getTime() - TZ);
}

const clockFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' });
const dateFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' });
const dayFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'long' });

function fmtClock(iso) {
  if (!iso) return '';
  try { return clockFmt.format(new Date(iso)); } catch { return ''; }
}

function fmtDate(iso) {
  if (!iso) return '';
  try { return dateFmt.format(new Date(iso)); } catch { return ''; }
}

function fmtRel(iso) {
  if (!iso) return '기록 없음';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (!isFinite(diff)) return '기록 없음';
  if (diff < 45) return '방금';
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}일 전`;
  return fmtDate(iso);
}

function fmtHourMin(due) {
  return due ? String(due).slice(0, 5) : '';
}

/* 'YYYY-MM-DD' → '12/02' (브리핑 일정 날짜 배지) */
function fmtMonthDay(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ''));
  return m ? `${m[2]}/${m[3]}` : String(date || '');
}

/* 오늘(04:00 기준 joToday)과 며칠 차이인지 */
function dayDiff(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ''));
  if (!m) return null;
  const target = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const [y, mo, d] = joToday().split('-').map(Number);
  return Math.round((target - Date.UTC(y, mo - 1, d)) / 86400e3);
}

function ddayLabel(date) {
  const n = dayDiff(date);
  if (n === null) return '';
  if (n === 0) return '오늘';
  if (n === 1) return '내일';
  if (n > 1) return `D-${n}`;
  return `${-n}일 지남`;
}

function shortName(member) {
  return String(member?.name || '').replace(/\s*대표님$/, '');
}

function ini(name) {
  const s = String(name || '').trim();
  return s ? s.slice(0, 1) : '·';
}

/* 캐릭터가 있는 비서는 얼굴 사진 아바타, 없으면 이니셜 칩 */
function av(member, cls = 'ini') {
  const c = member && member.kind === 'agent' ? CHARS[member.slug] : null;
  if (!c) return `<span class="${cls} ${toneClass(member?.id)}">${esc(ini(member?.name))}</span>`;
  const style = `background-image:url('${c.src}');background-size:${c.size} auto;background-position:${c.x} ${c.y}`;
  return `<span class="${cls} av-pic" style="${style}" aria-hidden="true"></span>`;
}

function pinStyle(pos) {
  if (!pos) return '';
  const bits = [];
  if (pos.left != null) bits.push(`left:${pos.left}%`);
  if (pos.right != null) bits.push(`right:${pos.right}%`);
  bits.push(`top:${pos.top}%`);
  return bits.join(';');
}

function toneClass(memberId) {
  const m = S.byId.get(memberId);
  if (!m) return '';
  if (m.kind === 'human') return 'human';
  const i = S.agents.findIndex((a) => a.id === memberId);
  return i === 0 ? '' : `t${Math.min(i, 2)}`;
}

function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2600);
}

function setConn(kind, text) {
  S.conn = kind;
  const pill = $('#connPill');
  const dot = $('#connDot');
  if (pill) pill.className = 'conn ' + (kind || '');
  if (dot) dot.className = 'dot ' + (kind || '');
  if ($('#connText')) $('#connText').textContent = text;
}

function store(key, value) {
  try { localStorage.setItem(key, String(value)); } catch { /* 사파리 프라이빗 등 */ }
}
function restore(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

async function q(promise) {
  const { data, error } = await promise;
  if (error) throw error;
  return data;
}

function isAuthError(error) {
  const code = error?.code || '';
  const status = error?.status || 0;
  return status === 401 || code === 'PGRST301' || /jwt|token|authenticat/i.test(error?.message || '');
}

/* ── 인증 ───────────────────────────────────────────────────────────────── */

function readCode() {
  try {
    return new URLSearchParams(location.hash.replace(/^#/, '')).get('k') || '';
  } catch {
    return '';
  }
}

function showGate(message) {
  $('#gate').hidden = false;
  $('#gateErr').textContent = message || '';
  if (message) setConn('off', '입장 대기');
}

function hideGate() {
  $('#gate').hidden = true;
  $('#gateErr').textContent = '';
}

async function enterWithCode(code) {
  if (!code || !S.client) return;
  setConn('warn', '연결 중');
  $('#gateErr').textContent = '';
  let error = null;
  try {
    ({ error } = await S.client.auth.signInWithPassword({ email: CFG.roomEmail, password: code }));
  } catch (e) {
    setConn('off', '연결 오류');
    showGate('서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    return;
  }
  if (error) {
    setConn('off', '입장 실패');
    showGate('코드가 맞지 않습니다.');
    return;
  }
  // 코드는 주소창·방문 기록에 남기지 않는다(세션은 브라우저에 저장됨).
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* noop */ }
  hideGate();
  await start();
}

async function boot() {
  bindEvents();
  applyLocalPrefs();
  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) {
    showGate('설정이 비어 있어요. (SUPABASE_URL·anon 키)');
    return;
  }
  let createClient;
  try {
    ({ createClient } = await import(CFG.supabaseModule));
  } catch {
    showGate('연결 모듈을 불러오지 못했어요. 네트워크를 확인해 주세요.');
    return;
  }
  S.client = createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });

  let session = null;
  try { session = (await S.client.auth.getSession()).data.session; } catch { /* noop */ }
  if (session) {
    S.session = session;
    hideGate();
    await start();
    return;
  }
  const code = readCode();
  if (code) { await enterWithCode(code); return; }
  showGate('');
  setConn('off', '코드 대기');
}

/* ── 데이터 ─────────────────────────────────────────────────────────────── */

async function loadRoom() {
  const room = await q(S.client.from('jo_rooms').select('id,slug,name').eq('slug', CFG.roomSlug).maybeSingle());
  if (!room) throw new Error('방 정보를 찾지 못했어요.');
  S.room = room;
}

async function loadMembers() {
  const rows = await q(S.client.from('jo_members')
    .select('id,room_id,name,handle,slug,kind,is_admin,area,sort_order')
    .eq('room_id', S.room.id).order('sort_order'));
  S.members = rows || [];
  S.agents = S.members.filter((m) => m.kind === 'agent');
  S.humans = S.members.filter((m) => m.kind === 'human');
  S.byId = new Map(S.members.map((m) => [m.id, m]));
  const saved = Number(restore(LS.sender, ''));
  const findHuman = S.humans.find((h) => (h.handle || '').toLowerCase() === '@yening7') || S.humans[0];
  S.senderId = S.byId.get(saved)?.id ?? findHuman?.id ?? S.agents[0]?.id ?? null;
}

async function loadStates() {
  const rows = await q(S.client.from('jo_agent_state')
    .select('member_id,status,zone,note,last_activity_at,updated_at'));
  S.state = new Map((rows || []).map((r) => [r.member_id, r]));
}

async function loadUsage() {
  S.day = joToday();
  const rows = await q(S.client.from('jo_usage_daily')
    .select('member_id,day,replies,tasks,limit_hit').eq('day', S.day));
  S.usage = new Map((rows || []).map((r) => [r.member_id, r]));
}

async function loadTasks() {
  S.tasks = (await q(S.client.from('jo_tasks')
    .select('id,room_id,owner_id,title,detail,status,due_time,sort_order,source_message_id,completed_at,created_at,updated_at')
    .eq('room_id', S.room.id))) || [];
}

async function loadMemos() {
  S.memos = (await q(S.client.from('jo_memos')
    .select('id,room_id,member_id,title,body,pinned,deleted_at,created_at,updated_at')
    .eq('room_id', S.room.id).is('deleted_at', null).order('id', { ascending: false }))) || [];
}

/* 홈 대시보드 브리핑 — 파일이 없거나 깨져도 Supabase 값만으로 화면이 뜨도록 실패를 삼킨다 */
async function loadBriefing() {
  try {
    const res = await fetch(`assets/briefing.json?v=${Date.now()}`, { cache: 'no-store' });
    if (!res || !res.ok) throw new Error(`briefing ${res ? res.status : 'fetch'}`);
    S.briefing = normalizeBriefing(await res.json());
  } catch (e) {
    console.warn('briefing', e);
    S.briefing = null;
  }
}

function normalizeBriefing(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rows = Array.isArray(raw.schedule) ? raw.schedule : [];
  const schedule = rows.filter((x) => x && x.title).map((x, i) => ({
    date: x.date ? String(x.date) : '',
    time: x.time ? String(x.time) : '',
    title: String(x.title),
    badge: x.badge ? String(x.badge) : '',
    owner: x.owner ? String(x.owner) : '',
    status: x.status ? String(x.status) : '',
    order: i,
  })).sort((a, b) => {
    const ka = `${a.date} ${a.time}`;
    const kb = `${b.date} ${b.time}`;
    if (ka !== kb) return ka < kb ? -1 : 1;
    return a.order - b.order;
  });
  return {
    updated_at: raw.updated_at ? String(raw.updated_at) : '',
    headline: raw.headline ? String(raw.headline) : '',
    schedule,
    assistants: raw.assistants && typeof raw.assistants === 'object' ? raw.assistants : {},
  };
}

/* assistants[slug] 는 문자열 배열도, {items:[...]} 도 받는다 */
function briefingItems(slug) {
  const raw = S.briefing?.assistants?.[slug];
  const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.items) ? raw.items : []);
  return list.map((x) => (typeof x === 'string'
    ? { text: x, done: false }
    : { text: String(x?.text || x?.title || ''), done: !!x?.done }))
    .filter((x) => x.text);
}

const MSG_FIELDS = 'id,room_id,member_id,body,kind,zone,reply_to,created_at';

async function loadMentionsFor(rows) {
  const ids = rows.map((r) => r.id);
  if (!ids.length) return new Map();
  const mentions = await q(S.client.from('jo_mentions')
    .select('id,message_id,member_id,state').in('message_id', ids));
  const map = new Map();
  for (const mt of mentions || []) {
    if (!map.has(mt.message_id)) map.set(mt.message_id, []);
    map.get(mt.message_id).push(mt);
  }
  return map;
}

function mergeMessages(rows, { older = false } = {}) {
  const clean = (rows || []).filter((r) => r && r.id);
  if (older) {
    const known = new Set(S.messages.map((m) => m.id));
    const add = clean.filter((m) => !known.has(m.id));
    S.messages = [...add, ...S.messages];
  } else {
    S.messages = clean;
  }
  S.msgById = new Map(S.messages.map((m) => [m.id, m]));
}

async function loadMessagesInitial() {
  const rows = await q(S.client.from('jo_messages').select(MSG_FIELDS)
    .eq('room_id', S.room.id).order('id', { ascending: false }).limit(PAGE));
  mergeMessages((rows || []).slice().reverse());
  S.mentionsByMessage = await loadMentionsFor(S.messages);
  S.msgHasMore = (rows || []).length === PAGE;
  S.msgLoaded = true;
}

async function loadOlderMessages() {
  const oldest = S.messages[0]?.id;
  if (!oldest) return;
  const rows = await q(S.client.from('jo_messages').select(MSG_FIELDS)
    .eq('room_id', S.room.id).lt('id', oldest).order('id', { ascending: false }).limit(100));
  const list = (rows || []).slice().reverse();
  if (!list.length) { S.msgHasMore = false; return; }
  const more = await loadMentionsFor(list);
  for (const [k, v] of more) S.mentionsByMessage.set(k, v);
  mergeMessages(list, { older: true });
  S.msgHasMore = list.length === 100;
}

async function pullNewMessages() {
  const last = S.messages.length ? S.messages[S.messages.length - 1].id : 0;
  let query = S.client.from('jo_messages').select(MSG_FIELDS).eq('room_id', S.room.id);
  if (last) query = query.gt('id', last).order('id', { ascending: true }).limit(200);
  else query = query.order('id', { ascending: false }).limit(PAGE);
  const rows = await q(query);
  if (!rows || !rows.length) return;
  const list = last ? rows : rows.slice().reverse();
  const more = await loadMentionsFor(list);
  for (const [k, v] of more) S.mentionsByMessage.set(k, v);
  if (last) {
    const known = new Set(S.messages.map((m) => m.id));
    const add = list.filter((m) => !known.has(m.id));
    if (!add.length) return;
    S.messages = [...S.messages, ...add];
    S.msgById = new Map(S.messages.map((m) => [m.id, m]));
    S.forceScroll = true;
  } else {
    mergeMessages(list);
  }
  renderMeeting();
}

async function loadAll() {
  await loadRoom();
  await loadMembers();
  await Promise.all([loadStates(), loadUsage(), loadTasks(), loadMemos(), loadBriefing()]);
  await loadMessagesInitial();
}

async function start() {
  setConn('warn', '불러오는 중');
  try {
    await loadAll();
  } catch (e) {
    if (isAuthError(e)) { showGate('세션이 만료되었습니다. 코드를 다시 넣어 주세요.'); return; }
    setConn('off', '불러오기 실패');
    toast(e?.message || '데이터를 불러오지 못했어요.');
    return;
  }
  S.ready = true;
  hideGate();
  try {
    renderAll();
    subscribe();
    setConn('ok', '실시간 연결');
  } catch (e) {
    console.error(e);
    toast('화면을 그리지 못했어요. 새로 고침해 주세요.');
  }
}

/* ── 실시간 ─────────────────────────────────────────────────────────────── */

let channel = null;

function debounce(key, fn, wait = 220) {
  clearTimeout(S.reloadTimers.get(key));
  S.reloadTimers.set(key, setTimeout(() => { S.reloadTimers.delete(key); fn(); }, wait));
}

async function guarded(label, fn) {
  try { await fn(); } catch (e) {
    console.warn(label, e);
    if (isAuthError(e)) showGate('세션이 만료되었습니다. 코드를 다시 넣어 주세요.');
    else toast('최신 상태를 불러오지 못했어요.');
  }
}

function subscribe() {
  if (!S.client) return;
  if (channel) { S.client.removeChannel(channel); channel = null; }
  channel = S.client.channel('jo-office');

  const bind = (table, handler) => channel.on('postgres_changes',
    { event: '*', schema: 'public', table }, handler);

  bind('jo_messages', () => debounce('messages', () => guarded('messages', async () => { await pullNewMessages(); renderMap(); })));
  bind('jo_mentions', () => debounce('messages', () => guarded('mentions', async () => { await pullNewMessages(); })));
  bind('jo_tasks', () => debounce('tasks', () => guarded('tasks', async () => { await loadTasks(); renderBoard(); renderMap(); renderHome(); })));
  bind('jo_agent_state', () => debounce('state', () => guarded('state', async () => { await loadStates(); renderMap(); renderHome(); renderAgents(); renderQuota(); renderMeeting(); })));
  bind('jo_usage_daily', () => debounce('usage', () => guarded('usage', async () => { await loadUsage(); renderQuota(); renderAgents(); })));
  bind('jo_memos', () => debounce('memos', () => guarded('memos', async () => { await loadMemos(); renderMemos(); })));
  bind('jo_members', () => debounce('members', () => guarded('members', async () => { await loadMembers(); renderAll(); })));

  channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') setConn('ok', '실시간 연결');
    else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setConn('warn', '실시간 끊김');
    else if (status === 'CLOSED') setConn('warn', '실시간 끊김');
  });
}

/* ── 상태 계산 ──────────────────────────────────────────────────────────── */

function stateOf(member) {
  return S.state.get(member.id) || { status: 'idle', zone: 'command', note: '', last_activity_at: null };
}

function ts(value) {
  const n = value ? new Date(value).getTime() : 0;
  return Number.isFinite(n) ? n : 0;
}

function displayState(member) {
  const st = stateOf(member);
  let key = STATUS[st.status] ? st.status : 'idle';
  let stale = false;
  // 마지막 활동(또는 상태 변경)이 15분을 넘은 '작업중'은 '대기'로 보여 준다(기획안 규칙). '한도마감'은 유지.
  const touched = Math.max(ts(st.last_activity_at), ts(st.updated_at));
  if (key === 'working' && touched && Date.now() - touched > 15 * 60000) {
    key = 'idle';
    stale = true;
  }
  const last = st.last_activity_at || st.updated_at || null;
  return { ...STATUS[key], raw: st.status, stale, zone: st.zone, note: st.note, last };
}

function usageOf(memberId) {
  return S.usage.get(memberId) || { replies: 0, tasks: 0, limit_hit: false };
}

function quotaState(member) {
  const st = stateOf(member);
  if (st.status === 'limit') return { key: 'limit', label: '한도소진', dot: 'off' };
  if (String(st.note || '').startsWith('주의')) return { key: 'warn', label: '주의', dot: 'warn' };
  return { key: 'ok', label: '정상', dot: 'ok' };
}

function senderMember() {
  return S.byId.get(S.senderId) || S.humans[0] || S.agents[0] || null;
}

function agentName(id) {
  return S.byId.get(id)?.name || '알 수 없음';
}

/* ── 렌더: 전체 ─────────────────────────────────────────────────────────── */

function renderAll() {
  renderHome();
  renderMap();
  renderMeeting();
  renderBoard();
  renderAgents();
  renderQuota();
  renderMemos();
}

/* ── 렌더: 홈(오늘) ───────────────────────────────────────────────────────── */

function renderHome() {
  if (!S.ready) return;
  const b = S.briefing;

  const dateEl = $('#homeDate');
  if (dateEl) {
    try { dateEl.textContent = dayFmt.format(new Date()); } catch { dateEl.textContent = joToday(); }
  }
  const headline = $('#homeHeadline');
  if (headline) headline.textContent = b?.headline || '오늘도 여덟이 챙기고 있어요';
  const updated = $('#homeUpdated');
  if (updated) {
    updated.textContent = b?.updated_at
      ? `${b.updated_at} 브리핑 갱신`
      : '브리핑 파일이 없어 실시간 값만 보여 드려요';
  }

  const open = S.tasks.filter((t) => t.status === '대기' || t.status === '진행중').length;
  const schedule = b?.schedule || [];
  const online = S.agents.filter((a) => {
    const k = displayState(a).key;
    return k !== 'offline' && k !== 'limit';
  }).length;
  if ($('#statTasks')) $('#statTasks').textContent = String(open);
  if ($('#statSchedule')) $('#statSchedule').textContent = String(schedule.length);
  if ($('#statAgents')) $('#statAgents').textContent = S.agents.length ? `${online}/${S.agents.length}` : '–';
  if ($('#homeScheduleCount')) $('#homeScheduleCount').textContent = schedule.length ? `${schedule.length}건` : '';

  // 다가오는 일정 · 마감
  const sched = $('#homeScheduleList');
  if (sched) {
    sched.innerHTML = schedule.length ? schedule.map((item) => {
      const diff = dayDiff(item.date);
      const tone = diff != null && diff < 0 ? 'past' : diff === 0 ? 'today' : '';
      const owner = S.agents.find((a) => a.slug === item.owner);
      const dot = tone === 'past' ? 'warn' : 'ok';
      return `<article class="sched ${tone}">
        <div class="sdate"><b>${esc(fmtMonthDay(item.date))}</b><span>${esc(ddayLabel(item.date))}</span></div>
        <div class="sbody">
          <h4>${esc(item.title)}</h4>
          <div class="smeta">
            ${item.badge ? `<span class="sbadge">${esc(item.badge)}</span>` : ''}
            ${item.status ? `<span class="sstat"><i class="dot ${dot}"></i>${esc(item.status)}</span>` : ''}
            ${owner ? `<span class="swho">${esc(owner.name)}</span>` : ''}
          </div>
        </div>
      </article>`;
    }).join('') : `<div class="home-empty">브리핑 일정이 아직 없어요.<br>위 요약 숫자와 작업실은 실시간 값으로 보여 드리고 있어요.</div>`;
  }

  // 비서별 오늘의 챙김
  const wrap = $('#homeAgents');
  if (wrap) {
    wrap.innerHTML = S.agents.map((a) => {
      const d = displayState(a);
      const st = stateOf(a);
      const tasks = S.tasks
        .filter((t) => t.owner_id === a.id && (t.status === '대기' || t.status === '진행중'))
        .sort(taskSort).slice(0, 3);
      const items = briefingItems(a.slug).slice(0, 5);
      const note = st.note || (d.key === 'idle' ? '대기 중' : d.label);
      return `<article class="home-agent">
        <div class="head">
          ${av(a, 'ini lg')}
          <div class="idname"><b>${esc(a.name)}</b><span>${esc(a.handle || '')}</span></div>
          <span class="status ${d.key}"><i class="dot ${d.dot}"></i>${esc(d.label)}</span>
        </div>
        <p class="note">${esc(note)}${d.stale ? ' <span class="muted">· 15분 무활동</span>' : ''}</p>
        ${tasks.length ? `<ul class="atasks">${tasks.map((t) => `
          <li><i class="dot ${t.status === '진행중' ? 'warn' : 'off'}"></i><span>${esc(t.title)}</span><em>${esc(t.status)}</em></li>`).join('')}</ul>` : ''}
        ${items.length ? `<p class="brief-label">오늘 챙김</p><ul class="brief">${items.map((x) => `
          <li class="${x.done ? 'done' : ''}"><i class="dot"></i><span>${esc(x.text)}</span></li>`).join('')}</ul>` : ''}
        <div class="agent-foot">
          <button class="btn sm" type="button" data-goto="work">작업실 보기</button>
          <button class="btn sm ghost" type="button" data-goto="meeting">회의실 가기</button>
        </div>
      </article>`;
    }).join('') || '<div class="home-empty">비서 정보를 불러오는 중이에요</div>';
  }
}

/* ── 렌더: 오피스맵 ─────────────────────────────────────────────────────── */

function renderMap() {
  if (!S.ready) return;
  const agents = S.agents;
  const states = agents.map((a) => ({ m: a, d: displayState(a), st: stateOf(a) }));
  const idle = states.filter((x) => x.d.key === 'idle').length;
  const working = states.filter((x) => x.d.key === 'working').length;
  const limit = states.filter((x) => x.d.key === 'limit').length;
  const total = agents.length;

  const summary = $('#mapSummary');
  const sub = $('#mapSub');
  if (!total) {
    summary.textContent = '비서 정보를 불러오는 중이에요';
    sub.textContent = '잠시만 기다려 주세요.';
  } else if (limit === total) {
    summary.textContent = `대표님, 지금 ${total}명 모두 한도마감이에요`;
    sub.textContent = '한도는 매일 04:00(KST)에 다시 채워져요.';
  } else if (idle > 0) {
    summary.textContent = `대표님, 비서 ${total}명 중 ${idle}명이 대기 중이에요`;
    sub.textContent = '방을 눌러 들어가 보세요. 방마다 비서들이 일하고 있어요.';
  } else if (working > 0) {
    summary.textContent = `대표님, 비서 ${total}명 중 ${working}명이 작업 중이에요`;
    sub.textContent = '방을 눌러 들어가 보세요. 방마다 비서들이 일하고 있어요.';
  } else {
    summary.textContent = `대표님, 지금 비서 ${total}명이 자리를 비웠어요`;
    sub.textContent = '04:00(KST)이 지나면 다시 대기 상태로 돌아와요.';
  }
  const tag = $('#mapTag');
  if (tag && S.room?.name) tag.textContent = S.room.name;

  const zonesInUse = ZONE_ORDER.filter((z) => states.some((x) => (x.d.zone || 'command') === z));
  const online = states.filter((x) => x.d.key !== 'offline' && x.d.key !== 'limit').length;
  $('#roomsCount').textContent = `${zonesInUse.length}개 방 가동`;
  $('#onlineCount').textContent = `${online}명`;

  $('#mapLegend').innerHTML = ZONE_ORDER.map((z) => {
    const on = zonesInUse.includes(z);
    const n = states.filter((x) => (x.d.zone || 'command') === z).length;
    return `<span><i class="dot ${on ? 'ok' : 'off'}"></i>${ZONE[z].label}${n ? ` ${n}` : ''}</span>`;
  }).join('');

  // 구역 표시(도면 테두리)
  $$('#mapWrap .plan .room').forEach((g) => {
    g.classList.toggle('active', zonesInUse.includes(g.dataset.zone));
  });

  // 핀 + 비서 칩
  const pins = PINS[S.mapMode] || PINS.basic;
  const chips = $('#mapChips');
  chips.innerHTML = ZONE_ORDER.map((z) => {
    const list = states.filter((x) => (x.d.zone || 'command') === z);
    const pos = pins[z];
    const right = pos && pos.right != null;
    const chatRoom = CHAT_ZONES.includes(z) ? ` data-room="${z}"` : '';
    const label = `<button class="pin-label tap" type="button" data-goto="${ZONE[z].goto}"${chatRoom} aria-label="${ZONE[z].label}으로 이동">${ZONE[z].label}${list.length ? `<span class="on">ON ${list.length}명</span>` : ''}</button>`;
    const body = list.length
      ? `<div class="pin-agents">${list.map(({ m, d }) => `
          <button class="achip" type="button" data-agent-focus="${m.id}" title="${esc(d.label)}${d.zone ? ` · ${ZONE[d.zone]?.label || ''}` : ''}">
            ${av(m)}
            <span>${esc(m.name)}</span>
            <i class="dot ${d.dot} pulse-dot"></i>
            <span class="st">${esc(d.label)}</span>
          </button>`).join('')}</div>`
      : '';
    return `<div class="pin${right ? ' from-right' : ''}" data-zone="${z}" style="${pinStyle(pos)}">${label}${body}</div>`;
  }).join('');

  if (!total) {
    chips.innerHTML = `<div class="pin" style="left:7%;top:7%"><div class="pin-label">비서 정보 없음</div></div>`;
  }
  $('#mapWrap').dataset.mode = S.mapMode;
}

/* ── 렌더: 회의실 ───────────────────────────────────────────────────────── */

function mentionsMe(m) {
  const sender = senderMember();
  if (!sender) return false;
  if (sender.kind === 'agent') {
    return (S.mentionsByMessage.get(m.id) || []).some((x) => x.member_id === sender.id);
  }
  const body = String(m.body || '');
  if (/@(all|전체|모두)/i.test(body)) return true;
  const handle = (sender.handle || '').replace('@', '');
  return handle ? new RegExp(`@${handle}(?![0-9A-Za-z가-힣_])`, 'i').test(body) : false;
}

function meetingFiltered() {
  let base = S.messages;
  if (S.meetingZone !== 'all') base = base.filter((m) => (m.zone || 'meeting') === S.meetingZone);
  const f = S.meetingFilter;
  if (f === 'all') return base;
  if (f === 'human') return base.filter((m) => S.byId.get(m.member_id)?.kind === 'human');
  const id = Number(String(f).split(':')[1]);
  return base.filter((m) => {
    if (m.member_id === id) return true;
    return (S.mentionsByMessage.get(m.id) || []).some((x) => x.member_id === id);
  });
}

/* 지금 고른 방 — '전체'일 때는 기본값 대회의실(meeting)로 보낸다 */
function sendZone() {
  return S.meetingZone === 'all' ? 'meeting' : S.meetingZone;
}

function bodyHtml(body) {
  return esc(body).replace(MENTION_RE, (hit) => `<span class="mt">${hit}</span>`);
}

/* ── 말풍선 원문 복사 ──────────────────────────────────────────────────── */

const COPY_LABEL = '📋 복사';
const COPY_DONE_LABEL = '복사됨 ✓';

/* 말풍선에 보이는 원문 — 첨부 마커([[jo-file:...]])는 빼고 글자만 */
function messageCopyText(m) {
  const raw = String(m?.body || '');
  if (!raw) return '';
  const { text, files } = splitBody(raw);
  if (text) return text;
  if (files.length) return files.map((f) => f.name).join('\n');
  return raw.trim();
}

/* 옛 방식 폴백 — 모바일 WebView·비보안 컨텍스트에서 clipboard API가 막혀도 복사되게 */
function legacyCopyText(value) {
  const prev = document.activeElement;
  let ta = null;
  try {
    ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.setAttribute('aria-hidden', 'true');
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    if (typeof ta.setSelectionRange === 'function') ta.setSelectionRange(0, value.length);
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    if (ta) ta.remove();
    if (prev && typeof prev.focus === 'function') {
      try { prev.focus({ preventScroll: true }); } catch { /* 그대로 */ }
    }
  }
}

async function copyToClipboard(value) {
  if (!value) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch { /* 권한·비보안 컨텍스트 → textarea 폴백 */ }
  return legacyCopyText(value);
}

/* 버튼은 잠깐 '복사됨 ✓'로 바뀌었다가 원래대로 돌아온다 */
function copyMessage(btn, m) {
  const value = messageCopyText(m);
  if (!value) { toast('복사할 내용이 없어요.'); return; }
  const label = btn.dataset.label || COPY_LABEL;
  copyToClipboard(value).then((ok) => {
    btn.textContent = ok ? COPY_DONE_LABEL : '복사 실패';
    btn.classList.toggle('ok', ok);
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => {
      btn.textContent = label;
      btn.classList.remove('ok');
    }, 1700);
    if (!ok) toast('복사하지 못했어요. 말풍선 글자를 길게 누르면 선택해 복사할 수 있어요.');
  });
}

function replyQuote(m) {
  if (!m.reply_to) return '';
  const target = S.msgById.get(m.reply_to);
  if (!target) return '';
  const who = agentName(target.member_id);
  const full = String(splitBody(target.body).text || '').replace(/\s+/g, ' ');
  const text = full.slice(0, 46);
  return `<button class="reply-quote" type="button" data-jump="${target.id}">↳ ${esc(who)}: ${esc(text)}${full.length > 46 ? '…' : ''}</button>`;
}

/* ── 파일 첨부(Storage) ─────────────────────────────────────────────── */

/* 본문 끝 마커를 걷어내 본문과 첨부 목록으로 나눈다 */
function splitBody(body) {
  const raw = String(body || '');
  const files = [];
  for (const m of raw.matchAll(new RegExp(FILE_MARK.source, 'g'))) {
    let name = m[2] || '';
    try { name = decodeURIComponent(name); } catch { /* 그대로 */ }
    files.push({ path: m[1], name: name || String(m[1]).split('/').pop(), type: m[3] || '', size: Number(m[4]) || 0 });
  }
  const text = raw.replace(new RegExp(FILE_MARK.source, 'g'), '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return { text, files };
}

function fmtSize(n) {
  const v = Number(n) || 0;
  if (v >= 1048576) return `${(v / 1048576).toFixed(v >= 10485760 ? 0 : 1)}MB`;
  if (v >= 1024) return `${Math.round(v / 1024)}KB`;
  return `${v}B`;
}

function isImageFile(file) {
  return /^image\//i.test(file.type || '') || /\.(png|jpe?g|gif|webp|avif|heic)$/i.test(file.name || '');
}

function fileIcon(file) {
  if (isImageFile(file)) return '🖼';
  if (/^video\//i.test(file.type || '')) return '🎬';
  if (/^audio\//i.test(file.type || '')) return '🎧';
  if (/pdf/i.test(file.type || '') || /\.pdf$/i.test(file.name || '')) return '📄';
  if (/sheet|excel|csv/i.test(file.type || '') || /\.(xlsx?|csv)$/i.test(file.name || '')) return '📊';
  if (/word|document|text/i.test(file.type || '') || /\.(docx?|txt|md|hwp|hwpx)$/i.test(file.name || '')) return '📝';
  if (/zip|compressed/i.test(file.type || '') || /\.(zip|7z|tar|gz)$/i.test(file.name || '')) return '🗂';
  return '📎';
}

function filesHtml(files) {
  if (!files || !files.length) return '';
  return `<div class="files">${files.map((f) => `
    <a class="file" data-file-path="${esc(f.path)}" href="#" target="_blank" rel="noopener" download="${esc(f.name)}">
      ${isImageFile(f) ? '<img class="fthumb" alt="" hidden>' : `<span class="ficon">${fileIcon(f)}</span>`}
      <span class="fmeta"><b>${esc(f.name)}</b><small>${fmtSize(f.size)}${f.type ? ' · ' + esc(String(f.type).split('/').pop().toUpperCase().slice(0, 8)) : ''}</small></span>
      <span class="fdown">열기·저장</span>
    </a>`).join('')}</div>`;
}

/* 비공개 버킷이라 서명 URL을 그때그때 받아 둔다(6일 캐시) */
async function signedFileUrl(path) {
  const hit = S.fileUrls.get(path);
  if (hit && hit.exp > Date.now() + 30000) return hit.url;
  if (!S.client?.storage) throw new Error('storage 미연결');
  const { data, error } = await S.client.storage.from(FILE_BUCKET).createSignedUrl(path, 6 * 24 * 3600);
  if (error) throw error;
  const url = data?.signedUrl || data?.signedURL;
  if (!url) throw new Error('signed url 없음');
  S.fileUrls.set(path, { url, exp: Date.now() + 6 * 24 * 3600e3 });
  return url;
}

async function hydrateFiles(root) {
  const scope = root && root.querySelectorAll ? root : document;
  for (const el of [...scope.querySelectorAll('[data-file-path]')]) {
    if (el.dataset.ready || el.dataset.loading) continue;
    el.dataset.loading = '1';
    try {
      const url = await signedFileUrl(el.dataset.filePath);
      el.href = url;
      const img = el.querySelector('.fthumb');
      if (img) { img.src = url; img.hidden = false; el.classList.add('pic'); }
      el.dataset.ready = '1';
    } catch (e) {
      el.dataset.failed = '1';
      const down = el.querySelector('.fdown');
      if (down) down.textContent = '열 수 없음';
    } finally {
      delete el.dataset.loading;
    }
  }
}

function renderFileTray() {
  const tray = $('#fileTray');
  if (!tray) return;
  tray.hidden = !S.picked.length;
  tray.innerHTML = S.picked.map((f, i) => `
    <span class="fpick">
      <span class="fname">${fileIcon(f)} ${esc(f.name)}</span>
      <small>${fmtSize(f.size)}</small>
      <button type="button" data-file-remove="${i}" aria-label="첨부 취소">✕</button>
    </span>`).join('');
}

function pickFiles(list) {
  const incoming = [...(list || [])];
  if (!incoming.length) return;
  for (const f of incoming) {
    if (S.picked.length >= FILE_MAX_COUNT) { toast(`첨부는 한 번에 ${FILE_MAX_COUNT}개까지예요.`); break; }
    if (f.size > FILE_MAX_MB * 1048576) { toast(`${f.name} — ${FILE_MAX_MB}MB까지 올릴 수 있어요.`); continue; }
    S.picked.push(f);
  }
  renderFileTray();
}

function filePathFor(file) {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = (window.crypto?.randomUUID?.() || `${Date.now()}${Math.random().toString(16).slice(2)}`).replace(/-/g, '').slice(0, 12);
  const safe = String(file.name || 'file').replace(/[\\/:*?"<>|\s]+/g, '_').slice(-60);
  return `jo/${ymd}/${rand}-${safe}`;
}

function fileMarker(f) {
  return `[[jo-file:${f.path}|${encodeURIComponent(f.name)}|${f.type || ''}|${f.size || 0}]]`;
}

async function uploadPicked() {
  if (!S.client?.storage) throw new Error('storage 미연결');
  const done = [];
  for (const f of S.picked) {
    const path = filePathFor(f);
    const { error } = await S.client.storage.from(FILE_BUCKET)
      .upload(path, f, { contentType: f.type || 'application/octet-stream', upsert: false });
    if (error) throw error;
    done.push({ path, name: f.name, type: f.type, size: f.size });
  }
  return done;
}

function renderMeeting() {
  if (!S.ready) return;
  const list = $('#msgList');
  const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 110;
  const prevTop = list.scrollTop;

  const chatFilter = S.meetingFilter;
  const roomChips = CHAT_ROOMS.map((r) => {
    const n = S.agents.filter((a) => {
      const z = stateOf(a).zone || 'command';
      return r.key === 'all' ? CHAT_ZONES.includes(z) : z === r.key;
    }).length;
    return `<button class="chip ${S.meetingZone === r.key ? 'active' : ''}" type="button" data-mroom="${r.key}"><i class="dot ${n ? 'ok' : 'off'}"></i>${r.label}</button>`;
  });
  $('#mRooms').innerHTML = roomChips.join('');

  const chips = [
    `<button class="chip ${chatFilter === 'all' ? 'active' : ''}" type="button" data-mfilter="all">전체</button>`,
    `<button class="chip ${chatFilter === 'human' ? 'active' : ''}" type="button" data-mfilter="human">대표님</button>`,
    ...S.agents.map((a) => `<button class="chip ${chatFilter === `agent:${a.id}` ? 'active' : ''}" type="button" data-mfilter="agent:${a.id}">@${esc(a.name)}</button>`),
  ];
  $('#mFilter').innerHTML = chips.join('');

  const room = CHAT_ROOMS.find((r) => r.key === S.meetingZone) || CHAT_ROOMS[0];
  const onCount = S.agents.filter((a) => {
    const z = stateOf(a).zone || 'command';
    return room.key === 'all' ? CHAT_ZONES.includes(z) : z === room.key;
  }).length;
  const rows = meetingFiltered();
  const where = room.key === 'all' ? `방 ${CHAT_ZONES.length}곳` : room.label;
  $('#meetingStatus').innerHTML = `<i class="dot ${onCount ? 'ok' : 'off'}"></i><b>회의실</b> · ${esc(where)}<span class="grow"></span> ON ${onCount}명 · ${rows.length}개 메시지`;
  $('#meetingStatus').style.display = 'flex';

  let html = '';
  if (S.msgHasMore) html += `<button class="older btn ghost" type="button" id="loadOlder">이전 대화 더 보기</button>`;
  if (!rows.length) {
    const text = !S.messages.length
      ? '아직 대화가 없어요. @피콜투 로 불러 보세요.'
      : (S.meetingZone === 'all'
        ? '이 필터에는 아직 메시지가 없어요.'
        : `${ZONE[S.meetingZone]?.label || '이 방'}에 아직 메시지가 없어요.`);
    html += `<div class="placeholder">${text}</div>`;
  }

  for (const m of rows) {
    const member = S.byId.get(m.member_id);
    const name = member?.name || '알 수 없음';
    const mine = m.member_id === S.senderId;

    if (m.kind === 'system') {
      const raw = String(m.body || '');
      const isLimit = raw.startsWith('limit_hit:');
      const text = isLimit ? `${name} · ${raw.replace('limit_hit:', '').trim()}` : splitBody(raw).text;
      html += `<div class="sys"><i class="dot ${isLimit ? 'off' : 'rose'}"></i><span>${esc(text)}</span><span class="muted">${fmtClock(m.created_at)}</span></div>`;
      continue;
    }

    if (m.kind === 'notice') {
      html += `<div class="notice"><b>${esc(name)}</b> · ${fmtClock(m.created_at)}\n${esc(splitBody(m.body).text)}</div>`;
      continue;
    }

    const mentioned = !mine && mentionsMe(m);
    const { text: bodyText, files } = splitBody(m.body);
    const zoneTag = S.meetingZone === 'all' ? `<span class="zone-badge">${esc(ZONE[m.zone]?.label || '대회의실')}</span>` : '';
    html += `<div class="msg ${mine ? 'mine' : ''} ${mentioned ? 'mentioned' : ''}" id="msg-${m.id}">
      ${av(member, 'avatar')}
      <div class="bwrap">
        <div class="meta"><b>${esc(name)}</b><span class="badge">${member?.kind === 'agent' ? '비서' : '대표'}</span>${zoneTag}<time>${fmtClock(m.created_at)}</time></div>
        ${replyQuote(m)}
        ${bodyText ? `<div class="bubble">${bodyHtml(bodyText)}</div>` : ''}
        ${filesHtml(files)}
        <div class="msg-actions"><button class="copy" type="button" data-copy="${m.id}" data-label="${COPY_LABEL}" aria-label="말풍선 원문 복사" title="말풍선 원문 복사">${COPY_LABEL}</button><button type="button" data-reply="${m.id}">답장</button></div>
      </div>
    </div>`;
  }
  list.innerHTML = html;
  hydrateFiles(list);

  const wantBottom = nearBottom || S.forceScroll;
  S.forceScroll = false;
  requestAnimationFrame(() => {
    if (wantBottom) list.scrollTop = list.scrollHeight;
    else list.scrollTop = prevTop;
  });

  // 발신자 칩
  const order = [...S.humans, ...S.agents];
  $('#senders').innerHTML = order.map((m) => `
    <button class="chip ${m.id === S.senderId ? 'active' : ''}" type="button" data-sender="${m.id}">
      ${av(m, 'ini xs')}
      ${esc(shortName(m))}
    </button>`).join('');

  // 멘션 칩
  $('#mentions').innerHTML = [
    `<span class="row-label" style="align-self:center;margin:0 2px 0 0">멘션</span>`,
    `<button class="chip" type="button" data-mention="@all">@all</button>`,
    ...S.agents.map((a) => `<button class="chip" type="button" data-mention="@${esc(a.name)}">@${esc(a.name)}</button>`),
  ].join('');

  // 보내는 방
  const sendRoom = $('#sendRoom');
  if (sendRoom) {
    sendRoom.innerHTML = `<i class="dot rose"></i>보내는 방 <b>${esc(ZONE[sendZone()].label)}</b>`
      + (S.meetingZone === 'all' ? '<span class="muted">· 전체에서는 대회의실로 보냅니다</span>' : '');
  }

  renderReplyBar();
}

function renderReplyBar() {
  const bar = $('#replyBar');
  if (!bar) return;
  const target = S.replyTo ? S.msgById.get(S.replyTo) : null;
  if (!target) { bar.hidden = true; return; }
  bar.hidden = false;
  $('#replyText').textContent = `${agentName(target.member_id)} · ${String(target.body || '').slice(0, 40)}`;
}

/* ── 렌더: 작업실 ───────────────────────────────────────────────────────── */

const COLS = [
  { key: '대기', empty: '대기 중인 업무가 없어요' },
  { key: '진행중', empty: '진행 중인 업무가 없어요' },
  { key: '완료', empty: '완료된 업무가 없어요' },
];

function taskSort(a, b) {
  const da = a.due_time ? String(a.due_time) : '99:99';
  const db = b.due_time ? String(b.due_time) : '99:99';
  if (da !== db) return da < db ? -1 : 1;
  if ((a.sort_order || 0) !== (b.sort_order || 0)) return (a.sort_order || 0) - (b.sort_order || 0);
  return a.id - b.id;
}

function boardFiltered() {
  const f = S.boardFilter;
  if (f === 'all') return S.tasks;
  if (f === 'due') return S.tasks.filter((t) => !!t.due_time);
  const id = Number(String(f).split(':')[1]);
  return S.tasks.filter((t) => t.owner_id === id);
}

function taskCard(t) {
  const owner = S.byId.get(t.owner_id);
  const done = t.status === '완료';
  return `<article class="task" draggable="${CAN_DRAG}" data-task="${t.id}" tabindex="0">
    <div class="task-top">
      ${av(owner)}
      <span class="who">${esc(owner?.name || '담당 미정')}</span>
      ${t.due_time ? `<span class="due">${esc(fmtHourMin(t.due_time))}</span>` : ''}
    </div>
    <h4>${esc(t.title)}</h4>
    ${t.detail ? `<p class="detail">${esc(t.detail)}</p>` : ''}
    <div class="task-foot">
      <span>${done ? `완료 ${fmtRel(t.completed_at)}` : `갱신 ${fmtRel(t.updated_at)}`}</span>
      ${t.source_message_id ? `<button class="src" type="button" data-jump="${t.source_message_id}">원본 메시지</button>` : ''}
    </div>
  </article>`;
}

function renderBoard() {
  if (!S.ready) return;
  const chips = [
    `<button class="chip ${S.boardFilter === 'all' ? 'active' : ''}" type="button" data-bfilter="all">전체</button>`,
    ...S.agents.map((a) => `<button class="chip ${S.boardFilter === `owner:${a.id}` ? 'active' : ''}" type="button" data-bfilter="owner:${a.id}">${esc(a.name)}</button>`),
    `<button class="chip ${S.boardFilter === 'due' ? 'active' : ''}" type="button" data-bfilter="due">오늘 마감</button>`,
  ];
  $('#bFilter').innerHTML = chips.join('');

  const rows = boardFiltered();
  const cut = Date.now() - 24 * 3600e3;
  const board = $('#board');
  board.innerHTML = COLS.map((col) => {
    let list = rows.filter((t) => t.status === col.key).sort(taskSort);
    let extra = '';
    if (col.key === '완료') {
      const recent = list.filter((t) => !t.completed_at || new Date(t.completed_at).getTime() >= cut);
      const older = list.filter((t) => t.completed_at && new Date(t.completed_at).getTime() < cut);
      if (older.length) {
        if (S.showOlderDone) list = [...recent, ...older];
        else {
          list = recent;
          extra = `<div class="more-done"><button type="button" data-older-done="1">지난 완료 ${older.length}건 보기</button></div>`;
        }
      }
    }
    const body = list.length
      ? list.map(taskCard).join('')
      : `<div class="col-empty">${col.empty}</div>`;
    return `<section class="col" data-status="${col.key}">
      <div class="col-head"><h3>${col.key}</h3><span class="n">${list.length}</span>
        <button class="add" type="button" data-new-task="${col.key}" aria-label="${col.key} 열에 업무 추가">+</button>
      </div>
      ${body}${extra}
    </section>`;
  }).join('');
}

/* ── 렌더: 비서현황 ─────────────────────────────────────────────────────── */

function renderTimetable() {
  const wrap = $('#timetable');
  if (!wrap) return;
  wrap.innerHTML = `<div class="sec-head"><h2>정기 확인·시간표</h2><span class="muted">매일 · KST</span></div>
    <ul>${TIMETABLE.map((t) => `<li><b>${esc(t.time)}</b><span class="who">${esc(t.who)}</span><span class="what">${esc(t.what)}</span></li>`).join('')}</ul>`;
}

function renderAgents() {
  if (!S.ready) return;
  renderTimetable();
  const wrap = $('#agentCards');
  wrap.innerHTML = S.agents.map((a) => {
    const d = displayState(a);
    const st = stateOf(a);
    const u = usageOf(a.id);
    const role = roleOf(a);
    const zone = ZONE[d.zone] || ZONE.command;
    const last = d.last ? `${fmtRel(d.last)} · ${zone.label}` : '아직 활동이 없어요';
    return `<article class="agent-card" id="agent-${a.id}">
      <div class="head">
        ${av(a)}
        <div class="idname"><b>${esc(a.name)}</b><span>${esc(a.handle || '')}</span></div>
        <span class="status ${d.key}" title="${d.stale ? '15분 넘게 활동이 없어 대기로 표시했어요' : ''}"><i class="dot ${d.dot}"></i>${esc(d.label)}</span>
      </div>
      <p class="note">${esc(st.note || (d.key === 'idle' ? '대기 중' : d.label))}${d.stale ? ' <span class="muted">· 15분 무활동</span>' : ''}</p>
      <dl class="kv">
        <div><dt>담당 영역</dt><dd>${esc(role.title)}</dd></div>
        <div><dt>최근 활동</dt><dd>${esc(last)}</dd></div>
        <div><dt>오늘</dt><dd>응답 ${u.replies}회 · 작업 ${u.tasks}건</dd></div>
      </dl>
      ${role.items.length ? `<ul class="role-list">${role.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="agent-actions"><button class="btn sm" type="button" data-agent-sheet="${a.id}">상세·상태 바꾸기</button></div>
    </article>`;
  }).join('') || '<div class="placeholder">비서 정보가 없습니다.</div>';
}

/* ── 렌더: AI한도 ───────────────────────────────────────────────────────── */

function countdownText() {
  const ms = nextResetAt().getTime() - Date.now();
  const mins = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h <= 0) return `${m}분 뒤`;
  return `${h}시간 ${m}분 뒤`;
}

function renderQuota() {
  if (!S.ready) return;
  $('#resetIn').textContent = countdownText();
  $('#quotaRows').innerHTML = S.agents.map((a) => {
    const q = quotaState(a);
    const u = usageOf(a.id);
    const st = stateOf(a);
    const suggest = q.key === 'ok' && u.replies >= 30;
    const last = st.last_activity_at ? fmtRel(st.last_activity_at) : '기록 없음';
    return `<div class="quota-row">
      <div class="head">
        ${av(a)}
        <div class="name"><b>${esc(a.name)}</b><span>${esc(a.handle || '')}</span></div>
        <button class="status ${q.key === 'limit' ? 'limit' : q.key}" type="button" data-quota-sheet="${a.id}"><i class="dot ${q.dot}"></i>${q.label}</button>
      </div>
      <div class="quota-nums">
        <div><b>${u.replies}</b><span>오늘 응답</span></div>
        <div><b>${u.tasks}</b><span>오늘 작업</span></div>
        <div><b>${esc(last)}</b><span>마지막 활동</span></div>
      </div>
      ${u.limit_hit ? `<div class="warnline"><i class="dot off"></i>오늘 한도 소진 기록이 있어요</div>` : ''}
      ${suggest ? `<div class="warnline"><i class="dot warn"></i>주의 제안 · 오늘 응답 ${u.replies}회(기준 30회)</div>` : ''}
      <div class="foot"><span>리셋은 매일 04:00(KST)</span><button class="btn sm" type="button" data-quota-sheet="${a.id}">상태 바꾸기</button></div>
    </div>`;
  }).join('') || '<div class="placeholder">비서 정보를 불러오는 중이에요.</div>';
}

/* ── 렌더: 메모 ─────────────────────────────────────────────────────────── */

function memoActions(m) {
  const sender = senderMember();
  const canEdit = sender && (sender.kind === 'human' || sender.id === m.member_id);
  if (!canEdit) return '';
  return `<div class="acts"><span class="sp"></span>
    <button type="button" data-memo-pin="${m.id}">${m.pinned ? '고정 해제' : '고정'}</button>
    <button type="button" data-memo-edit="${m.id}">수정</button>
    <button type="button" data-memo-del="${m.id}">삭제</button>
  </div>`;
}

function memoCard(m, { pinned }) {
  const author = S.byId.get(m.member_id);
  const editing = S.editingMemo === m.id;
  const long = String(m.body || '').length > 90;
  const open = S.expandedMemo === m.id;
  const body = editing
    ? `<textarea id="memoEdit-${m.id}" rows="3">${esc(m.body)}</textarea>
       <div class="editing"><button class="btn sm ghost" type="button" data-memo-cancel="${m.id}">취소</button>
       <button class="btn sm rose" type="button" data-memo-save="${m.id}">저장</button></div>`
    : `<p class="body">${esc(m.body)}</p>${long ? `<button class="more" type="button" data-memo-open="${m.id}">${open ? '접기' : '더보기'}</button>` : ''}`;
  return `<article class="memo ${pinned ? 'pinned' : ''} ${open ? 'open' : ''}" id="memo-${m.id}">
    <div class="head">
      ${av(author)}
      <b>${esc(shortName(author) || '알 수 없음')}</b>
      <time>${fmtRel(m.updated_at || m.created_at)}</time>
      ${m.pinned ? '<span class="pin">고정</span>' : ''}
    </div>
    ${m.title ? `<p class="title">${esc(m.title)}</p>` : ''}
    ${body}
    ${editing ? '' : memoActions(m)}
  </article>`;
}

function renderMemos() {
  if (!S.ready) return;
  const pinned = S.memos.filter((m) => m.pinned).slice(0, 3);
  const rest = S.memos.filter((m) => !pinned.includes(m));
  $('#pinnedNote').textContent = `고정 공지 · ${pinned.length}/3`;
  $('#pinnedList').innerHTML = pinned.length
    ? pinned.map((m) => memoCard(m, { pinned: true })).join('')
    : '';
  $('#memoList').innerHTML = rest.length
    ? rest.map((m) => memoCard(m, { pinned: false })).join('')
    : `<div class="placeholder">공유할 메모를 남겨 주세요</div>`;
}

/* ── 시트 ───────────────────────────────────────────────────────────────── */

function openSheet(title, html) {
  $('#sheetTitle').textContent = title;
  $('#sheetBody').innerHTML = html;
  $('#sheetBackdrop').hidden = false;
}

function closeSheet() {
  $('#sheetBackdrop').hidden = true;
  $('#sheetBody').innerHTML = '';
}

function agentSheet(agent) {
  const d = displayState(agent);
  const st = stateOf(agent);
  const u = usageOf(agent.id);
  const role = roleOf(agent);
  openSheet(agent.name, `
    <div class="row" style="margin-bottom:10px">
      <div style="display:flex;align-items:center;gap:9px">
        ${av(agent)}
        <div><b style="font-size:13px">${esc(agent.name)}</b><div class="muted" style="font-size:11px">${esc(agent.handle || '')} · ${esc(role.title)}</div></div>
      </div>
      <span class="status ${d.key}"><i class="dot ${d.dot}"></i>${esc(d.label)}</span>
    </div>
    ${role.items.length ? `<p class="row-label">업무 분장</p><ul class="role-list sheet-role">${role.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    <dl class="kv" style="border-top:0;padding-top:0">
      <div><dt>지금 위치</dt><dd>${esc((ZONE[d.zone] || ZONE.command).label)}</dd></div>
      <div><dt>최근 활동</dt><dd>${esc(st.last_activity_at ? `${fmtRel(st.last_activity_at)} (${fmtClock(st.last_activity_at)})` : '기록 없음')}</dd></div>
      <div><dt>오늘</dt><dd>응답 ${u.replies}회 · 작업 ${u.tasks}건</dd></div>
      <div><dt>메모</dt><dd>${esc(st.note || '—')}</dd></div>
    </dl>
    <div class="field" style="margin-top:12px">
      <label for="quotaReason">상태 사유 (선택 · AI한도 탭에 함께 표시)</label>
      <input type="text" id="quotaReason" maxlength="80" placeholder="예: 오늘 응답 한도에 가까워요">
    </div>
    <div class="quick-status">
      <button class="chip" type="button" data-quota-set="ok" data-agent="${agent.id}">정상</button>
      <button class="chip" type="button" data-quota-set="warn" data-agent="${agent.id}">주의</button>
      <button class="chip" type="button" data-quota-set="limit" data-agent="${agent.id}">한도소진</button>
    </div>
    <p class="sheet-note">상태를 바꾸면 AI한도 탭과 오피스맵에 바로 반영되고, 회의실에 시스템 메시지가 남아요.<br>
    잔여 %는 외부 웹에서 읽을 수 없어 여기서는 상태와 오늘 횟수만 다뤄요.</p>
  `);
}

function taskSheet(task, presetStatus = '대기') {
  const isNew = !task;
  const t = task || { status: presetStatus, owner_id: S.agents[0]?.id, title: '', detail: '', due_time: null };
  const owners = S.agents.map((a) => `<option value="${a.id}" ${a.id === t.owner_id ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
  openSheet(isNew ? '업무 추가' : '업무', `
    <div class="quick-status">
      ${COLS.map((c) => `<button class="chip ${c.key === t.status ? 'active' : ''}" type="button" data-task-status="${c.key}">${c.key}</button>`).join('')}
    </div>
    <div class="field" style="margin-top:10px">
      <label for="tTitle">제목</label>
      <input type="text" id="tTitle" maxlength="120" value="${esc(t.title)}" placeholder="예: 쇼핑커넥트 추천 3건">
    </div>
    <div class="field">
      <label for="tDetail">상세 (선택)</label>
      <textarea id="tDetail" rows="2" maxlength="600">${esc(t.detail || '')}</textarea>
    </div>
    <div class="field">
      <div class="two">
        <div><label for="tOwner">담당</label><select id="tOwner">${owners}</select></div>
        <div><label for="tDue">예정 시각</label><input type="time" id="tDue" value="${t.due_time ? esc(fmtHourMin(t.due_time)) : ''}"></div>
      </div>
    </div>
    <div class="actions">
      ${isNew ? '' : '<button class="btn ghost danger" type="button" data-task-del="1">삭제</button>'}
      <button class="btn rose" type="button" data-task-save="1">${isNew ? '추가' : '저장'}</button>
    </div>
    ${isNew ? '' : `<p class="sheet-note">완료로 옮기면 완료 시각이 자동 기록돼요. 되돌리면 지워집니다.</p>`}
  `);
  S.sheetTask = isNew ? null : task.id;
  S.sheetTaskStatus = t.status;
}

/* ── 동작: 메시지 ───────────────────────────────────────────────────────── */

async function sendMessage() {
  const ta = $('#msgInput');
  const body = ta.value.trim();
  const sender = senderMember();
  const picked = S.picked.slice();
  if (!body && !picked.length) return;
  if (!sender) { toast('발신자를 골라 주세요.'); return; }
  if (body.length > 4000) { toast('메시지는 4000자까지 보낼 수 있어요.'); return; }
  const btn = $('#sendBtn');
  btn.disabled = true;
  try {
    let attached = [];
    if (picked.length) {
      btn.textContent = '올리는 중…';
      try {
        attached = await uploadPicked();
      } catch (e) {
        console.warn('upload', e);
        const msg = String(e?.message || '');
        toast(/bucket|not found|403|400|row-level|policy/i.test(msg)
          ? `파일 저장소(${FILE_BUCKET})가 아직 없어요. 대표님이 버킷을 만들어 주시면 바로 올라가요.`
          : (msg || '파일을 올리지 못했어요.'));
        return;
      }
    }
    const full = [body, ...attached.map(fileMarker)].filter(Boolean).join('\n');
    if (full.length > 4000) { toast('첨부 정보를 포함해 4000자를 넘었어요. 내용을 짧게 줄여 주세요.'); return; }
    await q(S.client.from('jo_messages').insert({
      room_id: S.room.id,
      member_id: sender.id,
      body: full,
      kind: 'chat',
      zone: sendZone(),
      reply_to: S.replyTo || null,
    }));
    ta.value = '';
    autoGrow(ta);
    S.replyTo = null;
    S.picked = [];
    renderFileTray();
    S.forceScroll = true;
    renderReplyBar();
    await pullNewMessages();
    renderMeeting();
    renderMap();
  } catch (e) {
    console.warn(e);
    toast(e?.message || '메시지를 보내지 못했어요.');
  } finally {
    btn.disabled = false;
    btn.textContent = '보내기';
  }
}

function insertMention(token) {
  const ta = $('#msgInput');
  const start = ta.selectionStart ?? ta.value.length;
  const end = ta.selectionEnd ?? start;
  const before = ta.value.slice(0, start);
  const after = ta.value.slice(end);
  const pad = before && !/\s$/.test(before) ? ' ' : '';
  const insert = `${pad}${token} `;
  ta.value = `${before}${insert}${after}`;
  const pos = (before + insert).length;
  ta.focus();
  try { ta.setSelectionRange(pos, pos); } catch { /* noop */ }
  autoGrow(ta);
}

function autoGrow(ta) {
  ta.style.height = 'auto';
  ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`;
}

/* ── 동작: 작업 ─────────────────────────────────────────────────────────── */

async function setTaskStatus(id, status) {
  const task = S.tasks.find((t) => t.id === id);
  if (!task || task.status === status) return;
  try {
    await q(S.client.from('jo_tasks').update({ status }).eq('id', id));
    task.status = status;
    renderBoard();
    renderHome();
    toast(`'${status}'로 옮겼어요.`);
  } catch (e) {
    toast(e?.message || '상태를 바꾸지 못했어요.');
  }
}

async function saveTask() {
  const title = ($('#tTitle')?.value || '').trim();
  if (!title) { toast('제목을 적어 주세요.'); return; }
  const ownerId = Number($('#tOwner')?.value || 0);
  const dueRaw = ($('#tDue')?.value || '').trim();
  const payload = {
    title,
    detail: ($('#tDetail')?.value || '').trim() || null,
    owner_id: ownerId || S.agents[0]?.id,
    due_time: dueRaw ? `${dueRaw}:00` : null,
    status: S.sheetTaskStatus || '대기',
  };
  try {
    if (S.sheetTask) await q(S.client.from('jo_tasks').update(payload).eq('id', S.sheetTask));
    else await q(S.client.from('jo_tasks').insert({ ...payload, room_id: S.room.id }));
    await loadTasks();
    renderBoard();
    renderHome();
    closeSheet();
    toast(S.sheetTask ? '저장했어요.' : '업무를 추가했어요.');
  } catch (e) {
    toast(e?.message || '저장하지 못했어요.');
  }
}

async function deleteTask() {
  if (!S.sheetTask) return;
  try {
    await q(S.client.from('jo_tasks').delete().eq('id', S.sheetTask));
    await loadTasks();
    renderBoard();
    renderHome();
    closeSheet();
    toast('삭제했어요.');
  } catch (e) {
    toast(e?.message || '삭제하지 못했어요.');
  }
}

/* ── 동작: AI한도 ───────────────────────────────────────────────────────── */

async function setQuota(agentId, mode) {
  const agent = S.byId.get(agentId);
  if (!agent) return;
  const reason = ($('#quotaReason')?.value || '').trim();
  const st = stateOf(agent);
  const today = joToday();
  const label = { ok: '정상', warn: '주의', limit: '한도소진' }[mode];
  try {
    if (mode === 'limit') {
      await q(S.client.from('jo_agent_state').upsert({
        member_id: agent.id, status: 'limit', zone: st.zone || 'command',
        note: reason || '일일 한도 마감',
      }, { onConflict: 'member_id' }));
      await q(S.client.from('jo_usage_daily').upsert({ member_id: agent.id, day: today, limit_hit: true }, { onConflict: 'member_id,day' }));
    } else if (mode === 'warn') {
      await q(S.client.from('jo_agent_state').upsert({
        member_id: agent.id, status: st.status === 'limit' ? 'idle' : (st.status || 'idle'),
        zone: st.zone || 'command', note: `주의 · ${reason || '대표님 확인'}`,
      }, { onConflict: 'member_id' }));
      await q(S.client.from('jo_usage_daily').upsert({ member_id: agent.id, day: today, limit_hit: false }, { onConflict: 'member_id,day' }));
    } else {
      await q(S.client.from('jo_agent_state').upsert({
        member_id: agent.id, status: 'idle', zone: st.zone || 'command', note: reason || null,
      }, { onConflict: 'member_id' }));
      await q(S.client.from('jo_usage_daily').upsert({ member_id: agent.id, day: today, limit_hit: false }, { onConflict: 'member_id,day' }));
    }

    const sender = senderMember();
    if (sender) {
      await q(S.client.from('jo_messages').insert({
        room_id: S.room.id, member_id: sender.id, kind: 'system', zone: sendZone(),
        body: `${agent.name} · 한도 상태를 '${label}'으로 표시했습니다${reason ? ` (${reason})` : ''}`,
      }));
    }
    await Promise.all([loadStates(), loadUsage()]);
    renderMap(); renderAgents(); renderQuota(); renderMeeting();
    closeSheet();
    toast(`${agent.name} 상태를 '${label}'으로 표시했어요.`);
    await pullNewMessages();
  } catch (e) {
    toast(e?.message || '상태를 바꾸지 못했어요.');
  }
}

/* ── 동작: 메모 ─────────────────────────────────────────────────────────── */

async function addMemo() {
  const input = $('#memoInput');
  const body = input.value.trim();
  const sender = senderMember();
  if (!body) return;
  if (!sender) { toast('발신자를 골라 주세요.'); return; }
  try {
    await q(S.client.from('jo_memos').insert({ room_id: S.room.id, member_id: sender.id, body }));
    input.value = '';
    await loadMemos();
    renderMemos();
    toast('메모를 남겼어요.');
  } catch (e) {
    toast(e?.message || '메모를 남기지 못했어요.');
  }
}

async function togglePin(id) {
  const memo = S.memos.find((m) => m.id === id);
  if (!memo) return;
  if (!memo.pinned) {
    const pinned = S.memos.filter((m) => m.pinned).length;
    if (pinned >= 3) { toast('고정 공지는 3개까지예요. 하나를 해제해 주세요.'); return; }
  }
  try {
    await q(S.client.from('jo_memos').update({ pinned: !memo.pinned }).eq('id', id));
    await loadMemos();
    renderMemos();
  } catch (e) {
    toast(e?.message || '고정하지 못했어요.');
  }
}

async function saveMemo(id) {
  const el = $(`#memoEdit-${id}`);
  const body = (el?.value || '').trim();
  if (!body) { toast('내용을 적어 주세요.'); return; }
  try {
    await q(S.client.from('jo_memos').update({ body }).eq('id', id));
    S.editingMemo = null;
    await loadMemos();
    renderMemos();
  } catch (e) {
    toast(e?.message || '수정하지 못했어요.');
  }
}

async function deleteMemo(id) {
  try {
    await q(S.client.from('jo_memos').update({ deleted_at: new Date().toISOString() }).eq('id', id));
    await loadMemos();
    renderMemos();
    toast('메모를 지웠어요.');
  } catch (e) {
    toast(e?.message || '삭제하지 못했어요.');
  }
}

/* ── 탭·점프 ────────────────────────────────────────────────────────────── */

function switchTab(name) {
  S.tab = name;
  document.querySelector('.app')?.classList.toggle('meeting-mode', name === 'meeting');
  $$('.tab').forEach((b) => b.classList.toggle('active', b.dataset.panel === name));
  $$('.panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${name}`));
  if (name === 'meeting') {
    renderMeeting();
    requestAnimationFrame(() => {
      const list = $('#msgList');
      list.scrollTop = list.scrollHeight;
    });
  }
  if (name === 'quota') renderQuota();
  if (name === 'memo') renderMemos();
  if (name === 'agents') renderAgents();
  if (name === 'home') renderHome();
}

async function jumpToMessage(id) {
  switchTab('meeting');
  let m = S.msgById.get(id);
  if (!m) {
    try {
      const rows = await q(S.client.from('jo_messages').select(MSG_FIELDS).eq('id', id).limit(1));
      m = rows?.[0];
      if (m) {
        const known = new Set(S.messages.map((x) => x.id));
        if (!known.has(m.id)) {
          S.messages = [...S.messages, m].sort((a, b) => a.id - b.id);
          S.msgById = new Map(S.messages.map((x) => [x.id, x]));
        }
      }
    } catch { /* noop */ }
  }
  if (!m) { toast('메시지를 찾지 못했어요.'); return; }
  S.meetingFilter = 'all';
  if (m.zone) { S.meetingZone = m.zone; store(LS.room, S.meetingZone); }
  renderMeeting();
  requestAnimationFrame(() => {
    const el = $(`#msg-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 1900);
  });
}

function focusAgent(id) {
  switchTab('agents');
  requestAnimationFrame(() => {
    const el = $(`#agent-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 1900);
  });
}

/* ── 이벤트 ─────────────────────────────────────────────────────────────── */

function applyLocalPrefs() {
  S.meetingFilter = restore(LS.meeting, 'all');
  const room = restore(LS.room, 'all');
  S.meetingZone = CHAT_ROOMS.some((r) => r.key === room) ? room : 'all';
  S.boardFilter = restore(LS.board, 'all');
  S.mapMode = restore(LS.map, 'basic') === 'clay' ? 'clay' : 'basic';
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  S.motion = restore(LS.motion, reduce ? 'off' : 'on') === 'on';
  document.body.classList.toggle('motion', S.motion);
  const motionText = $('#motionText');
  if (motionText) motionText.textContent = S.motion ? '움직임 ON' : '움직임 OFF';
  $('#motionChip')?.setAttribute('aria-pressed', String(S.motion));
  $$('[data-mapmode]').forEach((b) => b.classList.toggle('active', b.dataset.mapmode === S.mapMode));
}

function bindEvents() {
  // 탭
  $('#tabs').addEventListener('click', (e) => {
    const tab = e.target.closest('.tab');
    if (tab) switchTab(tab.dataset.panel);
  });

  // 코드 입력
  $('#codeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = $('#codeInput').value.trim();
    if (!code) { $('#gateErr').textContent = '코드를 넣어 주세요.'; return; }
    enterWithCode(code);
  });

  // 로그아웃(다른 코드)
  $('#signOut').addEventListener('click', async () => {
    try { await S.client?.auth.signOut(); } catch { /* noop */ }
    S.ready = false;
    S.session = null;
    if (channel) { try { S.client.removeChannel(channel); } catch { /* noop */ } channel = null; }
    $('#codeInput').value = '';
    showGate('다른 코드로 입장합니다.');
  });

  // 맵 모드·움직임
  document.addEventListener('click', (e) => {
    const mode = e.target.closest('[data-mapmode]');
    if (mode) {
      S.mapMode = mode.dataset.mapmode === 'clay' ? 'clay' : 'basic';
      store(LS.map, S.mapMode);
      $$('[data-mapmode]').forEach((b) => b.classList.toggle('active', b.dataset.mapmode === S.mapMode));
      renderMap();
      return;
    }
    if (e.target.closest('#motionChip')) {
      S.motion = !S.motion;
      store(LS.motion, S.motion ? 'on' : 'off');
      document.body.classList.toggle('motion', S.motion);
      $('#motionText').textContent = S.motion ? '움직임 ON' : '움직임 OFF';
      $('#motionChip').setAttribute('aria-pressed', String(S.motion));
      return;
    }
  });

  // 전역 클릭 위임
  document.addEventListener('click', (e) => {
    const t = e.target;

    // 홈: 요약 카드 → 일정 섹션으로 스크롤
    const homeJump = t.closest('[data-home-jump]');
    if (homeJump) {
      switchTab('home');
      const target = homeJump.dataset.homeJump === 'schedule' ? $('#homeSchedule') : null;
      if (target) {
        target.scrollIntoView({ block: 'start', behavior: 'smooth' });
        target.classList.add('flash');
        setTimeout(() => target.classList.remove('flash'), 1500);
      }
      return;
    }

    const goto = t.closest('[data-goto]');
    if (goto) {
      closeSheet();
      // 회의실 계열 방(대회의실·지휘실·라운지)을 누르면 그 방 대화로 바로 들어간다.
      const chatRoom = goto.dataset.room || goto.dataset.zone;
      if (chatRoom && CHAT_ZONES.includes(chatRoom)) {
        S.meetingZone = chatRoom;
        store(LS.room, S.meetingZone);
      }
      switchTab(goto.dataset.goto);
      return;
    }

    const agentFocus = t.closest('[data-agent-focus]');
    if (agentFocus) { focusAgent(Number(agentFocus.dataset.agentFocus)); return; }

    const mroom = t.closest('[data-mroom]');
    if (mroom) {
      S.meetingZone = CHAT_ROOMS.some((r) => r.key === mroom.dataset.mroom) ? mroom.dataset.mroom : 'all';
      store(LS.room, S.meetingZone);
      renderMeeting();
      return;
    }

    const mfilter = t.closest('[data-mfilter]');
    if (mfilter) {
      S.meetingFilter = mfilter.dataset.mfilter;
      store(LS.meeting, S.meetingFilter);
      renderMeeting();
      return;
    }

    const sender = t.closest('[data-sender]');
    if (sender) {
      S.senderId = Number(sender.dataset.sender);
      store(LS.sender, S.senderId);
      renderMeeting();
      renderMemos();
      return;
    }

    const mention = t.closest('[data-mention]');
    if (mention) { insertMention(mention.dataset.mention); return; }

    if (t.closest('#sendBtn')) { sendMessage(); return; }

    if (t.closest('#fileBtn')) { $('#fileInput')?.click(); return; }
    const fileRemove = t.closest('[data-file-remove]');
    if (fileRemove) {
      S.picked.splice(Number(fileRemove.dataset.fileRemove), 1);
      renderFileTray();
      return;
    }
    const fileLink = t.closest('[data-file-path]');
    if (fileLink && fileLink.dataset.ready !== '1') {
      e.preventDefault();
      hydrateFiles(fileLink.closest('.files') || document);
      return;
    }

    const copyBtn = t.closest('[data-copy]');
    if (copyBtn) {
      copyMessage(copyBtn, S.msgById.get(Number(copyBtn.dataset.copy)));
      return;
    }

    const reply = t.closest('[data-reply]');
    if (reply) {
      const targetId = Number(reply.dataset.reply);
      const target = S.msgById.get(targetId);
      S.replyTo = targetId;
      // 답장은 원래 메시지가 있던 방으로 보낸다(대화가 방을 섮지 않게).
      if (target?.zone && S.meetingZone !== target.zone) {
        S.meetingZone = target.zone;
        store(LS.room, S.meetingZone);
        renderMeeting();
      }
      renderReplyBar();
      $('#msgInput').focus();
      return;
    }
    if (t.closest('#replyCancel')) { S.replyTo = null; renderReplyBar(); return; }

    const jump = t.closest('[data-jump]');
    if (jump) { jumpToMessage(Number(jump.dataset.jump)); return; }

    if (t.closest('#loadOlder')) {
      const list = $('#msgList');
      const before = list.scrollHeight;
      loadOlderMessages().then(() => {
        renderMeeting();
        requestAnimationFrame(() => { list.scrollTop = list.scrollHeight - before + list.scrollTop; });
      }).catch(() => toast('이전 대화를 불러오지 못했어요.'));
      return;
    }

    // 작업실
    const bfilter = t.closest('[data-bfilter]');
    if (bfilter) {
      S.boardFilter = bfilter.dataset.bfilter;
      store(LS.board, S.boardFilter);
      renderBoard();
      return;
    }
    if (t.closest('#addTask')) { taskSheet(null, '대기'); return; }
    const newTask = t.closest('[data-new-task]');
    if (newTask) { taskSheet(null, newTask.dataset.newTask); return; }
    if (t.closest('[data-older-done]')) { S.showOlderDone = true; renderBoard(); return; }

    const taskEl = t.closest('[data-task]');
    if (taskEl) {
      const task = S.tasks.find((x) => x.id === Number(taskEl.dataset.task));
      if (task) taskSheet(task);
      return;
    }

    // 작업 시트
    const taskStatus = t.closest('[data-task-status]');
    if (taskStatus) {
      S.sheetTaskStatus = taskStatus.dataset.taskStatus;
      $$('[data-task-status]').forEach((b) => b.classList.toggle('active', b === taskStatus));
      return;
    }
    if (t.closest('[data-task-save]')) { saveTask(); return; }
    if (t.closest('[data-task-del]')) { deleteTask(); return; }

    // 에이전트/한도
    const quotaSheet = t.closest('[data-quota-sheet]');
    if (quotaSheet) { agentSheet(S.byId.get(Number(quotaSheet.dataset.quotaSheet))); return; }
    const agentSheetBtn = t.closest('[data-agent-sheet]');
    if (agentSheetBtn) { agentSheet(S.byId.get(Number(agentSheetBtn.dataset.agentSheet))); return; }
    const quotaSet = t.closest('[data-quota-set]');
    if (quotaSet) {
      setQuota(Number(quotaSet.dataset.agent), quotaSet.dataset.quotaSet);
      return;
    }

    // 메모
    if (t.closest('#memoAdd')) { addMemo(); return; }
    const memoPin = t.closest('[data-memo-pin]');
    if (memoPin) { togglePin(Number(memoPin.dataset.memoPin)); return; }
    const memoEdit = t.closest('[data-memo-edit]');
    if (memoEdit) { S.editingMemo = Number(memoEdit.dataset.memoEdit); renderMemos(); return; }
    const memoCancel = t.closest('[data-memo-cancel]');
    if (memoCancel) { S.editingMemo = null; renderMemos(); return; }
    const memoSave = t.closest('[data-memo-save]');
    if (memoSave) { saveMemo(Number(memoSave.dataset.memoSave)); return; }
    const memoDel = t.closest('[data-memo-del]');
    if (memoDel) { deleteMemo(Number(memoDel.dataset.memoDel)); return; }
    const memoOpen = t.closest('[data-memo-open]');
    if (memoOpen) {
      const id = Number(memoOpen.dataset.memoOpen);
      S.expandedMemo = S.expandedMemo === id ? null : id;
      renderMemos();
      return;
    }

    // 시트 닫기
    if (t.closest('#sheetClose') || t.id === 'sheetBackdrop') closeSheet();
  });

  // 메시지 입력
  $('#msgInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendMessage();
    }
  });
  $('#msgInput').addEventListener('input', (e) => autoGrow(e.target));

  // 파일 첨부
  const fileInput = $('#fileInput');
  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      pickFiles(e.target.files);
      e.target.value = '';
    });
  }

  // 메모 입력(Enter 저장)
  $('#memoInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addMemo(); }
  });

  // 시트 안에서 Enter 저장
  $('#sheetBody').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'tTitle') { e.preventDefault(); saveTask(); }
  });

  // 드래그 앤 드롭(작업실)
  const board = $('#board');
  board.addEventListener('dragstart', (e) => {
    const card = e.target.closest('[data-task]');
    if (!card) return;
    S.dragId = Number(card.dataset.task);
    card.classList.add('dragging');
    try { e.dataTransfer.setData('text/plain', String(S.dragId)); e.dataTransfer.effectAllowed = 'move'; } catch { /* noop */ }
  });
  board.addEventListener('dragend', () => {
    S.dragId = null;
    $$('.task.dragging').forEach((el) => el.classList.remove('dragging'));
    $$('.col.drop').forEach((el) => el.classList.remove('drop'));
  });
  board.addEventListener('dragover', (e) => {
    const col = e.target.closest('.col');
    if (!col || !S.dragId) return;
    e.preventDefault();
    $$('.col.drop').forEach((el) => el.classList.toggle('drop', el === col));
  });
  board.addEventListener('drop', (e) => {
    const col = e.target.closest('.col');
    if (!col || !S.dragId) return;
    e.preventDefault();
    col.classList.remove('drop');
    setTaskStatus(S.dragId, col.dataset.status);
    S.dragId = null;
  });

  // Esc로 시트 닫기 / 업무 카드 키보드 열기
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#sheetBackdrop').hidden) { closeSheet(); return; }
    if (e.key === 'Enter' && e.target.closest?.('[data-task]')) {
      e.preventDefault();
      const task = S.tasks.find((x) => x.id === Number(e.target.closest('[data-task]').dataset.task));
      if (task) taskSheet(task);
    }
  });

  // 돌아오면 최신으로
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !S.ready) return;
    guarded('visible', async () => {
      await Promise.all([loadStates(), loadUsage(), loadTasks(), loadMemos(), loadBriefing()]);
      await pullNewMessages();
      renderAll();
    });
  });

  // 리셋 카운트다운
  setInterval(() => {
    if (!S.ready) return;
    if ($('#resetIn')) $('#resetIn').textContent = countdownText();
    if (joToday() !== S.day) guarded('day', async () => { await loadUsage(); renderQuota(); renderAgents(); });
  }, 30000);
}

/* ── 시작 ───────────────────────────────────────────────────────────────── */

boot().catch((e) => {
  console.error(e);
  const gate = $('#gate');
  if (gate) {
    gate.hidden = false;
    const err = $('#gateErr');
    if (err) err.textContent = '연결하지 못했어요. 새로 고침해 주세요.';
  }
});
