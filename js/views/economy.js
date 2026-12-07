import { state } from '../store.js';
import { addWatch, removeWatch, updateWatchMemo, MARKETS } from '../models/watch.js';
import { categoryHeader, missingNotice, noteSection } from '../components/categoryParts.js';
import { emptyState } from '../components/emptyState.js';
import { confirmDialog } from '../components/modal.js';
import { escapeHtml } from '../utils/dom.js';
import { byNewest } from '../utils/sort.js';

/**
 * 카테고리 03 — 경제: 투자 노트 + 관심종목 메모 (개인 기록 공간)
 */

function watchSection() {
  const items = [...state.watchlist].sort(byNewest('created_at'));
  return `
    <section class="panel">
      <div class="panel__header"><h2>관심종목 ${items.length}</h2></div>

      <form class="watch-form" id="watch-form">
        <select name="market" class="input watch-form__market" aria-label="시장">
          <option value="KR">한국</option>
          <option value="US">미국</option>
        </select>
        <input name="name" class="input" placeholder="종목 이름 (예: 삼성전자, 애플)" required autocomplete="off">
        <input name="memo" class="input" placeholder="메모 (관심 이유, 목표가…)" autocomplete="off">
        <button class="btn btn--primary">추가</button>
      </form>

      ${items.length
        ? `<ul class="watch-list">
            ${items.map((item) => `
              <li class="watch-item" data-id="${item.id}">
                <span class="badge ${item.market === 'US' ? 'badge--link' : ''}">${MARKETS[item.market] ?? item.market}</span>
                <strong class="watch-item__name">${escapeHtml(item.name)}</strong>
                <input class="watch-item__memo" data-memo value="${escapeHtml(item.memo)}" placeholder="메모 추가…" aria-label="${escapeHtml(item.name)} 메모">
                <button type="button" class="icon-btn" data-delete aria-label="삭제">✕</button>
              </li>`).join('')}
          </ul>`
        : emptyState('관심 있는 종목을 적어 두세요.')}
    </section>`;
}

export function render(el) {
  el.innerHTML = `
    ${categoryHeader(3, '경제', '경제와 투자에 대한 내 생각, 관심 종목을 기록해요')}
    ${missingNotice(['novels', 'watchlist'])}
    ${noteSection('economy', { title: '투자 노트', emptyText: '매매 이유, 시장에 대한 생각을 노트로 남겨 보세요.' })}
    ${watchSection()}`;

  const form = el.querySelector('#watch-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements;
    await addWatch({ market: f.market.value, name: f.name.value, memo: f.memo.value });
  });

  // 메모는 입력칸에서 벗어나면 저장, 삭제는 확인 후
  el.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-memo]')) return;
    await updateWatchMemo(e.target.closest('[data-id]').dataset.id, e.target.value);
  });
  el.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-delete]');
    if (!button) return;
    if (await confirmDialog('이 관심종목을 삭제할까요?')) await removeWatch(button.closest('[data-id]').dataset.id);
  });
}
