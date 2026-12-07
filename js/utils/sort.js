// 정렬 함수 모음 (Array.prototype.sort에 넘겨 사용)

// 마감일 빠른 순 → 마감일 없는 항목은 뒤로 → 같으면 만든 순
export function byDueDate(a, b) {
  if (a.due_date && b.due_date) {
    return a.due_date.localeCompare(b.due_date) || a.created_at.localeCompare(b.created_at);
  }
  if (a.due_date) return -1;
  if (b.due_date) return 1;
  return a.created_at.localeCompare(b.created_at);
}

// 지정한 시각 필드 기준 최신순
export const byNewest = (field = 'created_at') => (a, b) =>
  (b[field] ?? '').localeCompare(a[field] ?? '');
