// Supabase 연결 설정
// 대시보드 → Project Settings → API(또는 API Keys)에서 복사해 넣는다.
//   SUPABASE_URL      : Project URL (https://xxxx.supabase.co)
//   SUPABASE_ANON_KEY : anon public 키 또는 publishable 키 (sb_publishable_...)
//
// 이 두 값은 브라우저에 공개돼도 괜찮다. 데이터 보호는 RLS(supabase/schema.sql)가 맡는다.
// ⚠ service_role / secret 키는 절대 여기에 넣지 말 것 (모든 데이터에 접근 가능한 관리자 키)
//
// 둘 중 하나라도 비어 있으면 Supabase 대신 이 브라우저의 localStorage에 저장한다.

export const SUPABASE_URL = 'https://wznmxgntlelfhzysqjll.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_b6-THy_gaGDzBl6Kg1D3sA_LRXp3Msd';
