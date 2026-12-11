create table if not exists public.tmcam_excel_sheets (
  name text primary key,
  label text not null,
  kind text not null check (kind in ('indents','estimates','temporary','vendors')),
  position integer not null,
  columns jsonb not null
);
create table if not exists public.tmcam_excel_extra (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('temporary','vendors')),
  reference text not null,
  fields jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists public.tmcam_excel_links (
  sheet text not null references public.tmcam_excel_sheets(name),
  target_kind text not null,
  target_id bigint not null,
  source_row integer not null,
  source_values jsonb,
  primary key (sheet,target_kind,target_id)
);
alter table public.tmcam_excel_sheets enable row level security;
alter table public.tmcam_excel_extra enable row level security;
alter table public.tmcam_excel_links enable row level security;
revoke all on public.tmcam_excel_sheets,public.tmcam_excel_extra,public.tmcam_excel_links from public,anon,authenticated;
grant select,insert,update on public.tmcam_excel_sheets to service_role;
grant select,insert on public.tmcam_excel_extra,public.tmcam_excel_links to service_role;
grant usage on sequence public.tmcam_excel_extra_id_seq to service_role;

create or replace function public.tmcam_register_references(p_value text)
returns setof text language sql immutable set search_path='' as $$
  select distinct coalesce(nullif(ltrim(m[1],'0'),''),'0')
  from regexp_matches(coalesce(p_value,''),'(?<![\d.])(\d{6,})(?![\d.])','g') m;
$$;

create or replace function public.tmcam_import_register(p_sheets jsonb,p_actor text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  sheet jsonb; row_data jsonb; fields jsonb; refs text[];
  sheet_name text; sheet_kind text; key_namespace text;
  chosen_kind text; chosen_id bigint;
  added integer; skipped integer; linked integer; position integer := 0;
  was_added boolean; changed integer; report jsonb := '[]'::jsonb;
begin
  perform pg_advisory_xact_lock(50612809);
  lock table public.records,public.estimates in share row exclusive mode;
  create temporary table tmcam_register_keys (
    namespace text, ref text, kind text, target_id bigint, archived boolean
  ) on commit drop;
  create index on tmcam_register_keys(namespace,ref);
  insert into pg_temp.tmcam_register_keys
    select 'pr',r,'indents',t.id,t.is_deleted is true from public.records t cross join lateral public.tmcam_register_references(t.pr_no) r
    union all
    select 'pr',r,'estimates',t.id,t.is_deleted is true from public.estimates t cross join lateral public.tmcam_register_references(t."prNo") r
    union all
    select case when t.kind='vendors' then 'vendor' else 'pr' end,r,t.kind,t.id,false
    from public.tmcam_excel_extra t cross join lateral public.tmcam_register_references(t.reference) r;

  for sheet in select * from jsonb_array_elements(p_sheets) loop
    position := position+1;
    sheet_name := sheet->>'name';
    sheet_kind := sheet->>'kind';
    key_namespace := case when sheet_kind='vendors' then 'vendor' else 'pr' end;
    added := 0; skipped := 0; linked := 0;
    insert into public.tmcam_excel_sheets(name,label,kind,position,columns)
      values(sheet_name,sheet->>'label',sheet_kind,position,sheet->'columns')
      on conflict(name) do update set label=excluded.label, kind=excluded.kind,
        position=excluded.position, columns=excluded.columns;
    for row_data in select * from jsonb_array_elements(sheet->'rows') loop
      fields := row_data->'fields';
      refs := array(select * from public.tmcam_register_references(row_data->>'raw'));
      if cardinality(refs)=0 then continue; end if;
      select k.kind,k.target_id into chosen_kind,chosen_id
        from pg_temp.tmcam_register_keys k
        where k.namespace=key_namespace and k.ref=any(refs)
        order by k.archived, (k.kind=sheet_kind) desc, k.target_id desc limit 1;
      was_added := not found;

      if was_added then
        chosen_kind := sheet_kind;
        if sheet_kind='indents' then
          insert into public.records (pr_no,pr_date,work_name,amount,budget_head,po_no,pr_date2,firm_name,
                                      division_label,page_no,remarks,high_value_spares,record_type,is_deleted,last_updated_by)
            values (row_data->>'raw',fields->>'pr_date',fields->>'work_name',(fields->>'amount')::numeric,
                    fields->>'budget_head',fields->>'po_no',fields->>'pr_date2',fields->>'firm_name',
                    fields->>'division_label',fields->>'page_no',fields->>'remarks',fields->>'high_value_spares',
                    'PR',false,p_actor)
            returning id into chosen_id;
        elsif sheet_kind='estimates' then
          insert into public.estimates ("prNo",description,division,"estimateNo",tspec,contractor,"poNo","grossAmount",
                                        "netAmount","loaNo","billingDoc","mbookNo","regPg","backCharging",dates,loa2,is_deleted)
            values (row_data->>'raw',fields->>'description',fields->>'division',fields->>'estimateNo',
                    fields->>'tspec',fields->>'contractor',fields->>'poNo',coalesce(fields->>'grossAmount',fields->>'amount'),
                    fields->>'netAmount',fields->>'loaNo',fields->>'billingDoc',fields->>'mbookNo',
                    fields->>'regPg',fields->>'backCharging',fields->>'dates',fields->>'loa2',false)
            returning id into chosen_id;
        else
          insert into public.tmcam_excel_extra(kind,reference,fields)
            values(sheet_kind,row_data->>'raw',fields)
            returning id into chosen_id;
        end if;
        insert into pg_temp.tmcam_register_keys
          select key_namespace,ref,chosen_kind,chosen_id,false from unnest(refs) ref;
        added := added+1;
      else
        skipped := skipped+1;
      end if;

      insert into public.tmcam_excel_links(sheet,target_kind,target_id,source_row,source_values)
        values(sheet_name,chosen_kind,chosen_id,(row_data->>'row')::integer,
               case when was_added then row_data->'values'
                 else (select jsonb_object_agg(c->>'label',row_data->'values'->(c->>'label'))
                       from jsonb_array_elements(sheet->'columns') c
                       where (c->>'key' is null or c->>'key' in ('amount','officer','sap','sanction'))
                         and row_data->'values' ? (c->>'label')) end)
        on conflict do nothing;
      get diagnostics changed = row_count;
      if not was_added then linked := linked+changed; end if;
    end loop;
    report := report || jsonb_build_array(jsonb_build_object(
      'sheet',sheet_name,'label',sheet->>'label','added',added,'skipped',skipped,
      'linked',linked,'missing',sheet->'missing'));
  end loop;
  return report;
end;
$$;

create or replace function public.tmcam_read_register(p_sheet text)
returns table (target_kind text,target_id bigint,source_row integer,source_values jsonb,fields jsonb)
language sql stable security invoker set search_path='' as $$
  select l.target_kind,l.target_id,l.source_row,l.source_values,
    coalesce(to_jsonb(i),to_jsonb(e),x.fields)
  from public.tmcam_excel_links l
  left join public.records i on l.target_kind='indents' and i.id=l.target_id and i.is_deleted is not true
  left join public.estimates e on l.target_kind='estimates' and e.id=l.target_id and e.is_deleted is not true
  left join public.tmcam_excel_extra x on l.target_kind=x.kind and x.id=l.target_id
  where l.sheet=p_sheet and (i.id is not null or e.id is not null or x.id is not null)
  order by l.source_row,l.target_kind,l.target_id;
$$;

revoke all on function public.tmcam_register_references(text),public.tmcam_import_register(jsonb,text),public.tmcam_read_register(text) from public,anon,authenticated;
grant execute on function public.tmcam_register_references(text),public.tmcam_import_register(jsonb,text),public.tmcam_read_register(text) to service_role;
