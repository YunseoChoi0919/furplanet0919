// 인증: 아이디(입장코드)만 확인. 함수 정의는 supabase.sql
import { supabase } from './supabase.js';

const KEY = 'furUser'; // 접속한 아이디를 브라우저에 기억

export const getUser = () => localStorage.getItem(KEY);

function enter(id) {
  localStorage.setItem(KEY, id);
  location.hash = 'gallery';
}

// 서버 함수를 부르고, 실패하면 화면에 보여 줄 문장을 돌려준다
async function run(fn, id, failMessage) {
  if (!id) return '아이디를 입력해 주세요';
  if (supabase) {
    const { data, error } = await supabase.rpc(fn, { name: id });
    if (error) {
      console.error(error);
      return error.code === '23514' ? '아이디는 2~20글자로 해 주세요' : '연결에 실패했어요. 잠시 후 다시 해 주세요';
    }
    if (!data) return failMessage;
  }
  enter(id);
  return '';
}

export const login = id => run('check_id', id, '그런 털뭉치는 아직 없어요');
export const signup = id => run('create_id', id, '이미 있는 아이디예요');

export function logout() {
  localStorage.removeItem(KEY);
  location.hash = 'splash';
}
