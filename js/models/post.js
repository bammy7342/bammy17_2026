import { storage } from '../storage/index.js';
import { refresh } from '../store.js';
import { ensureTags, parseTagNames } from './tag.js';

// 새 글이면 만들고, id가 있으면 수정한다. 태그와 연결된 할 일도 함께 저장한다.
// category: 'blog'(기본) | 'economy'(투자 노트) | 'business'(장사 노트) — 새 글을 만들 때만 정한다
export async function savePost({ id, title, content, status, tags = '', taskIds = [], category = 'blog' }) {
  const data = {
    title: title.trim() || '제목 없음',
    content,
    status: status === 'published' ? 'published' : 'draft',
  };
  // blog는 DB 기본값이라 보내지 않는다 → 002-categories.sql 실행 전에도 블로그 글은 저장된다
  if (!id && category !== 'blog') data.category = category;

  const post = id ? await storage.updatePost(id, data) : await storage.createPost(data);

  const tagObjs = await ensureTags(parseTagNames(tags));
  await storage.setPostTags(post.id, tagObjs.map((t) => t.id));
  await storage.setPostTasks(post.id, taskIds);

  await refresh();
  return post;
}

export async function removePost(id) {
  await storage.deletePost(id);
  await refresh();
}
