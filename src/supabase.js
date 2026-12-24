import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_KEY;

// .env.local이 덜 채워졌으면 null (이때는 아이디를 확인하지 않고 통과)
export const supabase = url && key ? createClient(url, key) : null;
if (!supabase) console.warn('Supabase 미연결: .env.local의 VITE_SUPABASE_URL을 채워 주세요');
