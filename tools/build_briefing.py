#!/usr/bin/env python3
"""briefing.json 생성기 — 내 꼬붕들 ❤️ 홈 대시보드용

`work/yening_office/daily_report.json`(노션 예약발행 현황·체험단 마스터 센터 스냅샷)을 읽어
`work/joint-office/assets/briefing.json` 을 다시 씁니다. 매일 09:00
`📅 예약발행 현황 스냅샷 동기화` 가 스냅샷을 갱신한 뒤 이 스크립트를 실행하고 커밋·푸시합니다.

  cd work/joint-office && python3 tools/build_briefing.py
  cd work/joint-office && python3 tools/build_briefing.py --dry-run   # 결과만 출력

규칙
- schedule: 오늘 예약발행(schedules.items) + 예정된 체험단 방문·원고 마감(campaigns).
- 기존 briefing.json 의 schedule 항목 중 `"manual": true` 인 줄(사람이 적은 리마인드)은
  날짜순 자리를 지켜 그대로 살립니다. 나머지는 매번 새로 만듭니다.
- assistants(비서별 오늘 챙김)는 기존 파일 값을 그대로 보존합니다(없으면 기본 문구).
- 파일이 없거나 형식이 깨져도 비서실 홈은 Supabase 값만으로 뜨므로, 실패는 조용히 알리고
  스냅샷 원본은 건드리지 않습니다.
"""
import argparse
import datetime as dt
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent          # work/joint-office
REPORT = ROOT.parent / "yening_office" / "daily_report.json"
OUT = ROOT / "assets" / "briefing.json"
KST = dt.timezone(dt.timedelta(hours=9))

DEFAULT_ASSISTANTS = {
    "piccolo": {
        "summary": "체험단·티스토리 발행·노션 마스터 센터",
        "items": ["체험단 마감·회신 확인", "오늘 예약발행 점검", "티스토리 3곳 이미지·검수·예약발행 14:30·15:30·19:05"],
    },
    "pickoltwo": {
        "summary": "리옌(@liyen6) · 통계·수익·사진",
        "items": ["어제 발행 글 순위 추적 09:00", "전날 확정 통계 엑셀", "저녁 블로그 브리핑 22:00"],
    },
    "pickolthree": {
        "summary": "티스토리 원고 전담 · KBO FA 감시 · 나니비니",
        "items": ["티스토리 3곳(펫·플랜트·픽모아) 원고 작성 → 13:30·14:30·18:00 발행 전 비서방 전달", "매 15분 KBO FA 미계약 선수 실시간 감시", "매시 20분 나니비니 통합 상태 확인"],
    },
    "chubereup": {
        "summary": "자료 담당 · 10:30 체험단 추리기 (Cue AI)",
        "items": ["07:00 전날 글 목록 file.csv 생성·업로드", "10:30 체험단 새 공고·마감 추리기 — 안양·군포 맛집·배송형 새 공고 + 임박 마감 리스트업"],
    },
}

# 방문이 임박했을 때 '전날 밤 미리 챙기기'가 필요한 체험단 (매장 지침)
PREP_RULES = (
    {"match": ("아미치",), "time": "21:30", "label": "전날 샴푸 리마인드"},
)


def load_json(path):
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except Exception as exc:                                   # noqa: BLE001
        print(f"[warn] {path} 읽기 실패: {exc}", file=sys.stderr)
        return None


def crop(text, limit=70):
    text = " ".join(str(text or "").split())
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def build_schedule(report, today):
    rows = []
    sched = (report or {}).get("schedules") or {}
    for item in sched.get("items") or []:
        if not isinstance(item, dict):
            continue
        date = str(item.get("date") or "")[:10]
        title = crop(item.get("title"))
        if not date or not title or date < today.isoformat():
            continue
        time = str(item.get("time") or "")[:5]
        blog = item.get("blog") or ""
        state = []
        if item.get("script"):
            state.append(f"원고 {item['script']}")
        if item.get("image"):
            state.append(f"이미지 {item['image']}")
        rows.append({
            "date": date,
            "time": time,
            "title": title,
            "badge": "예약발행",
            "owner": "piccolo",
            "status": " · ".join([x for x in [blog, time, *state] if x]) or "예약발행",
        })

    camps = (report or {}).get("campaigns") or {}
    for camp in camps.get("campaigns") or []:
        if not isinstance(camp, dict):
            continue
        name = crop(camp.get("name"), 40)
        status_raw = str(camp.get("status") or "")
        if not name or "발행완료" in status_raw:
            continue
        visit = str(camp.get("visit") or "")[:10]
        deadline = str(camp.get("deadline") or "")[:10]
        memo = crop(camp.get("memo"), 40)
        visit_is_future = visit and visit >= today.isoformat()
        deadline_ok = deadline and deadline >= today.isoformat()
        # 초안/회신 대기는 날짜가 지났어도 계속 챙겨야 할 줄이라 남긴다.
        needs_reply = "초안" in status_raw or "회신" in status_raw
        if not visit_is_future and not deadline_ok and not needs_reply:
            continue
        when = visit if visit_is_future else (deadline or today.isoformat())
        time = str(camp.get("visit") or "")[11:16] if visit_is_future else ""
        if needs_reply:
            badge, status = "회신 대기", f"{status_raw}{' · ' + memo if memo else ''}"
        elif "예약발행" in status_raw:
            badge, status = "예약발행", f"{status_raw}{' · ' + memo if memo else ''}"
            when, time = (deadline or when), ""
        elif "방문완료" in status_raw:
            badge, status = "원고 마감", f"방문완료 · 마감 {deadline[5:].replace('-', '/')}"
        elif "예약" in status_raw:
            if visit_is_future:
                badge = "방문"
                status = f"{status_raw} · 마감 {deadline[5:].replace('-', '/')}" if deadline else status_raw
            else:
                badge = "마감"
                status = f"방문일 조율 중 · 마감 {deadline[5:].replace('-', '/')}" if deadline else status_raw
        else:
            badge, status = "마감", f"{status_raw}{' · ' + memo if memo else ''}"
        rows.append({
            "date": when,
            "time": time,
            "title": f"{name} 체험단",
            "badge": badge,
            "owner": "piccolo",
            "status": status,
        })
        # 방문 전날 밤 준비 알림(샴푸 등) — 방문이 내일이면 오늘 밤 줄을 하나 더 넣는다
        if visit_is_future and visit == (today + dt.timedelta(days=1)).isoformat():
            for rule in PREP_RULES:
                if any(key in name for key in rule["match"]):
                    rows.append({
                        "date": today.isoformat(),
                        "time": rule["time"],
                        "title": f"{name} {rule['label']}",
                        "badge": "리마인드",
                        "owner": "piccolo",
                        "status": "오늘 밤 한 줄 알림",
                        "manual": True,
                    })
    return rows


def first_token(title):
    return str(title or "").split()[0] if str(title or "").split() else ""


def merge_manual(rows, previous, today):
    """기존 파일의 manual 줄을 살린다.
    - 같은 상대(첫 낱말)로 이미 새로 만든 줄이 있으면 건너뛴다(중복 방지).
    - 어제보다 오래된 manual 줄은 지운다.
    """
    heads = {first_token(x.get("title")) for x in rows}
    floor = (today - dt.timedelta(days=1)).isoformat()
    manual = [x for x in ((previous or {}).get("schedule") or [])
              if isinstance(x, dict) and x.get("manual") and x.get("title")]
    for item in manual:
        if str(item.get("date") or "") < floor:
            continue
        if first_token(item.get("title")) in heads:
            continue
        if (item.get("date"), item.get("title")) in {(x.get("date"), x.get("title")) for x in rows}:
            continue
        row = {k: item[k] for k in ("date", "time", "title", "badge", "owner", "status", "manual") if k in item}
        rows.append(row)
        heads.add(first_token(row.get("title")))
    rows.sort(key=lambda x: (str(x.get("date") or ""), str(x.get("time") or "")))
    return rows


def make_headline(rows, today):
    iso = today.isoformat()
    tomorrow = (today + dt.timedelta(days=1)).isoformat()
    todays = [x for x in rows if x["date"] == iso]
    tomorrows = [x for x in rows if x["date"] == tomorrow]
    if todays:
        extra = f" 외 {len(todays) - 1}건" if len(todays) > 1 else ""
        return f"오늘 {todays[0]['title']}{extra} — 여덟이 챙기고 있어요"
    if tomorrows:
        extra = f" 외 {len(tomorrows) - 1}건" if len(tomorrows) > 1 else ""
        return f"오늘은 숨 고르는 날, 내일 {tomorrows[0]['title']}{extra} 준비돼 있어요"
    return "오늘은 급한 마감이 없어요 — 여덟이 뒤를 보고 있어요"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true", help="파일을 쓰지 않고 결과만 출력")
    ap.add_argument("--report", default=str(REPORT), help="입력 스냅샷 경로(기본: work/yening_office/daily_report.json)")
    args = ap.parse_args()

    report = load_json(pathlib.Path(args.report))
    if report is None:
        print(f"[fail] 스냅샷을 읽지 못했습니다: {args.report}", file=sys.stderr)
        return 1

    now = dt.datetime.now(KST)
    today = now.date()
    previous = load_json(OUT) or {}

    rows = merge_manual(build_schedule(report, today), previous, today)
    assistants = previous.get("assistants") if isinstance(previous.get("assistants"), dict) else None
    if not assistants:
        assistants = DEFAULT_ASSISTANTS

    payload = {
        "updated_at": now.strftime("%Y-%m-%d %H:%M"),
        "updated_by": "📅 예약발행 현황 스냅샷 동기화 (매일 09:00 자동 갱신)",
        "headline": make_headline(rows, today),
        "note": "내 꼬붕들 ❤️ 홈 대시보드용 브리핑입니다. 노션 '예약발행 현황'·'✨ 피콜로 체험단 마스터 센터'를 읽는 work/yening_office/daily_report.json 과 같은 출처로 매일 아침 09:00 스냅샷 동기화가 다시 씁니다. manual:true 줄은 사람이 적은 리마인드라 지워지지 않습니다.",
        "schedule": rows,
        "assistants": assistants,
    }

    body = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    if args.dry_run:
        print(body)
    else:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(body, encoding="utf-8")
        print(f"[ok] {OUT.relative_to(ROOT.parent)} — 일정 {len(rows)}건 · {payload['updated_at']}")

    summary = {
        "count": len(rows),
        "today": sum(1 for x in rows if x["date"] == today.isoformat()),
        "headline": payload["headline"],
    }
    print(json.dumps(summary, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
