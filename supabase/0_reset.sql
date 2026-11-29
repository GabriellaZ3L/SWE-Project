-- Resets the backend
drop type if exists public.account_type cascade;
drop type if exists public.class_role cascade;
drop table if exists public.profiles cascade;
drop table if exists public.creature_options cascade;
drop function if exists public.user_role cascade;
drop function if exists public.set_creature cascade;
drop function if exists public.current_streak cascade;
drop table if exists public.tasks cascade;
drop table if exists public.completion cascade;
drop function if exists public.complete_task cascade;
drop table if exists public.achievements cascade;
drop view if exists public.user_progress cascade;
drop view if exists public.user_achievements cascade;
