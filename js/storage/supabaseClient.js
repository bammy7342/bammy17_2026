import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';

// 앱 전체에서 하나만 쓰는 Supabase 클라이언트 (로그인 세션은 자동으로 localStorage에 보관됨)
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
