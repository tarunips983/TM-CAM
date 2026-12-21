-- Exact field comparisons only. Standalone documents and free text never reserve register numbers.
create or replace function public.tmcam_pdf_register(kind text, refno text, estimate_no text, payload jsonb, actor_name text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  k text:=case when kind='PO' then 'PO' when coalesce(refno,'')<>'' then 'PR' else 'Estimate' end;
  n text:=case when k='Estimate' then estimate_no else refno end;
  rec_id text;
  hit text;
  b uuid;
begin
 if kind is null or kind not in ('PR','PO','Estimates') or n is null or
    (k in ('PR','PO') and n !~ '^[0-9]{6,14}$') or
    (k='Estimate' and (kind<>'Estimates' or n !~ '^[A-Za-z0-9][A-Za-z0-9./_-]{0,79}$')) then raise exception 'invalid register number'; end if;
 rec_id:=case when kind='Estimates' then 'Estimate-'||k||'-' else k||'-' end||lower(n);
 perform pg_advisory_xact_lock(hashtextextended(k||':'||lower(n),0));
 if kind='Estimates' and coalesce(estimate_no,'')<>'' and k='PR' then
   perform pg_advisory_xact_lock(hashtextextended('Estimate:'||lower(estimate_no),0));
 end if;
 select case when s.body->>'bin'='true' then 'Recycle bin' else s.body->>'type' end into hit
 from public.tmcam_smart_current s where s.id=rec_id or
 (s.body->>'type' in ('Indents','Estimates','PR','PO','AMC') and (
  (k='PR' and btrim(coalesce(nullif(s.body->>'PR number',''),case when s.body->>'type'='PR' then s.body->>'Ref' end))=n)
  or (k='PO' and btrim(coalesce(nullif(s.body->>'PO number',''),case when s.body->>'type'='PO' then s.body->>'Ref' end))=n)
  or (kind='Estimates' and coalesce(estimate_no,'')<>'' and s.body->>'type'='Estimates' and lower(btrim(s.body->>'Ref'))=lower(estimate_no))
 )) limit 1;
 if hit is null and exists(select from public.records r where r.is_deleted is not true and
    ((k='PR' and btrim(r.pr_no::text)=n) or (k='PO' and btrim(r.po_no::text)=n))) then hit:='Indents'; end if;
 if hit is null and exists(select from public.estimates e where e.is_deleted is not true and
    ((k='PR' and btrim(e."prNo"::text)=n) or (k='PO' and btrim(e."poNo"::text)=n) or
    (kind='Estimates' and coalesce(estimate_no,'')<>'' and lower(btrim(e."estimateNo"::text))=lower(estimate_no)))) then hit:='Estimates'; end if;
 if hit is not null then return jsonb_build_object('result','Already exists','register',hit); end if;
 if payload is null then return jsonb_build_object('result','New'); end if;
 if payload->>'type' is distinct from kind or nullif(btrim(payload->>'Title'),'') is null
 or (k in ('PR','PO') and payload->>(k||' number') is distinct from n)
 or (kind='Estimates' and coalesce(payload->>'Ref','')<>coalesce(estimate_no,''))
 or (kind<>'Estimates' and payload->>'Ref' is distinct from n)
 or payload#>>'{files,0,key}' is null then raise exception 'invalid PDF data'; end if;
 b:=public.tmcam_save_batch(jsonb_build_array(jsonb_build_object('id',rec_id,'version',0,'body',payload)),actor_name);
 return jsonb_build_object('result','Saved','id',rec_id,'batch',b);
end $$;
revoke all on function public.tmcam_pdf_register(text,text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.tmcam_pdf_register(text,text,text,jsonb,text) to service_role;
