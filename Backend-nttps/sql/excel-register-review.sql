alter table public.estimates
  add column if not exists "estimateAmount" text,
  add column if not exists "poAmount" text,
  add column if not exists "eOfficeRef" text;

-- Copy the values already retained by the original import into the new register fields.
with parsed as (
  select l.target_id,
    max(v.value) filter (where regexp_replace(lower(v.key),'[^a-z]','','g')='eofficeref') as office_reference,
    max(v.value) filter (where l.sheet='Sheet1' and regexp_replace(lower(v.key),'[^a-z]','','g') in ('estimateamount','estimsteamount')) as estimate_amount,
    max(v.value) filter (where l.sheet='Sheet1' and regexp_replace(lower(v.key),'[^a-z]','','g')='poamount') as po_amount
  from public.tmcam_excel_links l
  cross join lateral jsonb_each_text(l.source_values) v
  where l.target_kind='estimates'
  group by l.target_id
)
update public.estimates e set
  "estimateAmount"=coalesce(e."estimateAmount",p.estimate_amount),
  "poAmount"=coalesce(e."poAmount",p.po_amount),
  "eOfficeRef"=coalesce(e."eOfficeRef",p.office_reference)
from parsed p where e.id=p.target_id and (
  (e."estimateAmount" is null and p.estimate_amount is not null) or
  (e."poAmount" is null and p.po_amount is not null) or
  (e."eOfficeRef" is null and p.office_reference is not null)
);

create or replace function public.tmcam_review_register(p_sheets jsonb,p_actor text,p_preview boolean,p_expected text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  sheet jsonb; row_data jsonb; fields jsonb; refs text[];
  sheet_name text; sheet_kind text; key_namespace text;
  chosen_kind text; chosen_id bigint;
  added integer; skipped integer; linked integer; position integer := 0;
  was_added boolean; changed integer; report jsonb := '[]'::jsonb;
  draft_id bigint := 0;
  row_index integer := 0;
  decision text; decisions jsonb;
begin
  if not p_preview then
    perform pg_advisory_xact_lock(50612809);
    lock table public.records,public.estimates in share row exclusive mode;
  end if;
  create temporary table tmcam_import_decisions (
    ordinal integer, sheet text, source_row integer, add_record boolean, destination text
  ) on commit drop;
  create temporary table tmcam_register_keys (
    namespace text, ref text, kind text, target_id bigint, archived boolean, import_order integer not null default 0
  ) on commit drop;
  create index on tmcam_register_keys(namespace,ref);
  insert into pg_temp.tmcam_register_keys(namespace,ref,kind,target_id,archived)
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
    if not p_preview then
      insert into public.tmcam_excel_sheets(name,label,kind,position,columns)
      values(sheet_name,sheet->>'label',sheet_kind,position,sheet->'columns')
      on conflict(name) do update set label=excluded.label, kind=excluded.kind,
        position=excluded.position, columns=excluded.columns;
    end if;
    for row_data in select * from jsonb_array_elements(sheet->'rows') loop
      fields := row_data->'fields';
      refs := array(select * from public.tmcam_register_references(row_data->>'raw'));
      if cardinality(refs)=0 then continue; end if;
      select k.kind,k.target_id into chosen_kind,chosen_id
        from pg_temp.tmcam_register_keys k
        where k.namespace=key_namespace and k.ref=any(refs)
        order by k.archived, (k.kind=sheet_kind) desc, k.import_order, k.kind, k.target_id desc limit 1;
      was_added := not found;
      row_index := row_index+1;
      insert into pg_temp.tmcam_import_decisions values
        (row_index,sheet_name,(row_data->>'row')::integer,was_added,coalesce(chosen_kind,sheet_kind));

      if was_added then
        chosen_kind := sheet_kind;
        if p_preview then
          draft_id := draft_id-1;
          chosen_id := draft_id;
        elsif sheet_kind='indents' then
          insert into public.records (pr_no,pr_date,work_name,amount,budget_head,po_no,pr_date2,firm_name,
                                      division_label,page_no,remarks,high_value_spares,record_type,is_deleted,last_updated_by)
            values (row_data->>'raw',fields->>'pr_date',fields->>'work_name',(fields->>'amount')::numeric,
                    fields->>'budget_head',fields->>'po_no',fields->>'pr_date2',fields->>'firm_name',
                    fields->>'division_label',fields->>'page_no',fields->>'remarks',fields->>'high_value_spares',
                    'PR',false,p_actor)
            returning id into chosen_id;
        elsif sheet_kind='estimates' then
          insert into public.estimates ("prNo",description,division,"estimateNo",tspec,contractor,"poNo","grossAmount",
                                        "netAmount","loaNo","billingDoc","mbookNo","regPg","backCharging",dates,loa2,
                                        "estimateAmount","poAmount","eOfficeRef",is_deleted)
            values (row_data->>'raw',fields->>'description',fields->>'division',fields->>'estimateNo',
                    fields->>'tspec',fields->>'contractor',fields->>'poNo',fields->>'grossAmount',
                    fields->>'netAmount',fields->>'loaNo',fields->>'billingDoc',fields->>'mbookNo',
                    fields->>'regPg',fields->>'backCharging',fields->>'dates',fields->>'loa2',
                    coalesce(fields->>'estimateAmount',fields->>'amount'),fields->>'poAmount',fields->>'eOfficeRef',false)
            returning id into chosen_id;
        else
          insert into public.tmcam_excel_extra(kind,reference,fields)
            values(sheet_kind,row_data->>'raw',fields)
            returning id into chosen_id;
        end if;
        insert into pg_temp.tmcam_register_keys
          select key_namespace,ref,chosen_kind,chosen_id,false,row_index from unnest(refs) ref;
        added := added+1;
      else
        skipped := skipped+1;
      end if;

      if not p_preview then
        insert into public.tmcam_excel_links(sheet,target_kind,target_id,source_row,source_values)
        values(sheet_name,chosen_kind,chosen_id,(row_data->>'row')::integer,
               case when was_added then row_data->'values'
                 else (select jsonb_object_agg(c->>'label',row_data->'values'->(c->>'label'))
                       from jsonb_array_elements(sheet->'columns') c
                       where (c->>'key' is null or c->>'key' in ('amount','estimateAmount','poAmount','eOfficeRef','officer','sap','sanction'))
                         and row_data->'values' ? (c->>'label')) end)
        on conflict do nothing;
      get diagnostics changed = row_count;
      if not was_added then linked := linked+changed; end if;
      end if;
    end loop;
    report := report || jsonb_build_array(jsonb_build_object(
      'sheet',sheet_name,'label',sheet->>'label','kind',sheet_kind,'added',added,'skipped',skipped,
      'linked',linked,'missing',sheet->'missing'));
  end loop;
  select coalesce(jsonb_agg(jsonb_build_array(d.sheet,d.source_row,d.add_record,d.destination) order by d.ordinal),'[]'::jsonb)
    into decisions from pg_temp.tmcam_import_decisions d;
  decision := md5(decisions::text);
  if p_preview then
    return jsonb_build_object('report',report,'decisions',decisions,'decision',decision);
  end if;
  if p_expected is distinct from decision then
    raise exception 'REGISTER_REVIEW_STALE' using errcode='P0001';
  end if;
  return jsonb_build_object('report',report);
end;
$$;

revoke all on function public.tmcam_review_register(jsonb,text,boolean,text) from public,anon,authenticated;
grant execute on function public.tmcam_review_register(jsonb,text,boolean,text) to service_role;
