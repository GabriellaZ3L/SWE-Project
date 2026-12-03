-- Stores announcements with a course label. The course is not linked to a class table yet.
create table public.announcements (
  id integer generated always as identity primary key,
  course text not null,
  title text not null,
  body text not null,
  author_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  pinned boolean not null default false
);

-- Stores read status per user so one person's action does not mark a post read for everyone.
create table public.announcement_reads (
  announcement_id integer not null references public.announcements(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

-- Enables row level security so every query must match a policy below.
alter table public.announcements enable row level security;
alter table public.announcement_reads enable row level security;

-- Drops old policies if they exist
drop policy if exists "announcements_select_authenticated" on public.announcements;
drop policy if exists "announcements_insert_staff" on public.announcements;
drop policy if exists "announcements_update_own_staff" on public.announcements;
drop policy if exists "announcements_delete_own_staff" on public.announcements;
drop policy if exists "announcement_reads_select_own" on public.announcement_reads;
drop policy if exists "announcement_reads_insert_own" on public.announcement_reads;
drop policy if exists "announcement_reads_update_own" on public.announcement_reads;

-- Any signed-in user can read announcements.
create policy "announcements_select_authenticated"
on public.announcements
for select
to authenticated
using (true);

-- Only professors and TAs can create posts, and they must be recorded as the author.
create policy "announcements_insert_staff"
on public.announcements
for insert
to authenticated
with check (
  author_id = auth.uid()
  and public.user_role() in ('professor', 'ta')
);

-- Staff can edit only announcements they authored.
-- USING checks the existing row; WITH CHECK validates the row after the edit.
create policy "announcements_update_own_staff"
on public.announcements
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

-- Staff can delete only announcements they authored.
create policy "announcements_delete_own_staff"
on public.announcements
for delete
to authenticated
using (
  author_id = auth.uid()
  and public.user_role() in ('professor', 'ta')
);

-- Users can only view and change their own read-status records.
create policy "announcement_reads_select_own"
on public.announcement_reads
for select
to authenticated
using (user_id = auth.uid());

create policy "announcement_reads_insert_own"
on public.announcement_reads
for insert
to authenticated
with check (user_id = auth.uid());

create policy "announcement_reads_update_own"
on public.announcement_reads
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Grant the required table operations; RLS policies still control which rows are accessible.
revoke all on table public.announcements from anon, authenticated;
revoke all on table public.announcement_reads from anon, authenticated;

grant select, insert, update, delete on table public.announcements to authenticated;
grant select, insert, update on table public.announcement_reads to authenticated;

-- Allows generated announcement IDs to be created during inserts.
grant usage, select on sequence public.announcements_id_seq to authenticated;
