import { subscribe } from './store.js';
import { notFound } from './components/emptyState.js';
import * as dashboard from './views/dashboard.js';
import * as taskList from './views/taskList.js';
import * as taskDetail from './views/taskDetail.js';
import * as postList from './views/postList.js';
import * as postView from './views/postView.js';
import * as postEditor from './views/postEditor.js';
import * as tagView from './views/tagView.js';

/**
 * 해시 라우터: #/posts/abc?x=1 → postView.render(el, { id: 'abc' }, { x: '1' })
 * 위에서부터 처음 맞는 경로를 쓰므로 '/posts/new'가 '/posts/:id'보다 먼저 와야 한다.
 */
const routes = [
  ['/', dashboard],
  ['/tasks', taskList],
  ['/tasks/:id', taskDetail],
  ['/posts', postList],
  ['/posts/new', postEditor],
  ['/posts/:id', postView],
  ['/posts/:id/edit', postEditor],
  ['/tags/:name', tagView],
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

function render() {
  const { path, query } = parseLocation();
  current = match(path);

  // 매번 새 div를 만들어 교체한다 → 이전 화면에 붙인 이벤트 리스너도 함께 사라진다
  const el = document.createElement('div');
  el.className = 'view';
  app.replaceChildren(el);

  if (current) current.view.render(el, current.params, query);
  else el.innerHTML = notFound('페이지를 찾을 수 없어요.');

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
  subscribe(() => {
    if (current?.view.skipRerender) return;
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
  });

  render();
}
