-- Bind user management to the sole pre-existing admin, including their original email.
create table public.tmcam_owner (
 singleton boolean primary key default true check(singleton),
 account_id bigint not null references public.users(id),
 email text not null
);
alter table public.tmcam_owner enable row level security;
revoke all on public.tmcam_owner from public,anon,authenticated,service_role;
grant select on public.tmcam_owner to service_role;
do $$
begin
 if (select count(*) from public.users where role='admin')<>1 then raise exception 'Verify the workspace owner before setup'; end if;
 insert into public.tmcam_owner(account_id,email) select id,email from public.users where role='admin';
end $$;
alter table public.users add column smart_only boolean not null default false;

-- Check the current grant again when a code is redeemed. New members never get Classic access.
create or replace function public.tmcam_finish_code(p_email text,p_purpose text,p_digest text,p_new_hash text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare challenge public.tmcam_codes%rowtype;
begin
 select * into challenge from public.tmcam_codes where email=p_email and purpose=p_purpose for update;
 if not found or challenge.expires_at <= now() or challenge.attempts >= 5 then return false; end if;
 if challenge.digest is distinct from p_digest or p_digest is null then
  update public.tmcam_codes set attempts=attempts+1 where email=p_email and purpose=p_purpose;
  return false;
 end if;
 if p_new_hash is null then return false; end if;
 if p_purpose='register' then
  if not exists(select 1 from public.tmcam_smart_current where body->>'type'='Access'
   and body->>'Email'=p_email and body->>'Status'='Active' and coalesce(body->>'Division','')<>''
   and coalesce(body->>'bin','false')='false') then return false; end if;
  insert into public.users(email,password_hash,role,smart_only) values(p_email,p_new_hash,'viewer',true)
    on conflict(email) do nothing;
  if not found then return false; end if;
 elsif p_purpose='reset' then
  update public.users set password_hash=p_new_hash where email=p_email;
  if not found then return false; end if;
 else return false; end if;
 delete from public.tmcam_codes where email=p_email and purpose=p_purpose;
 return true;
end $$;
revoke all on function public.tmcam_finish_code(text,text,text,text) from public,anon,authenticated;
grant execute on function public.tmcam_finish_code(text,text,text,text) to service_role;
