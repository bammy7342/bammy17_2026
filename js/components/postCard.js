import { tagsOfPost } from '../store.js';
import { tagChips } from './tagChip.js';
import { escapeHtml } from '../utils/dom.js';
import { formatDate } from '../utils/date.js';

// 마크다운 기호를 걷어내고 앞부분만 잘라 미리보기 문장으로
function excerpt(markdown = '', length = 120) {
  const text = markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > length ? `${text.slice(0, length)}…` : text;
}

export function postCard(post) {
  const summary = excerpt(post.content);
  const draft = post.status === 'draft' ? '<span class="badge">임시저장</span>' : '';

  return `
    <article class="post-card">
      <div class="post-card__meta">${draft}<time datetime="${post.created_at}">${formatDate(post.created_at)}</time></div>
      <h3 class="post-card__title"><a href="#/posts/${post.id}">${escapeHtml(post.title)}</a></h3>
      ${summary ? `<p class="post-card__excerpt">${escapeHtml(summary)}</p>` : ''}
      ${tagChips(tagsOfPost(post.id))}
    </article>`;
}
