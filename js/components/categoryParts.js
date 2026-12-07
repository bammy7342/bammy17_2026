import { postsInCategory, missingTables } from '../store.js';
import { postCard } from './postCard.js';
import { emptyState } from './emptyState.js';
import { byNewest } from '../utils/sort.js';

/**
 * 카테고리 페이지(창작·경제·장사)에서 함께 쓰는 조각들
 */

// 페이지 머리말: CATEGORY 03 / 경제 / 설명
export function categoryHeader(number, title, desc) {
  return `
    <header class="page-header">
      <div>
        <p class="page-header__eyebrow">CATEGORY ${String(number).padStart(2, '0')}</p>
        <h1 class="page-header__title">${title}</h1>
        <p class="muted category-desc">${desc}</p>
      </div>
    </header>`;
}

// Supabase에 카테고리용 테이블이 아직 없을 때 안내
// (novels가 없으면 002-categories.sql을 아직 안 돌린 것 → 노트의 category 컬럼도 없음)
export function missingNotice(tables) {
  if (!tables.some((t) => missingTables.has(t))) return '';
  return `
    <p class="notice">
      이 기능을 쓰려면 Supabase SQL Editor에서 <code>supabase/002-categories.sql</code>을 한 번 실행해 주세요.
    </p>`;
}

// 카테고리별 노트 목록 (글 기능을 그대로 사용, category로 구분)
export function noteSection(category, { title = '노트', emptyText = '아직 노트가 없어요.' } = {}) {
  const posts = postsInCategory(category).sort(byNewest('created_at'));
  return `
    <section class="panel">
      <div class="panel__header">
        <h2>${title} ${posts.length}</h2>
        <a class="btn btn--primary btn--sm" href="#/posts/new?category=${category}">+ 새 노트</a>
      </div>
      ${posts.length ? `<div class="post-grid">${posts.map(postCard).join('')}</div>` : emptyState(emptyText)}
    </section>`;
}
