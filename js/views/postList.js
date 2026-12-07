import { postsInCategory } from '../store.js';
import { postCard } from '../components/postCard.js';
import { emptyState } from '../components/emptyState.js';
import { byNewest } from '../utils/sort.js';

const FILTERS = [
  ['all', '전체'],
  ['published', '발행'],
  ['draft', '임시저장'],
];

export function render(el, params, query) {
  const filter = FILTERS.some(([key]) => key === query.status) ? query.status : 'all';
  const blogPosts = postsInCategory('blog'); // 경제·장사 노트는 각 카테고리 화면에서 본다
  const count = (key) => (key === 'all' ? blogPosts.length : blogPosts.filter((p) => p.status === key).length);
  const posts = blogPosts
    .filter((p) => filter === 'all' || p.status === filter)
    .sort(byNewest('created_at'));

  el.innerHTML = `
    <header class="page-header">
      <h1 class="page-header__title">글</h1>
      <a class="btn btn--primary" href="#/posts/new">+ 새 글 쓰기</a>
    </header>

    <nav class="tabs" aria-label="상태 필터">
      ${FILTERS.map(([key, label]) => `
        <a class="tabs__item ${key === filter ? 'is-active' : ''}" href="#/posts${key === 'all' ? '' : `?status=${key}`}">
          ${label}<span class="tabs__count">${count(key)}</span>
        </a>`).join('')}
    </nav>

    ${posts.length
      ? `<div class="post-grid">${posts.map(postCard).join('')}</div>`
      : emptyState('여기에 표시할 글이 없어요.', '<a class="btn btn--primary btn--sm" href="#/posts/new">글 쓰기</a>')}`;
}
