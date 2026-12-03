-- Add a class to each assignment.
-- Existing assignments stay unassigned until you set their class_id.
alter table public.tasks
  add column class_id uuid references public.classes(id) on delete cascade;

-- Helps load a class's assignments in due-date order.
create index tasks_class_id_due_at_idx
  on public.tasks(class_id, due_at);

-- Replace the old task rules, which allowed every signed-in user to read every task.
drop policy if exists "tasks_select_authenticated" on public.tasks;
drop policy if exists "tasks_insert_staff" on public.tasks;
drop policy if exists "tasks_update_own_staff" on public.tasks;

-- Class members and class staff can see that class's assignments.
create policy "tasks_select_class_member"
on public.tasks
for select to authenticated
using (
  class_id is not null
  and (
    public.is_class_member(class_id)
    or public.is_class_staff(class_id)
  )
);

-- An instructor or TA can create assignments for a class they staff.
create policy "tasks_insert_class_staff"
on public.tasks
for insert to authenticated
with check (
  author_id = auth.uid()
  and class_id is not null
  and public.is_class_staff(class_id)
);

-- Staff can edit only assignments they created for a class they staff.
create policy "tasks_update_class_staff_author"
on public.tasks
for update to authenticated
using (
  author_id = auth.uid()
  and public.is_class_staff(class_id)
)
with check (
  author_id = auth.uid()
  and public.is_class_staff(class_id)
);

-- Students can complete assignments only in classes they belong to.
-- Repeating the request does not award points a second time.
-- The task ID is the input, and the function returns the points earned.
create or replace function public.complete_task(task_complete_id integer)
returns integer
language sql
security definer
set search_path = ''
as $$
  -- Save the signed-in student's completion for this task.
  insert into public.completion as existing (task_id, user_id, points_given)
  select
    t.id,
    auth.uid(),
    -- Late work is recorded as complete but earns zero points.
    case when now() > t.due_at then 0 else t.points end
  from public.tasks t
  where t.id = task_complete_id
    and t.class_id is not null
    and public.user_role() = 'student'
    and public.is_class_member(t.class_id)
  -- Keep the original completion if the request is repeated.
  on conflict (task_id, user_id) do update
    set points_given = existing.points_given
  returning points_given;
$$;

-- Students can undo a completion for assignments in their classes
-- The task ID is the input, true means the task belongs to one of the student's classes
create or replace function public.uncomplete_task(task_uncomplete_id integer)
returns boolean
language sql
security definer
set search_path = ''
as $$
  -- Select only tasks this student is allowed to undo
  with allowed_task as (
    select 1
    from public.tasks as task
    where task.id = task_uncomplete_id
      and task.class_id is not null
      and public.user_role() = 'student'
      and public.is_class_member(task.class_id)
  ),
  -- Remove this student's completion if one exists
  removed_completion as (
    delete from public.completion as completion
    using allowed_task
    where completion.task_id = task_uncomplete_id
      and completion.user_id = auth.uid()
    returning completion.task_id
  )
  -- Return true for an allowed task even if it was already undone
  select exists (select 1 from allowed_task)
  from (select count(*) from removed_completion) as removed;
$$;

-- Allow signed-in users to call the functions, but not guests
revoke all on function public.complete_task(integer) from public, anon;
revoke all on function public.uncomplete_task(integer) from public, anon;
grant execute on function public.complete_task(integer) to authenticated;
grant execute on function public.uncomplete_task(integer) to authenticated;

-- Return progress totals only when the signed-in user staffs this class
create or replace function public.get_class_student_progress(target_class_id uuid)
returns table (
  student_id uuid,
  points integer,
  on_time integer,
  total integer
)
language sql
stable
security definer
set search_path = ''
as $$
  -- Return no rows unless the signed-in user staffs this class
  select
    member.user_id,
    coalesce(sum(completion.points_given), 0)::integer,
    count(completion.task_id) filter (
      where completion.completed_at <= task.due_at
    )::integer,
    count(task.id)::integer
  from public.class_members as member
  left join public.tasks as task
    on task.class_id = target_class_id
  left join public.completion as completion
    on completion.task_id = task.id
    and completion.user_id = member.user_id
  where member.class_id = target_class_id
    and member.role = 'student'
    and public.is_class_staff(target_class_id)
  group by member.user_id;
$$;

-- Only signed-in users can call this function
revoke all on function public.get_class_student_progress(uuid) from public, anon;
grant execute on function public.get_class_student_progress(uuid) to authenticated;

-- Return progress only for the signed-in student's own classes
create or replace function public.get_student_class_progress()
returns table (
  class_id uuid,
  points integer,
  on_time integer,
  total integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    member.class_id,
    coalesce(sum(completion.points_given), 0)::integer,
    count(completion.task_id) filter (
      where completion.completed_at <= task.due_at
    )::integer,
    count(task.id)::integer
  from public.class_members as member
  left join public.tasks as task
    on task.class_id = member.class_id
  left join public.completion as completion
    on completion.task_id = task.id
    and completion.user_id = member.user_id
  where member.user_id = auth.uid()
    and member.role = 'student'
    and public.user_role() = 'student'
  group by member.class_id;
$$;

-- Only signed-in users can call this function
revoke all on function public.get_student_class_progress() from public, anon;
grant execute on function public.get_student_class_progress() to authenticated;