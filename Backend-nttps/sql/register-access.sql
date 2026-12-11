-- These division registers are accessed through the authenticated service API.
alter table public.records enable row level security;
alter table public.estimates enable row level security;
alter table public.daily_progress enable row level security;
alter table public.cl_biodata enable row level security;
alter table public.file_transfers enable row level security;
alter table public.pr_remarks enable row level security;
alter table public.notes enable row level security;
alter table public.users enable row level security;
revoke all on public.records,public.estimates,public.daily_progress,public.cl_biodata,
  public.file_transfers,public.pr_remarks,public.notes,public.users from public,anon,authenticated;
grant select,insert,update,delete on public.records,public.estimates,public.daily_progress,public.cl_biodata,
  public.file_transfers,public.pr_remarks,public.notes,public.users to service_role;
