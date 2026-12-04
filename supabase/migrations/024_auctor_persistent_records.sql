select cron.schedule('auctor-workspace-expiry', '*/10 * * * *',
  $$delete from public.auctor_workspace_grants where expires_at <= now()$$);
-- Saved reports, POA&Ms, drafts and upload records have no time-based expiry.
alter table public.auctor_workspace_records drop column expires_at;
