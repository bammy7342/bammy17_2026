import { storage } from '../storage/index.js';
import { state, findTagByName } from '../store.js';

// 새 태그에 이름 기준으로 자동 배정하는 색상 (라이트/다크 모두에서 읽히는 색)
const PALETTE = ['#3b5bdb', '#2b8a3e', '#e8590c', '#ae3ec9', '#0c8599', '#d6336c', '#f08c00', '#5c7cfa'];

function colorFor(name) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

// "공부, #운동  독서" → ['공부', '운동', '독서']
export function parseTagNames(input = '') {
  const names = String(input)
    .split(/[,\s]+/)
    .map((s) => s.replace(/^#+/, '').trim())
    .filter(Boolean);
  return [...new Set(names)];
}

// 이름 목록을 받아 태그 객체 목록을 돌려준다. 없는 태그는 새로 만든다.
export async function ensureTags(names) {
  const tags = [];
  for (const name of names) {
    let tag = findTagByName(name);
    if (!tag) {
      tag = await storage.createTag({ name, color: colorFor(name) });
      state.tags.push(tag); // refresh 전에 같은 이름이 또 만들어지지 않도록
    }
    tags.push(tag);
  }
  return tags;
}
