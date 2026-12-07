// 앱 진입점: 사이드바 도구 연결 → 데이터 불러오기 → 라우터 시작
import { refresh } from './store.js';
import { startRouter } from './router.js';
import { downloadBackup, restoreBackup } from './storage/backup.js';
import { confirmDialog } from './components/modal.js';
import { showToast } from './components/toast.js';

const THEME_KEY = 'bammy17:theme';

function initTheme() {
  const button = document.getElementById('theme-toggle');
  const label = button.querySelector('.sidebar__tool-label');
  const root = document.documentElement;

  const sync = () => {
    label.textContent = root.dataset.theme === 'dark' ? '라이트 모드' : '다크 모드';
  };

  button.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, root.dataset.theme);
    sync();
  });

  sync();
}

function initBackup() {
  document.getElementById('export-btn').addEventListener('click', async () => {
    await downloadBackup();
    showToast('백업 파일을 내려받았어요');
  });

  const input = document.getElementById('import-input');
  document.getElementById('import-btn').addEventListener('click', () => input.click());

  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = ''; // 같은 파일을 다시 골라도 change가 일어나도록
    if (!file) return;

    const ok = await confirmDialog('지금 데이터를 백업 파일 내용으로 바꿀까요? 현재 데이터는 사라져요.', {
      okText: '가져오기',
    });
    if (!ok) return;

    try {
      await restoreBackup(file);
      await refresh();
      showToast('백업을 불러왔어요');
    } catch (err) {
      console.error(err);
      showToast('백업 파일을 읽지 못했어요');
    }
  });
}

initTheme();
initBackup();
await refresh();
startRouter(document.getElementById('app'));
