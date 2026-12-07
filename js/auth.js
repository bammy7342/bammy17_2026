import { isRemote } from './storage/index.js';

/**
 * 로그인 상태 관리 (Supabase 모드에서만 동작)
 * 로컬 모드에서는 로그인이 필요 없으므로 authRequired()가 항상 false.
 */

let client = null;
let user = null;

export async function initAuth(onChange) {
  if (!isRemote) return;
  ({ supabase: client } = await import('./storage/supabaseClient.js'));

  const { data } = await client.auth.getSession();
  user = data.session?.user ?? null;

  client.auth.onAuthStateChange((event, session) => {
    const next = session?.user ?? null;
    const changed = next?.id !== user?.id;
    user = next;
    // 이 콜백 안에서 바로 Supabase를 다시 호출하면 멈출 수 있어서, 다음 틱으로 미룬다
    if (changed) setTimeout(() => onChange(user), 0);
  });
}

export const authRequired = () => isRemote && !user;
export const currentUser = () => user;

export async function signIn(email, password) {
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

// 반환값: 'signed-in' (바로 로그인됨) | 'check-email' (인증 메일 확인 필요)
export async function signUp(email, password) {
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: location.origin + location.pathname },
  });
  if (error) throw error;
  return data.session ? 'signed-in' : 'check-email';
}

export async function signOut() {
  await client.auth.signOut();
}
