-- =============================================================
-- LUNA GUARDIAN v1.3.0 — Supabase schema (reference)
-- Project: sonuiownexjgahkxcegt.supabase.co
--
-- * Live tables already exist in the project; this file mirrors
--   the exact columns the v1.3.0 client reads & writes.
-- * Safe to re-run (idempotent): IF NOT EXISTS / DROP POLICY IF EXISTS.
-- * Auth: ID → <id>@lunaguardian.app (Confirm email OFF, autoconfirm ON)
-- =============================================================

-- 1) 공개 프로필 (글로벌 랭킹용)
create table if not exists public.player_profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null unique,                    -- 게임 아이디(소문자 영문·숫자 4~16)
  nickname   text not null unique,                    -- 표시 닉네임(한글/영문/숫자 2~10)
  level      integer     not null default 1,
  chapter    integer     not null default 1,
  stage      integer     not null default 1,
  power      bigint      not null default 0,
  updated_at timestamptz not null default now()
);

-- 2) 개인 세이브 (본인만 읽기/쓰기)
create table if not exists public.player_saves (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  save_data  jsonb       not null default '{}'::jsonb,
  version    text        not null default '1.3.0',
  updated_at timestamptz not null default now()
);

create index if not exists player_profiles_power_idx on public.player_profiles (power desc, level desc);
create index if not exists player_saves_updated_idx  on public.player_saves (updated_at desc);

-- -------------------------------------------------------------
-- Row Level Security
-- -------------------------------------------------------------
alter table public.player_profiles enable row level security;
alter table public.player_saves    enable row level security;

-- player_profiles: 누구나 읽기(랭킹·아이디/닉네임 중복 확인), 쓰기는 본인만
drop policy if exists "profiles_select_all" on public.player_profiles;
create policy "profiles_select_all" on public.player_profiles
  for select using (true);

drop policy if exists "profiles_insert_own" on public.player_profiles;
create policy "profiles_insert_own" on public.player_profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.player_profiles;
create policy "profiles_update_own" on public.player_profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.player_profiles;
create policy "profiles_delete_own" on public.player_profiles
  for delete using (auth.uid() = id);

-- player_saves: 본인 행만 전체 권한
drop policy if exists "saves_select_own" on public.player_saves;
create policy "saves_select_own" on public.player_saves
  for select using (auth.uid() = user_id);

drop policy if exists "saves_insert_own" on public.player_saves;
create policy "saves_insert_own" on public.player_saves
  for insert with check (auth.uid() = user_id);

drop policy if exists "saves_update_own" on public.player_saves;
create policy "saves_update_own" on public.player_saves
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "saves_delete_own" on public.player_saves;
create policy "saves_delete_own" on public.player_saves
  for delete using (auth.uid() = user_id);

-- -------------------------------------------------------------
-- 글로벌 랭킹 뷰 (실시간 랭킹 화면용 — 읽기 전용)
-- -------------------------------------------------------------
create or replace view public.player_rankings
with (security_invoker = true) as
select
  id,
  username,
  nickname,
  level,
  chapter,
  stage,
  power,
  updated_at,
  rank() over (order by power desc, level desc, updated_at asc) as rank
from public.player_profiles;

grant select on public.player_rankings to anon, authenticated;

-- -------------------------------------------------------------
-- 참고: GoTrue 설정 (Authentication → Providers → Email)
--   Confirm email : OFF  (가입 즉시 세션 발급 → 2초 회원가입)
--   Enable signup : ON
-- 클라이언트는 publishable(anon) 키로만 동작하며service_role 키는 절대 포함하지 않음.
-- -------------------------------------------------------------
