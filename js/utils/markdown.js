import { escapeHtml } from './dom.js';

// 마크다운 → 안전한 HTML
// marked(변환)와 DOMPurify(위험한 태그 제거)를 처음 쓸 때 CDN에서 불러온다.
// 오프라인 등으로 불러오지 못하면 원문을 그대로 보여준다.

let libsPromise = null;

function loadLibs() {
  libsPromise ??= Promise.all([
    import('https://esm.sh/marked@12'),
    import('https://esm.sh/dompurify@3'),
  ])
    .then(([markedModule, purifyModule]) => ({
      marked: markedModule.marked,
      DOMPurify: purifyModule.default,
    }))
    .catch((err) => {
      console.warn('마크다운 라이브러리를 불러오지 못했어요.', err);
      libsPromise = null; // 다음에 다시 시도
      return null;
    });
  return libsPromise;
}

export async function renderMarkdown(source = '') {
  const libs = await loadLibs();
  if (!libs) return `<pre class="md-fallback">${escapeHtml(source)}</pre>`;

  const html = libs.marked.parse(source, { gfm: true, breaks: true });
  return libs.DOMPurify.sanitize(html);
}
