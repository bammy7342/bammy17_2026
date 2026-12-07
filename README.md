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
| `#/` | 홈: 표지 바퀴 (드래그로 돌리고, 표지를 눌러 열기) |
| `#/dashboard` | 오늘 (대시보드) |
| `#/tasks` | 할 일 목록 (`?status=todo|doing|done`) |
| `#/tasks/:id` | 할 일 상세 |
| `#/posts` | 글 목록 (`?status=published|draft`) |
| `#/posts/new` | 글 쓰기 (`?task=id`로 할 일 연결) |
| `#/posts/:id` | 글 읽기 |
| `#/posts/:id/edit` | 글 수정 |
| `#/tags/:name` | 태그별 할 일과 글 |
| `#/novel` | 카테고리 02 창작: 작품 목록 |
| `#/novel/:id` | 작품 상세 (회차 목록·순서 바꾸기) |
| `#/novel/:id/write` | 새 회차 쓰기 |
| `#/novel/:id/chapters/:cid` | 회차 읽기 (`/edit`: 수정) |
| `#/economy` | 카테고리 03 경제: 투자 노트 + 관심종목 |
| `#/business` | 카테고리 04 장사: 장사 노트 |

경제·장사 노트는 글(`posts`)과 같은 테이블에 `category`(`economy`/`business`)로 구분해 저장한다.
기존 Supabase 프로젝트에는 `supabase/002-categories.sql`을 한 번 실행해야 한다.

## 저장 방식

`js/config.js`의 두 값이 비어 있으면 **localStorage**, 채우면 **Supabase**를 쓴다.

| 파일 | 역할 |
|---|---|
| `supabase/schema.sql` | 테이블, 연결 테이블, `updated_at` 트리거, RLS(본인 데이터만) |
| `js/config.js` | Supabase Project URL과 anon(publishable) 키 |
| `js/storage/supabaseAdapter.js` | `localAdapter.js`와 같은 함수를 Supabase로 구현 |
| `js/auth.js`, `js/views/login.js` | 이메일 + 비밀번호 로그인 (Supabase 모드에서만) |

### Supabase 연결 순서

1. Supabase 대시보드 → **SQL Editor** → `supabase/schema.sql` 전체를 붙여 넣고 **Run**.
2. **Project Settings → API**에서 Project URL과 anon(또는 publishable) 키를 `js/config.js`에 넣는다.
   service_role / secret 키는 절대 넣지 않는다.
3. **Authentication → URL Configuration**에서 Site URL을 `http://127.0.0.1:5500`(Live Server 주소)으로,
   Redirect URLs에 `http://127.0.0.1:5500/**`를 추가한다. (가입 인증 메일 링크가 이 주소로 돌아온다)
4. 앱을 열고 회원가입 → 메일 인증 → 로그인.
5. 로컬에 있던 데이터는 config를 채우기 **전에** 백업 내보내기 → 연결 후 로그인 → 백업 가져오기로 옮긴다.
