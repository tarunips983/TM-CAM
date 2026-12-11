-- TM&CAM application tables. The Express API authenticates existing staff accounts.
create table if not exists public.tmcam_actions (
  id uuid primary key, kind text not null, title text not null, pr_no text,
  owner_section text, due_date date, notes text, completed boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.tmcam_transitions (
  id bigint generated always as identity primary key, record_id bigint not null,
  stage text not null, destination text, actor text, changed_at timestamptz not null default now()
);
create index if not exists tmcam_history_record on public.tmcam_transitions(record_id,id desc);
create table if not exists public.tmcam_codes (
  email text not null, purpose text not null, digest text not null, password_hash text,
  expires_at timestamptz not null, attempts integer not null default 0, primary key(email,purpose)
);
alter table public.tmcam_actions enable row level security;
alter table public.tmcam_transitions enable row level security;
alter table public.tmcam_codes enable row level security;
revoke all on public.tmcam_actions, public.tmcam_transitions, public.tmcam_codes from public,anon,authenticated;
grant select,insert,update on public.tmcam_actions to service_role;
grant select,insert on public.tmcam_transitions to service_role;
grant select,insert,update,delete on public.tmcam_codes to service_role;
grant usage on sequence public.tmcam_transitions_id_seq to service_role;

create or replace function public.tmcam_finish_code(p_email text,p_purpose text,p_digest text,p_new_hash text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare challenge public.tmcam_codes%rowtype;
begin
  select * into challenge from public.tmcam_codes where email=p_email and purpose=p_purpose for update;
  if not found or challenge.expires_at <= now() or challenge.attempts >= 5 then return false; end if;
  if challenge.digest <> p_digest then
    update public.tmcam_codes set attempts=attempts+1 where email=p_email and purpose=p_purpose;
    return false;
  end if;
  if p_purpose='register' then
    insert into public.users(email,password_hash) values(p_email,challenge.password_hash);
  elsif p_purpose='reset' and p_new_hash is not null then
    update public.users set password_hash=p_new_hash where email=p_email;
    if not found then return false; end if;
  else return false;
  end if;
  delete from public.tmcam_codes where email=p_email and purpose=p_purpose;
  return true;
end $$;
revoke all on function public.tmcam_finish_code(text,text,text,text) from public,anon,authenticated;
grant execute on function public.tmcam_finish_code(text,text,text,text) to service_role;

create or replace function public.tmcam_log_transition() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.pr_status is distinct from old.pr_status then
    insert into public.tmcam_transitions(record_id,stage,destination,actor)
    values(new.id,new.pr_status,new.pending_with,new.last_updated_by);
  end if;
  return new;
end $$;
create or replace trigger tmcam_log_transition after update of pr_status on public.records
for each row execute function public.tmcam_log_transition();
