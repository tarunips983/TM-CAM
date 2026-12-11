create or replace function public.tmcam_assign_amc(p_year text,p_estimate_id bigint)
returns boolean language plpgsql security invoker set search_path='' as $$
declare
  estimate_pr text;
  sheet_name text := 'AMC ' || p_year;
  added integer;
begin
  if p_year is null or p_year !~ '^20[0-9]{2}-[0-9]{2}$' then
    raise exception 'AMC_YEAR_INVALID' using errcode='22023';
  end if;
  if (substring(p_year,1,4)::integer + 1) % 100 <> substring(p_year,6,2)::integer then
    raise exception 'AMC_YEAR_INVALID' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(50612809);
  select "prNo" into estimate_pr from public.estimates
    where id=p_estimate_id and is_deleted is not true for share;
  if not found or not exists (select 1 from public.tmcam_register_references(estimate_pr)) then
    raise exception 'AMC_ESTIMATE_NOT_FOUND' using errcode='22023';
  end if;

  -- Check for this PR across every spelling of the AMC financial-year sheet.
  if exists (
    select 1 from public.tmcam_excel_links l
    left join public.estimates e on l.target_kind='estimates' and e.id=l.target_id and e.is_deleted is not true
    left join public.records i on l.target_kind='indents' and i.id=l.target_id and i.is_deleted is not true
    cross join lateral public.tmcam_register_references(coalesce(e."prNo",i.pr_no)) r
    where regexp_replace(regexp_replace(lower(l.sheet),'[^a-z0-9]','','g'),'^amcfy','amc') in (
      'amc'||replace(p_year,'-',''),'amc'||replace(substring(p_year,3),'-',''),
      'amc'||substring(p_year,1,4)||'20'||substring(p_year,6,2)
    )
    and r in (select public.tmcam_register_references(estimate_pr))
  ) then
    return false;
  end if;

  insert into public.tmcam_excel_sheets(name,label,kind,position,columns)
    values(sheet_name,sheet_name,'estimates',1000,'[
      {"label":"PR No","key":"prNo"},{"label":"Description of the work","key":"description"},
      {"label":"Division","key":"division"},{"label":"Estimate sanction no.","key":"estimateNo"},
      {"label":"Estimate amount","key":"estimateAmount"},{"label":"Gross amount","key":"grossAmount"},
      {"label":"PO No","key":"poNo"},{"label":"Contractor","key":"contractor"},
      {"label":"Commencement and completion dates","key":"dates"}
    ]'::jsonb)
    on conflict(name) do nothing;
  insert into public.tmcam_excel_links(sheet,target_kind,target_id,source_row)
    select sheet_name,'estimates',p_estimate_id,coalesce(max(l.source_row),0)+1
    from public.tmcam_excel_links l where l.sheet=sheet_name
    on conflict do nothing;
  get diagnostics added=row_count;
  return added=1;
end;
$$;
revoke all on function public.tmcam_assign_amc(text,bigint) from public,anon,authenticated;
grant execute on function public.tmcam_assign_amc(text,bigint) to service_role;
