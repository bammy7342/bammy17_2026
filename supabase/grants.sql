-- =========================================================
-- 로그인한 사용자(authenticated)에게 테이블 사용 권한 주기
-- Supabase 대시보드 → SQL Editor → 붙여 넣고 Run
--
-- 로그인하지 않은 사람(anon)에게는 주지 않는다.
-- 로그인한 사람도 RLS 규칙 때문에 "본인 데이터"만 읽고 쓸 수 있다.
-- 여러 번 실행해도 괜찮다.
-- =========================================================

grant usage on schema public to authenticated;

grant select, insert, update, delete on
  public.tasks,
  public.posts,
  public.tags,
  public.task_posts,
  public.task_tags,
  public.post_tags
to authenticated;
