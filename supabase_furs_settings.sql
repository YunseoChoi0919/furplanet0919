-- 목록에서 저장한 무늬·모양(settings)도 돌려주도록 바꿈.
-- supabase_furs.sql을 이미 실행한 경우, SQL Editor에서 한 번 실행 (저장된 털뭉치는 그대로 남음)
begin;

drop function public.list_furs(text);

create function public.list_furs(viewer text)
returns table (id bigint, name text, is_public boolean, is_mine boolean, settings jsonb)
language sql security definer set search_path = '' as $$
  select f.id, f.name, f.is_public, f.owner_id = viewer, f.settings
  from public.furs f
  where f.is_public or f.owner_id = viewer
  order by f.created_at desc
$$;

commit;
