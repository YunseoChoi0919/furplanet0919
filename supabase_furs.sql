-- 털뭉치 저장용. supabase.sql을 먼저 실행한 뒤, SQL Editor에서 한 번 실행
create table public.furs (
  id bigint generated always as identity primary key,
  owner_id text not null references public.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  is_public boolean not null default false,
  settings jsonb not null default '{}',  -- 나중에 색, 길이 같은 커스터마이징 값
  created_at timestamptz not null default now()
);
alter table public.furs enable row level security;  -- 테이블 직접 접근 차단

-- 저장: 새 털뭉치 번호를 돌려줌
create function public.save_fur(viewer text, fur_name text, fur_public boolean, fur_settings jsonb default '{}')
returns bigint
language sql security definer set search_path = '' as $$
  insert into public.furs (owner_id, name, is_public, settings)
  values (viewer, fur_name, fur_public, fur_settings)
  returning id
$$;

-- 목록: 공개 털뭉치 + 내 털뭉치.
-- 아이디가 입장코드라서 남의 owner_id는 절대 돌려주지 않고, 내 것인지(is_mine)만 알려줌
create function public.list_furs(viewer text)
returns table (id bigint, name text, is_public boolean, is_mine boolean, settings jsonb, created_at timestamptz)
language sql security definer set search_path = '' as $$
  select f.id, f.name, f.is_public, f.owner_id = viewer, f.settings, f.created_at
  from public.furs f
  where f.is_public or f.owner_id = viewer
  order by f.created_at desc
$$;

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
