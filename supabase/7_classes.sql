-- Add class records and membership without changing existing task or announcement data.

-- Saves each class and the professor who teaches it.
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  course_code text not null,
  name text not null,
  instructor_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (instructor_id, course_code)
);

-- Saves which students and TAs belong to each class.
-- The same user can only be added to a class once.
create table public.class_members (
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.class_role not null default 'student',
  creature text references public.creature_options(id),
  added_by uuid references public.profiles(id) on delete set null default auth.uid(),
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

-- Helps find all the classes a user belongs to.
create index class_members_user_id_idx on public.class_members(user_id);

-- Checks whether the signed-in user belongs to a class.
-- The access rules below use this function.
create function public.is_class_member(target_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.class_members cm
    where cm.class_id = target_class_id
      and cm.user_id = auth.uid()
  )
$$;

-- Checks whether the signed-in user teaches or assists with a class.
create function public.is_class_staff(target_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.classes c
    where c.id = target_class_id
      and c.instructor_id = auth.uid()
  ) or exists (
    select 1
    from public.class_members cm
    where cm.class_id = target_class_id
      and cm.user_id = auth.uid()
      and cm.role = 'ta'
  )
$$;

-- Lets class members and staff see profiles for people listed in the class.
create function public.can_view_class_profile(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.class_members target
    join public.classes c on c.id = target.class_id
    where target.user_id = target_user_id
      and (
        c.instructor_id = auth.uid()
        or public.is_class_member(c.id)
        or public.is_class_staff(c.id)
      )
  )
$$;

-- Turn on row-level security so the policies below control who can see each row.
alter table public.classes enable row level security;
alter table public.class_members enable row level security;

-- Users can see classes they belong to, and instructors can see classes they teach.
create policy "classes_select_member_or_instructor"
on public.classes
for select to authenticated
using (instructor_id = auth.uid() or public.is_class_member(id));

-- Only professors can create classes, and they must be listed as the instructor.
create policy "classes_insert_professor"
on public.classes
for insert to authenticated
with check (
  instructor_id = auth.uid()
  and public.user_role() = 'professor'
);

-- Only the instructor can edit a class or keep it assigned to themselves.
create policy "classes_update_instructor"
on public.classes
for update to authenticated
using (instructor_id = auth.uid())
with check (instructor_id = auth.uid());

-- Users can see their own membership. Class staff can see the class roster.
create policy "class_members_select_self_or_class_staff"
on public.class_members
for select to authenticated
using (user_id = auth.uid() or public.is_class_staff(class_id));

-- Students can change only the creature on their own class membership
create policy "class_members_update_own_creature"
on public.class_members
for update to authenticated
using (
  user_id = auth.uid()
  and role = 'student'
  and public.user_role() = 'student'
)
with check (
  user_id = auth.uid()
  and role = 'student'
  and public.user_role() = 'student'
);

-- Only the instructor can add users to the class.
create policy "class_members_insert_instructor"
on public.class_members
for insert to authenticated
with check (
  added_by = auth.uid()
  and exists (
    select 1
    from public.classes c
    where c.id = class_id
      and c.instructor_id = auth.uid()
  )
);

-- Users can see their own profile. Classmates and staff can see profiles for the roster.
create policy "profiles_select_classmates"
on public.profiles
for select to authenticated
using (
  id = auth.uid()
  or public.can_view_class_profile(id)
);

-- Allow signed-in users to run these operations. The policies above still
-- control which rows they can access.
revoke all on table public.classes, public.class_members from anon, authenticated;
grant select, insert, update on public.classes to authenticated;
grant select, insert on public.class_members to authenticated;
grant update (creature) on public.class_members to authenticated;

-- Let signed-in users call the access-check functions; block anonymous users.
revoke all on function public.is_class_member(uuid) from public, anon;
revoke all on function public.is_class_staff(uuid) from public, anon;
revoke all on function public.can_view_class_profile(uuid) from public, anon;
grant execute on function public.is_class_member(uuid) to authenticated;
grant execute on function public.is_class_staff(uuid) to authenticated;
grant execute on function public.can_view_class_profile(uuid) to authenticated;
