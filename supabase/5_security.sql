-- Enable row level security
alter table public.profiles enable row level security;
alter table public.creature_options enable row level security;
alter table public.tasks enable row level security;
alter table public.completion enable row level security;
alter table public.achievements enable row level security;

-- Drops old policies if they exist
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "creature_options_select_authenticated" on public.creature_options;
drop policy if exists "tasks_select_authenticated" on public.tasks;
drop policy if exists "tasks_insert_staff" on public.tasks;
drop policy if exists "tasks_update_own_staff" on public.tasks;
drop policy if exists "completion_select_own" on public.completion;
drop policy if exists "achievements_select_authenticated" on public.achievements;

create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (id = auth.uid());

create policy "profiles_insert_own"
on public.profiles
for insert
to authenticated
with check (id = auth.uid());

create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "creature_options_select_authenticated"
on public.creature_options
for select
to authenticated
using (true);

-- Any signed-in user can read tasks.
create policy "tasks_select_authenticated"
on public.tasks
for select
to authenticated
using (true);

-- Only professors and TAs can create tasks under their own user ID.
create policy "tasks_insert_staff"
on public.tasks
for insert
to authenticated
with check (
  author_id = auth.uid()
  and public.user_role() in ('professor', 'ta')
);

-- Only professors and TAs can edit tasks they authored.
-- USING checks the existing row; WITH CHECK validates the row after the edit.
create policy "tasks_update_own_staff"
on public.tasks
for update
to authenticated
using (
  author_id = auth.uid()
  and public.user_role() in ('professor', 'ta')
)
with check (
  author_id = auth.uid()
  and public.user_role() in ('professor', 'ta')
);

create policy "completion_select_own"
on public.completion
for select
to authenticated
using (user_id = auth.uid());

create policy "achievements_select_authenticated"
on public.achievements
for select
to authenticated
using (true);

-- Restricts direct table access
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.creature_options from anon, authenticated;
revoke all on table public.tasks from anon, authenticated;
revoke all on table public.completion from anon, authenticated;
revoke all on table public.achievements from anon, authenticated;

grant select on table public.profiles to authenticated;
grant insert (id, display_name) on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;
grant select on table public.creature_options to authenticated;
-- Table grants allow these operations; the policies above still filter row access.
grant select, insert, update on table public.tasks to authenticated;
grant select on table public.completion to authenticated;
grant select on table public.achievements to authenticated;

-- Lets signed in users exectute functions
grant select on table public.user_progress to authenticated;
grant select on table public.user_achievements to authenticated;

-- Only authenticated users can call application functions
revoke all on function public.complete_task(integer) from public, anon;
revoke all on function public.set_creature(text) from public, anon;
revoke all on function public.user_role() from public, anon;

grant execute on function public.complete_task(integer) to authenticated;
grant execute on function public.set_creature(text) to authenticated;
grant execute on function public.user_role() to authenticated;
