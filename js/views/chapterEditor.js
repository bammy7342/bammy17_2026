import { findNovel, findChapter, chaptersOf } from '../store.js';
import { saveChapter, countChars } from '../models/novel.js';
import { notFound } from '../components/emptyState.js';
import { escapeHtml } from '../utils/dom.js';

// 쓰는 도중에 데이터가 바뀌어도 화면을 다시 그리지 않는다 (입력 내용 보호)
export const skipRerender = true;

/**
 * 회차 쓰기 / 수정 — #/novel/:id/write, #/novel/:id/chapters/:cid/edit
 */
export function render(el, { id, cid }) {
  const novel = findNovel(id);
  const chapter = cid ? findChapter(cid) : null;
  if (!novel || (cid && !chapter)) {
    el.innerHTML = notFound('작품이나 회차를 찾을 수 없어요.');
    return;
  }

  const number = chapter ? chaptersOf(id).findIndex((c) => c.id === cid) + 1 : chaptersOf(id).length + 1;
  const back = chapter ? `#/novel/${id}/chapters/${cid}` : `#/novel/${id}`;

  el.innerHTML = `
    <form class="editor novel-editor" id="chapter-form">
      <div class="editor__top">
        <a class="back-link" href="${back}">← 취소</a>
        <div class="editor__buttons">
          <button class="btn btn--ghost" name="intent" value="draft">임시저장</button>
          <button class="btn btn--primary" name="intent" value="published">${chapter?.status === 'published' ? '업데이트' : '발행하기'}</button>
        </div>
      </div>

      <p class="novel-editor__work">${escapeHtml(novel.title)} · ${number}화</p>
      <input name="title" class="input editor__title" placeholder="이번 화 제목" value="${escapeHtml(chapter?.title ?? '')}" autocomplete="off">
      <textarea name="content" class="input textarea novel-editor__content" placeholder="이야기를 시작해 보세요…">${escapeHtml(chapter?.content ?? '')}</textarea>
      <p class="novel-editor__count" aria-live="polite"></p>
    </form>`;

  const form = el.querySelector('#chapter-form');
  const content = form.elements.content;
  const counter = form.querySelector('.novel-editor__count');

  const updateCount = () => {
    const { withSpaces, withoutSpaces } = countChars(content.value);
    counter.textContent = `공백 포함 ${withSpaces.toLocaleString()}자 · 공백 제외 ${withoutSpaces.toLocaleString()}자`;
  };
  content.addEventListener('input', updateCount);
  updateCount();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const saved = await saveChapter({
      id: chapter?.id,
      novel_id: id,
      title: form.elements.title.value,
      content: content.value,
      status: e.submitter?.value ?? 'draft',
    });
    location.hash = `#/novel/${id}/chapters/${saved.id}`;
  });
}
