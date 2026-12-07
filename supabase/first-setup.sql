-- =========================================================
-- 처음 설치용 (한 번만 실행)
-- 직접 만들었던 post / posts 테이블을 지우고, 앱에 필요한 테이블을 새로 만든다.
-- ⚠ 나중에 앱을 쓰기 시작한 뒤에는 실행하지 말 것 (글 데이터가 지워짐)
-- =========================================================

drop table if exists public.chapters, public.novels, public.watchlist, public.posts, public.post cascade;

-- =========================================================
-- bammy17 데이터베이스 스키마
-- Supabase 대시보드 → SQL Editor → New query → 이 파일 전체를 붙여 넣고 Run
-- (처음 한 번만 실행. 다시 실행하면 "already exists" 오류가 난다)
-- =========================================================

-- ---------- 본 데이터 ----------
create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null default '',
  memo         text not null default '',
  status       text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  due_date     date,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.posts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null default '',
  content    text not null default '',
  status     text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null,
  color      text not null default '#3b5bdb',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

-- ---------- 연결 테이블 (할 일·글·태그가 지워지면 연결도 함께 지워짐) ----------
create table public.task_posts (
  task_id uuid not null references public.tasks (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (task_id, post_id)
);

create table public.task_tags (
  task_id uuid not null references public.tasks (id) on delete cascade,
  tag_id  uuid not null references public.tags (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (task_id, tag_id)
);

create table public.post_tags (
  post_id uuid not null references public.posts (id) on delete cascade,
  tag_id  uuid not null references public.tags (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (post_id, tag_id)
);

-- ---------- 인덱스 ----------
create index tasks_user_id_idx      on public.tasks (user_id);
create index posts_user_id_idx      on public.posts (user_id);
create index tags_user_id_idx       on public.tags (user_id);
create index task_posts_post_id_idx on public.task_posts (post_id);
create index task_tags_tag_id_idx   on public.task_tags (tag_id);
create index post_tags_tag_id_idx   on public.post_tags (tag_id);

-- ---------- updated_at 자동 갱신 ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();
create trigger posts_set_updated_at before update on public.posts
  for each row execute function public.set_updated_at();
create trigger tags_set_updated_at before update on public.tags
  for each row execute function public.set_updated_at();

-- ---------- 보안 규칙 (RLS): 로그인한 본인 데이터만 읽고 쓸 수 있다 ----------
alter table public.tasks      enable row level security;
alter table public.posts      enable row level security;
alter table public.tags       enable row level security;
alter table public.task_posts enable row level security;
alter table public.task_tags  enable row level security;
alter table public.post_tags  enable row level security;

create policy "본인 데이터만" on public.tasks for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "본인 데이터만" on public.posts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "본인 데이터만" on public.tags for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "본인 데이터만" on public.task_posts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "본인 데이터만" on public.task_tags for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "본인 데이터만" on public.post_tags for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------- 권한: 로그인한 사용자만 테이블 사용 (RLS가 다시 본인 행으로 제한) ----------
-- 최근 Supabase 프로젝트는 새 테이블에 권한을 자동으로 주지 않으므로 직접 준다.
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.tasks, public.posts, public.tags,
  public.task_posts, public.task_tags, public.post_tags
to authenticated;

-- ---------- (나중에) 블로그를 공개하고 싶을 때 ----------
-- 아래 주석을 풀고 실행하면 로그인하지 않은 사람도 "발행"한 글을 읽을 수 있다.
-- grant select on public.posts to anon;
-- create policy "발행한 글은 누구나 읽기" on public.posts for select to anon, authenticated
--   using (status = 'published');

-- =========================================================
-- 아래는 002-categories.sql과 같은 내용 (새로 설치할 때 한 번에 만들어지도록 포함)
-- 카테고리 추가: 창작(소설) · 경제 · 장사
-- Supabase 대시보드 → SQL Editor → New query → 이 파일 전체를 붙여 넣고 Run
-- 여러 번 실행해도 괜찮다 (이미 있으면 건너뜀). 기존 데이터는 지우지 않는다.
-- =========================================================

-- ---------- 글(posts)에 카테고리 구분 추가 ----------
-- blog: 블로그 글 / economy: 투자 노트 / business: 장사 노트
alter table public.posts
  add column if not exists category text not null default 'blog'
  check (category in ('blog', 'economy', 'business'));

create index if not exists posts_category_idx on public.posts (category);

-- ---------- 창작: 작품과 회차 ----------
create table if not exists public.novels (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null default '',
  genre      text not null default '',
  synopsis   text not null default '',
  status     text not null default 'writing' check (status in ('writing', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chapters (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  novel_id   uuid not null references public.novels (id) on delete cascade, -- 작품을 지우면 회차도 함께 삭제
  title      text not null default '',
  content    text not null default '',
  sort_order integer not null default 0,
  status     text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- 경제: 관심종목 ----------
create table if not exists public.watchlist (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  market     text not null default 'KR' check (market in ('KR', 'US')),
  symbol     text not null default '', -- 한국: 종목코드(005930) / 미국: 티커(AAPL)
  name       text not null default '',
  memo       text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists novels_user_id_idx    on public.novels (user_id);
create index if not exists chapters_novel_id_idx on public.chapters (novel_id);
create index if not exists watchlist_user_id_idx on public.watchlist (user_id);

-- ---------- updated_at 자동 갱신 (set_updated_at 함수는 schema.sql에서 만듦) ----------
drop trigger if exists novels_set_updated_at on public.novels;
create trigger novels_set_updated_at before update on public.novels
  for each row execute function public.set_updated_at();

drop trigger if exists chapters_set_updated_at on public.chapters;
create trigger chapters_set_updated_at before update on public.chapters
  for each row execute function public.set_updated_at();

drop trigger if exists watchlist_set_updated_at on public.watchlist;
create trigger watchlist_set_updated_at before update on public.watchlist
  for each row execute function public.set_updated_at();

-- ---------- 보안 규칙 (RLS): 본인 데이터만 ----------
alter table public.novels    enable row level security;
alter table public.chapters  enable row level security;
alter table public.watchlist enable row level security;

drop policy if exists "본인 데이터만" on public.novels;
create policy "본인 데이터만" on public.novels for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "본인 데이터만" on public.chapters;
create policy "본인 데이터만" on public.chapters for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "본인 데이터만" on public.watchlist;
create policy "본인 데이터만" on public.watchlist for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------- 권한: 로그인한 사용자만 ----------
grant select, insert, update, delete on public.novels, public.chapters, public.watchlist to authenticated;
