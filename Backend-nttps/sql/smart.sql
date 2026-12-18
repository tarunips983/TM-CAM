create table public.tmcam_smart_versions (
 id text not null check(length(id) between 1 and 150),
 version int not null check(version>0),
 actor text not null,
 changed timestamptz not null default now(),
 batch uuid not null,
 body jsonb not null check(jsonb_typeof(body)='object' and length(body->>'type')>0),
 primary key(id,version)
);
alter table public.tmcam_smart_versions enable row level security;
create index tmcam_batch on public.tmcam_smart_versions(batch);
create view public.tmcam_smart_current with (security_invoker=true) as
select distinct on(id) * from public.tmcam_smart_versions order by id,version desc;
revoke all on public.tmcam_smart_versions,public.tmcam_smart_current from public,anon,authenticated;
grant select,insert on public.tmcam_smart_versions to service_role;
grant select on public.tmcam_smart_current to service_role;
create function public.tmcam_save_batch(entries jsonb, editor text) returns uuid language plpgsql security invoker set search_path='' as $$
declare b uuid:=gen_random_uuid(); r jsonb; n integer;
begin
 if jsonb_array_length(entries) not between 1 and 10000 then raise exception 'invalid batch'; end if;
 for r in select value from jsonb_array_elements(entries) order by value->>'id' loop
 select coalesce(max(version),0) into n from public.tmcam_smart_versions where id=r->>'id';
 if n is distinct from (r->>'version')::int then raise exception 'stale'; end if;
 insert into public.tmcam_smart_versions(id,version,actor,batch,body) values(r->>'id',n+1,editor,b,r->'body');
 end loop;
 return b;
end $$;
revoke all on function public.tmcam_save_batch(jsonb,text) from public,anon,authenticated;
grant execute on function public.tmcam_save_batch(jsonb,text) to service_role;
insert into storage.buckets(id,name,public,file_size_limit) values('tmcam-smart-private','tmcam-smart-private',false,12582912);
