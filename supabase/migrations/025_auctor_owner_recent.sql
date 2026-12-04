create index auctor_workspace_owner_recent on public.auctor_workspace_records
  (owner_id, updated_at desc, kind, item_id);
