// HTML 문자열에 사용자 입력을 넣을 때는 반드시 escapeHtml을 거친다. (스크립트 삽입 방지)
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
}
