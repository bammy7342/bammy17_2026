import { findTagByName, tasksWithTag, postsWithTag } from '../store.js';
import { taskItem, bindTaskActions } from '../components/taskItem.js';
import { postCard } from '../components/postCard.js';
import { emptyState, notFound } from '../components/emptyState.js';
import { escapeHtml } from '../utils/dom.js';
import { byDueDate, byNewest } from '../utils/sort.js';

// 하나의 태그로 묶인 할 일과 글을 함께 보여준다
export function render(el, { name }) {
  const tag = findTagByName(name);
  if (!tag) {
    el.innerHTML = notFound(`#${name} 태그를 찾을 수 없어요.`);
    return;
  }

  const tasks = tasksWithTag(tag.id).sort(byDueDate);
  const posts = postsWithTag(tag.id).sort(byNewest('created_at'));

  el.innerHTML = `
    <header class="page-header">
      <div>
        <p class="page-header__eyebrow">태그</p>
        <h1 class="page-header__title" style="color:${escapeHtml(tag.color)}">#${escapeHtml(tag.name)}</h1>
      </div>
    </header>

    <section class="panel">
      <div class="panel__header"><h2>할 일 ${tasks.length}</h2></div>
      ${tasks.length ? `<ul class="task-list">${tasks.map(taskItem).join('')}</ul>` : emptyState('이 태그가 붙은 할 일이 없어요.')}
    </section>

    <section class="panel">
      <div class="panel__header"><h2>글 ${posts.length}</h2></div>
      ${posts.length ? `<div class="post-grid">${posts.map(postCard).join('')}</div>` : emptyState('이 태그가 붙은 글이 없어요.')}
    </section>`;

  bindTaskActions(el);
}
