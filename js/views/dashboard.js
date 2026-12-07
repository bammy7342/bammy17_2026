import { state, tagUsageCount, postsInCategory } from '../store.js';
import { taskItem, bindTaskActions } from '../components/taskItem.js';
import { quickAddForm, bindQuickAdd } from '../components/quickAdd.js';
import { postCard } from '../components/postCard.js';
import { tagChip } from '../components/tagChip.js';
import { emptyState } from '../components/emptyState.js';
import { todayStr, longToday, isWithinDays } from '../utils/date.js';
import { byDueDate, byNewest } from '../utils/sort.js';

const OPEN_LIMIT = 6;

function stat(label, value, hint = '', accent = false) {
  return `
    <div class="stat ${accent ? 'stat--accent' : ''}">
      <span class="stat__label">${label}</span>
      <strong class="stat__value">${value}</strong>
      ${hint ? `<span class="stat__hint">${hint}</span>` : ''}
    </div>`;
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 6) return '늦은 밤이에요, 무리하지 마세요';
  if (hour < 12) return '좋은 아침이에요';
  if (hour < 18) return '오늘도 한 걸음씩';
  return '오늘 하루는 어땠나요?';
}

export function render(el) {
  const today = todayStr();
  const openTasks = state.tasks.filter((t) => t.status !== 'done').sort(byDueDate);
  const dueCount = openTasks.filter((t) => t.due_date && t.due_date <= today).length;
  const doingCount = openTasks.filter((t) => t.status === 'doing').length;
  const doneTasks = state.tasks.filter((t) => t.status === 'done');
  const doneThisWeek = doneTasks.filter((t) => isWithinDays(t.completed_at, 7)).length;
  const recentDone = [...doneTasks].sort(byNewest('completed_at')).slice(0, 4);
  const blogPosts = postsInCategory('blog'); // 경제·장사 노트는 제외
  const recentPosts = [...blogPosts].sort(byNewest('updated_at')).slice(0, 3);
  const published = blogPosts.filter((p) => p.status === 'published').length;
  const drafts = blogPosts.length - published;
  const tags = state.tags
    .filter((t) => tagUsageCount(t.id) > 0) // 쓰는 곳이 없는 태그는 숨김
    .sort((a, b) => tagUsageCount(b.id) - tagUsageCount(a.id));

  el.innerHTML = `
    <header class="page-header">
      <div>
        <p class="page-header__eyebrow">${longToday()}</p>
        <h1 class="page-header__title">${greeting()}</h1>
      </div>
    </header>

    <section class="stats" aria-label="요약">
      ${stat('오늘까지 할 일', dueCount, `남은 할 일 ${openTasks.length}개`, dueCount > 0)}
      ${stat('진행 중', doingCount)}
      ${stat('이번 주 완료', doneThisWeek, '최근 7일')}
      ${stat('발행한 글', published, drafts ? `임시저장 ${drafts}개` : '')}
    </section>

    ${quickAddForm()}

    <div class="dashboard-grid">
      <section class="panel">
        <div class="panel__header">
          <h2>해야 할 일</h2>
          <a class="panel__more" href="#/tasks">${openTasks.length > OPEN_LIMIT ? `+${openTasks.length - OPEN_LIMIT}개 더 보기` : '전체 보기'}</a>
        </div>
        ${openTasks.length
          ? `<ul class="task-list">${openTasks.slice(0, OPEN_LIMIT).map(taskItem).join('')}</ul>`
          : emptyState('남은 할 일이 없어요. 위에서 추가해 보세요.')}
      </section>

      <section class="panel">
        <div class="panel__header">
          <h2>최근 완료</h2>
          <a class="panel__more" href="#/tasks?status=done">전체 보기</a>
        </div>
        ${recentDone.length
          ? `<ul class="task-list">${recentDone.map(taskItem).join('')}</ul>`
          : emptyState('완료한 일이 여기에 모여요. 끝낸 일엔 회고를 남겨 보세요.')}
      </section>

      <section class="panel panel--wide">
        <div class="panel__header">
          <h2>최근 글</h2>
          <a class="panel__more" href="#/posts">전체 보기</a>
        </div>
        ${recentPosts.length
          ? `<div class="post-grid">${recentPosts.map(postCard).join('')}</div>`
          : emptyState('아직 쓴 글이 없어요.', '<a class="btn btn--primary btn--sm" href="#/posts/new">첫 글 쓰기</a>')}
      </section>

      ${tags.length
        ? `<section class="panel panel--wide">
            <div class="panel__header"><h2>태그</h2></div>
            <div class="tag-cloud">
              ${tags.map((t) => tagChip(t, ` <span class="tag-cloud__count">${tagUsageCount(t.id)}</span>`)).join('')}
            </div>
          </section>`
        : ''}
    </div>`;

  bindQuickAdd(el);
  bindTaskActions(el);
}
