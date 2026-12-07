import { tagsOfTask, postsOfTask } from '../store.js';
import { toggleDone, removeTask } from '../models/task.js';
import { tagChips } from './tagChip.js';
import { confirmDialog } from './modal.js';
import { escapeHtml } from '../utils/dom.js';
import { formatShort, isOverdue } from '../utils/date.js';

export function taskItem(task) {
  const done = task.status === 'done';
  const posts = postsOfTask(task.id);

  const due = task.due_date
    ? `<span class="task-item__due ${!done && isOverdue(task.due_date) ? 'is-overdue' : ''}">${formatShort(task.due_date)}</span>`
    : '';
  const doing = task.status === 'doing' ? '<span class="badge badge--doing">진행 중</span>' : '';
  const linked = posts.length ? `<span class="badge badge--link">글 ${posts.length}</span>` : '';

  // 완료했는데 아직 글이 없으면 회고 쓰기를 권한다
  const retro =
    done && !posts.length
      ? `<a class="btn btn--ghost btn--sm" href="#/posts/new?task=${task.id}">회고 쓰기</a>`
      : '';

  return `
    <li class="task-item ${done ? 'task-item--done' : ''}" data-id="${task.id}">
      <input type="checkbox" class="task-item__check" data-action="toggle" ${done ? 'checked' : ''}
             aria-label="${escapeHtml(task.title)} 완료 표시">
      <div class="task-item__body">
        <a class="task-item__title" href="#/tasks/${task.id}">${escapeHtml(task.title)}</a>
        <div class="task-item__meta">${doing}${due}${linked}${tagChips(tagsOfTask(task.id))}</div>
      </div>
      ${retro}
      <button type="button" class="icon-btn" data-action="delete" aria-label="삭제">✕</button>
    </li>`;
}

// 목록 안의 체크박스·삭제 버튼을 한 번에 처리 (이벤트 위임)
export function bindTaskActions(root) {
  root.addEventListener('click', async (e) => {
    const target = e.target.closest('[data-action]');
    const id = target?.closest('[data-id]')?.dataset.id;
    if (!id) return;

    if (target.dataset.action === 'toggle') {
      await toggleDone(id);
    } else if (target.dataset.action === 'delete') {
      if (await confirmDialog('이 할 일을 삭제할까요?')) await removeTask(id);
    }
  });
}
