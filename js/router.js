import { subscribe } from './store.js';
import { authRequired } from './auth.js';
import { notFound } from './components/emptyState.js';
import * as login from './views/login.js';
import * as home from './views/home.js';
import * as dashboard from './views/dashboard.js';
import * as taskList from './views/taskList.js';
import * as taskDetail from './views/taskDetail.js';
import * as postList from './views/postList.js';
import * as postView from './views/postView.js';
import * as postEditor from './views/postEditor.js';
import * as tagView from './views/tagView.js';
import * as novelList from './views/novelList.js';
import * as novelDetail from './views/novelDetail.js';
import * as chapterEditor from './views/chapterEditor.js';
import * as chapterView from './views/chapterView.js';
import * as economy from './views/economy.js';
import * as business from './views/business.js';

/**
 * 해시 라우터: #/posts/abc?x=1 → postView.render(el, { id: 'abc' }, { x: '1' })
 * 위에서부터 처음 맞는 경로를 쓰므로 '/posts/new'가 '/posts/:id'보다 먼저 와야 한다.
 *
 * view.render()가 함수를 돌려주면, 화면을 떠날 때 그 함수를 호출해 정리한다
 * (window 이벤트 해제, 애니메이션 중지 등).
 *
 * Supabase 모드에서 로그인 전이면 로그인 화면을 대신 보여준다.
 * 단 view가 `export const isPublic = true`면 로그인 없이도 보여준다 (홈, 로그인).
 */
const routes = [
  ['/', home],
  ['/login', login],
  ['/dashboard', dashboard],
  ['/tasks', taskList],
  ['/tasks/:id', taskDetail],
  ['/posts', postList],
  ['/posts/new', postEditor],
  ['/posts/:id', postView],
  ['/posts/:id/edit', postEditor],
  ['/tags/:name', tagView],
  // 카테고리 02 창작
  ['/novel', novelList],
  ['/novel/:id', novelDetail],
  ['/novel/:id/write', chapterEditor],
  ['/novel/:id/chapters/:cid', chapterView],
  ['/novel/:id/chapters/:cid/edit', chapterEditor],
  // 카테고리 03 경제 / 04 장사
  ['/economy', economy],
  ['/business', business],
].map(([path, view]) => ({ ...compile(path), view }));

function compile(path) {
  const keys = [];
  const pattern = path.replace(/:(\w+)/g, (_, key) => {
    keys.push(key);
    return '([^/]+)';
  });
  return { re: new RegExp(`^${pattern}$`), keys };
}

function parseLocation() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return {
    path: path.replace(/\/+$/, '') || '/',
    query: Object.fromEntries(new URLSearchParams(qs)),
  };
}

function match(path) {
  for (const route of routes) {
    const m = path.match(route.re);
    if (!m) continue;
    try {
      const params = Object.fromEntries(route.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      return { view: route.view, params };
    } catch {
      return null; // 잘못된 URL 인코딩
    }
  }
  return null;
}

let app = null;
let current = null;
let showingLogin = false;
let cleanup = null;

// 지금 화면이 로그인을 요구하는데 로그인하지 않은 상태인가
const needsLogin = () => authRequired() && !current?.view.isPublic;

function render() {
  const { path, query } = parseLocation();

  // 이전 화면 정리
  cleanup?.();
  cleanup = null;

  current = match(path);

  // 매번 새 div를 만들어 교체한다 → 이전 화면에 붙인 이벤트 리스너도 함께 사라진다
  const el = document.createElement('div');
  el.className = 'view';
  app.replaceChildren(el);

  // 로그인이 필요한 화면이면 로그인 화면을 보여준다.
  // 주소는 그대로 두므로, 로그인하면 원래 열려던 화면이 바로 나온다.
  showingLogin = needsLogin();
  if (showingLogin) {
    login.render(el);
    updateNav(null);
    return;
  }

  if (current) {
    const result = current.view.render(el, current.params, query);
    if (typeof result === 'function') cleanup = result;
  } else {
    el.innerHTML = notFound('페이지를 찾을 수 없어요.');
  }

  updateNav(path);
}

function updateNav(path) {
  document.querySelectorAll('[data-nav]').forEach((link) => {
    const nav = link.dataset.nav;
    const active = nav === '/' ? path === '/' : path === nav || path.startsWith(`${nav}/`);
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

export function startRouter(container) {
  app = container;

  // 다른 화면으로 이동: 맨 위로 스크롤
  window.addEventListener('hashchange', () => {
    render();
    window.scrollTo(0, 0);
  });

  // 데이터 변경: 같은 화면을 다시 그리되 스크롤 위치는 유지
  // (글 쓰기 화면은 건너뛴다. 단 로그인/로그아웃으로 화면이 바뀌어야 할 때는 예외)
  subscribe(() => {
    const authChanged = showingLogin !== needsLogin();
    if (current?.view.skipRerender && !authChanged) return;
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
  });

  render();
}
