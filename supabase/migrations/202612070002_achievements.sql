create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null check (code in (
    'first_task',
    'ten_tasks_done',
    'first_goal',
    'goal_complete',
    'seven_checkins',
    'first_learning_path',
    'first_note'
  )),
  earned_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, code)
);

alter table public.achievements enable row level security;

create policy achievements_owner_policy on public.achievements
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid());

create trigger achievements_set_updated_at
  before update on public.achievements
  for each row execute procedure public.set_updated_at();

create index achievements_user_earned_idx on public.achievements (user_id, earned_at desc);

grant select, insert, update, delete on public.achievements to authenticated;