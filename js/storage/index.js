// 저장소 선택 지점.
// Supabase를 붙일 때는 아래 import 경로만 './supabaseAdapter.js'로 바꾼다.
// 두 어댑터는 같은 이름의 async 함수를 export해야 한다. (localAdapter.js 참고)
import * as adapter from './localAdapter.js';

export const storage = adapter;
