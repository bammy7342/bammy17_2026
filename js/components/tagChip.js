import { escapeHtml } from '../utils/dom.js';

export function tagChip(tag, extra = '') {
  return `<a class="tag-chip" href="#/tags/${encodeURIComponent(tag.name)}" style="--tag-color:${escapeHtml(tag.color)}">#${escapeHtml(tag.name)}${extra}</a>`;
}

export function tagChips(tags) {
  return tags.length ? `<span class="tag-list">${tags.map((t) => tagChip(t)).join('')}</span>` : '';
}
