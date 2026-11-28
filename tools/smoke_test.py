#!/usr/bin/env python3
"""🏢 3인 합동 비서실 — DB 스모크 테스트

확인 항목
  1) anon 키만으로는 jo_ 테이블이 보이지 않는다(RLS)
  2) 방 접속 코드로 로그인하면(authenticated) 테이블이 보인다
  3) 대표님 메시지의 @멘션이 트리거로 jo_mentions 에 자동 생성된다
  4) 비서 키로 jo_pending_mentions / jo_ack_mention / jo_say / jo_set_state 가 동작한다
  5) 비서 응답이 jo_usage_daily 카운터에 +1 된다
  6) 테스트 데이터는 모두 지운다

사용법
  set -a; . ./.env.local; set +a
  python3 tools/smoke_test.py
"""
import json
import os
import sys
import urllib.error
import urllib.request

URL = os.environ["SUPABASE_URL"].rstrip("/")
ANON = os.environ["SUPABASE_ANON_KEY"]
CODE = os.environ["JO_ROOM_CODE"]
ROOM_EMAIL = os.environ.get("JO_ROOM_EMAIL", "joint-office@yening.office")
AGENTS = {
    "piccolo": os.environ["JO_KEY_PICCOLO"],
    "pickoltwo": os.environ["JO_KEY_PICKOLTWO"],
    "pickolthree": os.environ["JO_KEY_PICKOLTHREE"],
}

ok = True


def call(method, path, token=None, body=None, extra=None, apikey=ANON):
    data = None if body is None else json.dumps(body).encode()
    headers = {"apikey": apikey, "Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if extra:
        headers.update(extra)
    req = urllib.request.Request(f"{URL}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read().decode()
            return r.status, (json.loads(raw) if raw.strip() else None)
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw


def check(label, cond, detail=""):
    global ok
    ok = ok and cond
    print(f"  [{'OK ' if cond else 'FAIL'}] {label} {detail}")


print("== 1) anon 키만으로 테이블 접근 (막혀야 정상)")
st, res = call("GET", "/rest/v1/jo_messages?select=id&limit=1")
check("anon SELECT jo_messages 차단", res in ([], None) or st >= 400, f"(HTTP {st}, {res})")

print("== 2) 방 접속 코드 로그인")
st, res = call("POST", "/auth/v1/token?grant_type=password", None,
               {"email": ROOM_EMAIL, "password": CODE})
check("로그인 성공", st == 200 and isinstance(res, dict) and "access_token" in res, f"(HTTP {st})")
if st != 200:
    sys.exit(1)
jwt = res["access_token"]

st, members = call("GET", "/rest/v1/jo_members?select=id,name,slug,kind&order=sort_order", jwt)
check("구성원 6명 조회", st == 200 and len(members) == 6, f"(HTTP {st}, {len(members) if members else 0}명)")
st, tasks = call("GET", "/rest/v1/jo_tasks?select=id,status", jwt)
check("작업실 카드 14건", st == 200 and len(tasks) == 14, f"(HTTP {st}, {len(tasks) if tasks else 0}건)")
st, state = call("GET", "/rest/v1/jo_agent_state?select=member_id,status,zone", jwt)
check("비서 상태 3명", st == 200 and len(state) == 3, f"(HTTP {st})")

human = next(m for m in members if m["slug"] is None and m["name"].startswith("예닝 대표"))
piccolo = next(m for m in members if m["slug"] == "piccolo")

print("== 3) @멘션 트리거")
st, msg = call("POST", "/rest/v1/jo_messages?select=id", jwt,
               {"room_id": 1, "member_id": human["id"], "body": "@피콜로 스모크 테스트입니다."},
               {"Prefer": "return=representation"})
check("대표님 메시지 등록", st == 201 and msg, f"(HTTP {st})")
msg_id = msg[0]["id"] if isinstance(msg, list) else None
st, ments = call("GET", f"/rest/v1/jo_mentions?select=id,member_id,state&message_id=eq.{msg_id}", jwt)
check("멘션 1건 자동 생성", st == 200 and len(ments) == 1, f"(HTTP {st}, {ments})")
mention_id = ments[0]["id"] if ments else None

print("== 4) 비서 RPC")
st, res = call("POST", "/rest/v1/rpc/jo_pending_mentions", None,
               {"p_slug": "piccolo", "p_key": AGENTS["piccolo"]})
# RPC 는 anon 키 + 함수 인자만으로 호출한다(비서 키는 인자로 전달)
check("jo_pending_mentions", st == 200 and any(m["mention_id"] == mention_id for m in res),
      f"(HTTP {st}, {len(res) if isinstance(res, list) else res})")

st, res = call("POST", "/rest/v1/rpc/jo_say", None,
               {"p_slug": "piccolo", "p_key": AGENTS["piccolo"], "p_body": "스모크 테스트 응답"})
check("jo_say", st == 200 and isinstance(res, int), f"(HTTP {st})")
reply_id = res if isinstance(res, int) else None

st, res = call("POST", "/rest/v1/rpc/jo_ack_mention", None,
               {"p_mention_id": mention_id, "p_key": AGENTS["piccolo"]})
check("jo_ack_mention", st == 200 and res is True, f"(HTTP {st})")

st, res = call("POST", "/rest/v1/rpc/jo_set_state", None,
               {"p_slug": "piccolo", "p_key": AGENTS["piccolo"], "p_status": "working", "p_zone": "work"})
check("jo_set_state", st in (200, 204), f"(HTTP {st})")

st, res = call("POST", "/rest/v1/rpc/jo_pending_mentions", None,
               {"p_slug": "piccolo", "p_key": "wrong-key"})
check("잘못된 비서 키 거부", st >= 400, f"(HTTP {st})")

print("== 5) 응답 카운터")
st, usage = call("GET", "/rest/v1/jo_usage_daily?select=member_id,day,replies,limit_hit", jwt)
check("usage_daily 1건 이상", st == 200 and len(usage) >= 1, f"(HTTP {st}, {usage})")

print("== 6) 테스트 데이터 정리")
call("DELETE", f"/rest/v1/jo_messages?id=eq.{msg_id}", jwt)          # 멘션도 cascade 삭제
if reply_id:
    call("DELETE", f"/rest/v1/jo_messages?id=eq.{reply_id}", jwt)
call("DELETE", f"/rest/v1/jo_usage_daily?member_id=eq.{piccolo['id']}", jwt)
call("PATCH", "/rest/v1/jo_agent_state?member_id=eq." + str(piccolo["id"]), jwt,
     {"status": "idle", "zone": "command", "note": "대기 중"})
st, left = call("GET", "/rest/v1/jo_messages?select=id", jwt)
check("테스트 메시지 0건", st == 200 and left == [], f"(HTTP {st}, {len(left) if left else 0}건)")

print("\n결과:", "전체 통과" if ok else "실패 있음")
sys.exit(0 if ok else 1)
