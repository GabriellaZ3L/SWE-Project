-- Resets the backend
-- Remove announcement read records and posts before rebuilding the rest of the schema.
drop table if exists public.announcement_reads cascade;
drop table if exists public.announcements cascade;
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
