-- =========================================================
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
