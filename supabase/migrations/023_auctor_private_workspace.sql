create table public.auctor_workspace_grants (
  digest text primary key check (length(digest) = 64),
  owner_id text not null,
  challenge text,
  expires_at timestamptz not null
);
create table public.auctor_workspace_records (
  owner_id text not null,
  kind text not null check (kind in ('report','poam','emass','upload')),
  item_id text not null check (length(item_id) between 1 and 120),
  title text not null check (length(title) between 1 and 255),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 2000000),
  revision integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  primary key (owner_id,kind,item_id)
);
alter table public.auctor_workspace_grants enable row level security;
alter table public.auctor_workspace_records enable row level security;
revoke all on table public.auctor_workspace_grants, public.auctor_workspace_records from public, anon, authenticated;
grant select,insert,update,delete on public.auctor_workspace_grants, public.auctor_workspace_records to service_role;
create index auctor_workspace_records_expiry on public.auctor_workspace_records(expires_at);
create index auctor_workspace_grants_expiry on public.auctor_workspace_grants(expires_at);
create extension if not exists pg_cron;
select cron.schedule('auctor-workspace-expiry','*/10 * * * *',
  $$delete from public.auctor_workspace_grants where expires_at <= now();
    delete from public.auctor_workspace_records where expires_at <= now();$$);
