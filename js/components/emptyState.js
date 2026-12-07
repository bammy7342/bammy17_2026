import { escapeHtml } from '../utils/dom.js';

// action에는 버튼 등 HTML을 넣을 수 있다 (신뢰된 문자열만)
export function emptyState(message, action = '') {
  return `<div class="empty-state"><p>${escapeHtml(message)}</p>${action}</div>`;
}

export function notFound(message = '찾을 수 없어요.') {
  return emptyState(message, '<a class="btn btn--ghost btn--sm" href="#/">대시보드로 가기</a>');
}
