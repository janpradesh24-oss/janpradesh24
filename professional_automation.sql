-- JANPRADESH 24 NEWS — OPTIONAL AUTOMATIC SCHEDULED PUBLISHING
-- Run once in Supabase SQL Editor AFTER professional_upgrade.sql.
-- This is additive. It does not modify or delete existing news.
-- Requires the pg_cron extension to be available/enabled in this Supabase project.

create or replace function public.publish_due_news_scheduled()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare changed integer;
begin
  update public.news_posts
     set is_published = true,
         scheduled_at = null,
         updated_at = now()
   where is_published = false
     and deleted_at is null
     and scheduled_at is not null
     and scheduled_at <= now();
  get diagnostics changed = row_count;
  return changed;
end;
$$;

-- Only the database scheduler/owner should execute this function.
revoke all on function public.publish_due_news_scheduled() from public, anon, authenticated;

do $$
declare
  existing_job bigint;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      create extension pg_cron;
    exception when others then
      raise notice 'pg_cron could not be enabled automatically. Enable it in Supabase Dashboard > Database > Extensions, then rerun this file.';
      return;
    end;
  end if;

  if to_regnamespace('cron') is null then
    raise notice 'pg_cron schema is unavailable. Enable pg_cron in Supabase Dashboard and rerun this file.';
    return;
  end if;

  select jobid into existing_job
    from cron.job
   where jobname = 'janpradesh24-publish-due-news'
   limit 1;

  if existing_job is not null then
    perform cron.unschedule(existing_job);
  end if;

  perform cron.schedule(
    'janpradesh24-publish-due-news',
    '* * * * *',
    'select public.publish_due_news_scheduled();'
  );
  raise notice 'Janpradesh 24 scheduled publishing job installed: every minute.';
end;
$$;
