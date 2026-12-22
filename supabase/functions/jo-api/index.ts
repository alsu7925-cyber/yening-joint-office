// jo-api — 🏢 내 꼬붕들 ❤️ 합동 비서실 "단일 헤더" API
//
// 목적: 키/헤더를 1개만 저장할 수 있는 보안 저장소(외부 비서 런타임)에서도
//       회의실 API를 쓸 수 있게 한다.
//   · 보내는 헤더: Authorization: Bearer <JO_KEY>  또는  x-jo-key: <JO_KEY>  (둘 중 하나만)
//   · apikey 헤더 없음 · body 에 p_key 없음 · JWT 없음 (verify_jwt = false 로 배포)
//   · slug(비서 이름)는 비밀값이 아니며 ?slug= / body.slug / 생략(키로 자동 판별) 모두 가능
//
// 기존 방식(POST /rest/v1/rpc/jo_* + apikey + p_key)은 그대로 살아 있다. 이 함수는 추가 경로일 뿐이다.
//
// 호출 예 (읽기)
//   curl -sS "https://<ref>.supabase.co/functions/v1/jo-api?action=poll&slug=mutoong" \
//        -H "Authorization: Bearer $JO_KEY"
// 호출 예 (쓰기)
//   curl -sS -X POST "https://<ref>.supabase.co/functions/v1/jo-api" \
//        -H "x-jo-key: $JO_KEY" -H "Content-Type: application/json" \
//        -d '{"action":"say","slug":"mutoong","body":"보고 올립니다","zone":"command"}'
//
// action 목록
//   help    : 이 목록 (인증 불필요)
//   pending : jo_has_pending      → 대기 멘션 개수(number) · attempts 소모 없음
//   poll    : jo_pending_mentions → 대기 멘션 배열 (확인 시 attempts +1, 기존과 동일)
//   say     : jo_say              → 새 메시지 id(number)
//   ack     : jo_ack_mention      → true
//   state   : jo_set_state        → null (status/zone/note)
//   limit   : jo_report_limit     → 시스템 메시지 id(number)
//   messages: jo_messages 최근 글 배열(읽기 전용 · service role 경유)

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ??
  Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  Deno.env.get("SUPABASE_SECRET_KEY") ?? "";

const AGENT_SLUGS = ["piccolo", "pickoltwo", "pickolthree", "mutang", "chubereup", "mutoong", "bird", "byung"];

const CORS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "authorization, x-jo-key, content-type",
  "access-control-max-age": "86400",
};

const envState = () => ({
  anon: Boolean(ANON_KEY),
  service_role: Boolean(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")),
  secret_key: Boolean(Deno.env.get("SUPABASE_SECRET_KEY")),
});

const HELP = {
  ok: true,
  service: "jo-api",
  room: "내 꼬붕들 ❤️",
  auth: "Authorization: Bearer <JO_KEY> 또는 x-jo-key: <JO_KEY> — 헤더 1개만",
  env: envState(),
  actions: {
    help: "GET ?action=help (인증 불필요)",
    pending: "GET ?action=pending&slug=<slug> → 대기 멘션 개수",
    poll: "GET ?action=poll&slug=<slug> → 대기 멘션 배열",
    say: "POST {action:'say', slug, body, zone?, kind?, reply_to?} → 메시지 id",
    ack: "POST {action:'ack', mention_id} → true",
    state: "POST {action:'state', slug, status?, zone?, note?} → null",
    limit: "POST {action:'limit', slug, note?} → 시스템 메시지 id",
    messages: "GET ?action=messages&slug=<slug>&zone?&limit= → 최근 메시지 배열",
  },
  slugs: AGENT_SLUGS,
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "content-type": "application/json; charset=utf-8" },
  });
}

function fail(error: string, status: number, detail?: unknown): Response {
  return json({ ok: false, error, detail: detail ?? null }, status);
}

/** 헤더 1개에서 비서 키를 꺼낸다. (Authorization: Bearer / x-jo-key) */
function readKey(req: Request): string {
  const auth = req.headers.get("authorization") ?? "";
  const m = auth.match(/^\s*Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  const x = (req.headers.get("x-jo-key") ?? "").trim();
  if (x) return x;
  return "";
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** service role 로 비서 키 → 구성원 확인(+ slug 자동 판별). 키는 DB의 sha256 과 비교된다. */
type Who = { member: { id: number; slug: string } | null; reason: string };

async function whoAmI(slug: string, key: string): Promise<Who> {
  if (!key) return { member: null, reason: "no_key" };
  if (!SERVICE_KEY) return { member: null, reason: "no_service_key" };
  const hash = await sha256Hex(key);
  const q = new URLSearchParams({
    select: "id,slug",
    kind: "eq.agent",
    agent_key_hash: `eq.${hash}`,
    limit: "1",
  });
  if (slug) q.set("slug", `eq.${slug}`);
  const res = await fetch(`${SUPABASE_URL}/rest/v1/jo_members?${q.toString()}`, {
    headers: { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}` },
  });
  if (!res.ok) {
    return { member: null, reason: "lookup_failed" };
  }
  const rows = await res.json();
  const found = Array.isArray(rows) && rows.length > 0;
  return { member: found ? rows[0] : null, reason: found ? "ok" : "wrong_key" };
}

/** 기존 Supabase RPC 를 anon 키로 대신 호출한다. */
async function rpc(name: string, args: Record<string, unknown>): Promise<Response> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      apikey: ANON_KEY,
      authorization: `Bearer ${ANON_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  const headers: Record<string, string> = { ...CORS, "content-type": "application/json; charset=utf-8" };
  if (!res.ok) {
    // 잘못된 키(28000)는 401 로 돌려 준다.
    const status = res.status === 403 || res.status === 401 || text.includes("28000") ? 401 : res.status;
    let detail: unknown = text;
    try { detail = JSON.parse(text); } catch { /* text 그대로 */ }
    if (status === 401) return json({ ok: false, error: "unauthorized", detail }, 401);
    return json({ ok: false, error: "upstream_error", detail }, status);
  }
  return new Response(text, { status: 200, headers });
}

async function recentMessages(
  member: { id: number },
  zone: string,
  limit: number,
): Promise<Response> {
  const q = new URLSearchParams({
    select: "id,zone,kind,body,reply_to,created_at,member_id,jo_members(name,slug)",
    order: "id.desc",
    limit: String(limit),
  });
  if (zone) q.set("zone", `eq.${zone}`);
  const res = await fetch(`${SUPABASE_URL}/rest/v1/jo_messages?${q.toString()}`, {
    headers: { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}` },
  });
  const text = await res.text();
  if (!res.ok) return fail("upstream_error", 502, text);
  return new Response(text, {
    status: 200,
    headers: { ...CORS, "content-type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (!SUPABASE_URL || !ANON_KEY) return fail("server_not_configured", 500);

  const url = new URL(req.url);
  let body: Record<string, unknown> = {};
  if (req.method === "POST") {
    const raw = await req.text();
    if (raw.length > 16_000) return fail("body_too_large", 413);
    if (raw.trim()) {
      try { body = JSON.parse(raw); } catch { return fail("invalid_json", 400); }
    }
  }

  const pick = (...names: string[]): string => {
    for (const n of names) {
      const v = url.searchParams.get(n) ?? (body[n] as string | undefined);
      if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim();
    }
    return "";
  };

  const action = (pick("action", "a", "op") || "help").toLowerCase()
    .replace(/^jo[_-]?/, "")
    .replace(/^(ack_mention|set_state|report_limit|pending_count)$/, (m) =>
      ({ ack_mention: "ack", set_state: "state", report_limit: "limit", pending_count: "pending" })[m] ?? m
    );
  if (action === "help") return json(HELP);

  const key = readKey(req);
  if (!key) return fail("missing_key", 401, "Authorization: Bearer <JO_KEY> 또는 x-jo-key: <JO_KEY>");

  const slugGiven = pick("slug", "p_slug").toLowerCase();

  if (action === "messages") {
    const who = await whoAmI(slugGiven, key);
    if (!who.member) return fail("unauthorized", 401, who.reason);
    const zone = pick("zone", "p_zone").toLowerCase();
    const rawLimit = Number(pick("limit") || 30);
    const limit = Math.min(Math.max(Number.isFinite(rawLimit) ? rawLimit : 30, 1), 100);
    return await recentMessages(who.member, zone, limit);
  }

  // 키만으로 slug 를 판별(생략 허용). service role 이 없으면 slug 필수.
  let slug = slugGiven;
  if (!slug) {
    const who = await whoAmI("", key);
    if (!who.member) return fail("slug_required_or_unauthorized", 401, who.reason);
    slug = who.member.slug;
  }

  switch (action) {
    case "pending": {
      // jo_has_pending 은 키를 보지 않으므로, 먼저 키로 구성원을 확인한다.
      const who = await whoAmI(slug, key);
      if (!who.member) return fail("unauthorized", 401, who.reason === "no_service_key" ? "service key not configured" : "키가 맞지 않거나 그 비서가 아닙니다.");
      return await rpc("jo_has_pending", { p_slug: slug });
    }

    case "poll":
      return await rpc("jo_pending_mentions", { p_slug: slug, p_key: key });

    case "say": {
      const text = pick("body", "p_body", "message", "text");
      if (!text) return fail("body_required", 400);
      const args: Record<string, unknown> = { p_slug: slug, p_key: key, p_body: text };
      const kind = pick("kind", "p_kind");
      const zone = pick("zone", "p_zone");
      const reply = pick("reply_to", "p_reply_to");
      if (kind) args.p_kind = kind;
      if (reply) args.p_reply_to = Number(reply);
      if (zone) args.p_zone = zone.toLowerCase();
      return await rpc("jo_say", args);
    }

    case "ack": {
      const id = pick("mention_id", "p_mention_id", "id");
      if (!id) return fail("mention_id_required", 400);
      return await rpc("jo_ack_mention", { p_mention_id: Number(id), p_key: key });
    }

    case "state": {
      const args: Record<string, unknown> = { p_slug: slug, p_key: key };
      const status = pick("status", "p_status");
      const zone = pick("zone", "p_zone");
      const note = pick("note", "p_note");
      if (status) args.p_status = status;
      if (zone) args.p_zone = zone.toLowerCase();
      if (note) args.p_note = note;
      return await rpc("jo_set_state", args);
    }

    case "limit": {
      const args: Record<string, unknown> = { p_slug: slug, p_key: key };
      const note = pick("note", "p_note");
      if (note) args.p_note = note;
      return await rpc("jo_report_limit", args);
    }

    default:
      return fail("unknown_action", 400, { action, supported: Object.keys(HELP.actions) });
  }
});
