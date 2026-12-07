import { storage } from '../storage/index.js';
import { refresh, chaptersOf } from '../store.js';

// ---------- 작품 ----------
export async function createNovel({ title, genre = '', synopsis = '' }) {
  const novel = await storage.insert('novels', {
    title: title.trim() || '제목 없는 작품',
    genre: genre.trim(),
    synopsis,
  });
  await refresh();
  return novel;
}

export async function saveNovel(id, { title, genre, synopsis, status }) {
  await storage.update('novels', id, {
    title: title.trim() || '제목 없는 작품',
    genre: genre.trim(),
    synopsis,
    status: status === 'done' ? 'done' : 'writing',
  });
  await refresh();
}

export async function removeNovel(id) {
  await storage.remove('novels', id);
  await refresh();
}

// ---------- 회차 ----------
export async function saveChapter({ id, novel_id, title, content, status }) {
  const data = {
    title: title.trim() || '제목 없음',
    content,
    status: status === 'published' ? 'published' : 'draft',
  };

  let chapter;
  if (id) {
    chapter = await storage.update('chapters', id, data);
  } else {
    const last = Math.max(0, ...chaptersOf(novel_id).map((c) => c.sort_order));
    chapter = await storage.insert('chapters', { ...data, novel_id, sort_order: last + 1 });
  }
  await refresh();
  return chapter;
}

export async function removeChapter(id) {
  await storage.remove('chapters', id);
  await refresh();
}

// 회차 순서 바꾸기 (direction: -1 위로, +1 아래로) — 바뀐 순서대로 1, 2, 3... 다시 번호를 매긴다
export async function moveChapter(novelId, id, direction) {
  const list = chaptersOf(novelId);
  const from = list.findIndex((c) => c.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= list.length) return;

  [list[from], list[to]] = [list[to], list[from]];
  for (const [i, chapter] of list.entries()) {
    if (chapter.sort_order !== i + 1) await storage.update('chapters', chapter.id, { sort_order: i + 1 });
  }
  await refresh();
}

// 글자 수 (공백 포함 / 공백 제외)
export function countChars(text = '') {
  return { withSpaces: text.length, withoutSpaces: text.replace(/\s/g, '').length };
}
