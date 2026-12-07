import { storage } from '../storage/index.js';
import { refresh, findTask } from '../store.js';
import { ensureTags, parseTagNames } from './tag.js';
import { nowIso } from '../utils/date.js';

export const STATUS_LABELS = { todo: '할 일', doing: '진행 중', done: '완료' };

// "보고서 정리 #업무 #급함" → { title: '보고서 정리', tagNames: ['업무', '급함'] }
export function parseQuickInput(text = '') {
  const tagNames = [];
  const title = text
    .replace(/#([^\s#]+)/g, (_, name) => {
      tagNames.push(name);
      return '';
    })
    .replace(/\s+/g, ' ')
    .trim();
  return { title, tagNames: [...new Set(tagNames)] };
}

export async function addTask(text, { due_date = null } = {}) {
  const { title, tagNames } = parseQuickInput(text);
  if (!title) return null;

  const task = await storage.createTask({ title, due_date });
  if (tagNames.length) {
    const tags = await ensureTags(tagNames);
    await storage.setTaskTags(task.id, tags.map((t) => t.id));
  }
  await refresh();
  return task;
}

// 상태가 바뀔 때 completed_at도 함께 맞춘다
function statusPatch(task, status) {
  if (status === 'done') return { status, completed_at: task.status === 'done' ? task.completed_at : nowIso() };
  return { status, completed_at: null };
}

export async function toggleDone(id) {
  const task = findTask(id);
  if (!task) return;
  await storage.updateTask(id, statusPatch(task, task.status === 'done' ? 'todo' : 'done'));
  await refresh();
}

// 상세 화면의 저장 버튼
export async function saveTask(id, { title, memo, status, due_date, tags }) {
  const task = findTask(id);
  if (!task) return;
  await storage.updateTask(id, {
    title: title.trim() || task.title,
    memo,
    due_date: due_date || null,
    ...statusPatch(task, status),
  });
  const tagObjs = await ensureTags(parseTagNames(tags));
  await storage.setTaskTags(id, tagObjs.map((t) => t.id));
  await refresh();
}

export async function removeTask(id) {
  await storage.deleteTask(id);
  await refresh();
}
