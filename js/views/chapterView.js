import { findNovel, findChapter, chaptersOf } from '../store.js';
import { countChars } from '../models/novel.js';
import { notFound } from '../components/emptyState.js';
import { escapeHtml } from '../utils/dom.js';

/**
 * 회차 읽기 — 소설책처럼 세리프 글꼴, 넉넉한 줄 간격, 이전/다음 화 이동
 */
export function render(el, { id, cid }) {
  const novel = findNovel(id);
  const chapter = findChapter(cid);
  if (!novel || !chapter) {
    el.innerHTML = notFound('회차를 찾을 수 없어요.');
    return;
  }

  const list = chaptersOf(id);
  const index = list.findIndex((c) => c.id === cid);
  const prev = list[index - 1];
  const next = list[index + 1];

  // 빈 줄로 나뉜 덩어리 = 문단, 문단 안의 줄바꿈은 그대로
  const paragraphs = chapter.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');

  const navLink = (c, label, cls) =>
    c ? `<a class="reader-nav__link ${cls}" href="#/novel/${id}/chapters/${c.id}"><span>${label}</span>${escapeHtml(c.title)}</a>` : '<span></span>';

  el.innerHTML = `
    <a class="back-link" href="#/novel/${id}">← ${escapeHtml(novel.title)}</a>

    <article class="reader">
      <header class="reader__header">
        <p class="reader__work">${escapeHtml(novel.title)}</p>
        <p class="reader__no">${index + 1}화 ${chapter.status === 'draft' ? '<span class="badge">임시저장</span>' : ''}</p>
        <h1 class="reader__title">${escapeHtml(chapter.title)}</h1>
        <p class="reader__meta">${countChars(chapter.content).withoutSpaces.toLocaleString()}자 · <a href="#/novel/${id}/chapters/${cid}/edit">수정</a></p>
      </header>
      <div class="reader__body">${paragraphs || '<p class="muted">아직 내용이 없어요.</p>'}</div>
    </article>

    <nav class="reader-nav" aria-label="회차 이동">
      ${navLink(prev, '← 이전 화', 'reader-nav__link--prev')}
      ${navLink(next, '다음 화 →', 'reader-nav__link--next')}
    </nav>`;
}
