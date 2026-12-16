-- 2026-12-16: jo-api Edge Function(단일 헤더 API)이 service role 로
--   · 비서 키(sha256)로 구성원을 확인하고 (jo_members)
--   · 최근 회의실 글을 읽을 수 있게 (jo_messages)
-- 최소 권한(SELECT)만 부여한다. anon 은 그대로 전면 차단, authenticated 정책도 그대로다.
-- 배경: 기존에는 jo_* 테이블 권한이 authenticated 에만 있어 service role 이 42501(permission denied)를 받았다.

grant select on public.jo_members  to service_role;
grant select on public.jo_messages to service_role;
