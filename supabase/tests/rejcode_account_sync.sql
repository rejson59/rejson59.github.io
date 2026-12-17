-- Projekty są prywatne dla tokenu konta, tworzone i aktualizowane atomowo.
begin;
do $$
declare
  a uuid:=gen_random_uuid();
  b uuid:=gen_random_uuid();
  ta text:=gen_random_uuid()::text;
  tb text:=gen_random_uuid()::text;
  archive text:=encode(decode('504b030401020304','hex'),'base64');
  saved jsonb;
  project_id uuid;
  version_at timestamptz;
  item jsonb;
begin
  insert into public.community_users(id,username,pin_hash)
  values(a,'C'||substr(replace(a::text,'-',''),1,20),'test'),
        (b,'C'||substr(replace(b::text,'-',''),1,20),'test');
  insert into public.community_sessions(token_hash,user_id)
  values(encode(extensions.digest('rejson_comm_sess_v1:'||ta,'sha256'),'hex'),a),
        (encode(extensions.digest('rejson_comm_sess_v1:'||tb,'sha256'),'hex'),b);

  saved:=public.rejcode_project_save(ta,null,null,'workspace',archive);
  project_id:=(saved->>'id')::uuid;
  version_at:=(saved->>'updated_at')::timestamptz;
  item:=public.rejsejf_get(ta,project_id);
  if item->>'title'<>'RejCode - workspace.zip' or item->>'content'<>archive then
    raise exception 'new account project not readable';
  end if;
  if jsonb_array_length(public.rejsejf_list(tb))<>0 then raise exception 'project leaked to another account'; end if;
  begin
    perform public.rejcode_project_save(tb,project_id,version_at,'stolen',archive);
    raise exception 'cross-account update accepted';
  exception when raise_exception then
    if sqlerrm='cross-account update accepted' then raise; end if;
  end;

  saved:=public.rejcode_project_save(ta,project_id,version_at,'workspace',archive);
  if (saved->>'id')::uuid<>project_id then raise exception 'update replaced project id'; end if;
  begin
    perform public.rejcode_project_save(ta,project_id,version_at,'stale',archive);
    raise exception 'stale concurrent update accepted';
  exception when raise_exception then
    if sqlerrm='stale concurrent update accepted' then raise; end if;
  end;
  if has_table_privilege('anon','public.rejsejf_items','SELECT') then raise exception 'anon can read stored projects directly'; end if;
  if not has_function_privilege('anon','public.rejcode_project_save(text,uuid,timestamp with time zone,text,text)','EXECUTE') then raise exception 'RPC not executable'; end if;
end $$;
rollback;
