#!/usr/bin/env python3
"""🏢 3인 합동 비서실 — DB 스모크 테스트

확인 항목
  1) anon 키만으로는 jo_ 테이블이 보이지 않는다(RLS)
  2) 방 접속 코드로 로그인하면(authenticated) 테이블이 보인다
  3) 대표님 메시지의 @멘션이 트리거로 jo_mentions 에 자동 생성된다
  4) 회의실 방 구분(zone) — 저장·기본값·조회·거부
     · zone 을 안 주면 'meeting'(대회의실)
     · zone='command'(지휘실) / 'lounge'(라운지) 저장
     · 없는 값('kitchen')은 CHECK 로 거부
     · jo_pending_mentions 반환에 zone 포함
     · jo_say 는 p_zone 생략(기존 5인자 호출)과 지정 모두 동작
     · jo_set_state 는 'lounge' 까지 허용, 없는 값은 거부
  5) 비서 키로 jo_pending_mentions / jo_ack_mention / jo_say / jo_set_state 가 동작한다
  6) 비서 응답이 jo_usage_daily 카운터에 +1 된다
  7) 테스트 데이터는 모두 지운다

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
created_messages = []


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


def get_message(msg_id, jwt):
    st, rows = call("GET", f"/rest/v1/jo_messages?select=id,zone,body&id=eq.{msg_id}", jwt)
    return rows[0] if st == 200 and rows else None


def say(**payload):
    return call("POST", "/rest/v1/rpc/jo_say", None, payload)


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
st, rooms = call("GET", "/rest/v1/jo_rooms?select=id,slug", jwt)
room_id = rooms[0]["id"] if st == 200 and rooms else 1

human = next(m for m in members if m["slug"] is None and m["name"].startswith("예닝 대표"))
piccolo = next(m for m in members if m["slug"] == "piccolo")

print("== 3) @멘션 트리거 + zone 기본값")
st, msg = call("POST", "/rest/v1/jo_messages?select=id,zone", jwt,
               {"room_id": room_id, "member_id": human["id"], "body": "@피콜로 스모크 테스트입니다."},
               {"Prefer": "return=representation"})
check("대표님 메시지 등록", st == 201 and msg, f"(HTTP {st})")
msg_id = msg[0]["id"] if isinstance(msg, list) else None
created_messages.append(msg_id)
check("zone 생략 시 'meeting'", isinstance(msg, list) and msg[0].get("zone") == "meeting",
      f"({msg[0].get('zone') if isinstance(msg, list) else res})")

st, ments = call("GET", f"/rest/v1/jo_mentions?select=id,member_id,state&message_id=eq.{msg_id}", jwt)
check("멘션 1건 자동 생성", st == 200 and len(ments) == 1, f"(HTTP {st}, {ments})")
mention_id = ments[0]["id"] if ments else None

print("== 4) 회의실 방 구분(zone)")
st, msg2 = call("POST", "/rest/v1/jo_messages?select=id,zone", jwt,
                {"room_id": room_id, "member_id": human["id"], "zone": "command",
                 "body": "@피콜로 지휘실에서 부릅니다."},
                {"Prefer": "return=representation"})
check("zone='command'(지휘실) 저장", st == 201 and isinstance(msg2, list) and msg2[0].get("zone") == "command",
      f"(HTTP {st})")
msg2_id = msg2[0]["id"] if isinstance(msg2, list) else None
created_messages.append(msg2_id)

st, bad = call("POST", "/rest/v1/jo_messages", jwt,
               {"room_id": room_id, "member_id": human["id"], "zone": "kitchen", "body": "잘못된 방"})
check("없는 zone('kitchen') 거부", st >= 400, f"(HTTP {st}, {bad if isinstance(bad, str) else bad.get('code') if isinstance(bad, dict) else bad})")

st, ments2 = call("GET", f"/rest/v1/jo_mentions?select=id&message_id=eq.{msg2_id}", jwt)
mention2_id = ments2[0]["id"] if st == 200 and ments2 else None
mention_ids = [m for m in (mention_id, mention2_id) if m]

print("== 5) 비서 RPC")
st, res = call("POST", "/rest/v1/rpc/jo_pending_mentions", None,
               {"p_slug": "piccolo", "p_key": AGENTS["piccolo"]})
check("jo_pending_mentions", st == 200 and isinstance(res, list)
      and any(m["mention_id"] == mention_id for m in res),
      f"(HTTP {st}, {len(res) if isinstance(res, list) else res})")
by_id = {m["mention_id"]: m for m in res} if isinstance(res, list) else {}
check("반환에 zone 포함", all("zone" in m for m in res) if isinstance(res, list) else False)
check("대회의실 멘션 zone='meeting'", by_id.get(mention_id, {}).get("zone") == "meeting",
      f"({by_id.get(mention_id, {}).get('zone')})")
check("지휘실 멘션 zone='command'", by_id.get(mention2_id, {}).get("zone") == "command",
      f"({by_id.get(mention2_id, {}).get('zone')})")

st, res = say(p_slug="piccolo", p_key=AGENTS["piccolo"], p_body="스모크 테스트 응답")
check("jo_say (p_zone 생략 = 기존 5인자 호출)", st == 200 and isinstance(res, int), f"(HTTP {st})")
reply_id = res if isinstance(res, int) else None
created_messages.append(reply_id)
r = get_message(reply_id, jwt) if reply_id else None
check("p_zone 생략 시 'meeting'", bool(r) and r.get("zone") == "meeting", f"({r.get('zone') if r else None})")

st, res = say(p_slug="piccolo", p_key=AGENTS["piccolo"], p_body="라운지에서 답장", p_zone="lounge")
check("jo_say p_zone='lounge'", st == 200 and isinstance(res, int), f"(HTTP {st})")
lounge_id = res if isinstance(res, int) else None
created_messages.append(lounge_id)
r = get_message(lounge_id, jwt) if lounge_id else None
check("라운지 답장 zone='lounge'", bool(r) and r.get("zone") == "lounge", f"({r.get('zone') if r else None})")

st, res = say(p_slug="piccolo", p_key=AGENTS["piccolo"], p_body="답장", p_kind="chat",
              p_reply_to=msg_id)
check("jo_say 기존 인자(p_kind/p_reply_to) 그대로 호출", st == 200 and isinstance(res, int), f"(HTTP {st})")
created_messages.append(res if isinstance(res, int) else None)

st, res = say(p_slug="piccolo", p_key=AGENTS["piccolo"], p_body="잘못된 방", p_zone="kitchen")
check("jo_say 없는 zone 거부", st >= 400, f"(HTTP {st})")

st, res = call("POST", "/rest/v1/rpc/jo_ack_mention", None,
               {"p_mention_id": mention_id, "p_key": AGENTS["piccolo"]})
check("jo_ack_mention", st == 200 and res is True, f"(HTTP {st})")

st, res = call("POST", "/rest/v1/rpc/jo_set_state", None,
               {"p_slug": "piccolo", "p_key": AGENTS["piccolo"], "p_status": "working", "p_zone": "lounge"})
check("jo_set_state zone='lounge'", st in (200, 204), f"(HTTP {st})")
st, st_rows = call("GET", f"/rest/v1/jo_agent_state?select=status,zone&member_id=eq.{piccolo['id']}", jwt)
check("라운지 상태 저장 확인", st == 200 and st_rows and st_rows[0]["zone"] == "lounge",
      f"({st_rows[0] if st_rows else None})")

st, res = call("POST", "/rest/v1/rpc/jo_set_state", None,
               {"p_slug": "piccolo", "p_key": AGENTS["piccolo"], "p_zone": "kitchen"})
check("jo_set_state 없는 zone 거부", st >= 400, f"(HTTP {st})")

st, res = call("POST", "/rest/v1/rpc/jo_pending_mentions", None,
               {"p_slug": "piccolo", "p_key": "wrong-key"})
check("잘못된 비서 키 거부", st >= 400, f"(HTTP {st})")

print("== 6) 응답 카운터")
st, usage = call("GET", "/rest/v1/jo_usage_daily?select=member_id,day,replies,limit_hit", jwt)
check("usage_daily 1건 이상", st == 200 and len(usage) >= 1, f"(HTTP {st}, {usage})")

print("== 7) 테스트 데이터 정리")
for mid in [m for m in created_messages if m]:
    call("DELETE", f"/rest/v1/jo_messages?id=eq.{mid}", jwt)      # 멘션도 cascade 삭제
call("DELETE", f"/rest/v1/jo_usage_daily?member_id=eq.{piccolo['id']}", jwt)
call("PATCH", "/rest/v1/jo_agent_state?member_id=eq." + str(piccolo["id"]), jwt,
     {"status": "idle", "zone": "command", "note": "대기 중"})
st, left = call("GET", "/rest/v1/jo_messages?select=id", jwt)
check("테스트 메시지 0건", st == 200 and left == [], f"(HTTP {st}, {len(left) if left else 0}건)")
st, mleft = call("GET", "/rest/v1/jo_mentions?select=id", jwt)
check("테스트 멘션 0건", st == 200 and mleft == [], f"(HTTP {st}, {len(mleft) if mleft else 0}건)")

print("\n결과:", "전체 통과" if ok else "실패 있음")
sys.exit(0 if ok else 1)
