-- Odak - Supabase veritabanı şeması
-- Supabase > SQL Editor > New query içine yapıştırıp RUN'a bas.

create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title        text not null check (char_length(trim(title)) between 1 and 120),
  priority     text not null default 'medium' check (priority in ('low','medium','high')),
  due_date     date not null default current_date,
  completed    boolean not null default false,
  completed_at timestamptz,
  created_at   timestamptz not null default now()
);

create index if not exists tasks_user_due_idx on public.tasks (user_id, due_date);

-- Row Level Security: her kullanıcı yalnızca kendi görevlerini görür/değiştirir
alter table public.tasks enable row level security;

drop policy if exists "tasks_select_own" on public.tasks;
drop policy if exists "tasks_insert_own" on public.tasks;
drop policy if exists "tasks_update_own" on public.tasks;
drop policy if exists "tasks_delete_own" on public.tasks;

create policy "tasks_select_own" on public.tasks
  for select to authenticated using (auth.uid() = user_id);

create policy "tasks_insert_own" on public.tasks
  for insert to authenticated with check (auth.uid() = user_id);

create policy "tasks_update_own" on public.tasks
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "tasks_delete_own" on public.tasks
  for delete to authenticated using (auth.uid() = user_id);

-- Tablo izinleri: giriş yapmış kullanıcılar tabloyu kullanabilsin (RLS yine kendi satırlarıyla sınırlar)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
