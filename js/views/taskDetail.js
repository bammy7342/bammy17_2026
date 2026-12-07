import { findTask, tagsOfTask, postsOfTask } from '../store.js';
import { saveTask, removeTask, STATUS_LABELS } from '../models/task.js';
import { postCard } from '../components/postCard.js';
import { emptyState, notFound } from '../components/emptyState.js';
import { confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { escapeHtml } from '../utils/dom.js';
import { formatDate } from '../utils/date.js';

export function render(el, { id }) {
  const task = findTask(id);
  if (!task) {
    el.innerHTML = notFound('할 일을 찾을 수 없어요.');
    return;
  }

  const tags = tagsOfTask(id);
  const posts = postsOfTask(id);

  el.innerHTML = `
    <a class="back-link" href="#/tasks">← 할 일 목록</a>

    <form class="panel task-detail" id="task-form">
      <input name="title" class="input input--title" value="${escapeHtml(task.title)}" aria-label="제목" required>

      <div class="form-row">
        <label class="field">
          <span class="field__label">상태</span>
          <select name="status" class="input">
            ${Object.entries(STATUS_LABELS)
              .map(([value, label]) => `<option value="${value}" ${task.status === value ? 'selected' : ''}>${label}</option>`)
              .join('')}
          </select>
        </label>
        <label class="field">
          <span class="field__label">마감일</span>
          <input name="due_date" type="date" class="input" value="${task.due_date ?? ''}">
        </label>
        <label class="field">
          <span class="field__label">태그</span>
          <input name="tags" class="input" value="${escapeHtml(tags.map((t) => t.name).join(', '))}" placeholder="예: 공부, 운동">
        </label>
      </div>

      <label class="field">
        <span class="field__label">메모</span>
        <textarea name="memo" class="input textarea" rows="6" placeholder="자세한 내용을 적어 두세요">${escapeHtml(task.memo)}</textarea>
      </label>

      <div class="form-actions">
        <button type="button" class="btn btn--danger-ghost" data-delete>삭제</button>
        <span class="form-actions__spacer"></span>
        <button class="btn btn--primary">저장</button>
      </div>

      <p class="task-detail__meta">
        만든 날 ${formatDate(task.created_at)}${task.completed_at ? ` · 완료한 날 ${formatDate(task.completed_at)}` : ''}
      </p>
    </form>

    <section class="panel">
      <div class="panel__header">
        <h2>연결된 글</h2>
        <a class="btn btn--ghost btn--sm" href="#/posts/new?task=${task.id}">이 할 일로 글 쓰기</a>
      </div>
      ${posts.length
        ? `<div class="post-grid">${posts.map(postCard).join('')}</div>`
        : emptyState('아직 연결된 글이 없어요.')}
    </section>`;

  const form = el.querySelector('#task-form');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements;
    await saveTask(id, {
      title: f.title.value,
      memo: f.memo.value,
      status: f.status.value,
      due_date: f.due_date.value,
      tags: f.tags.value,
    });
    showToast('저장했어요');
  });

  form.querySelector('[data-delete]').addEventListener('click', async () => {
    if (!(await confirmDialog('이 할 일을 삭제할까요? 연결된 글은 남아 있어요.'))) return;
    location.hash = '#/tasks';
    await removeTask(id);
  });
}
