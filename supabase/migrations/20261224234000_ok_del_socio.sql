-- ==========================================================================
-- L'OK DEL SOCIO SULLE MODIFICHE DEL DIRETTIVO AL SUO CORTO
--
-- Finora una modifica fatta in gestione andava online subito, senza che il
-- socio lo sapesse. Regole dell'utente, 24 dicembre 2026:
--   - i contenuti della scheda (campi_col_socio) si propongono al socio: online
--     non cambia nulla finché non accetta, dalla sua area;
--   - il redattore può applicarli senza chiedere, sotto la sua responsabilità
--     (un refuso, una svista): resta scritto qui, e il socio non lo vede;
--   - video e trailer no: servono la firma del socio e la licenza che li copre;
--   - se il corto è pubblicato o no lo decide solo il redattore: nessuna
--     risposta del socio tocca "pubblicata".
-- Ne sono fuori le produzioni CDL e i corti senza un socio.
--
-- Una riga per ogni proposta o modifica diretta: è la storia del corto. Una
-- sola proposta aperta per corto: proponendo altro, si aggiorna.
-- ==========================================================================

create table privato.modifiche_direttivo (
  id bigint generated always as identity primary key,
  opera_id bigint not null references public.opere (id) on delete cascade,
  stato text not null default 'in_attesa'
    check (stato in ('in_attesa', 'accettata', 'non_accettata', 'ritirata', 'superata', 'diretta')),
  -- sale a ogni aggiornamento: il socio risponde a ciò che ha visto
  versione integer not null default 1,
  dati jsonb not null check (jsonb_typeof(dati) = 'object' and pg_column_size(dati) < 200000),
  prima jsonb not null default '{}'::jsonb,
  nota text,
  risposta text,
  creata_da uuid references auth.users (id) on delete set null,
  creata_il timestamptz not null default now(),
  aggiornata_il timestamptz not null default now(),
  chiusa_da uuid references auth.users (id) on delete set null,
  chiusa_il timestamptz,
  letta_il timestamptz
);
create unique index modifiche_direttivo_una_aperta on privato.modifiche_direttivo (opera_id) where stato = 'in_attesa';
create index modifiche_direttivo_opera on privato.modifiche_direttivo (opera_id);
alter table privato.modifiche_direttivo enable row level security;
revoke all on privato.modifiche_direttivo from public, anon, authenticated;

-- Quale trailer copre una firma: la licenza lo registra
alter table public.licenze add column trailer_url text;

/* ---- La scheda e i suoi cambi ---- */

-- I contenuti: tutto tranne l'aspetto (colore, colore sul titolo), il marchio
-- CDL, "solo la scheda" e "pubblicata", che sono del redattore
create function privato.campi_col_socio()
returns text[] language sql immutable set search_path = ''
as $$
  select array['titolo', 'anno', 'durata', 'regista', 'generi', 'produzione', 'tagline', 'sinossi', 'note_regia',
    'fotogramma', 'titolo_png', 'titolo_font', 'video_url', 'trailer_url', 'letterboxd_url', 'imdb_url',
    'sceneggiatura', 'produttore', 'fotografia', 'montaggio', 'colonna_sonora', 'scenografia', 'suono',
    'trucco', 'costumi', 'altri_ruoli', 'interpreti'];
$$;

create function privato.scheda(p_opera_id bigint)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select (select jsonb_object_agg(c, to_jsonb(o) -> c) from unnest(privato.campi_col_socio()) c where c <> 'interpreti')
      || jsonb_build_object('interpreti', (
           select coalesce(jsonb_agg(jsonb_build_object('nome', i.nome, 'ruolo', i.ruolo) order by i.posizione), '[]'::jsonb)
           from public.interpreti i where i.opera_id = o.id))
  from public.opere o where o.id = p_opera_id;
$$;

-- Gli a capo e gli spazi non sono contenuto: cambiano senza chiedere
create function privato.stessa_voce(p_a jsonb, p_b jsonb)
returns boolean language sql immutable set search_path = ''
as $$
  select case
    when jsonb_typeof(p_a) = 'array' or jsonb_typeof(p_b) = 'array' then
      jsonb_strip_nulls(case when jsonb_typeof(p_a) = 'array' then p_a else '[]'::jsonb end)
        = jsonb_strip_nulls(case when jsonb_typeof(p_b) = 'array' then p_b else '[]'::jsonb end)
    else btrim(regexp_replace(coalesce(p_a #>> '{}', ''), '\s+', ' ', 'g'))
        = btrim(regexp_replace(coalesce(p_b #>> '{}', ''), '\s+', ' ', 'g'))
  end;
$$;

-- Di ciò che si propone, solo le voci diverse da quelle online
create function privato.cambi_scheda(p_opera_id bigint, p_dati jsonb)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_object_agg(c, coalesce(p_dati -> c, 'null'::jsonb)), '{}'::jsonb)
  from (select privato.scheda(p_opera_id) as ora) s cross join unnest(privato.campi_col_socio()) c
  where p_dati ? c and not privato.stessa_voce(p_dati -> c, s.ora -> c);
$$;

create function privato.voci_di(p_scheda jsonb, p_cambi jsonb)
returns jsonb language sql immutable set search_path = ''
as $$
  select coalesce(jsonb_object_agg(k, p_scheda -> k), '{}'::jsonb) from jsonb_object_keys(p_cambi) k;
$$;

-- La firma che serve: la licenza per un video, l'autorizzazione per un trailer
-- che il socio non ha già firmato. Toglierli non chiede niente
create function privato.firma_per(p_opera_id bigint, p_cambi jsonb)
returns text language sql stable security definer set search_path = ''
as $$
  select case
    when coalesce(btrim(p_cambi ->> 'video_url'), '') <> '' then 'streaming'
    when coalesce(btrim(p_cambi ->> 'trailer_url'), '') <> '' and not exists (
      select 1 from public.licenze l
      where l.opera_id = p_opera_id and l.revocata_il is null and l.trailer_url = btrim(p_cambi ->> 'trailer_url')
    ) then 'scheda'
  end;
$$;

create function privato.streaming_firmato(p_opera_id bigint)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.licenze l
                 where l.opera_id = p_opera_id and l.revocata_il is null and l.tipo = 'streaming');
$$;

-- L'unica strada per scrivere i contenuti del corto di un socio
create function privato.scrivi_scheda(p_opera_id bigint, p_cambi jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_o public.opere;
begin
  perform set_config('cdl.permesso', 'si', true);
  select * into v_o from public.opere where id = p_opera_id for update;
  v_o := jsonb_populate_record(v_o, p_cambi - 'interpreti');
  perform privato.controlla_trailer(
    case when coalesce(btrim(v_o.video_url), '') <> '' then 'streaming' else 'scheda' end, v_o.trailer_url);

  update public.opere set
    titolo = v_o.titolo, anno = v_o.anno, durata = v_o.durata, regista = v_o.regista,
    generi = coalesce(v_o.generi, '{}'), produzione = v_o.produzione, tagline = v_o.tagline,
    sinossi = v_o.sinossi, note_regia = v_o.note_regia, fotogramma = v_o.fotogramma,
    titolo_png = v_o.titolo_png, titolo_font = v_o.titolo_font, video_url = v_o.video_url,
    trailer_url = nullif(btrim(v_o.trailer_url), ''), letterboxd_url = v_o.letterboxd_url,
    imdb_url = v_o.imdb_url, sceneggiatura = v_o.sceneggiatura, produttore = v_o.produttore,
    fotografia = v_o.fotografia, montaggio = v_o.montaggio, colonna_sonora = v_o.colonna_sonora,
    scenografia = v_o.scenografia, suono = v_o.suono, trucco = v_o.trucco, costumi = v_o.costumi,
    altri_ruoli = coalesce(v_o.altri_ruoli, '[]'::jsonb)
  where id = p_opera_id;

  if p_cambi ? 'interpreti' then
    delete from public.interpreti where opera_id = p_opera_id;
    insert into public.interpreti (opera_id, posizione, nome, ruolo)
    select p_opera_id, i.posizione::smallint, btrim(i.voce ->> 'nome'), nullif(btrim(i.voce ->> 'ruolo'), '')
    from jsonb_array_elements(coalesce(nullif(p_cambi -> 'interpreti', 'null'::jsonb), '[]'::jsonb))
      with ordinality as i (voce, posizione)
    where coalesce(btrim(i.voce ->> 'nome'), '') <> '';
  end if;
  perform set_config('cdl.permesso', '', true);
end;
$$;

create function privato.solo_corti_dei_soci(p_opera_id bigint)
returns void language plpgsql stable security definer set search_path = ''
as $$
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;
  if not exists (select 1 from public.opere o join privato.opere_soci os on os.opera_id = o.id
                 where o.id = p_opera_id and not o.produzione_cdl) then
    raise exception 'Questo corto non è di un socio: le modifiche si salvano e basta' using errcode = '55000';
  end if;
end;
$$;

/* ---- Il redattore ---- */

create function public.proponi_al_socio(p_opera_id bigint, p_dati jsonb, p_nota text default null)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  v_m privato.modifiche_direttivo;
  v_dati jsonb;
  v_id bigint;
begin
  perform privato.solo_corti_dei_soci(p_opera_id);
  select * into v_m from privato.modifiche_direttivo where opera_id = p_opera_id and stato = 'in_attesa' for update;

  -- Si aggiunge a quella che il socio ha già davanti; o il video o il trailer
  v_dati := coalesce(v_m.dati, '{}'::jsonb);
  if coalesce(btrim(p_dati ->> 'video_url'), '') <> '' then v_dati := v_dati - 'trailer_url'; end if;
  if coalesce(btrim(p_dati ->> 'trailer_url'), '') <> '' then v_dati := v_dati - 'video_url'; end if;
  v_dati := privato.cambi_scheda(p_opera_id, v_dati || coalesce(p_dati, '{}'::jsonb));
  if v_dati = '{}'::jsonb then
    raise exception 'Non c''è niente da proporre: è tutto già online' using errcode = '55000';
  end if;

  -- Prova generale: ciò che il socio accetta deve poter andare online. Si
  -- scrive e si torna indietro, così un dato non valido si vede adesso
  begin
    perform privato.scrivi_scheda(p_opera_id, v_dati);
    raise exception 'prova riuscita' using errcode = 'PRV01';
  exception when sqlstate 'PRV01' then
    null;
  end;

  if v_m.id is null then
    insert into privato.modifiche_direttivo (opera_id, dati, nota, creata_da)
    values (p_opera_id, v_dati, nullif(btrim(p_nota), ''), (select auth.uid()))
    returning id into v_id;
  else
    update privato.modifiche_direttivo
      set dati = v_dati, versione = versione + 1, aggiornata_il = now(),
          nota = coalesce(nullif(btrim(p_nota), ''), nota)
      where id = v_m.id returning id into v_id;
  end if;
  return v_id;
end;
$$;

-- Subito online, senza dirlo al socio. Senza p_dati, ciò che aspetta il suo ok
create function public.applica_senza_chiedere(p_opera_id bigint, p_dati jsonb default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_m privato.modifiche_direttivo;
  v_cambi jsonb;
  v_prima jsonb;
  v_resto jsonb;
begin
  perform privato.solo_corti_dei_soci(p_opera_id);
  select * into v_m from privato.modifiche_direttivo where opera_id = p_opera_id and stato = 'in_attesa' for update;
  v_cambi := privato.cambi_scheda(p_opera_id, coalesce(p_dati, v_m.dati, '{}'::jsonb));
  if v_cambi = '{}'::jsonb then
    raise exception 'Non c''è niente da applicare: è tutto già online' using errcode = '55000';
  end if;
  if privato.firma_per(p_opera_id, v_cambi) is not null then
    raise exception 'Per il video e per il trailer serve la firma del socio: puoi solo proporglieli' using errcode = '55000';
  end if;

  v_prima := privato.voci_di(privato.scheda(p_opera_id), v_cambi);
  perform privato.scrivi_scheda(p_opera_id, v_cambi);
  insert into privato.modifiche_direttivo (opera_id, stato, dati, prima, creata_da, chiusa_da, chiusa_il)
  values (p_opera_id, 'diretta', v_cambi, v_prima, (select auth.uid()), (select auth.uid()), now());

  -- Le voci appena applicate non aspettano più il socio
  if v_m.id is not null then
    select privato.cambi_scheda(p_opera_id, v_m.dati - coalesce(array_agg(k), '{}')) into v_resto
      from jsonb_object_keys(v_cambi) k;
    if v_resto = '{}'::jsonb then
      update privato.modifiche_direttivo set stato = 'superata', chiusa_da = (select auth.uid()), chiusa_il = now()
        where id = v_m.id;
    elsif v_resto <> v_m.dati then
      update privato.modifiche_direttivo set dati = v_resto, versione = versione + 1, aggiornata_il = now()
        where id = v_m.id;
    end if;
  end if;
end;
$$;

create function public.ritira_modifica_direttivo(p_id bigint)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;
  update privato.modifiche_direttivo m
    set stato = 'ritirata', prima = privato.voci_di(privato.scheda(m.opera_id), m.dati),
        chiusa_da = (select auth.uid()), chiusa_il = now()
    where m.id = p_id and m.stato = 'in_attesa';
  if not found then
    raise exception 'Il socio ha già risposto: ricarica la pagina' using errcode = '55000';
  end if;
end;
$$;

-- Il "no" del socio si toglie da "Da sistemare" quando qualcuno l'ha guardato
create function public.modifica_direttivo_letta(p_id bigint)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;
  update privato.modifiche_direttivo set letta_il = now() where id = p_id and letta_il is null;
end;
$$;

-- Tutte, o quelle di un corto: per Proposte e per la storia nella sua scheda
create function public.modifiche_direttivo(p_opera_id bigint default null)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'streaming_firmato', case when p_opera_id is not null then privato.streaming_firmato(p_opera_id) end,
    'modifiche', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.id, 'opera_id', m.opera_id, 'titolo', o.titolo, 'stato', m.stato, 'dati', m.dati,
        'prima', case when m.stato = 'in_attesa' then privato.voci_di(privato.scheda(m.opera_id), m.dati) else m.prima end,
        'nota', m.nota, 'risposta', m.risposta, 'creata_il', m.creata_il, 'aggiornata_il', m.aggiornata_il,
        'chiusa_il', m.chiusa_il, 'letta', m.letta_il is not null, 'da', privato.nome_utente(m.creata_da),
        'firma', case when m.stato = 'in_attesa' then privato.firma_per(m.opera_id, m.dati) end,
        'socio_nome', s.nome, 'socio_email', os.email)
        order by (m.stato = 'in_attesa') desc, coalesce(m.chiusa_il, m.aggiornata_il) desc), '[]'::jsonb)
      from privato.modifiche_direttivo m
      join public.opere o on o.id = m.opera_id
      left join privato.opere_soci os on os.opera_id = m.opera_id
      left join lateral privato.socio_di(os.email) s on true
      where p_opera_id is null or m.opera_id = p_opera_id
    ));
end;
$$;

/* ---- Il socio ---- */

-- Le proposte del direttivo sui suoi corti: aperte, e quelle a cui ha risposto
create function public.modifiche_da_confermare()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'versione', m.versione, 'opera_id', m.opera_id, 'titolo', o.titolo, 'stato', m.stato, 'dati', m.dati,
    'prima', case when m.stato = 'in_attesa' then privato.voci_di(privato.scheda(m.opera_id), m.dati) else m.prima end,
    'nota', m.nota, 'risposta', m.risposta, 'proposta_il', m.aggiornata_il, 'risposta_il', m.chiusa_il,
    'firma', case when m.stato = 'in_attesa' then privato.firma_per(m.opera_id, m.dati) end)
    order by (m.stato = 'in_attesa') desc, coalesce(m.chiusa_il, m.aggiornata_il) desc), '[]'::jsonb)
  from privato.opere_soci os
  join privato.modifiche_direttivo m on m.opera_id = os.opera_id
  join public.opere o on o.id = m.opera_id
  where os.email = privato.email_utente() and m.stato in ('in_attesa', 'accettata', 'non_accettata');
$$;

-- Una risposta sola per tutta la proposta. Per video e trailer serve la firma,
-- come per ogni altra licenza; per il resto basta il sì
create function public.rispondi_modifica(
  p_id bigint, p_versione integer, p_accetta boolean, p_motivo text default null,
  p_nome text default null, p_risposte jsonb default null, p_consensi jsonb default null, p_testo text default null)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  v_m privato.modifiche_direttivo;
  v_cambi jsonb;
  v_prima jsonb;
  v_firma text;
  v_licenza bigint;
begin
  select m.* into v_m
  from privato.modifiche_direttivo m join privato.opere_soci os on os.opera_id = m.opera_id
  where m.id = p_id and os.email = privato.email_utente()
  for update of m;
  if v_m.id is null then
    raise exception 'Modifica non trovata' using errcode = '42501';
  end if;
  if v_m.stato <> 'in_attesa' then
    raise exception 'Questa modifica non aspetta più una risposta: ricarica la pagina' using errcode = '55000';
  end if;
  if v_m.versione is distinct from p_versione then
    raise exception 'Nel frattempo la proposta è cambiata: ricontrollala prima di rispondere' using errcode = '55000';
  end if;

  v_cambi := privato.cambi_scheda(v_m.opera_id, v_m.dati);
  v_prima := privato.voci_di(privato.scheda(v_m.opera_id), v_m.dati);

  if p_accetta then
    v_firma := privato.firma_per(v_m.opera_id, v_cambi);
    if v_firma is not null and not privato.email_in_regola(privato.email_utente()) then
      raise exception 'La quota associativa di quest''anno non risulta pagata' using errcode = '42501';
    end if;
    if v_cambi <> '{}'::jsonb then
      perform privato.scrivi_scheda(v_m.opera_id, v_cambi);
    end if;
    if v_firma is not null then
      select privato.registra_licenza(null, o.id, o.titolo, p_nome, p_risposte, p_consensi, p_testo, v_firma)
        into v_licenza from public.opere o where o.id = v_m.opera_id;
      -- La firma nuova prende il posto di quella dello stesso tipo; quella per lo
      -- streaming anche dell'altra. Chi aveva dato lo streaming e accetta un
      -- trailer lo conserva, per quando il video arriverà
      update public.licenze set revocata_il = now(), motivo_chiusura = 'sostituita'
        where opera_id = v_m.opera_id and revocata_il is null and id <> v_licenza
          and (tipo = v_firma or v_firma = 'streaming');
      update public.opere set solo_scheda = not privato.streaming_firmato(id) where id = v_m.opera_id;
    end if;
  end if;

  update privato.modifiche_direttivo
    set stato = case when p_accetta then 'accettata' else 'non_accettata' end,
        prima = v_prima, risposta = nullif(left(btrim(p_motivo), 1000), ''),
        chiusa_da = (select auth.uid()), chiusa_il = now()
    where id = p_id;
  return v_licenza;
end;
$$;

/* ---- Permessi ---- */
revoke all on function
  privato.campi_col_socio(), privato.scheda(bigint), privato.stessa_voce(jsonb, jsonb),
  privato.cambi_scheda(bigint, jsonb), privato.voci_di(jsonb, jsonb), privato.firma_per(bigint, jsonb),
  privato.streaming_firmato(bigint), privato.scrivi_scheda(bigint, jsonb), privato.solo_corti_dei_soci(bigint)
  from public, anon, authenticated;
revoke all on function
  public.proponi_al_socio(bigint, jsonb, text), public.applica_senza_chiedere(bigint, jsonb),
  public.ritira_modifica_direttivo(bigint), public.modifica_direttivo_letta(bigint),
  public.modifiche_direttivo(bigint), public.modifiche_da_confermare(),
  public.rispondi_modifica(bigint, integer, boolean, text, text, jsonb, jsonb, text)
  from public, anon;
grant execute on function
  public.proponi_al_socio(bigint, jsonb, text), public.applica_senza_chiedere(bigint, jsonb),
  public.ritira_modifica_direttivo(bigint), public.modifica_direttivo_letta(bigint),
  public.modifiche_direttivo(bigint), public.modifiche_da_confermare(),
  public.rispondi_modifica(bigint, integer, boolean, text, text, jsonb, jsonb, text)
  to authenticated;

/* ---- Le funzioni che c'erano già: solo le righe indicate, a partire da quelle
   nel database. Se una riga non si trova una volta sola si ferma tutto ---- */
create function privato.ritocca(p_testo text, p_prima text, p_dopo text)
returns text language plpgsql set search_path = ''
as $$
begin
  if (length(p_testo) - length(replace(p_testo, p_prima, ''))) <> length(p_prima) then
    raise exception 'Non trovo una volta sola: %', p_prima;
  end if;
  return replace(p_testo, p_prima, p_dopo);
end;
$$;

do $migrazione$
declare
  v_testo text;
begin
  -- La firma registra il trailer che copre
  v_testo := pg_get_functiondef('privato.registra_licenza(bigint, bigint, text, text, jsonb, jsonb, text, text)'::regprocedure);
  v_testo := privato.ritocca(v_testo, 'uso_promozionale, ip, user_agent, tipo)', 'uso_promozionale, ip, user_agent, tipo, trailer_url)');
  v_testo := privato.ritocca(v_testo, $a$     p_tipo)
  returning id into v_id;$a$, $b$     p_tipo,
     case when p_tipo <> 'scheda' then null
          when p_proposta_id is not null then
            (select nullif(btrim(p.dati ->> 'trailer_url'), '') from public.proposte p where p.id = p_proposta_id)
          else (select nullif(btrim(o.trailer_url), '') from public.opere o where o.id = p_opera_id) end)
  returning id into v_id;$b$);
  execute v_testo;

  -- Chi ritira il corto non ha più proposte a cui rispondere
  execute privato.ritocca(pg_get_functiondef('public.revoca_licenza(bigint)'::regprocedure),
    $a$    update public.opere set pubblicata = false where id = v_licenza.opera_id;$a$,
    $b$    update public.opere set pubblicata = false where id = v_licenza.opera_id;
    update privato.modifiche_direttivo set stato = 'superata', chiusa_il = now()
      where opera_id = v_licenza.opera_id and stato = 'in_attesa';$b$);

  -- La modifica del socio, approvata, scrive i contenuti a buon diritto
  execute privato.ritocca(pg_get_functiondef('public.approva_modifica(bigint, jsonb, jsonb)'::regprocedure),
    $a$  select * into v_p from public.proposte where id = p_id for update;$a$,
    $b$  perform set_config('cdl.permesso', 'si', true);
  select * into v_p from public.proposte where id = p_id for update;$b$);

  -- Fra le ultime attività della gestione
  execute privato.ritocca(pg_get_functiondef('public.cruscotto(integer)'::regprocedure),
    $a$          -- Licenze accettate e revocate$a$,
    $b$          -- Modifiche del direttivo ai corti dei soci
          select m.creata_il, 'modifica', 'Modifica a «' || o.titolo || '» proposta al socio da ' || coalesce(privato.nome_utente(m.creata_da), 'un redattore')
          from privato.modifiche_direttivo m join public.opere o on o.id = m.opera_id where m.stato <> 'diretta'
          union all
          select m.chiusa_il, 'modifica',
                 case m.stato
                   when 'accettata' then 'Modifica a «' || o.titolo || '» accettata dal socio'
                   when 'non_accettata' then 'Modifica a «' || o.titolo || '» non accettata dal socio'
                   when 'ritirata' then 'Modifica a «' || o.titolo || '» ritirata da ' || coalesce(privato.nome_utente(m.chiusa_da), 'un redattore')
                   when 'diretta' then '«' || o.titolo || '» modificata senza chiedere al socio da ' || coalesce(privato.nome_utente(m.creata_da), 'un redattore')
                 end
          from privato.modifiche_direttivo m join public.opere o on o.id = m.opera_id where m.chiusa_il is not null
          union all
          -- Licenze accettate e revocate$b$);

  -- In "Da sistemare" i no del socio, finché qualcuno non li guarda
  execute privato.ritocca(pg_get_functiondef('privato.riepilogo_avvisi()'::regprocedure),
    $a$    'revoche_recenti', ($a$, $b$    'modifiche_non_accettate', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.id, 'opera_id', o.id, 'titolo', o.titolo, 'socio', coalesce(s.nome, os.email), 'risposta', m.risposta)
        order by m.chiusa_il), '[]'::jsonb)
      from privato.modifiche_direttivo m
      join public.opere o on o.id = m.opera_id
      left join privato.opere_soci os on os.opera_id = m.opera_id
      left join lateral privato.socio_di(os.email) s on true
      where m.stato = 'non_accettata' and m.letta_il is null
    ),
    'revoche_recenti', ($b$);
end;
$migrazione$;

drop function privato.ritocca(text, text, text);
