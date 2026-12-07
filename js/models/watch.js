import { storage } from '../storage/index.js';
import { refresh } from '../store.js';

export const MARKETS = { KR: '한국', US: '미국' };

export async function addWatch({ market, name, memo = '' }) {
  await storage.insert('watchlist', {
    market: market === 'US' ? 'US' : 'KR',
    name: name.trim(),
    memo: memo.trim(),
  });
  await refresh();
}

export async function updateWatchMemo(id, memo) {
  await storage.update('watchlist', id, { memo: memo.trim() });
  await refresh();
}

export async function removeWatch(id) {
  await storage.remove('watchlist', id);
  await refresh();
}
