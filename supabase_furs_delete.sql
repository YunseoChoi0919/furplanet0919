-- 털뭉치 삭제. SQL Editor에서 한 번 실행
-- 내 것(owner_id가 viewer)일 때만 지우고, 지웠으면 true를 돌려줌
create function public.delete_fur(viewer text, fur_id bigint)
returns boolean
language sql security definer set search_path = '' as $$
  with removed as (
    delete from public.furs
    where id = fur_id and owner_id = viewer
    returning 1
  )
  select exists (select 1 from removed)
$$;
