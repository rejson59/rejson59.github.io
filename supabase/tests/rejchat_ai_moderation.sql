-- Zgody serwerowej AI: bez wpisu z funkcji AI tekst regułowo zablokowany jest odrzucany,
-- z aktualną zgodą dla konta i treści wiadomość przechodzi, drugie użycie tej samej zgody nie działa.
-- Test działa w transakcji i cofa dane. Treść jest celowo długa, żeby nie uruchamiało separatora fragmentów zamiast zgody.
begin;
do $$ declare a uuid:=gen_random_uuid(); h text; d uuid; begin
  h:=encode(extensions.digest('kurwa testowo, ale bez złośliwości wobec nikogo','sha256'),'hex');
  insert into public.community_users(id,username,pin_hash) values(a,'T'||substr(replace(a::text,'-',''),1,20),'test');

  if public.rejchat_ai_allowance_ok(a,'kurwa testowo, ale bez złośliwości wobec nikogo') then raise exception 'Zgoda pojawiła się bez decyzji AI'; end if;

  insert into public.rejchat_ai_decisions(user_id,feature,input_sha256,excerpt,rule_matches,verdict,confidence,category,reason,model)
   values(a,'filter',h,'kurwa testowo, ale bez złośliwości wobec nikogo','["kurw"]'::jsonb,'allow',0.91,'context','test','test-model') returning id into d;
  insert into public.rejchat_ai_allowances(user_id,content_sha256,decision_id,expires_at) values(a,h,d,clock_timestamp()+interval '5 minutes');

  insert into public.community_chat(author_id,author_name,content,room) select a,username,'kurwa testowo, ale bez złośliwości wobec nikogo','general' from public.community_users where id=a;

  begin
    insert into public.community_chat(author_id,author_name,content,room) select a,username,'kurwa testowo, ale bez złośliwości wobec nikogo','general' from public.community_users where id=a;
    raise exception 'Ta sama zgoda została użyta drugi raz';
  exception when raise_exception then
    if sqlerrm not like 'Treść zawiera niedozwoloną frazę%' then raise; end if;
  end;

  if public.rejchat_ai_allowance_ok(a,'tekst bez zgody') then raise exception 'Zgoda działa dla innej treści'; end if;
end $$;
rollback;
