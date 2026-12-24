-- 목록에서 만든 날짜(created_at)도 돌려주도록 바꿈. SQL Editor에서 한 번 실행 (저장된 털뭉치는 그대로 남음)
begin;

drop function public.list_furs(text);

create function public.list_furs(viewer text)
returns table (id bigint, name text, is_public boolean, is_mine boolean, settings jsonb, created_at timestamptz)
language sql security definer set search_path = '' as $$
  select f.id, f.name, f.is_public, f.owner_id = viewer, f.settings, f.created_at
  from public.furs f
  where f.is_public or f.owner_id = viewer
  order by f.created_at desc
$$;

commit;
