// 털뭉치 저장·불러오기. 함수 정의는 supabase_furs.sql
import { supabase } from './supabase.js';
import { getUser } from './auth.js';

async function call(fn, args) {
  if (!supabase) throw new Error('Supabase 미연결');
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data;
}

export const listFurs = () => call('list_furs', { viewer: getUser() });

export const saveFur = ({ name, isPublic, settings = {} }) =>
  call('save_fur', { viewer: getUser(), fur_name: name, fur_public: isPublic, fur_settings: settings });
