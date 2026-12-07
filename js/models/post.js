import { storage } from '../storage/index.js';
import { refresh } from '../store.js';
import { ensureTags, parseTagNames } from './tag.js';

// 새 글이면 만들고, id가 있으면 수정한다. 태그와 연결된 할 일도 함께 저장한다.
export async function savePost({ id, title, content, status, tags = '', taskIds = [] }) {
  const data = {
    title: title.trim() || '제목 없음',
    content,
    status: status === 'published' ? 'published' : 'draft',
  };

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
