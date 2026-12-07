import { categoryHeader, missingNotice, noteSection } from '../components/categoryParts.js';

/**
 * 카테고리 04 — 장사: 자영업·요식업 노트 (개인 기록 공간)
 */
export function render(el) {
  el.innerHTML = `
    ${categoryHeader(4, '장사', '자영업·요식업 경험과 아이디어를 기록해요')}
    ${missingNotice(['novels'])}
    ${noteSection('business', { title: '장사 노트', emptyText: '메뉴 아이디어, 매출 기록, 배운 점을 노트로 남겨 보세요.' })}`;
}
