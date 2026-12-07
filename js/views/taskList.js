import { state } from '../store.js';
import { taskItem, bindTaskActions } from '../components/taskItem.js';
import { quickAddForm, bindQuickAdd } from '../components/quickAdd.js';
import { emptyState } from '../components/emptyState.js';
import { byDueDate, byNewest } from '../utils/sort.js';

const FILTERS = [
  ['all', '전체'],
  ['todo', '할 일'],
  ['doing', '진행 중'],
  ['done', '완료'],
];

export function render(el, params, query) {
  const filter = FILTERS.some(([key]) => key === query.status) ? query.status : 'all';
  const count = (key) => (key === 'all' ? state.tasks.length : state.tasks.filter((t) => t.status === key).length);

  const open = state.tasks.filter((t) => t.status !== 'done').sort(byDueDate);
  const done = state.tasks.filter((t) => t.status === 'done').sort(byNewest('completed_at'));
  const tasks =
    filter === 'all' ? [...open, ...done]
    : filter === 'done' ? done
    : open.filter((t) => t.status === filter);

  el.innerHTML = `
    <header class="page-header">
      <h1 class="page-header__title">할 일</h1>
    </header>

    ${quickAddForm()}

    <section class="panel">
      <nav class="tabs" aria-label="상태 필터">
        ${FILTERS.map(([key, label]) => `
          <a class="tabs__item ${key === filter ? 'is-active' : ''}" href="#/tasks${key === 'all' ? '' : `?status=${key}`}">
            ${label}<span class="tabs__count">${count(key)}</span>
          </a>`).join('')}
      </nav>
      ${tasks.length
        ? `<ul class="task-list">${tasks.map(taskItem).join('')}</ul>`
        : emptyState('여기에 표시할 할 일이 없어요.')}
    </section>`;

  bindQuickAdd(el);
  bindTaskActions(el);
}
