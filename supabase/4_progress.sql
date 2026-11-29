-- Stores achievements
 create table public.achievements(
  name text primary key,
  description text not null,
  level_up integer not null
 );

-- The achievements that are stored
 insert into public.achievements (name, description, level_up) values
 ('First Step', 'Earn your first point', 1),
 ('Sprouting', 'Level up your creature to its first stage', 100),
 ('Buddy', 'Level up your creature to its second stage', 300),
 ('Champion', 'Level up your creature to its final stage', 600);

-- Consecutive UTC days with at least one on-time task completion
-- Yesterday keeps the streak active until the end of the current UTC day
create function public.current_streak()
returns integer
language sql
stable
as $$
  with activity_days as (
    select distinct (c.completed_at at time zone 'UTC')::date as activity_date
    from public.completion c
    join public.tasks t on t.id = c.task_id
    where c.user_id = auth.uid()
      and c.completed_at <= t.due_at
  ),
  numbered_days as (
    select
      activity_date,
      activity_date - row_number() over (order by activity_date)::integer as streak_group
    from activity_days
  ),
  streak_groups as (
    select streak_group, count(*)::integer as streak_length, max(activity_date) as last_active
    from numbered_days
    group by streak_group
  )
  select coalesce(
    max(streak_length) filter (
      where last_active >= (now() at time zone 'UTC')::date - 1
    ),
    0
  )::integer
  from streak_groups;
$$;

-- Points view
 create view public.user_progress with (security_invoker = true) as
 select
  p.display_name,
  p.creature,
  coalesce(sum(c.points_given), 0) as points,
  count(c.task_id) as tasks_done,
  p.role,
  public.current_streak() as current_streak
 from public.profiles p
 left join public.completion c on c.user_id= p.id where p.id= auth.uid()
 group by p.id;

-- Achievement view
 create view public.user_achievements with (security_invoker = true) as
 select
  a.name,
  a.description,
  a.level_up,
 (select points from public.user_progress) >= a.level_up as earned from public.achievements a;
