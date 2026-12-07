// 앱 진입점: 사이드바 도구 연결 → (Supabase면 로그인 확인) → 데이터 불러오기 → 라우터 시작
import { refresh, clear } from './store.js';
import { startRouter } from './router.js';
import { isRemote } from './storage/index.js';
import { initAuth, currentUser, signOut, authRequired } from './auth.js';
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
    if (isRemote && !currentUser()) return showToast('먼저 로그인해 주세요');
    await downloadBackup();
    showToast('백업 파일을 내려받았어요');
  });

  const input = document.getElementById('import-input');
  document.getElementById('import-btn').addEventListener('click', () => {
    if (isRemote && !currentUser()) return showToast('먼저 로그인해 주세요');
    input.click();
  });

  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = ''; // 같은 파일을 다시 골라도 change가 일어나도록
    if (!file) return;

    const target = isRemote ? 'Supabase에 있는' : '지금';
    const ok = await confirmDialog(`${target} 데이터를 백업 파일 내용으로 바꿀까요? 현재 데이터는 사라져요.`, {
      okText: '가져오기',
    });
    if (!ok) return;

    try {
      await restoreBackup(file);
      await refresh();
      showToast('백업을 불러왔어요');
    } catch (err) {
      console.error(err);
      showToast(`백업을 불러오지 못했어요: ${err.message}`);
    }
  });
}

// 사이드바 아래: 저장 위치와 로그인한 계정 표시
function updateAccount() {
  const status = document.getElementById('account-status');
  const logout = document.getElementById('logout-btn');
  const user = currentUser();

  if (!isRemote) status.textContent = '이 브라우저에만 저장 중';
  else status.textContent = user ? user.email : 'Supabase · 로그인 필요';
  status.title = status.textContent;
  logout.hidden = !user;
}

function initAccount() {
  document.getElementById('logout-btn').addEventListener('click', async () => {
    if (await confirmDialog('로그아웃할까요?', { okText: '로그아웃', danger: false })) await signOut();
  });
  updateAccount();
}

async function loadData() {
  // 로그인 전에는 불러올 데이터가 없다 (RLS로 막혀 있음) → 비운 채로 홈을 보여준다
  if (authRequired()) {
    clear();
    return;
  }
  try {
    await refresh();
  } catch (err) {
    console.error(err);
    showToast(`데이터를 불러오지 못했어요: ${err.message}`);
  }
}

// 처리하지 못한 오류(저장 실패 등)를 화면에도 알린다
window.addEventListener('unhandledrejection', (e) => {
  console.error(e.reason);
  showToast(`문제가 생겼어요: ${e.reason?.message ?? e.reason}`);
});

initTheme();
initBackup();

// 로그인/로그아웃하면 계정 표시를 바꾸고 데이터를 다시 불러온다 → 라우터가 화면을 다시 그림
await initAuth(async () => {
  updateAccount();
  await loadData();
});
initAccount();

await loadData();
startRouter(document.getElementById('app'));
