-- 2026-12-14: 익명 대기 개수 확인(jo_has_pending) + X-Jo-Key 헤더 기반 RPC 3종
create or replace function public.jo_has_pending(p_slug text)
returns integer
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select count(*)::int
    from public.jo_mentions mm
    join public.jo_members m on m.id = mm.member_id
   where m.slug = p_slug
     and m.kind = 'agent'
     and mm.state = 'pending'
     and mm.attempts < 3;
$$;

create or replace function public.jo_pending_mentions_h(p_slug text)
returns table (
  mention_id  bigint,
  message_id  bigint,
  body        text,
  author_name text,
  created_at  timestamptz,
  attempts    int,
  zone        text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_key text;
begin
  v_key := coalesce(nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-jo-key', '');
  return query select * from public.jo_pending_mentions(p_slug, v_key);
end $$;

create or replace function public.jo_say_h(
  p_slug     text,
  p_body     text,
  p_kind     text   default 'chat',
  p_reply_to bigint default null,
  p_zone     text   default 'meeting'
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_key text;
begin
  v_key := coalesce(nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-jo-key', '');
  return public.jo_say(p_slug, v_key, p_body, p_kind, p_reply_to, p_zone);
end $$;

create or replace function public.jo_ack_mention_h(p_mention_id bigint)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_key text;
begin
  v_key := coalesce(nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-jo-key', '');
  return public.jo_ack_mention(p_mention_id, v_key);
end $$;

grant execute on function public.jo_has_pending(text) to anon, authenticated;
grant execute on function public.jo_pending_mentions_h(text) to anon, authenticated;
grant execute on function public.jo_say_h(text, text, text, bigint, text) to anon, authenticated;
grant execute on function public.jo_ack_mention_h(bigint) to anon, authenticated;
