-- ==========================================================================
-- COPIA DI SICUREZZA — ogni notte uno script di Google
-- (supabase/copia/copia-notturna.gs) chiede tutto il contenuto del database e
-- lo salva sul Drive di CDL: il piano gratuito di Supabase non fa copie.
--
-- La funzione la chiama solo la Edge Function "copia", con la chiave
-- segreta: dal sito e con la chiave pubblica non si raggiunge. In più chiede
-- la chiave dello script, di cui qui c'è solo l'impronta (impostazioni,
-- "copia_chiave"), come per il foglio dei soci.
--
-- Ci sono tutte le tabelle di public e privato, anche quelle che verranno, e
-- degli account solo id, email e date: mai le password, nemmeno cifrate (dopo
-- un ripristino i soci la riscelgono da un collegamento). Lo schema "ponte"
-- è dell'Agente Festival e resta fuori.
-- ==========================================================================
create function public.copia_dati(p_chiave text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_attesa text;
  v_tabelle jsonb := '{}'::jsonb;
  v_righe jsonb;
  t record;
begin
  select valore ->> 'impronta' into v_attesa
  from privato.impostazioni where chiave = 'copia_chiave';
  if v_attesa is null or p_chiave is null or privato.impronta(p_chiave) <> v_attesa then
    raise exception 'Chiave della copia non valida' using errcode = '42501';
  end if;

  for t in
    select n.nspname as schema, c.relname as nome
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('public', 'privato') and c.relkind = 'r'
    order by 1, 2
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from %I.%I x', t.schema, t.nome)
      into v_righe;
    v_tabelle := v_tabelle || jsonb_build_object(t.schema || '.' || t.nome, v_righe);
  end loop;

  return jsonb_build_object(
    'creata_il', now(),
    'ultima_migrazione', (select max(version) from supabase_migrations.schema_migrations),
    'tabelle', v_tabelle,
    'utenti', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', u.id, 'email', u.email, 'creato_il', u.created_at, 'ultimo_accesso', u.last_sign_in_at)), '[]'::jsonb)
      from auth.users u),
    -- le versioni leggere si rifanno dalla gestione: non serve copiarle
    'file', (select coalesce(jsonb_agg(jsonb_build_object(
        'spazio', o.bucket_id, 'nome', o.name, 'peso', (o.metadata ->> 'size')::bigint)), '[]'::jsonb)
      from storage.objects o
      where o.bucket_id in ('immagini', 'proposte')
        and o.name not like 'leggere/%'
        and coalesce((o.metadata ->> 'size')::bigint, 0) > 0)
  );
end;
$$;

revoke all on function public.copia_dati(text) from public, anon, authenticated;
grant execute on function public.copia_dati(text) to service_role;
