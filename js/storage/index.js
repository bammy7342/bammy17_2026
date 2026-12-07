// 저장소 선택 지점.
// js/config.js에 Supabase 주소와 키가 있으면 Supabase, 없으면 이 브라우저의 localStorage를 쓴다.
// 두 어댑터는 같은 이름의 async 함수를 export한다. (localAdapter.js 참고)
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';

export const isRemote = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// 필요한 쪽만 불러온다 → 로컬 모드에서는 Supabase 라이브러리를 내려받지 않는다
export const storage = isRemote ? await import('./supabaseAdapter.js') : await import('./localAdapter.js');
