-- 내 털뭉치 수정. SQL Editor에서 한 번 실행
-- 내 것(owner_id가 viewer)일 때만 고치고, 고쳤으면 true를 돌려줌
create function public.update_fur(viewer text, fur_id bigint, fur_name text, fur_public boolean, fur_settings jsonb)
returns boolean
language sql security definer set search_path = '' as $$
  with changed as (
    update public.furs
    set name = fur_name, is_public = fur_public, settings = fur_settings
    where id = fur_id and owner_id = viewer
    returning 1
  )
  select exists (select 1 from changed)
$$;
