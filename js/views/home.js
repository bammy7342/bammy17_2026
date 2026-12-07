import { state, postsInCategory } from '../store.js';
import { authRequired } from '../auth.js';
import { createCarousel } from '../components/coverCarousel.js';
import { showToast } from '../components/toast.js';
import { escapeHtml } from '../utils/dom.js';

/**
 * 홈: 카테고리 표지들이 바퀴(원호) 위에 놓여 있고, 드래그하면 돌아가며, 표지를 누르면 그 카테고리가 열린다.
 *
 * 지금은 카테고리가 '블로그'(할 일 + 글) 하나뿐이고, 나머지는 빈 자리(준비 중) 표지다.
 * 새 카테고리를 만들면 CATEGORIES에 항목을 추가한다 → 빈 자리 하나가 그 표지로 바뀐다.
 *
 * 홈페이지 첫 화면이라 로그인 전에도 보인다(isPublic).
 * 로그인 전에는 개인 데이터 대신 안내 문구를 보여주고, 표지를 열면 로그인 화면으로 이어진다.
 */

export const isPublic = true;

const EMPTY_COVERS = 12; // 빈 자리(준비 중) 표지 수 — 카테고리 양옆에 반씩 놓인다

// 빈 자리 색: 왼쪽부터 빨강 → 보라 무지개 순서, 채도를 낮춘 파스텔톤
const emptyColor = (i, total) => `hsl(${Math.round((i / total) * 330)} 38% 72%)`;

const monthName = (date) => date.toLocaleString('en-US', { month: 'long' }).toUpperCase();

// ---------- 카테고리 ----------
// info(guest): 로그인 여부에 따라 표지 오른쪽 아래 작은 글씨를 만든다
const CATEGORIES = [
  {
    key: 'blog',
    href: '#/dashboard',
    color: '#5b4fcf',
    title: '블로그',
    label: ['블로그', '할 일 · 기록'],
    desc: '할 일을 정리하고, 하루를 글로 남기는 곳',
    info(guest) {
      if (guest) return ['로그인하면', '내 기록이 보여요'];
      const open = state.tasks.filter((t) => t.status !== 'done').length;
      return [`남은 할 일 ${open}`, `글 ${postsInCategory('blog').length}편`];
    },
  },
  {
    key: 'novel',
    href: '#/novel',
    color: '#d6336c',
    title: '창작',
    label: ['창작', '소설 쓰기'],
    desc: '작품과 회차로 나눠 소설을 쓰는 곳',
    info(guest) {
      if (guest) return ['로그인하면', '내 작품이 보여요'];
      return [`작품 ${state.novels.length}`, `회차 ${state.chapters.length}`];
    },
  },
  {
    key: 'economy',
    href: '#/economy',
    color: '#2b8a3e',
    title: '경제',
    label: ['경제', '투자 기록'],
    desc: '경제와 투자에 대한 생각, 관심 종목 기록',
    info(guest) {
      if (guest) return ['로그인하면', '내 기록이 보여요'];
      return [`투자 노트 ${postsInCategory('economy').length}`, `관심종목 ${state.watchlist.length}`];
    },
  },
  {
    key: 'business',
    href: '#/business',
    color: '#e8590c',
    title: '장사',
    label: ['장사', '자영업 · 요식업'],
    desc: '자영업·요식업 경험과 아이디어 기록',
    info(guest) {
      if (guest) return ['로그인하면', '내 기록이 보여요'];
      return [`장사 노트 ${postsInCategory('business').length}`];
    },
  },
];

// 카테고리를 가운데에 두고 양옆을 빈 자리로 채운다
function buildCovers(guest) {
  const real = CATEGORIES.map((c, i) => ({ ...c, number: i + 1, info: c.info(guest) }));
  const left = Math.floor(EMPTY_COVERS / 2);
  const blank = (from, n) =>
    Array.from({ length: n }, (_, j) => ({
      key: `empty:${from + j}`,
      placeholder: true,
      color: emptyColor(from + j, EMPTY_COVERS),
      title: '준비 중',
      desc: '새 카테고리가 들어올 자리예요',
    }));
  return [...blank(0, left), ...real, ...blank(left, EMPTY_COVERS - left)];
}

function coverHtml(cover, i) {
  if (cover.placeholder) {
    return `
      <article class="cover cover--empty" data-cover data-index="${i}" style="--cover-color:${cover.color}" aria-label="준비 중인 자리">
        <div class="cover__face"></div>
      </article>`;
  }

  const now = new Date();
  return `
    <article class="cover" data-cover data-index="${i}" style="--cover-color:${cover.color}"
             role="link" aria-label="${escapeHtml(cover.title)} 열기">
      <p class="cover__label" aria-hidden="true">
        <strong>${escapeHtml(cover.label[0])}</strong><span>${escapeHtml(cover.label[1])}</span>
      </p>
      <div class="cover__face">
        <p class="cover__tiny">BAMMY17<br>${monthName(now)}<br>${now.getFullYear()}</p>
        <h2 class="cover__title">${escapeHtml(cover.title)}</h2>
        <p class="cover__number">${String(cover.number).padStart(2, '0')}</p>
        <p class="cover__info">${cover.info.filter(Boolean).map(escapeHtml).join('<br>')}</p>
      </div>
    </article>`;
}

function openCover(cover, el) {
  if (cover.placeholder) {
    showToast('아직 준비 중인 자리예요');
    return;
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    location.hash = cover.href;
    return;
  }
  el.classList.add('is-opening'); // 표지가 떠오르며 열리는 효과 후 이동
  setTimeout(() => (location.hash = cover.href), 300);
}

export function render(el) {
  const guest = authRequired(); // Supabase 모드에서 로그인 전
  const covers = buildCovers(guest);
  const initial = Math.max(0, covers.findIndex((c) => c.key === CATEGORIES[0].key));

  document.body.classList.add('is-home'); // 홈에서는 사이드바를 숨기고 화면 전체를 쓴다
  el.classList.add('view--home');
  el.innerHTML = `
    <section class="shelf" aria-label="카테고리 표지">
      <header class="shelf__header">
        <a class="shelf__logo" href="#/">bammy17.</a>
        ${guest ? '<a class="shelf__login" href="#/login">로그인</a>' : ''}
      </header>

      <div class="shelf__stage">${covers.map(coverHtml).join('')}</div>

      <footer class="shelf__footer">
        <p class="shelf__caption" aria-live="polite"><strong></strong> · <span></span></p>
        <p class="shelf__hint">${guest ? '드래그해서 돌려 보세요. 표지를 열면 로그인 후 이어져요' : '드래그해서 돌리고, 표지를 눌러 열어 보세요'}</p>
      </footer>
    </section>`;

  const title = el.querySelector('.shelf__caption strong');
  const desc = el.querySelector('.shelf__caption span');

  const carousel = createCarousel(el.querySelector('.shelf__stage'), {
    initial,
    onChange(index) {
      title.textContent = covers[index].title;
      desc.textContent = covers[index].desc;
    },
    onOpen: (index, coverEl) => openCover(covers[index], coverEl),
  });

  // 라우터가 다른 화면으로 바꿀 때 호출하는 정리 함수
  return () => {
    carousel.destroy();
    document.body.classList.remove('is-home');
  };
}
