// 날짜 관련 도우미
// - 시각(created_at 등)은 ISO 문자열 → Postgres timestamptz와 호환
// - 마감일(due_date)은 'YYYY-MM-DD' 문자열 → Postgres date와 호환

export const nowIso = () => new Date().toISOString();

export function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const todayStr = () => toDateStr(new Date());

// 'YYYY-MM-DD'는 로컬 날짜로 해석한다. (new Date('2026-12-07')은 UTC로 해석돼 하루 밀릴 수 있음)
function parse(value) {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value) {
  const date = parse(value);
  return date ? date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
}

export function formatShort(value) {
  const date = parse(value);
  if (!date) return '';
  const today = todayStr();
  const str = toDateStr(date);
  if (str === today) return '오늘';
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (str === toDateStr(tomorrow)) return '내일';
  return date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
}

export const longToday = () =>
  new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });

export const isOverdue = (dateStr) => Boolean(dateStr) && dateStr < todayStr();

export function isWithinDays(value, days) {
  const date = parse(value);
  if (!date) return false;
  const diff = (Date.now() - date.getTime()) / 86_400_000;
  return diff >= 0 && diff < days;
}
