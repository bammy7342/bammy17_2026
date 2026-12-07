import { state, findPost, findTask, tagsOfPost, tagsOfTask, tasksOfPost, categoryOf, CATEGORY_INFO } from '../store.js';
import { savePost } from '../models/post.js';
import { notFound } from '../components/emptyState.js';
import { escapeHtml } from '../utils/dom.js';
import { byNewest } from '../utils/sort.js';
import { renderMarkdown } from '../utils/markdown.js';

// 글을 쓰는 도중에 데이터가 바뀌어도 화면을 다시 그리지 않는다 (입력 내용 보호)
export const skipRerender = true;

const RETRO_TEMPLATE = '## 무엇을 했나\n\n\n## 배운 점\n\n\n## 다음에는\n\n';

export function render(el, { id }, query) {
  const editing = id ? findPost(id) : null;
  if (id && !editing) {
    el.innerHTML = notFound('글을 찾을 수 없어요.');
    return;
  }

  // 할 일 화면에서 "회고 쓰기"로 들어온 경우 (#/posts/new?task=...)
  const fromTask = !editing && query.task ? findTask(query.task) : null;

  // 카테고리: 수정이면 원래 글의 것, 새 글이면 주소의 ?category= (경제·장사 노트), 없으면 블로그
  const category = editing ? categoryOf(editing) : categoryOf({ category: query.category });
  const isBlog = category === 'blog';

  const title = editing?.title ?? (fromTask ? `${fromTask.title} 회고` : '');
  const content = editing?.content ?? (fromTask ? RETRO_TEMPLATE : '');
  const tagNames = (editing ? tagsOfPost(id) : fromTask ? tagsOfTask(fromTask.id) : []).map((t) => t.name);
  const linkedIds = new Set((editing ? tasksOfPost(id) : fromTask ? [fromTask] : []).map((t) => t.id));

  // 이미 연결된 할 일을 위로, 나머지는 최근 순
  const taskOptions = [...state.tasks].sort(
    (a, b) => linkedIds.has(b.id) - linkedIds.has(a.id) || byNewest('updated_at')(a, b),
  );

  el.innerHTML = `
    <form class="editor" id="editor">
      <div class="editor__top">
        <a class="back-link" href="${editing ? `#/posts/${id}` : CATEGORY_INFO[category].home}">← 취소</a>
        <div class="editor__buttons">
          <button class="btn btn--ghost" name="intent" value="draft">임시저장</button>
          <button class="btn btn--primary" name="intent" value="published">
            ${editing?.status === 'published' ? '업데이트' : '발행하기'}
          </button>
        </div>
      </div>

      <input name="title" class="input editor__title" placeholder="제목" value="${escapeHtml(title)}" autocomplete="off">
      <input name="tags" class="input" placeholder="태그 (예: 회고, 공부)" value="${escapeHtml(tagNames.join(', '))}">

      <details class="editor__tasks" ${linkedIds.size ? 'open' : ''} ${isBlog ? '' : 'hidden'}>
        <summary>연결할 할 일 <span class="muted" data-linked-count>(${linkedIds.size}개 선택)</span></summary>
        <div class="editor__task-list">
          ${taskOptions.length
            ? taskOptions.map((t) => `
                <label class="check-row">
                  <input type="checkbox" name="taskIds" value="${t.id}" ${linkedIds.has(t.id) ? 'checked' : ''}>
                  <span class="${t.status === 'done' ? 'is-done' : ''}">${escapeHtml(t.title)}</span>
                </label>`).join('')
            : '<p class="muted">아직 할 일이 없어요.</p>'}
        </div>
      </details>

      <div class="tabs" role="tablist">
        <button type="button" class="tabs__item is-active" data-tab="write">작성</button>
        <button type="button" class="tabs__item" data-tab="preview">미리보기</button>
      </div>

      <textarea name="content" class="input textarea editor__content" rows="18"
                placeholder="마크다운으로 작성하세요">${escapeHtml(content)}</textarea>
      <div class="prose editor__preview" hidden></div>
    </form>`;

  const form = el.querySelector('#editor');
  const textarea = form.elements.content;
  const preview = form.querySelector('.editor__preview');

  // 작성 / 미리보기 전환
  form.querySelectorAll('[data-tab]').forEach((tab) => {
    tab.addEventListener('click', async () => {
      const isPreview = tab.dataset.tab === 'preview';
      form.querySelectorAll('[data-tab]').forEach((t) => t.classList.toggle('is-active', t === tab));
      textarea.hidden = isPreview;
      preview.hidden = !isPreview;
      if (isPreview) preview.innerHTML = (await renderMarkdown(textarea.value)) || '<p class="muted">내용이 없어요.</p>';
    });
  });

  // 선택한 할 일 개수 표시
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'taskIds') return;
    const n = form.querySelectorAll('input[name="taskIds"]:checked').length;
    form.querySelector('[data-linked-count]').textContent = `(${n}개 선택)`;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const post = await savePost({
      id: editing?.id,
      title: form.elements.title.value,
      content: textarea.value,
      tags: form.elements.tags.value,
      status: e.submitter?.value ?? 'draft',
      taskIds: [...form.querySelectorAll('input[name="taskIds"]:checked')].map((i) => i.value),
      category,
    });
    location.hash = `#/posts/${post.id}`;
  });
}
