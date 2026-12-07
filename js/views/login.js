import { signIn, signUp, authRequired } from '../auth.js';

// #/login 주소로 직접 들어와도 보여준다 (로그인 전이어도 열 수 있는 화면)
export const isPublic = true;

// Supabase에서 오는 영어 오류를 알기 쉬운 문장으로
function explain(error) {
  const msg = error?.message ?? String(error);
  if (/invalid login credentials/i.test(msg)) return '이메일 또는 비밀번호가 맞지 않아요.';
  if (/email not confirmed/i.test(msg)) return '이메일 인증을 먼저 완료해 주세요. 받은 메일의 링크를 눌러 주세요.';
  if (/already registered/i.test(msg)) return '이미 가입된 이메일이에요. 로그인해 주세요.';
  if (/password should be at least/i.test(msg)) return '비밀번호는 6자 이상이어야 해요.';
  if (/rate limit/i.test(msg)) return '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.';
  if (/failed to fetch/i.test(msg)) return 'Supabase에 연결하지 못했어요. 인터넷 연결과 js/config.js의 주소를 확인해 주세요.';
  return msg;
}

export function render(el) {
  // 이미 로그인했거나 로컬 모드면 #/login에 머물 이유가 없으니 홈으로
  if (!authRequired()) {
    if (location.hash.startsWith('#/login')) location.replace('#/');
    return;
  }

  el.innerHTML = `
    <a class="back-link" href="#/">← 홈으로</a>
    <section class="auth panel">
      <h1 class="auth__title">로그인</h1>
      <p class="muted auth__desc">할 일과 글은 Supabase에 저장되고, 로그인한 본인만 볼 수 있어요.</p>

      <form class="auth__form" id="auth-form">
        <label class="field">
          <span class="field__label">이메일</span>
          <input name="email" type="email" class="input" autocomplete="email" required>
        </label>
        <label class="field">
          <span class="field__label">비밀번호</span>
          <input name="password" type="password" class="input" autocomplete="current-password" minlength="6" required>
        </label>

        <p class="auth__message" role="alert" hidden></p>

        <button class="btn btn--primary btn--block" value="signin">로그인</button>
        <button class="btn btn--ghost btn--block" value="signup">처음이에요 — 회원가입</button>
      </form>
    </section>`;

  const form = el.querySelector('#auth-form');
  const message = form.querySelector('.auth__message');
  const buttons = form.querySelectorAll('button');

  const show = (text, kind = 'error') => {
    message.textContent = text;
    message.dataset.kind = kind;
    message.hidden = false;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    buttons.forEach((b) => (b.disabled = true));

    try {
      if (e.submitter?.value === 'signup') {
        const result = await signUp(email, password);
        if (result === 'check-email') show(`${email}로 인증 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.`, 'info');
      } else {
        await signIn(email, password);
        // 성공하면 auth.js가 상태 변화를 알리고 화면이 자동으로 바뀐다
      }
    } catch (err) {
      show(explain(err));
    } finally {
      buttons.forEach((b) => (b.disabled = false));
    }
  });
}
