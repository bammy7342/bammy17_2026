import { findPost, tagsOfPost, tasksOfPost } from '../store.js';
import { removePost } from '../models/post.js';
import { tagChips } from '../components/tagChip.js';
import { notFound } from '../components/emptyState.js';
import { confirmDialog } from '../components/modal.js';
import { escapeHtml } from '../utils/dom.js';
import { formatDate } from '../utils/date.js';
import { renderMarkdown } from '../utils/markdown.js';

export function render(el, { id }) {
  const post = findPost(id);
  if (!post) {
    el.innerHTML = notFound('글을 찾을 수 없어요.');
    return;
  }

  const tasks = tasksOfPost(id);
  const created = formatDate(post.created_at);
  const updated = formatDate(post.updated_at);

  el.innerHTML = `
    <a class="back-link" href="#/posts">← 글 목록</a>

    <article class="post">
      <header class="post__header">
        <div class="post__meta">
          ${post.status === 'draft' ? '<span class="badge">임시저장</span>' : ''}
          <time datetime="${post.created_at}">${created}</time>
          ${updated !== created ? `<span>· ${updated} 수정</span>` : ''}
        </div>
        <h1 class="post__title">${escapeHtml(post.title)}</h1>
        ${tagChips(tagsOfPost(id))}
        <div class="post__actions">
          <a class="btn btn--ghost btn--sm" href="#/posts/${id}/edit">수정</a>
          <button type="button" class="btn btn--danger-ghost btn--sm" data-delete>삭제</button>
        </div>
      </header>

      ${tasks.length
        ? `<aside class="post__tasks">
            <h2>관련 할 일</h2>
            <ul>
              ${tasks.map((t) => `
                <li><a href="#/tasks/${t.id}" class="${t.status === 'done' ? 'is-done' : ''}">
                  ${t.status === 'done' ? '✓' : '○'} ${escapeHtml(t.title)}
                </a></li>`).join('')}
            </ul>
          </aside>`
        : ''}

      <div class="prose" id="post-body"><p class="muted">불러오는 중…</p></div>
    </article>`;

  renderMarkdown(post.content).then((html) => {
    const body = el.querySelector('#post-body');
    if (body) body.innerHTML = html || '<p class="muted">내용이 없어요.</p>';
  });

  el.querySelector('[data-delete]').addEventListener('click', async () => {
    if (!(await confirmDialog('이 글을 삭제할까요?'))) return;
    location.hash = '#/posts';
    await removePost(id);
  });
}
