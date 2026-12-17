-- © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
-- RejCode: prywatne archiwa projektów w istniejącym magazynie RejSejf.
-- Dostęp wyłącznie przez token ogólnego konta; bez bezpośrednich uprawnień do tabel.

create or replace function public.rejcode_project_save(
  p_token text,
  p_id uuid,
  p_updated timestamptz,
  p_project_name text,
  p_content text
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  u uuid;
  data bytea;
  previous public.rejsejf_items;
  item public.rejsejf_items;
  own_size bigint;
  total_size bigint;
  used_size bigint;
  account_limit bigint;
begin
  select user_id into strict u
    from public.community_session_user(p_token);

  if p_project_name is null
     or char_length(btrim(p_project_name)) not between 1 and 32
     or p_project_name ~ '[[:cntrl:]/]'
     or position(chr(92) in p_project_name) > 0 then
    raise exception 'Nieprawidłowa nazwa projektu';
  end if;
  if p_content is null or length(p_content) > 6990508
     or p_content !~ '^[A-Za-z0-9+/]*={0,2}$' then
    raise exception 'Archiwum jest nieprawidłowe lub przekracza 5 MiB';
  end if;
  begin
    data := decode(p_content, 'base64');
  exception when others then
    raise exception 'Nie udało się odczytać archiwum';
  end;
  if octet_length(data) < 4 or octet_length(data) > 5242880
     or substring(data from 1 for 2) <> decode('504b', 'hex') then
    raise exception 'Nieprawidłowe archiwum ZIP lub limit 5 MiB został przekroczony';
  end if;

  if p_id is null then
    if p_updated is not null then raise exception 'Nieprawidłowa wersja projektu'; end if;
    -- RejSejf pilnuje limitu 200 elementów, 25 MiB na użytkownika,
    -- 150 MiB globalnie i wspólnego limitu profilu.
    return public.rejsejf_save(
      p_token,
      'file',
      'RejCode - ' || btrim(p_project_name) || '.zip',
      p_content,
      null,
      null
    );
  end if;

  if p_updated is null then raise exception 'Brakuje wersji archiwum'; end if;

  -- Ten sam zamek co rejsejf_save/delete: limity nie ścigają się przy zapisie.
  perform pg_advisory_xact_lock(hashtext('rejsejf_quota_v1'));

  select * into previous
    from public.rejsejf_items
   where id = p_id
     and owner_id = u
     and kind = 'file'
     and title like 'RejCode - %.zip'
   for update;
  if not found then raise exception 'Nie znaleziono projektu na tym koncie'; end if;
  if previous.updated_at <> p_updated then
    raise exception 'Projekt zmienił się na innym urządzeniu. Pobierz najnowszą wersję przed zapisem.';
  end if;

  select coalesce(sum(octet_length(content)), 0)
    into own_size from public.rejsejf_items where owner_id = u;
  select coalesce(sum(octet_length(content)), 0)
    into total_size from public.rejsejf_items;
  if own_size - octet_length(previous.content) + octet_length(data) > 26214400 then
    raise exception 'Limit 25 MiB RejSejfu na konto został osiągnięty';
  end if;
  if total_size - octet_length(previous.content) + octet_length(data) > 157286400 then
    raise exception 'Wspólne miejsce RejSejfu jest obecnie pełne';
  end if;

  select coalesce(quota_bytes, 262144000)
    into account_limit from public.community_users where id = u;
  used_size := public.profile_usage_bytes(u);
  if used_size - octet_length(previous.content) + octet_length(data) > coalesce(account_limit, 262144000) then
    raise exception 'Wspólny limit danych profilu został osiągnięty';
  end if;

  update public.rejsejf_items
     set title = 'RejCode - ' || btrim(p_project_name) || '.zip',
         content = data,
         updated_at = clock_timestamp()
   where id = p_id and owner_id = u
   returning * into item;

  return jsonb_build_object('id', item.id, 'updated_at', item.updated_at);
end;
$$;

revoke all on function public.rejcode_project_save(text, uuid, timestamptz, text, text) from public;
grant execute on function public.rejcode_project_save(text, uuid, timestamptz, text, text) to anon, authenticated;

comment on function public.rejcode_project_save(text, uuid, timestamptz, text, text) is
  'Creates or updates a RejCode ZIP archive in the authenticated user’s private RejSejf storage; updates use optimistic concurrency.';
