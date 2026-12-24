-- Supabase 대시보드의 SQL Editor에 붙여 넣고 한 번 실행
create table public.users (
  id text primary key check (char_length(id) between 2 and 20),
  created_at timestamptz default now()
);
alter table public.users enable row level security;  -- 테이블 직접 접근 차단

-- 아이디 만들기: 성공하면 true, 이미 있으면 false
create function public.create_id(name text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id) values (name) on conflict do nothing;
  return found;
end $$;

-- 입장 확인: 있는 아이디면 true
create function public.check_id(name text) returns boolean
language sql security definer set search_path = '' as $$
  select exists (select 1 from public.users where id = name)
$$;
