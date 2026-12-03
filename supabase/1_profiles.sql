create type public.account_type as enum('student', 'professor', 'ta');
create type public.class_role as enum ('student', 'ta');

create table public.creature_options (
  id text primary key,
  display_name text not null unique
);

insert into public.creature_options (id, display_name)
values ('monster', 'Monster');

insert into public.creature_options (id, display_name)
values
  ('cat', 'Cat'),
  ('creature2', 'Creature 2'),
  ('creature3', 'Creature 3')
on conflict (id) do update
  set display_name = excluded.display_name;

-- Profile creation 
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check(char_length(trim(display_name)) between 1 and 25),
  role public.account_type not null default 'student' check(role in ('student', 'professor', 'ta')),
  creature text not null default 'monster' references public.creature_options(id)
);

grant select on public.creature_options to authenticated;

-- Assigns user role
create function public.user_role() 
returns public.account_type
language sql
as $$ 
  select role from public.profiles where id= auth.uid()
$$;

create function public.set_creature(creature_choice text)
returns text
language sql
security definer
set search_path = ''
as $$
  update public.profiles
  set creature = creature_choice
  where id = auth.uid()
    and exists (
      select 1
      from public.creature_options
      where id = creature_choice
    )
  returning creature;
$$;

revoke all on function public.set_creature(text) from public;
grant execute on function public.set_creature(text) to authenticated;
