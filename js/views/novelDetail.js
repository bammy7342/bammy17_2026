import { findNovel, chaptersOf } from '../store.js';
import { saveNovel, removeNovel, removeChapter, moveChapter, countChars } from '../models/novel.js';
import { notFound, emptyState } from '../components/emptyState.js';
import { confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { escapeHtml } from '../utils/dom.js';
import { formatDate } from '../utils/date.js';

/**
 * 작품 상세: 작품 정보 수정 + 회차 목록(순서 바꾸기·삭제) + 새 화 쓰기
 */
export function render(el, { id }) {
  const novel = findNovel(id);
  if (!novel) {
    el.innerHTML = notFound('작품을 찾을 수 없어요.');
    return;
  }

  const chapters = chaptersOf(id);
  const total = chapters.reduce((sum, c) => sum + countChars(c.content).withoutSpaces, 0);

  el.innerHTML = `
    <a class="back-link" href="#/novel">← 작품 목록</a>

    <form class="panel task-detail" id="novel-form">
      <input name="title" class="input input--title novel-title-input" value="${escapeHtml(novel.title)}" aria-label="작품 제목" required>
      <div class="form-row">
        <label class="field">
          <span class="field__label">장르</span>
          <input name="genre" class="input" value="${escapeHtml(novel.genre)}" autocomplete="off">
        </label>
        <label class="field">
          <span class="field__label">상태</span>
          <select name="status" class="input">
            <option value="writing" ${novel.status !== 'done' ? 'selected' : ''}>연재 중</option>
            <option value="done" ${novel.status === 'done' ? 'selected' : ''}>완결</option>
          </select>
        </label>
      </div>
      <label class="field">
        <span class="field__label">줄거리 · 설정 메모</span>
        <textarea name="synopsis" class="input textarea" rows="4" placeholder="등장인물, 세계관, 전체 줄거리…">${escapeHtml(novel.synopsis)}</textarea>
      </label>
      <div class="form-actions">
        <button type="button" class="btn btn--danger-ghost" data-delete-novel>작품 삭제</button>
        <span class="form-actions__spacer"></span>
        <button class="btn btn--primary">저장</button>
      </div>
    </form>

    <section class="panel">
      <div class="panel__header">
        <h2>회차 ${chapters.length} <span class="muted category-small">· 총 ${total.toLocaleString()}자 (공백 제외)</span></h2>
        <a class="btn btn--primary btn--sm" href="#/novel/${id}/write">+ 새 화 쓰기</a>
      </div>
      ${chapters.length
        ? `<ol class="chapter-list">
            ${chapters.map((c, i) => `
              <li class="chapter-item" data-id="${c.id}">
                <span class="chapter-item__no">${i + 1}화</span>
                <a class="chapter-item__title" href="#/novel/${id}/chapters/${c.id}">${escapeHtml(c.title)}</a>
                ${c.status === 'draft' ? '<span class="badge">임시저장</span>' : ''}
                <span class="chapter-item__meta">${countChars(c.content).withoutSpaces.toLocaleString()}자 · ${formatDate(c.updated_at)}</span>
                <span class="chapter-item__actions">
                  <button type="button" class="icon-btn" data-move="-1" aria-label="위로" ${i === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="icon-btn" data-move="1" aria-label="아래로" ${i === chapters.length - 1 ? 'disabled' : ''}>↓</button>
                  <a class="btn btn--ghost btn--sm" href="#/novel/${id}/chapters/${c.id}/edit">수정</a>
                  <button type="button" class="icon-btn" data-delete-chapter aria-label="삭제">✕</button>
                </span>
              </li>`).join('')}
          </ol>`
        : emptyState('첫 화를 써 보세요.')}
    </section>`;

  const form = el.querySelector('#novel-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements;
    await saveNovel(id, { title: f.title.value, genre: f.genre.value, synopsis: f.synopsis.value, status: f.status.value });
    showToast('저장했어요');
  });

  form.querySelector('[data-delete-novel]').addEventListener('click', async () => {
    if (!(await confirmDialog(`"${novel.title}" 작품과 모든 회차를 삭제할까요?`))) return;
    location.hash = '#/novel';
    await removeNovel(id);
  });

  el.querySelector('.chapter-list')?.addEventListener('click', async (e) => {
    const item = e.target.closest('[data-id]');
    if (!item) return;
    const move = e.target.closest('[data-move]');
    if (move) await moveChapter(id, item.dataset.id, Number(move.dataset.move));
    if (e.target.closest('[data-delete-chapter]') && (await confirmDialog('이 회차를 삭제할까요?'))) {
      await removeChapter(item.dataset.id);
    }
  });
}
