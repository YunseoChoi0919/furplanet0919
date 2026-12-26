// 털뭉치 저장, 불러오기 (DB 함수는 supabase_furs.sql)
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

export async function updateFur(id, { name, isPublic, settings }) {
  const changed = await call('update_fur', { viewer: getUser(), fur_id: id, fur_name: name, fur_public: isPublic, fur_settings: settings });
  if (!changed) throw new Error('내 털뭉치가 아니거나 없는 털뭉치');
}

export async function deleteFur(id) {
  const removed = await call('delete_fur', { viewer: getUser(), fur_id: id });
  if (!removed) throw new Error('내 털뭉치가 아니거나 없는 털뭉치');
}
