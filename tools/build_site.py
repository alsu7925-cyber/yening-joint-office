#!/usr/bin/env python3
"""index.template.html → index.html

공개돼도 되는 값(프로젝트 URL·anon 공개 키·방 계정 이메일)만 채웁니다.
비밀값(방 접속 코드·비서 키·service_role)은 절대 넣지 않습니다.

  set -a; . ./.env.local; set +a
  python3 tools/build_site.py
"""
import os
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
tpl = (ROOT / "index.template.html").read_text()

repl = {
    "__SUPABASE_URL__": os.environ["SUPABASE_URL"].rstrip("/"),
    "__SUPABASE_ANON_KEY__": os.environ["SUPABASE_ANON_KEY"],
    "__ROOM_EMAIL__": os.environ.get("JO_ROOM_EMAIL", "joint-office@yening.office"),
}
for k, v in repl.items():
    tpl = tpl.replace(k, v)

left = [k for k in repl if k in tpl]
if left:
    raise SystemExit(f"치환되지 않은 자리표시자: {left}")

(ROOT / "index.html").write_text(tpl)
print(f"index.html 생성 완료 ({len(tpl):,}자)")
