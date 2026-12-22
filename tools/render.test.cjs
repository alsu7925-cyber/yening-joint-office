/* 렌더 스모크 테스트 — 실제 Supabase 대신 목 DB를 물려 6개 탭을 모두 그려 본다. */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace(/<script type="module" src="app\.js"><\/script>/, '');
const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8')
  .replace('await import(CFG.supabaseModule)', 'await window.__fakeSupabase()');

const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString();
const today = () => {
  const t = new Date(Date.now() + 9 * 3600e3);
  t.setUTCHours(t.getUTCHours() - 4);
  return t.toISOString().slice(0, 10);
};

const db = {
  jo_rooms: [{ id: 1, slug: 'main', name: '🏢 내 꼬붕들 ❤️' }],
  jo_members: [
    { id: 1, room_id: 1, name: '예닝 대표님', handle: '@yening7', slug: null, kind: 'human', is_admin: true, area: '본캐 · 오피스 · 티스토리', sort_order: 1 },
    { id: 2, room_id: 1, name: '리옌 대표님', handle: '@liyen6', slug: null, kind: 'human', is_admin: true, area: '피콜투 측 대표', sort_order: 2 },
    { id: 3, room_id: 1, name: '예닝222 대표님', handle: '@yening2', slug: null, kind: 'human', is_admin: true, area: '피콜쓰리 측 대표', sort_order: 3 },
    { id: 4, room_id: 1, name: '피콜로', handle: '@yening7', slug: 'piccolo', kind: 'agent', is_admin: false, area: '메인 비서 · 총괄 — 티스토리 3곳 이미지·검수·예약발행(14:30·15:30·19:05) · 체험단·노션 · 예브 챌린지·나니비니 · 07:00 브리핑 → 07:15 키워드 취합 → 07:40 노션 8곳 · 08:05 정산 · 09:00 스냅샷 · 23:40 최종 브리핑', sort_order: 10 },
    { id: 5, room_id: 1, name: '피콜투', handle: '@liyen6', slug: 'pickoltwo', kind: 'agent', is_admin: false, area: '네이버 블로그 원고·소통 보조 — 매일 아침 청약·지역개발 글감 브리핑 (07:25) · 마감 통계 · 수익 연동', sort_order: 11 },
    { id: 6, room_id: 1, name: '피콜쓰리', handle: '@yening2', slug: 'pickolthree', kind: 'agent', is_admin: false, area: '티스토리 원고 전담 · KBO FA · 나니비니 — 티스토리 3곳(펫·플랜트·픽모아) 원고 작성 → 13:30·14:30·18:00 발행 전 비서방 전달 · 매 15분 KBO FA 미계약 선수 실시간 감시(스포브리핑 속보) · 매시 20분 나니비니 통합 상태 확인', sort_order: 12 },
    { id: 7, room_id: 1, name: '뮤탱', handle: '@mutang', slug: 'mutang', kind: 'agent', is_admin: false, area: '블로그 3곳 통계 · 클립 영상 — 예지브러리·픽모아·세이브데스크 통계 · 07:15 아침 키워드(예지브러리·픽모아·세이브데스크 + 긴급 이슈 · 중복 검수 먼저) · 08:00 어제 확정 실적 · 23:30 당일 통계 · 클립(숏폼) 영상 제작 · 쇼커 고수수료 확인 · 블로그별 링크 발급 · PC 크롬 보조', sort_order: 13 },
    { id: 8, room_id: 1, name: '츄베릅', handle: '@chubereup', slug: 'chubereup', kind: 'agent', is_admin: false, area: '자료 담당 (Cue AI) — 매일 07:00 전날 글 목록 file.csv 생성 · 드라이브 · 비서실 업로드 · 10:30 체험단 새 공고·마감 추리기 (안양·군포 맛집·배송형 + 임박 마감)', sort_order: 14 },
    { id: 9, room_id: 1, name: '뮤퉁', handle: '@mutoong', slug: 'mutoong', kind: 'agent', is_admin: false, area: '서브 3곳 통계 담당 — 워드데스크·내몸데스크·스포브리핑 통계 확인·수집 · 23:30 당일 통계 업로드 · 블로그·크리에이터 어드바이저 통계만 열람', sort_order: 15 },
    { id: 10, room_id: 1, name: '버들이', handle: '@bird', slug: 'bird', kind: 'agent', is_admin: false, area: '트렌드·쇼커 수집 (네이버 버드) — 07:10 전날 네이버 메인 유입 트렌드 TOP 20 · 전날 주제별 인기 유입 검색어 TOP 20 (12개 주제) · 쇼핑커넥트 고수수료 상품 5곳 × 각 1개', sort_order: 16 },
    { id: 11, room_id: 1, name: '븅', handle: '@byung', slug: 'byung', kind: 'agent', is_admin: false, area: 'RSS 누적목록 수집·드라이브 업로드 (랫서판다) — 매일 05:00 공개 RSS 10곳(네이버 7·티스토리 3) 새 글 수집 → 06:00 피콜로통로 > 블로그_전체누적목록 폴더에 블로그_전체누적목록_YYYYMMDD.csv · 블로그_전날발행분_YYYYMMDD.csv 2종 업로드', sort_order: 17 },
  ],
  jo_agent_state: [
    { member_id: 4, status: 'working', zone: 'command', note: '픽모아 원고 정리 중', last_activity_at: iso(2 * 60000), updated_at: iso(2 * 60000) },
    { member_id: 5, status: 'idle', zone: 'meeting', note: '대기 중', last_activity_at: iso(40 * 60000), updated_at: iso(40 * 60000) },
    { member_id: 6, status: 'limit', zone: 'lounge', note: '일일 한도 마감', last_activity_at: iso(3 * 3600e3), updated_at: iso(3 * 3600e3) },
    { member_id: 7, status: 'idle', zone: 'work', note: '영상·네이버 담당으로 합류 · 대기 중', last_activity_at: null, updated_at: iso(600e3) },
    { member_id: 8, status: 'idle', zone: 'work', note: '자료 담당으로 합류 · 대기 중', last_activity_at: iso(9 * 60000), updated_at: iso(9 * 60000) },
    { member_id: 9, status: 'idle', zone: 'work', note: '보조 비서로 합류 · 대기 중', last_activity_at: iso(4 * 60000), updated_at: iso(4 * 60000) },
    { member_id: 10, status: 'idle', zone: 'work', note: '트렌드·쇼커 수집 담당으로 합류 · 대기 중', last_activity_at: iso(6 * 60000), updated_at: iso(6 * 60000) },
    { member_id: 11, status: 'idle', zone: 'work', note: 'RSS 누적목록 수집 담당으로 합류 · 랫서판다 · 대기 중', last_activity_at: iso(8 * 60000), updated_at: iso(8 * 60000) },
  ],
  jo_usage_daily: [
    { member_id: 4, day: today(), replies: 12, tasks: 4, limit_hit: false },
    { member_id: 5, day: today(), replies: 31, tasks: 2, limit_hit: false },
    { member_id: 6, day: today(), replies: 8, tasks: 1, limit_hit: true },
    { member_id: 7, day: today(), replies: 0, tasks: 0, limit_hit: false },
    { member_id: 8, day: today(), replies: 2, tasks: 0, limit_hit: false },
    { member_id: 9, day: today(), replies: 0, tasks: 0, limit_hit: false },
    { member_id: 10, day: today(), replies: 3, tasks: 0, limit_hit: false },
    { member_id: 11, day: today(), replies: 1, tasks: 0, limit_hit: false },
  ],
  jo_tasks: [
    { id: 1, room_id: 1, owner_id: 4, title: '아침 이슈 키워드 (노션 업로드)', detail: '07:40 · 노션 업로드까지', status: '완료', due_time: '07:40:00', sort_order: 10, source_message_id: 1, completed_at: iso(3600e3), created_at: iso(86400e3), updated_at: iso(3600e3) },
    { id: 2, room_id: 1, owner_id: 4, title: '수익 정산', detail: '08:30', status: '완료', due_time: '08:30:00', sort_order: 12, completed_at: iso(30 * 3600e3), created_at: iso(86400e3), updated_at: iso(30 * 3600e3) },
    { id: 3, room_id: 1, owner_id: 4, title: '오피스 스냅샷', detail: '09:00', status: '진행중', due_time: '09:00:00', sort_order: 13, created_at: iso(86400e3), updated_at: iso(600e3) },
    { id: 4, room_id: 1, owner_id: 5, title: '전날 확정 통계 엑셀', detail: '09:15', status: '대기', due_time: '09:15:00', sort_order: 20, created_at: iso(86400e3), updated_at: iso(86400e3) },
    { id: 5, room_id: 1, owner_id: 6, title: '픽모아 신규 원고 26건', detail: '비공개 글 재작성', status: '진행중', due_time: null, sort_order: 32, created_at: iso(86400e3), updated_at: iso(1200e3) },
    { id: 6, room_id: 1, owner_id: 6, title: '키워드 레이더', detail: '네이버 홈판 실시간 수집·누적', status: '대기', due_time: null, sort_order: 33, created_at: iso(86400e3), updated_at: iso(86400e3) },
  ],
  jo_memos: [
    { id: 3, room_id: 1, member_id: 1, title: null, body: '이번 주는 순위 추적을 09:00으로 통일합니다.', pinned: true, deleted_at: null, created_at: iso(7200e3), updated_at: iso(7200e3) },
    { id: 2, room_id: 1, member_id: 3, title: null, body: '쇼핑커넥트 추천은 07:30에 올리고, 사진은 그날 오후에 정리해 주세요.', pinned: false, deleted_at: null, created_at: iso(3600e3), updated_at: iso(3600e3) },
    { id: 1, room_id: 1, member_id: 5, title: null, body: '댓글 답글 양식은 마지막 문장을 질문으로 끝내지 않기.', pinned: false, deleted_at: null, created_at: iso(600e3), updated_at: iso(600e3) },
  ],
  jo_messages: [
    { id: 1, room_id: 1, member_id: 3, body: '@피콜로 아침 이슈 키워드 올려줘', kind: 'chat', zone: 'meeting', reply_to: null, created_at: iso(3600e3) },
    { id: 2, room_id: 1, member_id: 4, body: '네, 실행하겠습니다. 07:40까지 노션에 올릴게요.', kind: 'chat', zone: 'meeting', reply_to: 1, created_at: iso(3500e3) },
    { id: 3, room_id: 1, member_id: 5, body: '어제 글 순위는 09:00에 올리겠습니다.', kind: 'chat', zone: 'command', reply_to: null, created_at: iso(3000e3) },
    { id: 4, room_id: 1, member_id: 6, body: '픽모아 원고 26건 중 8건 완료했어요.', kind: 'chat', zone: 'lounge', reply_to: null, created_at: iso(2000e3) },
    { id: 5, room_id: 1, member_id: 6, body: 'limit_hit: 일일 한도 마감', kind: 'system', zone: 'lounge', reply_to: null, created_at: iso(1800e3) },
    { id: 6, room_id: 1, member_id: 1, body: '@all 저녁 브리핑 시간 22시로 맞춰 주세요', kind: 'chat', zone: 'command', reply_to: null, created_at: iso(1200e3) },
    { id: 7, room_id: 1, member_id: 5, body: '네, 22시로 맞추겠습니다.', kind: 'chat', zone: 'command', reply_to: 6, created_at: iso(1100e3) },
    { id: 8, room_id: 1, member_id: 3, body: '이번 주 공지: 12/1부터 순위 추적은 09:00입니다.', kind: 'notice', zone: 'meeting', reply_to: null, created_at: iso(600e3) },
    { id: 9, room_id: 1, member_id: 5, body: '정산 파일 올립니다\n[[jo-file:jo/20261214/test.csv|test.csv|text/csv|1234]]', kind: 'chat', zone: 'command', reply_to: null, created_at: iso(300e3) },
  ],
  jo_mentions: [
    { id: 1, message_id: 1, member_id: 4, state: 'answered' },
    { id: 2, message_id: 6, member_id: 4, state: 'pending' },
    { id: 3, message_id: 6, member_id: 5, state: 'pending' },
    { id: 4, message_id: 6, member_id: 6, state: 'pending' },
  ],
};

function makeBuilder(table) {
  const st = { table, op: 'select', filters: [], orders: [], limit: null, single: false, payload: null, conflict: null };
  const b = {};
  const chain = (name) => { b[name] = (...args) => { st[name] = args; return b; }; };
  ['select', 'order', 'insert', 'update', 'upsert'].forEach((n) => {
    b[n] = (...args) => {
      if (n === 'select') st.op = 'select';
      if (n === 'insert' || n === 'update' || n === 'upsert') st.op = n;
      if (n === 'order') st.orders.push(args);
      if (n === 'insert' || n === 'update' || n === 'upsert') st.payload = args[0];
      if (n === 'upsert') st.conflict = args[1]?.onConflict || null;
      return b;
    };
  });
  b.eq = (col, val) => { st.filters.push((r) => String(r[col]) === String(val)); return b; };
  b.is = (col, val) => { st.filters.push((r) => (val === null ? r[col] == null : r[col] === val)); return b; };
  b.in = (col, vals) => { st.filters.push((r) => vals.map(String).includes(String(r[col]))); return b; };
  b.lt = (col, val) => { st.filters.push((r) => r[col] < val); return b; };
  b.gt = (col, val) => { st.filters.push((r) => r[col] > val); return b; };
  b.limit = (n) => { st.limit = n; return b; };
  b.maybeSingle = () => { st.single = true; return b; };
  b.single = () => { st.single = true; return b; };
  b.delete = () => { st.op = 'delete'; return b; };
  b.then = (resolve, reject) => {
    try { resolve(exec(st)); } catch (e) { reject(e); }
  };
  return b;
}

function exec(st) {
  const rows = db[st.table] || (db[st.table] = []);
  const match = (r) => st.filters.every((f) => f(r));

  if (st.op === 'insert') {
    const list = Array.isArray(st.payload) ? st.payload : [st.payload];
    const added = list.map((r, i) => {
      const row = { id: (rows.reduce((a, r0) => Math.max(a, r0.id || 0), 0) || 0) + 1 + i, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...r };
      rows.push(row);
      if (st.table === 'jo_messages' && row.kind === 'chat') {
        // 트리거 흉내: @이름/@all → jo_mentions
        const names = db.jo_members.filter((m) => m.kind === 'agent');
        const all = /@(all|전체|모두)/i.test(row.body);
        for (const a of names) {
          const hit = all || new RegExp(`@(${a.name}|${a.handle.replace('@', '')})`, 'i').test(row.body);
          if (hit && a.id !== row.member_id) {
            db.jo_mentions.push({ id: db.jo_mentions.length + 1, message_id: row.id, member_id: a.id, state: 'pending' });
          }
        }
      }
      return row;
    });
    return { data: added, error: null };
  }

  if (st.op === 'update') {
    const hit = rows.filter(match);
    hit.forEach((r) => Object.assign(r, st.payload));
    return { data: hit, error: null };
  }

  if (st.op === 'upsert') {
    const keys = (st.conflict || 'id').split(',').map((s) => s.trim());
    const payload = st.payload;
    const found = rows.find((r) => keys.every((k) => String(r[k]) === String(payload[k])));
    if (found) Object.assign(found, payload);
    else rows.push({ created_at: new Date().toISOString(), ...payload });
    return { data: payload, error: null };
  }

  if (st.op === 'delete') {
    const keep = rows.filter((r) => !match(r));
    db[st.table] = keep;
    return { data: null, error: null };
  }

  let out = rows.filter(match);
  for (let i = st.orders.length - 1; i >= 0; i -= 1) {
    const [col, opt] = st.orders[i];
    const asc = opt?.ascending !== false;
    out = out.slice().sort((a, b) => {
      const av = a[col]; const bv = b[col];
      if (av === bv) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      return (av < bv ? -1 : 1) * (asc ? 1 : -1);
    });
  }
  if (st.limit) out = out.slice(0, st.limit);
  if (st.single) out = out[0] || null;
  return { data: out, error: null };
}

function makeClient() {
  return {
    auth: {
      getSession: async () => ({ data: { session: { access_token: 'fake' } }, error: null }),
      signInWithPassword: async () => ({ data: { session: {} }, error: null }),
      signOut: async () => ({ error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
    from: (table) => makeBuilder(table),
    channel: () => {
      const ch = { on() { return ch; }, subscribe(cb) { setTimeout(() => cb('SUBSCRIBED'), 0); return ch; } };
      return ch;
    },
    removeChannel: () => {},
    storage: {
      from: () => ({
        upload: async (path) => ({ data: { path }, error: null }),
        createSignedUrl: async (path) => ({ data: { signedUrl: `https://files.test/${path}?token=fake` }, error: null }),
      }),
    },
  };
}

const briefing = {
  updated_at: '2026-12-01 06:45',
  headline: '테스트 오늘 요약 — 셋이 챙겨 둔 하루',
  schedule: [
    { date: today(), time: '21:30', title: '테스트 샴푸 리마인드', badge: '리마인드', owner: 'piccolo', status: '오늘 밤 알림' },
    { date: '2026-12-02', title: '테스트 예약발행', badge: '예약발행', owner: 'piccolo', status: '예약발행 완료' },
    { date: '2026-12-08', time: '10:00', title: '테스트 학원 방문', badge: '방문', owner: 'piccolo', status: '방문 예정' },
    { date: '2026-12-10', title: '테스트 세차 마감', badge: '마감', owner: 'piccolo', status: '일정 조율 대기' },
  ],
  assistants: {
    piccolo: ['테스트 체험단 회신 확인', '테스트 노션 상태 반영', { text: '테스트 완료 항목', done: true }],
    pickoltwo: { items: ['테스트 순위 추적 09:00', '테스트 통계 엑셀'] },
    pickolthree: ['테스트 쇼커 07:30', '테스트 키워드 레이더'],
  },
};

const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => errors.push('jsdomError: ' + e.message));
vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));

const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/', virtualConsole: vc });
const { window } = dom;
window.Element.prototype.scrollIntoView = function () {};
window.__fakeSupabase = async () => ({ createClient: () => makeClient() });
window.fetch = async () => ({ ok: true, json: async () => briefing });
window.eval(appSrc);

const results = [];
function check(name, cond, extra = '') {
  results.push({ name, ok: !!cond, extra });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitReady(timeout = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (window.document.querySelector('#gate').hidden && window.document.querySelector('#mapSummary').textContent.includes('대표님')) return true;
    await wait(25);
  }
  return false;
}

const text = (sel) => window.document.querySelector(sel)?.textContent?.trim() || '';
const all = (sel) => Array.from(window.document.querySelectorAll(sel));

(async () => {
  const ready = await waitReady();
  check('앱 부팅·데이터 로드', ready, `mapSummary="${text('#mapSummary')}"`);
  if (!ready) { console.log(errors.join('\n')); process.exit(1); }

  // 홈(오늘) — 첫 화면
  check('홈 탭이 맨 앞 · 기본 활성', all('#tabs .tab')[0]?.dataset.panel === 'home'
    && all('#tabs .tab')[0].classList.contains('active')
    && window.document.querySelector('#panel-home').classList.contains('active'),
  all('#tabs .tab').map((b) => b.dataset.panel).join(','));
  check('기존 6개 탭 유지', ['map', 'meeting', 'work', 'agents', 'quota', 'memo']
    .every((k) => !!window.document.querySelector(`#tabs .tab[data-panel="${k}"]`)), `${all('#tabs .tab').length}개`);
  check('히어로 일러스트', /assets\/home-hero\.jpg$/.test(window.document.querySelector('#panel-home .hero img').getAttribute('src')));
  check('히어로 헤드라인·갱신 시각', text('#homeHeadline') === briefing.headline && text('#homeUpdated').includes('2026-12-01 06:45'),
    `${text('#homeHeadline')} / ${text('#homeUpdated')}`);
  check('요약 숫자 3개(할 일 4 · 일정 4 · 비서 7/8)', text('#statTasks') === '4' && text('#statSchedule') === '4' && text('#statAgents') === '7/8',
    `${text('#statTasks')}/${text('#statSchedule')}/${text('#statAgents')}`);
  check('일정 리스트 4건 + 오늘 표시', all('#homeScheduleList .sched').length === 4 && all('#homeScheduleList .sched.today').length === 1,
    `${all('#homeScheduleList .sched').length}/${all('#homeScheduleList .sched.today').length}`);
  check('일정 날짜 배지·상태 배지', text('#homeScheduleList').includes('12/02') && text('#homeScheduleList').includes('예약발행'),
    text('#homeScheduleList').slice(0, 70));
  check('비서별 카드 8장 + 캐릭터 아바타 7 (븅은 이니셜 칩)', all('#homeAgents .home-agent').length === 8 && all('#homeAgents .av-pic').length === 7,
    `${all('#homeAgents .home-agent').length}/${all('#homeAgents .av-pic').length}`);
  check('비서 카드에 실시간 상태 + 작업실 할 일 + 오늘 챙김', text('#homeAgents').includes('작업중')
    && text('#homeAgents').includes('오피스 스냅샷') && text('#homeAgents').includes('테스트 체험단 회신 확인'),
  text('#homeAgents').slice(0, 80));
  check('브리핑 완료 항목 표시', all('#homeAgents .brief li.done').length === 1, `${all('#homeAgents .brief li.done').length}`);

  // 요약 카드 이동
  window.document.querySelector('.stat[data-home-jump="schedule"]').click();
  await wait(30);
  check('다가오는 일정 카드 → 일정 섹션', window.document.querySelector('#panel-home').classList.contains('active')
    && window.document.querySelector('#homeSchedule').classList.contains('flash'));
  window.document.querySelector('.stat[data-goto="work"]').click();
  await wait(30);
  check('오늘 할 일 카드 → 작업실', window.document.querySelector('#panel-work').classList.contains('active'));
  window.document.querySelector('.tab[data-panel="home"]').click();
  await wait(30);
  check('홈으로 돌아오기', window.document.querySelector('#panel-home').classList.contains('active'));
  window.document.querySelector('#homeAgents [data-goto="meeting"]').click();
  await wait(30);
  check('비서 카드 회의실 가기', window.document.querySelector('#panel-meeting').classList.contains('active'));
  window.document.querySelector('.tab[data-panel="home"]').click();
  await wait(30);

  // 오피스맵
  check('피콜로통로 드라이브 바로가기', /drive\.google\.com\/drive\/folders\/1vSmIW3sY27MHESbJuz-qv0t54MJr1YHm/.test(window.document.querySelector('header a.drive')?.getAttribute('href') || '')
    && window.document.querySelector('header a.drive').getAttribute('target') === '_blank');
  check('츄베릅 아바타·멘션 칩', !!window.document.querySelector('#mentions [data-mention="@츄베릅"]')
    && all('#agentCards').length >= 0 && window.document.querySelector('#agentCards').textContent.includes('츄베릅'));
  check('파일 첨부 버튼·입력', !!window.document.querySelector('#fileBtn') && !!window.document.querySelector('#fileInput[type=file]'));
  check('뮤탱 아바타 이미지 연결', all('#mapChips .av-pic').some((el) => (el.getAttribute('style') || '').includes('mutaeng_character.png')),
    all('#mapChips .av-pic').map((el) => el.getAttribute('style')).join(' | ').slice(0, 120));
  check('뮤탱 이름·담당 영역 노출', text('#agentCards').includes('뮤탱') && text('#agentCards').includes('클립(숏폼) 영상 제작'));
  check('뮤탱 카드에 08:15 실적 확인 항목', text('#agentCards').includes('08:15 이후 전날 애드포스트'));
  check('뮤탱 카드 쇼커는 실적만', text('#agentCards').includes('쇼커 3곳 전날 클릭·수익만 확인') && !text('#agent-7').includes('후보 발굴 → 수수료 검수'));
  check('피콜로 카드는 3줄 요약', all('#agent-4 .role-list li').length === 3, `${all('#agent-4 .role-list li').length}`);
  check('뮤탱·뮤퉁 카드에 실적·통계만 (트렌드·키워드 제외)', text('#agent-7').includes('08:15 이후') && text('#agent-7').includes('23:30~23:40')
    && text('#agent-9').includes('08:10 이후') && text('#agent-9').includes('23:30~23:40')
    && !text('#agent-7').includes('07:15 아침 키워드') && !text('#agent-9').includes('07:15 키워드'),
  `${text('#agent-7').slice(0, 90)} / ${text('#agent-9').slice(0, 90)}`);
  check('피콜쓰리는 쇼커에서 빠짐', !!window.document.querySelector('#agent-6') && !text('#agent-6').includes('쇼커'), text('#agent-6').slice(0, 90));
  check('피콜쓰리 카드에 티스토리 3곳 원고 작성(13:30·14:30·18:00 전)', text('#agent-6').includes('티스토리 3곳(펫·플랜트·픽모아) 원고 작성')
    && text('#agent-6').includes('13:30·14:30·18:00 발행 전 비서방 전달'), text('#agent-6').slice(0, 120));
  check('피콜쓰리 카드에 키워드 없음', !!window.document.querySelector('#agent-6') && !text('#agent-6').includes('키워드'), text('#agent-6').slice(0, 120));
  check('피콜쓰리 카드에 매 15분 KBO FA · 매시 20분 나니비니', text('#agent-6').includes('매 15분 KBO FA')
    && text('#agent-6').includes('매시 20분 나니비니'), text('#agent-6').slice(0, 140));
  check('피콜로 카드에 티스토리 이미지·검수·예약발행', text('#agent-4').includes('이미지·검수·예약발행')
    && text('#agent-4').includes('14:30·15:30·19:05'), text('#agent-4').slice(0, 120));
  check('뮤탱 카드에 08:15 애드포스트·쇼커 3곳 · 23:30 통계 (키워드 제외)', text('#agent-7').includes('08:15 이후 전날 애드포스트')
    && text('#agent-7').includes('쇼커 3곳')
    && text('#agent-7').includes('23:30~23:40') && !text('#agent-7').includes('키워드 추천 —'), text('#agent-7').slice(0, 140));
  check('멘션 칩 @뮤탱', !!window.document.querySelector('#mentions [data-mention="@뮤탱"]'));
  check('버들이 카드·아바타·멘션 칩', text('#agent-10').includes('트렌드·쇼커 수집')
    && text('#agent-10').includes('07:10')
    && !!window.document.querySelector('#mentions [data-mention="@버들이"]')
    && (window.document.querySelector('#agent-10 .av-pic')?.getAttribute('style') || '').includes('bird_character.png'),
  text('#agent-10').slice(0, 120));
  check('츄베릅 카드에 10:30 체험단 새 공고·마감 추리기', text('#agent-8').includes('10:30 체험단 새 공고·마감 추리기')
    && text('#agent-8').includes('안양·군포 맛집·배송형'), text('#agent-8').slice(0, 160));
  check('븅 카드·멘션 칩 (아바타는 기본 이니셜)', text('#agent-11').includes('RSS 누적목록 수집')
    && text('#agent-11').includes('05:00') && text('#agent-11').includes('06:00')
    && !!window.document.querySelector('#mentions [data-mention="@븅"]')
    && !window.document.querySelector('#agent-11 .av-pic'), text('#agent-11').slice(0, 120));
  check('오피스맵 요약 문구', text('#mapSummary') === '대표님, 비서 8명 중 6명이 대기 중이에요', text('#mapSummary'));
  check('구역 범례 4개(라운지 포함)', all('#mapLegend span').length === 4 && text('#mapLegend').includes('라운지'), `${all('#mapLegend span').length}`);
  check('방 가동·ON 인원', text('#roomsCount') === '4개 방 가동' && text('#onlineCount') === '7명', `${text('#roomsCount')} / ${text('#onlineCount')}`);
  check('핀 4개 + 비서 칩 8개', all('#mapChips .pin').length === 4 && all('#mapChips .achip').length === 8, `${all('#mapChips .pin').length}/${all('#mapChips .achip').length}`);
  check('라운지 핀·도면 방', all('#mapChips .pin[data-zone="lounge"]').length === 1
    && all('#mapWrap .plan .room[data-zone="lounge"]').length === 1);
  check('라운지에 있는 비서가 라운지 핀에 표시', text('#mapChips .pin[data-zone="lounge"]').includes('피콜쓰리'), text('#mapChips .pin[data-zone="lounge"]'));
  const mapAv = all('#mapChips .av-pic').map((el) => el.getAttribute('style')).join(' ');
  check('오피스맵 캐릭터 아바타 7종', all('#mapChips .av-pic').length === 7
    && /piccolo_character/.test(mapAv) && /pickoltwo_character/.test(mapAv) && /pickolthree_character/.test(mapAv)
    && /mutoong_character/.test(mapAv) && /bird_character/.test(mapAv), `${all('#mapChips .av-pic').length}`);
  check('뮤퉁 아바타·이름·담당 노출', window.document.querySelector('#mentions [data-mention="@뮤퉁"]')
    && text('#agentCards').includes('뮤퉁'));
  check('기본 모드 표시', window.document.querySelector('#mapWrap').dataset.mode === 'basic');
  window.document.querySelector('[data-mapmode="clay"]').click();
  check('클레이 모드 전환', window.document.querySelector('#mapWrap').dataset.mode === 'clay'
    && window.document.querySelector('[data-mapmode="clay"]').classList.contains('active'));
  window.document.querySelector('[data-mapmode="basic"]').click();
  check('클레이 이미지 경로', /assets\/office-clay\.jpg$/.test(window.document.querySelector('img.clay').getAttribute('src')));

  // 라운지 구역 클릭 → 회의실 라운지 방으로 바로
  window.document.querySelector('#mapChips .pin[data-zone="lounge"] .pin-label').click();
  await wait(80);
  check('라운지 구역 클릭 → 라운지 방 대화로 이동',
    window.document.querySelector('#panel-meeting').classList.contains('active')
    && window.document.querySelector('#mRooms [data-mroom="lounge"]').classList.contains('active')
    && text('#sendRoom').includes('라운지'), `${text('#sendRoom')}`);
  window.document.querySelector('[data-mroom="all"]').click();
  await wait(60);

  // 회의실
  window.document.querySelector('.tab[data-panel="meeting"]').click();
  check('회의실 탭 활성', window.document.querySelector('#panel-meeting').classList.contains('active'));
  check('말풍선 7 + 시스템 1 + 공지 1', all('#msgList .msg').length === 7 && all('#msgList .sys').length === 1 && all('#msgList .notice').length === 1,
    `${all('#msgList .msg').length}/${all('#msgList .sys').length}/${all('#msgList .notice').length}`);
  check('기본 발신자 = 예닝 대표님', window.document.querySelector('#senders .chip.active')?.dataset.sender === '1',
    `${window.document.querySelector('#senders .chip.active')?.dataset.sender} / ${text('#senders .chip.active')}`);
  // 멘션 강조는 '다른 대표님'이 보낸 @all 메시지에 붙는다 — 예닝222 대표님으로 잠시 바꿔 확인
  window.document.querySelector('#senders [data-sender="3"]').click();
  await wait(60);
  check('멘션 강조(@all, 대표님 기준)', all('#msgList .msg.mentioned').length === 1, `${all('#msgList .msg.mentioned').length}`);
  window.document.querySelector('#senders [data-sender="1"]').click();
  await wait(60);
  check('인라인 멘션 토큰', all('#msgList .mt').length >= 2, `${all('#msgList .mt').length}`);
  check('답장 인용 표시', all('#msgList .reply-quote').length === 2, `${all('#msgList .reply-quote').length}`);
  check('발신자 칩 11개', all('#senders .chip').length === 11);
  check('멘션 칩 9개', all('#mentions [data-mention]').length === 9, `${all('#mentions [data-mention]').length}`);
  check('회의실 상태줄', text('#meetingStatus').includes('회의실') && text('#meetingStatus').includes('ON 3명'), text('#meetingStatus'));
  check('회의실 캐릭터 아바타', all('#msgList .avatar.av-pic').length === 5, `${all('#msgList .avatar.av-pic').length}`);
  check('발신자 칩 캐릭터 아바타 7개', all('#senders .av-pic').length === 7, `${all('#senders .av-pic').length}`);
  check('방 선택 칩 4개', all('#mRooms [data-mroom]').length === 4, `${all('#mRooms [data-mroom]').length}`);
  check('방 칩 기본 = 전체', window.document.querySelector('#mRooms [data-mroom="all"]').classList.contains('active'));
  check('전체 보기에서 방 배지 표시', all('#msgList .zone-badge').length === 7, `${all('#msgList .zone-badge').length}`);
  check('전체 보기에서 보내는 방 = 대회의실', text('#sendRoom').includes('대회의실'), text('#sendRoom'));
  await wait(150);
  check('첨부 카드 렌더링', all('#msgList .file[data-file-path]').length === 1 && text('#msgList .file .fmeta').includes('test.csv'),
    text('#msgList .file .fmeta'));
  check('본문에 마커가 남지 않음', !text('#msgList').includes('[[jo-file:'));
  check('첨부 서명 URL 연결', (window.document.querySelector('#msgList .file')?.getAttribute('href') || '').includes('files.test/jo/'));

  // 말풍선 복사 버튼
  check('말풍선마다 📋 복사 버튼', all('#msgList .msg').length === 7
    && all('#msgList .msg').every((el) => !!el.querySelector('[data-copy]')),
  `${all('#msgList [data-copy]').length}/${all('#msgList .msg').length}`);
  check('복사 버튼 라벨·접근성 이름', text('#msgList [data-copy="2"]') === '📋 복사'
    && window.document.querySelector('#msgList [data-copy="2"]').getAttribute('aria-label') === '말풍선 원문 복사',
  text('#msgList [data-copy="2"]'));
  check('답장 버튼은 그대로', all('#msgList [data-reply]').length === 7, `${all('#msgList [data-reply]').length}`);
  const cssSrc = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const bubbleRule = (cssSrc.match(/^[^\n{}]*\.bubble[^\n{}]*\{[^}]*user-select:text[^}]*\}/m) || [])[0] || '';
  check('말풍선 글자 선택 가능(user-select:text)', /\.bubble/.test(bubbleRule) && /-webkit-user-select:text/.test(bubbleRule),
    bubbleRule.slice(0, 90));

  const clips = [];
  Object.defineProperty(window.navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async (v) => { clips.push(v); } },
  });
  window.document.querySelector('#msgList [data-copy="2"]').click();
  await wait(60);
  check('복사 버튼 → 클립보드에 말풍선 원문', clips[clips.length - 1] === '네, 실행하겠습니다. 07:40까지 노션에 올릴게요.',
    JSON.stringify(clips.slice(-1)));
  check('복사 직후 버튼 = 복사됨 ✓', text('#msgList [data-copy="2"]') === '복사됨 ✓'
    && window.document.querySelector('#msgList [data-copy="2"]').classList.contains('ok'), text('#msgList [data-copy="2"]'));
  await wait(1800);
  check('1.7초 뒤 버튼 원래대로', text('#msgList [data-copy="2"]') === '📋 복사', text('#msgList [data-copy="2"]'));

  window.document.querySelector('#msgList [data-copy="9"]').click();
  await wait(60);
  check('첨부 메시지는 글자만 복사(마커 제외)', clips[clips.length - 1] === '정산 파일 올립니다', JSON.stringify(clips.slice(-1)));

  // 클립보드 API가 막힌 환경(모바일 WebView·비보안 컨텍스트) → textarea + execCommand 폴백
  let legacyCmd = null;
  let legacyValue = null;
  Object.defineProperty(window.navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async () => { throw new Error('denied'); } },
  });
  window.document.execCommand = (cmd) => {
    legacyCmd = cmd;
    legacyValue = window.document.querySelector('textarea[aria-hidden="true"]')?.value ?? null;
    return true;
  };
  window.document.querySelector('#msgList [data-copy="4"]').click();
  await wait(80);
  check('클립보드 차단 시 textarea 폴백', legacyCmd === 'copy' && legacyValue === '픽모아 원고 26건 중 8건 완료했어요.',
    JSON.stringify({ legacyCmd, legacyValue }));
  check('폴백도 복사됨 표시', text('#msgList [data-copy="4"]') === '복사됨 ✓', text('#msgList [data-copy="4"]'));
  check('폴백 textarea 는 남지 않음', window.document.querySelectorAll('textarea[aria-hidden="true"]').length === 0);

  // 멘션 삽입
  const ta = window.document.querySelector('#msgInput');
  ta.value = '';
  window.document.querySelector('#mentions [data-mention="@피콜로"]').click();
  check('멘션 칩 삽입', ta.value.trim() === '@피콜로', JSON.stringify(ta.value));

  // 메시지 전송
  ta.value = '@피콜투 내일 9시 통계 부탁해요';
  ta.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await wait(400);
  const lastMsg = all('#msgList .msg').pop();
  check('메시지 전송 → 말풍선 추가', all('#msgList .msg').length === 8, `${all('#msgList .msg').length}`);
  check('전송한 메시지가 내 쪽', lastMsg?.classList.contains('mine'));
  check('입력창 비워짐', ta.value === '');

  // 파일 첨부 → 업로드 후 마커가 붙은 메시지
  const fileInput = window.document.querySelector('#fileInput');
  const pickedFile = new window.File(['a,b\n1,2'], 'test2.csv', { type: 'text/csv' });
  Object.defineProperty(fileInput, 'files', { value: [pickedFile], configurable: true });
  fileInput.dispatchEvent(new window.Event('change', { bubbles: true }));
  await wait(60);
  check('고른 파일이 트레이에 표시', all('#fileTray .fpick').length === 1 && text('#fileTray').includes('test2.csv'),
    text('#fileTray'));
  ta.value = '파일 보냅니다';
  window.document.querySelector('#sendBtn').click();
  await wait(400);
  const sent = db.jo_messages[db.jo_messages.length - 1];
  check('첨부 메시지에 파일 마커 저장', /\[\[jo-file:jo\/\d{8}\/[^|]+\|test2\.csv\|text\/csv\|\d+\]\]/.test(sent.body),
    sent.body);
  check('보낸 뒤 트레이 비움', all('#fileTray .fpick').length === 0);
  await wait(150);
  check('보낸 첨부가 말풍선에 보임', text('#msgList').includes('test2.csv') && all('#msgList .file[data-file-path]').length === 2,
    `${all('#msgList .file[data-file-path]').length}`);

  // 필터
  window.document.querySelector('[data-mfilter="agent:6"]').click();
  await wait(50);
  const filtered = all('#msgList .msg').length + all('#msgList .sys').length + all('#msgList .notice').length;
  check('피콜쓰리 필터 동작', filtered >= 2 && filtered < 10, `${filtered}`);
  window.document.querySelector('[data-mfilter="all"]').click();

  // 방 구분(zone) — jo_messages.zone
  window.document.querySelector('[data-mroom="lounge"]').click();
  await wait(60);
  check('라운지 방 필터', all('#msgList .msg').length === 1 && all('#msgList .sys').length === 1,
    `${all('#msgList .msg').length}/${all('#msgList .sys').length}`);
  check('라운지 선택 시 보내는 방 = 라운지', text('#sendRoom').includes('라운지'), text('#sendRoom'));
  check('방 필터에서는 zone 배지 없음', all('#msgList .zone-badge').length === 0);

  window.document.querySelector('[data-mroom="command"]').click();
  await wait(60);
  check('지휘실 방 필터', all('#msgList .msg').length === 4, `${all('#msgList .msg').length}`);
  check('지휘실 메시지에도 복사 버튼', all('#msgList [data-copy]').length === 4, `${all('#msgList [data-copy]').length}`);
  ta.value = '지휘실에 남기는 보고';
  ta.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await wait(400);
  let lastRow = db.jo_messages[db.jo_messages.length - 1];
  check('지휘실에서 보낸 메시지 zone=command', lastRow.zone === 'command' && lastRow.body === '지휘실에 남기는 보고', JSON.stringify({ zone: lastRow.zone }));
  window.document.querySelector('[data-mroom="all"]').click();
  await wait(60);
  check('전체로 돌아오면 새 메시지 보임', all('#msgList .msg').some((el) => el.textContent.includes('지휘실에 남기는 보고')));
  ta.value = '전체에서 보낸 메시지';
  ta.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await wait(400);
  lastRow = db.jo_messages[db.jo_messages.length - 1];
  check('전체에서 보내면 기본 zone=meeting', lastRow.zone === 'meeting', JSON.stringify({ zone: lastRow.zone }));

  // 작업실
  window.document.querySelector('.tab[data-panel="work"]').click();
  check('작업실 3열', all('#board .col').length === 3);
  check('작업 카드 5장(지난 완료 접힘)', all('#board .task').length === 5, `${all('#board .task').length}`);
  check('완료 24시간 접힘 안내', !!window.document.querySelector('[data-older-done]'));
  window.document.querySelector('[data-older-done]').click();
  await wait(30);
  check('지난 완료 펼침', all('#board .task').length === 6);
  window.document.querySelector('[data-bfilter="due"]').click();
  await wait(30);
  check('오늘 마감 필터', all('#board .task').length === 4, `${all('#board .task').length}`);
  window.document.querySelector('[data-bfilter="all"]').click();

  // 카드 열기 → 상태 이동
  all('#board .task')[0].click();
  await wait(30);
  check('업무 시트 열림', !window.document.querySelector('#sheetBackdrop').hidden && !!window.document.querySelector('#tTitle'));
  check('업무 시트 제목', window.document.querySelector('#tTitle').value.length > 0);
  window.document.querySelector('[data-task-status="진행중"]').click();
  window.document.querySelector('[data-task-save]').click();
  await wait(400);
  check('업무 시트 저장 후 닫힘', window.document.querySelector('#sheetBackdrop').hidden);

  // 새 업무 추가
  window.document.querySelector('#addTask').click();
  await wait(30);
  window.document.querySelector('#tTitle').value = '테스트 업무';
  window.document.querySelector('[data-task-save]').click();
  await wait(300);
  check('업무 추가', all('#board .task').some((el) => el.textContent.includes('테스트 업무')), `${all('#board .task').length}`);

  // 비서현황
  window.document.querySelector('.tab[data-panel="agents"]').click();
  check('비서현황 카드 8개', all('#agentCards .agent-card').length === 8);
  check('브랜드명 = 내 꼬붕들 ❤️', text('header .brand h1') === '내 꼬붕들 ❤️', text('header .brand h1'));
  check('정기 시간표 19줄', all('#timetable li').length === 19, `${all('#timetable li').length}`);
  check('시간표에 07:10·07:15·08:05·08:10·08:15·23:30·23:40', ['07:10', '07:15', '08:05', '08:10', '08:15', '23:30', '23:40'].every((t) => text('#timetable').includes(t)), text('#timetable').slice(0, 60));
  check('시간표에 07:05 트렌드 줄 없음(버들이 07:10으로 통합)', !text('#timetable').includes('07:05'), text('#timetable').slice(0, 60));
  const timetableRow = (time) => (all('#timetable li').map((el) => el.textContent.replace(/\s+/g, ' ').trim())
    .find((s) => s.startsWith(time)) || '');
  check('시간표 05:00·06:00 븅 RSS 수집·드라이브 업로드',
    timetableRow('05:00').includes('븅') && timetableRow('05:00').includes('RSS 10곳')
    && timetableRow('06:00').includes('븅') && timetableRow('06:00').includes('블로그_전체누적목록_YYYYMMDD.csv')
    && timetableRow('06:00').includes('블로그_전날발행분_YYYYMMDD.csv'), timetableRow('05:00').slice(0, 120));
  check('시간표 07:10 버들이 — 트렌드·주제별·쇼커 수집',
    ['버들이', '메인 유입 트렌드 TOP 20', '주제별 인기 유입 검색어 TOP 20', '12개 주제', '쇼핑커넥트 고수수료', '5곳 × 각 1개', '거래대금 1,000억 이상 종목은 요청 시']
      .every((t) => timetableRow('07:10').includes(t)),
  timetableRow('07:10').slice(0, 160));
  check('시간표 07:15 키워드 — 피콜로 단독(버들이 데이터 기반)',
    ['피콜로', '07:10에 올린', '키워드 추천', 'file.csv', '중복 검수', '전날 TOP 20', '홈판 스타일 추천 제목', '07:40 노션 8곳']
      .every((t) => timetableRow('07:15').includes(t))
    && !timetableRow('07:15').includes('뮤탱'),
  timetableRow('07:15').slice(0, 200));
  check('시간표 상시 줄 — 피콜쓰리 KBO FA·나니비니',
    timetableRow('상시').includes('피콜쓰리') && timetableRow('상시').includes('매 15분 KBO FA')
    && timetableRow('상시').includes('매시 20분 나니비니'), timetableRow('상시').slice(0, 120));
  check('시간표 10:30 츄베릅 체험단 새 공고·마감 추리기',
    timetableRow('10:30').includes('츄베릅') && timetableRow('10:30').includes('체험단 새 공고·마감 추리기')
    && timetableRow('10:30').includes('안양·군포 맛집·배송형') && timetableRow('10:30').includes('임박 마감 리스트업'),
    timetableRow('10:30').slice(0, 160));
  check('시간표 23:30 뮤탱·뮤퉁 6곳 마감 · 23:40 피콜로 최종',
    timetableRow('23:30').includes('뮤탱') && timetableRow('23:30').includes('6곳 당일 통계')
    && timetableRow('23:40').includes('피콜로') && timetableRow('23:40').includes('최종 브리핑')
    && !text('#timetable').includes('23:20'), `${timetableRow('23:30').slice(0, 60)} / ${timetableRow('23:40').slice(0, 60)}`);
  check('시간표에 티스토리 3곳 이미지·검수·예약발행(14:30)', timetableRow('14:30').includes('이미지·검수·예약발행')
    && timetableRow('14:30').includes('원고는 피콜쓰리'), timetableRow('14:30').slice(0, 120));
  check('시간표 13:30 피콜쓰리 원고 전달', timetableRow('13:30').includes('피콜쓰리')
    && timetableRow('13:30').includes('원고 작성'), timetableRow('13:30').slice(0, 120));
  check('비서현황 캐릭터 아바타 7개', all('#agentCards .av-pic').length === 7, `${all('#agentCards .av-pic').length}`);
  check('라운지 위치 표기', text('#agentCards').includes('라운지'), text('#agentCards').slice(0, 80));
  check('담당 영역 노출', text('#agentCards').includes('티스토리 원고 전담') && all('#agentCards .role-list').length === 8,
    `${all('#agentCards .role-list').length}개 목록 / ${all('#agentCards .role-list li').length}항목`);
  check('오늘 카운터', text('#agentCards').includes('응답 12회 · 작업 4건'));

  // AI한도
  window.document.querySelector('.tab[data-panel="quota"]').click();
  check('AI한도 고지 문구', text('#quotaNotice').includes('잔여 %는 피클 앱에서만 볼 수 있어요. 여기서는 상태와 오늘 횟수를 보여 드려요.'));
  check('한도 행 8개', all('#quotaRows .quota-row').length === 8);
  check('한도소진 표시', text('#quotaRows').includes('한도소진'));
  check('주의 제안(31회)', text('#quotaRows').includes('주의 제안'));
  check('리셋 카운트다운', /시간|분/.test(text('#resetIn')), text('#resetIn'));
  window.document.querySelector('[data-quota-sheet="4"]').click();
  await wait(30);
  check('상태 변경 시트', !!window.document.querySelector('[data-quota-set="limit"]'));
  window.document.querySelector('#quotaReason').value = '테스트 사유';
  window.document.querySelector('[data-quota-set="warn"]').click();
  await wait(400);
  const st4 = db.jo_agent_state.find((s) => s.member_id === 4);
  check('주의 상태 저장(note 마커)', String(st4.note).startsWith('주의 · 테스트 사유') && text('#quotaRows').includes('주의'), JSON.stringify(st4));
  check('상태 변경 시스템 메시지', db.jo_messages.some((m) => m.kind === 'system' && m.body.includes("한도 상태를 '주의'")));

  // 메모
  window.document.querySelector('.tab[data-panel="memo"]').click();
  check('고정 공지 1개', all('#pinnedList .memo').length === 1 && text('#pinnedNote').includes('1/3'));
  check('자유 메모 2개', all('#memoList .memo').length === 2, `${all('#memoList .memo').length}`);
  const mi = window.document.querySelector('#memoInput');
  mi.value = '테스트 메모';
  window.document.querySelector('#memoAdd').click();
  await wait(300);
  check('메모 추가', all('#memoList .memo').length === 3 && text('#memoList').includes('테스트 메모'));
  // 고정 3개 초과 방지
  db.jo_memos.push({ id: 90, room_id: 1, member_id: 1, title: null, body: '임시', pinned: true, deleted_at: null, created_at: iso(1000), updated_at: iso(1000) });
  db.jo_memos.push({ id: 91, room_id: 1, member_id: 1, title: null, body: '임시2', pinned: true, deleted_at: null, created_at: iso(1000), updated_at: iso(1000) });
  window.document.querySelector('#signOut').click();
  await wait(30);
  check('로그아웃 시 코드 화면', !window.document.querySelector('#gate').hidden);

  // 브리핑 파일이 없어도(fetch 실패) Supabase 값만으로 홈이 뜨는지 — 방어 코딩
  {
    const vc2 = new VirtualConsole();
    const dom2 = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/', virtualConsole: vc2 });
    const w2 = dom2.window;
    w2.Element.prototype.scrollIntoView = function () {};
    w2.__fakeSupabase = async () => ({ createClient: () => makeClient() });
    w2.eval(appSrc);
    const start2 = Date.now();
    while (Date.now() - start2 < 4000) {
      if (w2.document.querySelector('#gate').hidden && /^\d+$/.test(w2.document.querySelector('#statTasks').textContent.trim())) break;
      await wait(25);
    }
    check('브리핑 없이도 홈 기본 문구', w2.document.querySelector('#homeHeadline').textContent.includes('오늘도 여덟이 챙기고 있어요'),
      w2.document.querySelector('#homeHeadline').textContent);
    check('브리핑 없으면 일정 자리에 안내', !!w2.document.querySelector('#homeScheduleList .home-empty'),
      w2.document.querySelector('#homeScheduleList').textContent.trim().slice(0, 40));
    check('브리핑 없어도 실시간 숫자·비서 카드', /^\d+$/.test(w2.document.querySelector('#statTasks').textContent.trim())
      && w2.document.querySelectorAll('#homeAgents .home-agent').length === 8,
    `${w2.document.querySelector('#statTasks').textContent} / ${w2.document.querySelectorAll('#homeAgents .home-agent').length}`);
    dom2.window.close();
  }

  const failed = results.filter((r) => !r.ok);
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.extra ? '  → ' + r.extra : ''}`);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (errors.length) console.log('\n콘솔 오류:\n' + errors.join('\n'));
  dom.window.close();
  process.exit(failed.length ? 1 : 0);
})();
