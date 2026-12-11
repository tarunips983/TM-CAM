alter table public.tmcam_actions add column if not exists record_id bigint;
create unique index if not exists tmcam_one_routing_action on public.tmcam_actions(record_id);
create or replace function public.tmcam_log_transition() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.pr_status is distinct from old.pr_status then
    insert into public.tmcam_transitions(record_id,stage,destination,actor)
      values(new.id,new.pr_status,new.pending_with,new.last_updated_by);
    if new.pr_status in ('Sent','Under review') then
      insert into public.tmcam_actions(id,record_id,kind,title,pr_no,owner_section,notes)
        values(gen_random_uuid(),new.id,'Follow-up','Review indent '||coalesce(new.pr_no,new.id::text),
               new.pr_no,new.pending_with,new.work_name)
        on conflict(record_id) do update set owner_section=excluded.owner_section,pr_no=excluded.pr_no,
          title=excluded.title,notes=excluded.notes,completed=false,updated_at=now();
    elsif new.pr_status='Completed' then
      update public.tmcam_actions set completed=true,updated_at=now() where record_id=new.id;
    end if;
  end if;
  return new;
end $$;
