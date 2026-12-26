// 로그인. 비밀번호 없이 아이디만 확인한다 (DB 함수는 supabase.sql)
import { supabase } from './supabase.js';
import { t } from './i18n.js';

const KEY = 'furUser';

export const getUser = () => localStorage.getItem(KEY);

// 문제가 있으면 화면에 띄울 문장을, 성공하면 ''을 돌려줌
async function run(fn, id, failMessage) {
  if (!id) return t('아이디를 입력해 주세요', 'Please enter an ID');

  if (supabase) {
    const { data, error } = await supabase.rpc(fn, { name: id });
    if (error) {
      console.error(error);
      // 23514: 글자 수 제한에 걸림
      if (error.code === '23514') return t('아이디는 2~20글자로 해 주세요', 'Use 2 to 20 characters');
      return t('연결에 실패했어요. 잠시 후 다시 해 주세요', 'Connection failed. Please try again');
    }
    if (!data) return failMessage;
  }

  localStorage.setItem(KEY, id);
  location.hash = 'gallery';
  return '';
}

export function login(id) {
  return run('check_id', id, t('그런 털뭉치는 아직 없어요', 'No fur planet with that ID yet'));
}

export function signup(id) {
  return run('create_id', id, t('이미 있는 아이디예요', 'That ID is already taken'));
}

export function logout() {
  localStorage.removeItem(KEY);
  location.hash = 'splash';
}
