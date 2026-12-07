import { state, chaptersOf } from '../store.js';
import { createNovel, countChars } from '../models/novel.js';
import { categoryHeader, missingNotice } from '../components/categoryParts.js';
import { emptyState } from '../components/emptyState.js';
import { escapeHtml } from '../utils/dom.js';
import { formatDate } from '../utils/date.js';
import { byNewest } from '../utils/sort.js';

/**
 * 카테고리 02 — 창작: 작품 목록 + 새 작품 만들기
 */

function novelCard(novel) {
  const chapters = chaptersOf(novel.id);
  const chars = chapters.reduce((sum, c) => sum + countChars(c.content).withoutSpaces, 0);
  return `
    <article class="novel-card">
      <div class="novel-card__meta">
        <span class="badge ${novel.status === 'done' ? '' : 'badge--link'}">${novel.status === 'done' ? '완결' : '연재 중'}</span>
        ${novel.genre ? `<span>${escapeHtml(novel.genre)}</span>` : ''}
      </div>
      <h3 class="novel-card__title"><a href="#/novel/${novel.id}">${escapeHtml(novel.title)}</a></h3>
      ${novel.synopsis ? `<p class="novel-card__synopsis">${escapeHtml(novel.synopsis)}</p>` : ''}
      <p class="novel-card__stats">${chapters.length}화 · ${chars.toLocaleString()}자 · ${formatDate(novel.updated_at)} 수정</p>
    </article>`;
}

export function render(el) {
  const novels = [...state.novels].sort(byNewest('updated_at'));

  el.innerHTML = `
    ${categoryHeader(2, '창작', '소설을 작품과 회차로 나눠 쓰고, 책처럼 읽어 봐요')}
    ${missingNotice(['novels', 'chapters'])}

    <form class="panel novel-new" id="novel-form">
      <h2 class="novel-new__title">새 작품</h2>
      <div class="form-row">
        <label class="field">
          <span class="field__label">제목</span>
          <input name="title" class="input" placeholder="작품 제목" required autocomplete="off">
        </label>
        <label class="field">
          <span class="field__label">장르</span>
          <input name="genre" class="input" placeholder="판타지, 로맨스, 미스터리…" autocomplete="off">
        </label>
      </div>
      <div class="form-actions"><span class="form-actions__spacer"></span><button class="btn btn--primary">작품 만들기</button></div>
    </form>

    <section>
      ${novels.length
        ? `<div class="novel-grid">${novels.map(novelCard).join('')}</div>`
        : emptyState('아직 작품이 없어요. 첫 작품을 만들어 보세요.')}
    </section>`;

  const form = el.querySelector('#novel-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const novel = await createNovel({ title: form.elements.title.value, genre: form.elements.genre.value });
    location.hash = `#/novel/${novel.id}`;
  });
}
