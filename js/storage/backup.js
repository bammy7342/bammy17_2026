import { storage } from './index.js';
import { todayStr } from '../utils/date.js';

// 전체 데이터를 JSON 파일로 내려받는다.
// 로컬 저장은 브라우저 데이터를 지우면 사라지므로, 백업 겸 Supabase 이전용으로 쓴다.
export async function downloadBackup() {
  const data = await storage.exportAll();
  const payload = { version: 1, exported_at: new Date().toISOString(), data };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `bammy17-backup-${todayStr()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 백업 파일로 현재 데이터를 덮어쓴다.
export async function restoreBackup(file) {
  const parsed = JSON.parse(await file.text());
  await storage.importAll(parsed.data ?? parsed);
}
