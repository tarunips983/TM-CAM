-- A separate Smart Office password never grants entry to a pre-existing Classic account.
create table public.tmcam_member_passwords(
 user_id bigint primary key references public.users(id) on delete cascade,
 password_hash text not null,
 changed_at timestamptz not null default now()
);
alter table public.tmcam_member_passwords enable row level security;
revoke all on public.tmcam_member_passwords from public,anon,authenticated;
grant select,insert,update on public.tmcam_member_passwords to service_role;

create function public.tmcam_finish_setup(p_email text,p_digest text,p_new_hash text,p_grants text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare
 member public.users%rowtype;
 current_grants text;
begin
 if nullif(p_new_hash,'') is null or nullif(p_digest,'') is null then return false; end if;
 perform 1 from public.tmcam_codes where email=p_email and purpose='member-setup'
  and digest=p_digest and expires_at>clock_timestamp() for update;
 if not found then return false; end if;
 select string_agg(id||'@'||version,'|' order by id collate "C") into current_grants
 from public.tmcam_smart_current where body->>'type'='Access' and body->>'Email'=p_email
 and body->>'Status'='Active' and coalesce(body->>'Division','')<>'' and coalesce(body->>'bin','false')='false';
 if current_grants is null or current_grants is distinct from p_grants then return false; end if;
 if exists(select from public.tmcam_owner where email=p_email) then return false; end if;
 select * into member from public.users where email=p_email for update;
 if not found then
  insert into public.users(email,password_hash,role,smart_only) values(p_email,p_new_hash,'viewer',true) on conflict(email) do nothing;
  if not found then return false; end if;
 elsif member.role is distinct from 'viewer' then return false;
 elsif member.smart_only then
  update public.users set password_hash=p_new_hash where id=member.id;
 else
  insert into public.tmcam_member_passwords(user_id,password_hash) values(member.id,p_new_hash)
    on conflict(user_id) do update set password_hash=excluded.password_hash,changed_at=now();
 end if;
 delete from public.tmcam_codes where email=p_email and purpose in ('member-setup','register');
 if member.smart_only then delete from public.tmcam_codes where email=p_email and purpose='reset'; end if;
 return true;
end $$;
revoke all on function public.tmcam_finish_setup(text,text,text,text) from public,anon,authenticated;
grant execute on function public.tmcam_finish_setup(text,text,text,text) to service_role;
