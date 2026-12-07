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
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function refresh() {
  const [tasks, posts, tags, links] = await Promise.all([
    storage.getTasks(),
    storage.getPosts(),
    storage.getTags(),
    storage.getLinks(),
  ]);
  Object.assign(state, { tasks, posts, tags, ...links, loaded: true });
  listeners.forEach((fn) => fn(state));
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
