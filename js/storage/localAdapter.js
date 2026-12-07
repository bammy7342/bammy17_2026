import { uuid } from '../utils/id.js';
import { nowIso } from '../utils/date.js';

/**
 * 로컬 저장 어댑터 (localStorage)
 *
 * 데이터는 Supabase(PostgreSQL) 테이블과 같은 모양으로 저장한다.
 *   tasks, posts, tags                 : 본 데이터 (id, user_id, created_at, updated_at 포함)
 *   task_posts, task_tags, post_tags   : 연결 테이블
 *
 * 규칙: 모든 함수는 async.
 * 나중에 만들 supabaseAdapter.js도 같은 이름, 같은 반환값으로 맞춘다.
 */

const KEY = 'bammy17:db:v1';
const LOCAL_USER_ID = 'local'; // 로그인 전 임시 사용자. Supabase에서는 auth.uid()가 들어간다.
const TABLES = ['tasks', 'posts', 'tags', 'task_posts', 'task_tags', 'post_tags', 'novels', 'chapters', 'watchlist'];

// 범용 테이블(list/insert/update/remove로 다루는 것)의 기본값 — Supabase 컬럼 기본값과 같게
const DEFAULTS = {
  novels: { title: '', genre: '', synopsis: '', status: 'writing' },
  chapters: { novel_id: null, title: '', content: '', sort_order: 0, status: 'draft' },
  watchlist: { market: 'KR', symbol: '', name: '', memo: '' },
};

const emptyDb = () => Object.fromEntries(TABLES.map((t) => [t, []]));

function read() {
  try {
    return { ...emptyDb(), ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return emptyDb();
  }
}

function write(db) {
  localStorage.setItem(KEY, JSON.stringify(db));
}

function insertRow(table, row) {
  const db = read();
  const now = nowIso();
  const full = { id: uuid(), user_id: LOCAL_USER_ID, created_at: now, updated_at: now, ...row };
  db[table].push(full);
  write(db);
  return full;
}

function updateRow(table, id, patch) {
  const db = read();
  const row = db[table].find((r) => r.id === id);
  if (!row) throw new Error(`${table}에서 id ${id}를 찾을 수 없어요`);
  Object.assign(row, patch, { updated_at: nowIso() });
  write(db);
  return row;
}

// ---------- 할 일 ----------
export async function getTasks() {
  return read().tasks;
}

export async function getTask(id) {
  return read().tasks.find((r) => r.id === id) ?? null;
}

export async function createTask(data) {
  return insertRow('tasks', {
    title: '',
    memo: '',
    status: 'todo', // 'todo' | 'doing' | 'done'
    due_date: null,
    completed_at: null,
    ...data,
  });
}

export async function updateTask(id, patch) {
  return updateRow('tasks', id, patch);
}

export async function deleteTask(id) {
  const db = read();
  db.tasks = db.tasks.filter((r) => r.id !== id);
  db.task_posts = db.task_posts.filter((l) => l.task_id !== id);
  db.task_tags = db.task_tags.filter((l) => l.task_id !== id);
  write(db);
}

// ---------- 글 ----------
export async function getPosts() {
  return read().posts;
}

export async function getPost(id) {
  return read().posts.find((r) => r.id === id) ?? null;
}

export async function createPost(data) {
  return insertRow('posts', {
    title: '',
    content: '',
    status: 'draft', // 'draft' | 'published'
    category: 'blog', // 'blog' | 'economy' | 'business'
    ...data,
  });
}

export async function updatePost(id, patch) {
  return updateRow('posts', id, patch);
}

export async function deletePost(id) {
  const db = read();
  db.posts = db.posts.filter((r) => r.id !== id);
  db.task_posts = db.task_posts.filter((l) => l.post_id !== id);
  db.post_tags = db.post_tags.filter((l) => l.post_id !== id);
  write(db);
}

// ---------- 태그 ----------
export async function getTags() {
  return read().tags;
}

export async function createTag({ name, color }) {
  return insertRow('tags', { name, color });
}

export async function deleteTag(id) {
  const db = read();
  db.tags = db.tags.filter((r) => r.id !== id);
  db.task_tags = db.task_tags.filter((l) => l.tag_id !== id);
  db.post_tags = db.post_tags.filter((l) => l.tag_id !== id);
  write(db);
}

// ---------- 연결 ----------
export async function getLinks() {
  const { task_posts, task_tags, post_tags } = read();
  return { task_posts, task_tags, post_tags };
}

export async function linkTaskPost(task_id, post_id) {
  const db = read();
  if (!db.task_posts.some((l) => l.task_id === task_id && l.post_id === post_id)) {
    db.task_posts.push({ task_id, post_id });
    write(db);
  }
}

export async function unlinkTaskPost(task_id, post_id) {
  const db = read();
  db.task_posts = db.task_posts.filter((l) => !(l.task_id === task_id && l.post_id === post_id));
  write(db);
}

// 글에 연결된 할 일 목록을 통째로 바꾼다
export async function setPostTasks(post_id, taskIds) {
  const db = read();
  db.task_posts = db.task_posts
    .filter((l) => l.post_id !== post_id)
    .concat(taskIds.map((task_id) => ({ task_id, post_id })));
  write(db);
}

export async function setTaskTags(task_id, tagIds) {
  const db = read();
  db.task_tags = db.task_tags
    .filter((l) => l.task_id !== task_id)
    .concat(tagIds.map((tag_id) => ({ task_id, tag_id })));
  write(db);
}

export async function setPostTags(post_id, tagIds) {
  const db = read();
  db.post_tags = db.post_tags
    .filter((l) => l.post_id !== post_id)
    .concat(tagIds.map((tag_id) => ({ post_id, tag_id })));
  write(db);
}

// ---------- 범용 (작품·회차·관심종목처럼 연결이 단순한 테이블) ----------
export async function list(table) {
  return read()[table] ?? [];
}

export async function insert(table, data) {
  return insertRow(table, { ...(DEFAULTS[table] ?? {}), ...data });
}

export async function update(table, id, patch) {
  return updateRow(table, id, patch);
}

export async function remove(table, id) {
  const db = read();
  db[table] = db[table].filter((r) => r.id !== id);
  if (table === 'novels') db.chapters = db.chapters.filter((c) => c.novel_id !== id); // 작품을 지우면 회차도
  write(db);
}

// ---------- 백업 ----------
export async function exportAll() {
  return read();
}

export async function importAll(data) {
  if (!data || typeof data !== 'object') throw new Error('백업 형식이 올바르지 않아요');
  const db = emptyDb();
  for (const table of TABLES) {
    if (data[table] === undefined) continue;
    if (!Array.isArray(data[table])) throw new Error(`백업의 ${table} 항목이 올바르지 않아요`);
    db[table] = data[table];
  }
  write(db);
}
