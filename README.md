# bammy17

할 일과 블로그를 합친 개인 기록 앱. 프레임워크와 빌드 도구 없이 HTML, CSS, JavaScript(ES 모듈)로 만든다.

## 실행

ES 모듈을 쓰기 때문에 `index.html`을 더블클릭으로 열면 동작하지 않는다. 로컬 서버로 연다.

- VS Code: 확장 **Live Server** 설치 → `index.html` 우클릭 → *Open with Live Server*
- 또는 터미널: `npx serve .` / `python -m http.server`

## 구조

```
index.html            유일한 HTML. 사이드바 + <main id="app">
css/
  variables.css       색상·글꼴·간격 변수 (다크 모드 포함)
  reset.css           브라우저 기본 스타일 초기화
  layout.css          사이드바/본문 배치, 패널, 페이지 머리말
  components.css      버튼, 입력, 태그, 할 일 항목, 글 카드, 모달, 토스트
  views/              화면별 스타일
js/
  main.js             진입점: 데이터 불러오기 → 라우터 시작
  router.js           해시 라우팅 (#/tasks, #/posts/:id ...)
  store.js            전역 상태 + 조회 도우미
  storage/            저장 계층 (지금은 localStorage, 나중에 Supabase)
  models/             데이터 규칙 (할 일, 글, 태그)
  views/              화면 단위. render(el, params, query)를 export
  components/         여러 화면에서 쓰는 조각
  utils/              날짜, 정렬, 마크다운, HTML 이스케이프
assets/               이미지, 아이콘
```

## 데이터 흐름

```
사용자 입력 → views/ 이벤트 → models/ 함수 → storage/에 저장 → store.refresh() → 현재 화면 다시 그림
```

## 화면 (라우트)

| 주소 | 화면 |
|---|---|
| `#/` | 대시보드 |
| `#/tasks` | 할 일 목록 (`?status=todo|doing|done`) |
| `#/tasks/:id` | 할 일 상세 |
| `#/posts` | 글 목록 (`?status=published|draft`) |
| `#/posts/new` | 글 쓰기 (`?task=id`로 할 일 연결) |
| `#/posts/:id` | 글 읽기 |
| `#/posts/:id/edit` | 글 수정 |
| `#/tags/:name` | 태그별 할 일과 글 |

## Supabase로 옮길 때

1. `js/storage/supabaseAdapter.js`를 만들고 `localAdapter.js`와 같은 이름의 async 함수를 export한다.
2. `js/storage/index.js`의 import 경로를 바꾼다.
3. 테이블: `tasks`, `posts`, `tags`, `task_posts`, `task_tags`, `post_tags` (로컬 데이터와 같은 모양).
4. 모든 테이블에 RLS를 켠다. 프런트에는 anon key만 넣고 service_role key는 절대 넣지 않는다.
5. 기존 데이터는 사이드바의 **백업 내보내기** JSON으로 옮긴다.
