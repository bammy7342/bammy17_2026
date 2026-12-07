import { storage } from './storage/index.js';

/**
 * 전역 상태
 * - 화면은 state만 읽어서 그린다.
 * - 데이터를 바꾸는 쪽(models/)은 저장 후 refresh()를 호출한다.
 * - refresh()가 끝나면 구독자(router)가 현재 화면을 다시 그린다.
 */
export const state = {
  loaded: false,
  tasks: [],
  posts: [],
  tags: [],
  task_posts: [],
  task_tags: [],
  post_tags: [],
  novels: [],
  chapters: [],
  watchlist: [],
};

const listeners = new Set();

// 카테고리용 테이블. Supabase에서 002-categories.sql을 아직 실행하지 않았으면 없을 수 있다.
const EXTRA_TABLES = ['novels', 'chapters', 'watchlist'];
export const missingTables = new Set(); // 불러오지 못한 테이블 → 화면에서 안내

async function listSafely(table) {
  try {
    const rows = await storage.list(table);
    missingTables.delete(table);
    return rows;
  } catch (err) {
    console.warn(`${table} 테이블을 불러오지 못했어요`, err);
    missingTables.add(table);
    return [];
  }
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function refresh() {
  const [tasks, posts, tags, links, ...extra] = await Promise.all([
    storage.getTasks(),
    storage.getPosts(),
    storage.getTags(),
    storage.getLinks(),
    ...EXTRA_TABLES.map(listSafely),
  ]);
  const extras = Object.fromEntries(EXTRA_TABLES.map((t, i) => [t, extra[i]]));
  Object.assign(state, { tasks, posts, tags, ...links, ...extras, loaded: true });
  listeners.forEach((fn) => fn(state));
}

// 로그아웃했거나 로그인 전일 때: 데이터를 비우고 화면을 다시 그리게 한다
export function clear() {
  Object.assign(state, {
    tasks: [], posts: [], tags: [], task_posts: [], task_tags: [], post_tags: [],
    novels: [], chapters: [], watchlist: [], loaded: true,
  });
  listeners.forEach((fn) => fn(state));
}

// ---------- 카테고리 ----------
// 글의 카테고리 (예전 데이터는 category가 없으므로 'blog'로 본다)
export const categoryOf = (post) => (['economy', 'business'].includes(post?.category) ? post.category : 'blog');
export const postsInCategory = (category) => state.posts.filter((p) => categoryOf(p) === category);

// 카테고리별 이름과 목록 주소 (글 보기·쓰기 화면의 "← 돌아가기"에 사용)
export const CATEGORY_INFO = {
  blog: { name: '글 목록', home: '#/posts' },
  economy: { name: '경제', home: '#/economy' },
  business: { name: '장사', home: '#/business' },
};

export const findNovel = (id) => state.novels.find((n) => n.id === id);
export const findChapter = (id) => state.chapters.find((c) => c.id === id);
export function chaptersOf(novelId) {
  return state.chapters
    .filter((c) => c.novel_id === novelId)
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
}

// ---------- 조회 도우미 (selector) ----------
export const findTask = (id) => state.tasks.find((t) => t.id === id);
export const findPost = (id) => state.posts.find((p) => p.id === id);
export const findTagByName = (name) => state.tags.find((t) => t.name === name);

const pick = (rows, ids) => rows.filter((r) => ids.includes(r.id));

export function tagsOfTask(taskId) {
  return pick(state.tags, state.task_tags.filter((l) => l.task_id === taskId).map((l) => l.tag_id));
}

export function tagsOfPost(postId) {
  return pick(state.tags, state.post_tags.filter((l) => l.post_id === postId).map((l) => l.tag_id));
}

export function postsOfTask(taskId) {
  return pick(state.posts, state.task_posts.filter((l) => l.task_id === taskId).map((l) => l.post_id));
}

export function tasksOfPost(postId) {
  return pick(state.tasks, state.task_posts.filter((l) => l.post_id === postId).map((l) => l.task_id));
}

export function tasksWithTag(tagId) {
  return pick(state.tasks, state.task_tags.filter((l) => l.tag_id === tagId).map((l) => l.task_id));
}

export function postsWithTag(tagId) {
  return pick(state.posts, state.post_tags.filter((l) => l.tag_id === tagId).map((l) => l.post_id));
}

export function tagUsageCount(tagId) {
  return (
    state.task_tags.filter((l) => l.tag_id === tagId).length +
    state.post_tags.filter((l) => l.tag_id === tagId).length
  );
}
