import { supabase } from './supabaseClient.js';

/**
 * Supabase 저장 어댑터 — localAdapter.js와 같은 이름, 같은 반환값의 async 함수들.
 *
 * - user_id는 DB 기본값(auth.uid())이 채우므로 보내지 않는다.
 * - updated_at은 DB 트리거가 갱신한다.
 * - 할 일·글·태그를 지우면 연결 테이블 행은 DB가 함께 지운다 (on delete cascade).
 */

function unwrap({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

const selectAll = async (table) => unwrap(await supabase.from(table).select('*'));
const selectOne = async (table, id) => unwrap(await supabase.from(table).select('*').eq('id', id).maybeSingle());
const insertOne = async (table, row) => unwrap(await supabase.from(table).insert(row).select().single());
const updateOne = async (table, id, patch) =>
  unwrap(await supabase.from(table).update(patch).eq('id', id).select().single());
const deleteOne = async (table, id) => {
  unwrap(await supabase.from(table).delete().eq('id', id));
};

// 연결 테이블에서 keyCol = keyVal 인 행을 모두 지우고 새로 넣는다
async function replaceLinks(table, keyCol, keyVal, otherCol, otherIds) {
  unwrap(await supabase.from(table).delete().eq(keyCol, keyVal));
  if (otherIds.length) {
    unwrap(await supabase.from(table).insert(otherIds.map((id) => ({ [keyCol]: keyVal, [otherCol]: id }))));
  }
}

// ---------- 할 일 ----------
export const getTasks = () => selectAll('tasks');
export const getTask = (id) => selectOne('tasks', id);
export const createTask = (data) => insertOne('tasks', data);
export const updateTask = (id, patch) => updateOne('tasks', id, patch);
export const deleteTask = (id) => deleteOne('tasks', id);

// ---------- 글 ----------
export const getPosts = () => selectAll('posts');
export const getPost = (id) => selectOne('posts', id);
export const createPost = (data) => insertOne('posts', data);
export const updatePost = (id, patch) => updateOne('posts', id, patch);
export const deletePost = (id) => deleteOne('posts', id);

// ---------- 태그 ----------
export const getTags = () => selectAll('tags');
export const createTag = ({ name, color }) => insertOne('tags', { name, color });
export const deleteTag = (id) => deleteOne('tags', id);

// ---------- 연결 ----------
export async function getLinks() {
  const [task_posts, task_tags, post_tags] = await Promise.all([
    supabase.from('task_posts').select('task_id, post_id'),
    supabase.from('task_tags').select('task_id, tag_id'),
    supabase.from('post_tags').select('post_id, tag_id'),
  ]).then((results) => results.map(unwrap));
  return { task_posts, task_tags, post_tags };
}

export async function linkTaskPost(task_id, post_id) {
  unwrap(
    await supabase
      .from('task_posts')
      .upsert({ task_id, post_id }, { onConflict: 'task_id,post_id', ignoreDuplicates: true }),
  );
}

export async function unlinkTaskPost(task_id, post_id) {
  unwrap(await supabase.from('task_posts').delete().match({ task_id, post_id }));
}

export const setPostTasks = (post_id, taskIds) => replaceLinks('task_posts', 'post_id', post_id, 'task_id', taskIds);
export const setTaskTags = (task_id, tagIds) => replaceLinks('task_tags', 'task_id', task_id, 'tag_id', tagIds);
export const setPostTags = (post_id, tagIds) => replaceLinks('post_tags', 'post_id', post_id, 'tag_id', tagIds);

// ---------- 범용 (작품·회차·관심종목처럼 연결이 단순한 테이블) ----------
export const list = (table) => selectAll(table);
export const insert = (table, data) => insertOne(table, data);
export const update = (table, id, patch) => updateOne(table, id, patch);
export const remove = (table, id) => deleteOne(table, id); // 작품을 지우면 회차는 DB가 함께 지움(cascade)

// ---------- 백업 ----------
// 002-categories.sql을 아직 실행하지 않았으면 이 테이블들은 없을 수 있다 → 없으면 빈 배열
const EXTRA_TABLES = ['novels', 'chapters', 'watchlist'];
const isMissingTable = (err) => /could not find the table|does not exist/i.test(err?.message ?? '');

async function listOrEmpty(table) {
  try {
    return await selectAll(table);
  } catch (err) {
    if (isMissingTable(err)) return [];
    throw err;
  }
}

export async function exportAll() {
  const [tasks, posts, tags, links, ...extra] = await Promise.all([
    getTasks(),
    getPosts(),
    getTags(),
    getLinks(),
    ...EXTRA_TABLES.map(listOrEmpty),
  ]);
  return { tasks, posts, tags, ...links, ...Object.fromEntries(EXTRA_TABLES.map((t, i) => [t, extra[i]])) };
}

// 로컬 백업(JSON)을 그대로 넣을 수 있다. user_id('local' 등)는 버리고 DB가 현재 사용자로 채운다.
const LINK_COLUMNS = {
  task_posts: ['task_id', 'post_id'],
  task_tags: ['task_id', 'tag_id'],
  post_tags: ['post_id', 'tag_id'],
};

export async function importAll(data) {
  if (!data || typeof data !== 'object') throw new Error('백업 형식이 올바르지 않아요');
  for (const table of ['tasks', 'posts', 'tags', ...Object.keys(LINK_COLUMNS), ...EXTRA_TABLES]) {
    if (data[table] !== undefined && !Array.isArray(data[table])) {
      throw new Error(`백업의 ${table} 항목이 올바르지 않아요`);
    }
  }

  // 기존 데이터 삭제 (RLS 때문에 본인 행만 지워진다. 연결 테이블·회차는 cascade로 함께 삭제)
  for (const table of ['tags', 'tasks', 'posts']) {
    unwrap(await supabase.from(table).delete().not('id', 'is', null));
  }
  for (const table of ['novels', 'watchlist']) {
    const result = await supabase.from(table).delete().not('id', 'is', null);
    if (result.error && !isMissingTable(result.error)) throw new Error(result.error.message);
  }

  // 본 데이터 → 연결 순서로 넣는다 (연결 행이 참조하는 행이 먼저 있어야 함)
  for (const table of ['tags', 'tasks', 'posts', ...EXTRA_TABLES]) {
    const rows = (data[table] ?? []).map(({ user_id, ...rest }) => rest);
    if (rows.length) unwrap(await supabase.from(table).insert(rows));
  }
  for (const [table, cols] of Object.entries(LINK_COLUMNS)) {
    const rows = (data[table] ?? []).map((row) => Object.fromEntries(cols.map((c) => [c, row[c]])));
    if (rows.length) unwrap(await supabase.from(table).insert(rows));
  }
}
