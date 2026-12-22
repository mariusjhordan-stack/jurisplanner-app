-- Un registro por persona con todo su espacio. Pégalo en Supabase > SQL Editor y ejecútalo una vez.
create table if not exists public.planner_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  constraint planner_data_size check (pg_column_size(payload) < 5000000)
);

create or replace function public.touch_planner_data()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

drop trigger if exists touch_planner_data on public.planner_data;
create trigger touch_planner_data
  before insert or update on public.planner_data
  for each row execute function public.touch_planner_data();

-- Cada persona solo puede ver y cambiar su propio registro.
alter table public.planner_data enable row level security;
revoke all on table public.planner_data from anon, authenticated;
grant select, insert, update on table public.planner_data to authenticated;

drop policy if exists "select own planner" on public.planner_data;
create policy "select own planner" on public.planner_data
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "insert own planner" on public.planner_data;
create policy "insert own planner" on public.planner_data
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "update own planner" on public.planner_data;
create policy "update own planner" on public.planner_data
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Señal de actividad: la web la llama varias veces al día para que el plan gratis no pause el proyecto.
create table if not exists public.heartbeat (
  id boolean primary key default true check (id),
  seen_at timestamptz not null default now()
);
alter table public.heartbeat enable row level security;
revoke all on table public.heartbeat from anon, authenticated;

create or replace function public.keep_alive()
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.heartbeat (id) values (true)
  on conflict (id) do update set seen_at = now();
$$;
revoke all on function public.keep_alive() from public, authenticated;
grant execute on function public.keep_alive() to anon;
