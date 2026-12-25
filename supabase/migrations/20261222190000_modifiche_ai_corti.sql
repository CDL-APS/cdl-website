-- ==========================================================================
-- MODIFICHE AI CORTI GIÀ IN CORTOTECA — il socio parte dalla scheda com'è
-- online, la corregge e la manda; un redattore vede che cosa cambia e approva.
-- Fino ad allora online resta la versione di prima.
--
-- Una modifica è una riga di public.proposte con tipo "modifica" e l'opera già
-- collegata. "base" è la scheda di partenza: serve a dire, al socio e al
-- redattore, che cosa è cambiato. Per una proposta nuova ripresa o rimandata
-- indietro, "base" è la versione che era stata inviata.
--
-- Firma: solo se cambia il video, o se dalla sola scheda si passa allo
-- streaming (privato.serve_firma). Per il resto vale la licenza già
-- accettata, e il socio conferma di avere i diritti su ciò che aggiunge
-- (conferma_diritti_il).
--
-- I soci scrivono solo la colonna "dati" (permessi dello schema): tipo, base e
-- opera li decidono le funzioni. Le funzioni riscritte per intero sono uguali
-- alle versioni precedenti, tranne dove dicono di "tipo", "base" e "modifica".
-- ==========================================================================

alter table public.proposte
  add column tipo text not null default 'nuova' check (tipo in ('nuova', 'modifica')),
  add column base jsonb check (base is null or jsonb_typeof(base) = 'object'),
  add column conferma_diritti_il timestamptz;

comment on column public.proposte.tipo is
  '"nuova": un corto da pubblicare. "modifica": cambia la scheda dell''opera in opera_id.';
comment on column public.proposte.base is
  'La scheda con cui confrontare "dati" per dire che cosa è cambiato.';
comment on column public.proposte.conferma_diritti_il is
  'Quando il socio ha confermato di avere i diritti su ciò che aggiunge, in una modifica senza firma.';

-- Una sola modifica aperta per corto e per socio
create unique index proposte_una_modifica_aperta
  on public.proposte (opera_id, autore)
  where tipo = 'modifica' and stato in ('bozza', 'inviata', 'da_rivedere');

-- Il limite di trenta vale per le proposte nuove
create or replace function privato.numero_proposte(p_utente uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.proposte where autore = p_utente and tipo = 'nuova';
$$;

-- Cambia ciò che la licenza autorizza a mostrare?
create function privato.serve_firma(p_base jsonb, p_dati jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_dati ->> 'modalita', '') = 'streaming' and (
    coalesce(p_base ->> 'modalita', '') <> 'streaming'
    or coalesce(btrim(p_dati ->> 'file_url'), '') <> ''
    or (coalesce(btrim(p_dati ->> 'video_url'), '') <> ''
        and btrim(p_dati ->> 'video_url') is distinct from btrim(p_base ->> 'video_url'))
  );
$$;

revoke all on function privato.serve_firma(jsonb, jsonb) from public, anon, authenticated;

-- --------------------------------------------------------------------------
-- Il socio apre una modifica: la scheda com'è online, o quella già aperta
-- --------------------------------------------------------------------------
create function public.proponi_modifica(p_opera_id bigint)
returns public.proposte
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_o public.opere;
  v_proposta public.proposte;
  v_base jsonb;
  v_ruoli jsonb;
  v_licenza public.licenze;
begin
  select o.* into v_o
  from privato.opere_soci os
  join public.opere o on o.id = os.opera_id
  where os.opera_id = p_opera_id and os.email = privato.email_utente();
  if v_o.id is null then
    raise exception 'Quest''opera non risulta tua' using errcode = '42501';
  end if;

  select * into v_proposta from public.proposte
  where opera_id = p_opera_id and autore = (select auth.uid())
    and tipo = 'modifica' and stato in ('bozza', 'inviata', 'da_rivedere');
  if v_proposta.id is not null then
    return v_proposta;
  end if;

  if not privato.email_in_regola(privato.email_utente()) then
    raise exception 'La quota associativa di quest''anno non risulta pagata' using errcode = '42501';
  end if;
  if not privato.licenza_valida(p_opera_id) then
    raise exception 'Prima di proporre una modifica conferma la licenza del corto' using errcode = '55000';
  end if;
  if (select count(*) from public.proposte
      where autore = (select auth.uid()) and tipo = 'modifica') >= 100 then
    raise exception 'Hai già proposto molte modifiche: scrivici a ciao@cdlaps.com' using errcode = '55000';
  end if;

  select * into v_licenza from public.licenze
  where opera_id = p_opera_id and revocata_il is null
  order by (tipo = 'streaming') desc, accettata_il desc limit 1;

  -- Il trucco era una colonna: nel modulo del socio è uno degli altri ruoli
  v_ruoli := v_o.altri_ruoli;
  if coalesce(btrim(v_o.trucco), '') <> '' and not exists (
    select 1 from jsonb_array_elements(v_ruoli) r where r ->> 'ruolo' ilike '%trucco%'
  ) then
    v_ruoli := jsonb_build_array(jsonb_build_object('ruolo', 'Trucco', 'nome', v_o.trucco)) || v_ruoli;
  end if;

  v_base := jsonb_build_object(
    'titolo', v_o.titolo,
    'regista', v_o.regista,
    'produzione', v_o.produzione,
    'tagline', v_o.tagline,
    'sinossi', v_o.sinossi,
    'note_regia', v_o.note_regia,
    'fotografia', v_o.fotografia,
    'sceneggiatura', v_o.sceneggiatura,
    'montaggio', v_o.montaggio,
    'produttore', v_o.produttore,
    'colonna_sonora', v_o.colonna_sonora,
    'scenografia', v_o.scenografia,
    'suono', v_o.suono,
    'costumi', v_o.costumi,
    'video_url', v_o.video_url,
    'letterboxd_url', v_o.letterboxd_url,
    'imdb_url', v_o.imdb_url,
    'fotogramma', v_o.fotogramma,
    'titolo_png', v_o.titolo_png,
    'titolo_font', v_o.titolo_font,
    'anno', v_o.anno, 'durata', v_o.durata, 'generi', to_jsonb(v_o.generi),
    'file_url', null, 'titolo_font_nome', null,
    'modalita', case when coalesce(btrim(v_o.video_url), '') <> '' or v_licenza.tipo = 'streaming'
                     then 'streaming' else 'scheda' end,
    'altri_ruoli', v_ruoli,
    'interpreti', (
      select coalesce(jsonb_agg(jsonb_build_object('nome', i.nome, 'ruolo', i.ruolo) order by i.posizione), '[]'::jsonb)
      from public.interpreti i where i.opera_id = p_opera_id)
  );

  insert into public.proposte (autore, tipo, opera_id, base, dati)
  values ((select auth.uid()), 'modifica', p_opera_id, v_base,
          v_base || jsonb_build_object('questionario', v_licenza.risposte))
  returning * into v_proposta;
  return v_proposta;
end;
$$;

revoke all on function public.proponi_modifica(bigint) from public, anon;
grant execute on function public.proponi_modifica(bigint) to authenticated;

-- --------------------------------------------------------------------------
-- Il socio la manda: con la firma se serve, altrimenti con la conferma
-- --------------------------------------------------------------------------
create function public.invia_modifica(
  p_id bigint,
  p_conferma boolean default false,
  p_nome text default null,
  p_risposte jsonb default null,
  p_consensi jsonb default null,
  p_versione text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p public.proposte;
  v_d jsonb;
  v_campo text;
  v_firma boolean;
  v_licenza bigint;
begin
  select * into v_p from public.proposte
  where id = p_id and autore = (select auth.uid()) and tipo = 'modifica'
  for update;
  if v_p.id is null then
    raise exception 'Modifica non trovata' using errcode = '42501';
  end if;
  if v_p.stato not in ('bozza', 'da_rivedere') then
    raise exception 'Questa modifica è già stata inviata' using errcode = '55000';
  end if;
  if not privato.email_in_regola(privato.email_utente()) then
    raise exception 'La quota associativa di quest''anno non risulta pagata' using errcode = '42501';
  end if;
  if not exists (select 1 from privato.opere_soci
                 where opera_id = v_p.opera_id and email = privato.email_utente()) then
    raise exception 'Quest''opera non risulta tua' using errcode = '42501';
  end if;
  if not privato.licenza_valida(v_p.opera_id) then
    raise exception 'La licenza di questo corto non è più attiva' using errcode = '55000';
  end if;

  v_d := v_p.dati;
  if coalesce(btrim(v_d ->> 'titolo'), '') = '' or coalesce(btrim(v_d ->> 'regista'), '') = ''
     or coalesce(v_d ->> 'anno', '') !~ '^(19\d\d|20\d\d|2100)$' then
    raise exception 'Titolo, anno e regia non possono restare vuoti' using errcode = '22023';
  end if;
  if coalesce(v_d ->> 'durata', '') <> ''
     and (v_d ->> 'durata' !~ '^\d{1,3}$' or (v_d ->> 'durata')::integer not between 1 and 600) then
    raise exception 'La durata va in minuti, da 1 a 600' using errcode = '22023';
  end if;
  -- Un corto pubblicato può non avere tutto, ma una modifica non lo svuota
  foreach v_campo in array array['durata', 'sinossi', 'fotogramma'] loop
    if coalesce(btrim(v_p.base ->> v_campo), '') <> '' and coalesce(btrim(v_d ->> v_campo), '') = '' then
      raise exception 'Durata, sinossi e fotogramma non si possono togliere' using errcode = '22023';
    end if;
  end loop;
  if coalesce(v_d ->> 'modalita', '') not in ('streaming', 'scheda') then
    raise exception 'Scegli se il corto si potrà guardare in Cortoteca' using errcode = '22023';
  end if;
  if v_d ->> 'modalita' = 'scheda'
     and coalesce(btrim(v_d ->> 'video_url'), '') || coalesce(btrim(v_d ->> 'file_url'), '') <> '' then
    raise exception 'Hai scelto la sola scheda: togli il collegamento al video' using errcode = '22023';
  end if;
  if v_d ->> 'modalita' = 'streaming'
     and coalesce(v_d ->> 'video_url', '') !~* '^https?://' and coalesce(v_d ->> 'file_url', '') !~* '^https?://'
     and (coalesce(btrim(v_p.base ->> 'video_url'), '') <> '' or v_p.base ->> 'modalita' = 'scheda') then
    raise exception 'Per lo streaming serve il collegamento al video, o quello da cui scaricare il file'
      using errcode = '22023';
  end if;

  update public.licenze set revocata_il = now(), motivo_chiusura = 'sostituita'
    where proposta_id = p_id and revocata_il is null;

  v_firma := privato.serve_firma(v_p.base, v_d);
  if v_firma then
    if coalesce(btrim(v_d ->> 'titolo_font'), '') <> ''
       and v_d ->> 'titolo_font' is distinct from v_p.base ->> 'titolo_font'
       and not coalesce((p_risposte ->> 'font_web')::boolean, false) then
      raise exception 'Conferma che la licenza del carattere tipografico ne consente l''uso su un sito web'
        using errcode = '22023';
    end if;
    -- L'opera si collega solo all'approvazione: fino ad allora vale la
    -- licenza della versione online
    v_licenza := privato.registra_licenza(
      p_id, null, v_d ->> 'titolo', p_nome, p_risposte, p_consensi, p_versione, 'streaming');
  elsif not coalesce(p_conferma, false) then
    raise exception 'Conferma di avere i diritti su ciò che aggiungi' using errcode = '22023';
  end if;

  update public.proposte
    set stato = 'inviata', inviata_il = now(), nota_revisione = null,
        conferma_diritti_il = case when v_firma then null else now() end
    where id = p_id;

  return jsonb_build_object('licenza_id', v_licenza);
end;
$$;

revoke all on function public.invia_modifica(bigint, boolean, text, jsonb, jsonb, text) from public, anon;
grant execute on function public.invia_modifica(bigint, boolean, text, jsonb, jsonb, text) to authenticated;

-- --------------------------------------------------------------------------
-- Il redattore approva: la scheda online cambia solo qui
-- --------------------------------------------------------------------------
create function public.approva_modifica(p_id bigint, p_opera jsonb, p_interpreti jsonb default '[]')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p public.proposte;
  v_email text;
  v_o public.opere;
  v_nuova bigint;
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;

  select * into v_p from public.proposte where id = p_id for update;
  if v_p.id is null or v_p.tipo <> 'modifica' or v_p.stato <> 'inviata' then
    raise exception 'La modifica non è in attesa di revisione' using errcode = '55000';
  end if;
  select * into v_o from public.opere where id = v_p.opera_id for update;
  if v_o.id is null then
    raise exception 'Il corto non c''è più' using errcode = '55000';
  end if;

  select privato.normalizza_email(u.email) into v_email from auth.users u where u.id = v_p.autore;
  if not exists (select 1 from privato.opere_soci where opera_id = v_o.id and email = v_email) then
    raise exception 'Il corto non è più attribuito a questo socio' using errcode = '55000';
  end if;
  if not privato.email_in_regola(v_email) then
    raise exception 'Il socio non risulta in regola con la quota: aggiorna il foglio dei soci e riprova'
      using errcode = '55000';
  end if;
  if not privato.licenza_valida(v_o.id) then
    raise exception 'La licenza di questo corto non è più attiva' using errcode = '55000';
  end if;

  select id into v_nuova from public.licenze
  where proposta_id = p_id and revocata_il is null and tipo = 'streaming';
  if privato.serve_firma(v_p.base, v_p.dati) and v_nuova is null then
    raise exception 'Manca la licenza per il video nuovo' using errcode = '55000';
  end if;

  v_o := jsonb_populate_record(v_o, p_opera - array['id', 'codice', 'creato_il', 'modificato_il', 'modificato_da']);
  if coalesce(btrim(v_o.video_url), '') <> '' and v_nuova is null and not exists (
    select 1 from public.licenze where opera_id = v_p.opera_id and revocata_il is null and tipo = 'streaming'
  ) then
    raise exception 'Il socio ha autorizzato la sola scheda: togli il collegamento al video' using errcode = '55000';
  end if;

  update public.opere set
    titolo = v_o.titolo,
    anno = v_o.anno,
    durata = v_o.durata,
    regista = v_o.regista,
    produzione = v_o.produzione,
    produzione_cdl = v_o.produzione_cdl,
    collaborazione_cdl = v_o.collaborazione_cdl,
    generi = v_o.generi,
    tagline = v_o.tagline,
    sinossi = v_o.sinossi,
    note_regia = v_o.note_regia,
    fotogramma = v_o.fotogramma,
    video_url = v_o.video_url,
    letterboxd_url = v_o.letterboxd_url,
    imdb_url = v_o.imdb_url,
    sceneggiatura = v_o.sceneggiatura,
    produttore = v_o.produttore,
    fotografia = v_o.fotografia,
    montaggio = v_o.montaggio,
    colonna_sonora = v_o.colonna_sonora,
    scenografia = v_o.scenografia,
    suono = v_o.suono,
    trucco = v_o.trucco,
    costumi = v_o.costumi,
    altri_ruoli = v_o.altri_ruoli,
    titolo_png = v_o.titolo_png,
    titolo_font = v_o.titolo_font,
    colore = lower(nullif(btrim(v_o.colore), '')),
    solo_scheda = case when v_p.dati ->> 'modalita' is distinct from v_p.base ->> 'modalita'
                       then v_p.dati ->> 'modalita' = 'scheda' else solo_scheda end,
    pubblicata = v_o.pubblicata
  where id = v_p.opera_id;

  delete from public.interpreti where opera_id = v_p.opera_id;
  insert into public.interpreti (opera_id, posizione, nome, ruolo)
  select v_p.opera_id, i.posizione::smallint, btrim(i.voce ->> 'nome'), nullif(btrim(i.voce ->> 'ruolo'), '')
  from jsonb_array_elements(coalesce(p_interpreti, '[]'::jsonb)) with ordinality as i (voce, posizione)
  where coalesce(btrim(i.voce ->> 'nome'), '') <> '';

  -- La firma nuova prende il posto di quella di prima
  if v_nuova is not null then
    update public.licenze set revocata_il = now(), motivo_chiusura = 'sostituita'
      where opera_id = v_p.opera_id and revocata_il is null;
    update public.licenze set opera_id = v_p.opera_id where id = v_nuova;
  end if;

  update public.proposte
    set stato = 'approvata', decisa_il = now(), decisa_da = (select auth.uid()), nota_revisione = null
    where id = p_id;

  return v_o.codice;
end;
$$;

revoke all on function public.approva_modifica(bigint, jsonb, jsonb) from public, anon;
grant execute on function public.approva_modifica(bigint, jsonb, jsonb) to authenticated;

-- --------------------------------------------------------------------------
-- Funzioni di prima, che ora distinguono le modifiche
-- --------------------------------------------------------------------------
create or replace function public.riprendi_proposta(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.proposte
    -- resta il confronto con l'ultima versione vista dal direttivo, se c'è
    set stato = 'bozza', nota_revisione = null, base = coalesce(base, dati)
    where id = p_id and autore = (select auth.uid()) and stato = 'inviata';

  if not found then
    raise exception 'La proposta non è più in attesa: ricarica la pagina per vedere a che punto è'
      using errcode = '55000';
  end if;

  update public.licenze
    set revocata_il = now(), motivo_chiusura = 'ripresa'
    where proposta_id = p_id and revocata_il is null;
end;
$$;

create or replace function public.chiedi_modifiche(p_id bigint, p_nota text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;
  if coalesce(btrim(p_nota), '') = '' then
    raise exception 'Scrivi al socio che cosa deve correggere' using errcode = '22023';
  end if;
  update public.proposte
    set stato = 'da_rivedere', nota_revisione = btrim(p_nota),
        base = case when tipo = 'nuova' then dati else base end,
        decisa_il = now(), decisa_da = (select auth.uid())
    where id = p_id and stato = 'inviata';
  if not found then
    raise exception 'La proposta non è in attesa di revisione' using errcode = '55000';
  end if;
end;
$$;

create or replace function public.invia_proposta(
  p_id bigint,
  p_nome text default null,
  p_risposte jsonb default null,
  p_consensi jsonb default null,
  p_versione text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_proposta public.proposte;
  v_dati jsonb;
  v_licenza bigint;
  v_anno integer;
  v_durata integer;
  v_video boolean;
  v_file boolean;
  v_modalita text;
  v_font boolean;
begin
  select * into v_proposta
  from public.proposte
  where id = p_id and autore = (select auth.uid())
  for update;

  if v_proposta.id is null then
    raise exception 'Proposta non trovata' using errcode = '42501';
  end if;
  if v_proposta.tipo <> 'nuova' then
    raise exception 'Questa è la modifica di un corto già in Cortoteca' using errcode = '55000';
  end if;
  if v_proposta.stato not in ('bozza', 'da_rivedere') then
    raise exception 'Questa proposta è già stata inviata' using errcode = '55000';
  end if;
  if not privato.email_in_regola(privato.email_utente()) then
    raise exception 'La quota associativa di quest''anno non risulta pagata' using errcode = '42501';
  end if;

  v_dati := v_proposta.dati;
  v_anno := case when v_dati ->> 'anno' ~ '^\d{4}$' then (v_dati ->> 'anno')::integer end;
  v_durata := case when v_dati ->> 'durata' ~ '^\d{1,3}$' then (v_dati ->> 'durata')::integer end;
  v_video := coalesce(v_dati ->> 'video_url', '') ~* '^https?://';
  v_file := coalesce(v_dati ->> 'file_url', '') ~* '^https?://';
  v_modalita := coalesce(nullif(v_dati ->> 'modalita', ''),
                         case when v_video or v_file then 'streaming' end);
  v_font := coalesce(btrim(v_dati ->> 'titolo_font'), '') <> '';

  if coalesce(btrim(v_dati ->> 'titolo'), '') = ''
     or coalesce(btrim(v_dati ->> 'regista'), '') = ''
     or v_anno is null or v_anno not between 1900 and 2100
     or v_durata is null or v_durata not between 1 and 600
     or coalesce(btrim(v_dati ->> 'sinossi'), '') = ''
     or coalesce(btrim(v_dati ->> 'fotogramma'), '') = '' then
    raise exception 'Mancano dati obbligatori: titolo, anno, durata, regia, sinossi e fotogramma'
      using errcode = '22023';
  end if;
  if v_modalita is null or v_modalita not in ('streaming', 'scheda') then
    raise exception 'Scegli se il corto si potrà guardare in Cortoteca o se proponi la sola scheda'
      using errcode = '22023';
  end if;
  if v_modalita = 'streaming' and not (v_video or v_file) then
    raise exception 'Per lo streaming serve il collegamento al video, o quello da cui scaricare il file'
      using errcode = '22023';
  end if;
  if v_modalita = 'scheda' and (v_video or v_file) then
    raise exception 'Hai scelto la sola scheda: togli il collegamento al video, oppure scegli lo streaming'
      using errcode = '22023';
  end if;

  if v_font and not coalesce((p_risposte ->> 'font_web')::boolean, false) then
    raise exception 'Conferma che la licenza del carattere tipografico ne consente l''uso su un sito web'
      using errcode = '22023';
  end if;

  -- Ogni invio ha la sua accettazione. Dopo una richiesta di modifiche il
  -- socio può aver cambiato titolo, video, crediti o la scelta fra streaming
  -- e sola scheda: la licenza di prima non parla più dello stesso corto, si
  -- chiude e ne nasce una nuova. Se la nuova non è valida, la transazione
  -- torna indietro e quella di prima resta com'era.
  update public.licenze
    set revocata_il = now(), motivo_chiusura = 'sostituita'
    where proposta_id = p_id and revocata_il is null;

  v_licenza := privato.registra_licenza(
    p_id, null, v_dati ->> 'titolo', p_nome, p_risposte, p_consensi, p_versione, v_modalita);

  update public.proposte
    set stato = 'inviata', inviata_il = now(), nota_revisione = null
    where id = p_id;

  return jsonb_build_object('licenza_id', v_licenza, 'tipo', v_modalita);
end;
$$;

create or replace function public.approva_proposta(p_id bigint, p_opera jsonb, p_interpreti jsonb default '[]')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_proposta public.proposte;
  v_email text;
  v_o public.opere;
  v_opera_id bigint;
  v_streaming boolean;
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;

  select * into v_proposta from public.proposte where id = p_id for update;
  if v_proposta.id is null or v_proposta.stato <> 'inviata' then
    raise exception 'La proposta non è in attesa di revisione' using errcode = '55000';
  end if;
  if v_proposta.tipo <> 'nuova' then
    raise exception 'Questa è la modifica di un corto già in Cortoteca' using errcode = '55000';
  end if;

  select privato.normalizza_email(u.email) into v_email
  from auth.users u where u.id = v_proposta.autore;

  if not exists (
    select 1 from public.licenze where proposta_id = p_id and revocata_il is null
  ) then
    raise exception 'Manca la licenza: la proposta non può essere pubblicata' using errcode = '55000';
  end if;
  if not privato.email_in_regola(v_email) then
    raise exception 'Il socio non risulta in regola con la quota: aggiorna il foglio dei soci e riprova'
      using errcode = '55000';
  end if;

  v_o := jsonb_populate_record(null::public.opere, p_opera);
  v_streaming := exists (
    select 1 from public.licenze
    where proposta_id = p_id and revocata_il is null and tipo = 'streaming'
  );

  if coalesce(btrim(v_o.video_url), '') <> '' and not v_streaming then
    raise exception 'Il socio ha autorizzato la sola scheda: togli il collegamento al video'
      using errcode = '55000';
  end if;

  insert into public.opere
    (codice, titolo, anno, durata, regista, produzione, produzione_cdl,
     collaborazione_cdl, generi, tagline, sinossi, note_regia, fotogramma,
     video_url, letterboxd_url, imdb_url, sceneggiatura, produttore, fotografia,
     montaggio, colonna_sonora, scenografia, suono, trucco, costumi,
     altri_ruoli, titolo_png, titolo_font, colore, solo_scheda, pubblicata)
  values
    (v_o.codice, v_o.titolo, v_o.anno, v_o.durata, v_o.regista, v_o.produzione,
     coalesce(v_o.produzione_cdl, false), coalesce(v_o.collaborazione_cdl, false),
     coalesce(v_o.generi, '{}'), v_o.tagline, v_o.sinossi, v_o.note_regia,
     v_o.fotogramma, v_o.video_url, v_o.letterboxd_url, v_o.imdb_url, v_o.sceneggiatura,
     v_o.produttore, v_o.fotografia, v_o.montaggio, v_o.colonna_sonora,
     v_o.scenografia, v_o.suono, v_o.trucco, v_o.costumi,
     coalesce(v_o.altri_ruoli, '[]'), v_o.titolo_png, v_o.titolo_font,
     lower(nullif(btrim(v_o.colore), '')), not v_streaming,
     coalesce(v_o.pubblicata, true))
  returning id into v_opera_id;

  insert into public.interpreti (opera_id, posizione, nome, ruolo)
  select v_opera_id, i.posizione::smallint, btrim(i.voce ->> 'nome'), nullif(btrim(i.voce ->> 'ruolo'), '')
  from jsonb_array_elements(coalesce(p_interpreti, '[]'::jsonb)) with ordinality as i (voce, posizione)
  where coalesce(btrim(i.voce ->> 'nome'), '') <> '';

  update public.proposte
    set stato = 'approvata', opera_id = v_opera_id,
        decisa_il = now(), decisa_da = (select auth.uid()), nota_revisione = null
    where id = p_id;

  update public.licenze set opera_id = v_opera_id
    where proposta_id = p_id and revocata_il is null;

  insert into privato.opere_soci (opera_id, email) values (v_opera_id, v_email);

  return v_o.codice;
end;
$$;

create or replace function public.revoca_licenza(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_licenza public.licenze;
begin
  update public.licenze
    set revocata_il = now(), motivo_chiusura = 'revocata'
    where id = p_id and user_id = (select auth.uid()) and revocata_il is null
    returning * into v_licenza;

  if v_licenza.id is null then
    raise exception 'Licenza non trovata o già revocata' using errcode = '42501';
  end if;

  if v_licenza.opera_id is not null then
    update public.opere set pubblicata = false where id = v_licenza.opera_id;
    -- La licenza può venire da una modifica: si chiude anche la proposta da
    -- cui il corto era nato, e le modifiche ancora aperte non hanno più senso
    update public.proposte
      set stato = 'ritirata', decisa_il = now()
      where opera_id = v_licenza.opera_id
        and ((tipo = 'nuova' and stato = 'approvata')
          or (tipo = 'modifica' and stato in ('bozza', 'inviata', 'da_rivedere')));
    update public.licenze l
      set revocata_il = now(), motivo_chiusura = 'ritirata'
      from public.proposte p
      where p.id = l.proposta_id and p.opera_id = v_licenza.opera_id
        and p.tipo = 'modifica' and l.opera_id is null and l.revocata_il is null;
  end if;
  if v_licenza.proposta_id is not null then
    update public.proposte
      set stato = 'ritirata', decisa_il = now()
      where id = v_licenza.proposta_id;
  end if;
end;
$$;

-- Una colonna in più nella risposta: la funzione va rifatta
drop function public.proposte_da_rivedere();

create function public.proposte_da_rivedere()
returns table (
  id bigint, stato text, dati jsonb, nota_revisione text, opera_id bigint,
  inviata_il timestamptz, autore uuid, socio_nome text, socio_email text,
  socio_numero text, socio_anno smallint, socio_pagato_il date,
  socio_in_regola boolean, licenza jsonb, tipo text, base jsonb,
  conferma_diritti_il timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;
  return query
    select p.id, p.stato, p.dati, p.nota_revisione, p.opera_id, p.inviata_il, p.autore,
           s.nome, privato.normalizza_email(u.email), s.numero, s.anno, s.data_pagamento,
           coalesce(privato.email_in_regola(u.email), false),
           (select to_jsonb(l) from public.licenze l
             where l.proposta_id = p.id
             order by l.accettata_il desc limit 1),
           p.tipo, p.base, p.conferma_diritti_il
    from public.proposte p
    join auth.users u on u.id = p.autore
    left join lateral privato.socio_di(u.email) s on true
    where p.stato <> 'bozza'
    order by (p.stato = 'inviata') desc, p.inviata_il desc nulls last;
end;
$$;

revoke all on function public.proposte_da_rivedere() from public, anon;
grant execute on function public.proposte_da_rivedere() to authenticated, service_role;

create or replace function privato.riepilogo_avvisi()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'sincronizzazione', (
      select coalesce(i.valore, '{}'::jsonb)
             || jsonb_build_object('vecchia', i.valore is null
                  or (i.valore ->> 'quando')::timestamptz < now() - interval '2 days',
                'errori', privato.errori_sync())
      from (select 1) uno
      left join privato.impostazioni i on i.chiave = 'sync_soci'
    ),
    'proposte_in_attesa', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'tipo', p.tipo, 'titolo', p.dati ->> 'titolo', 'inviata_il', p.inviata_il) order by p.inviata_il), '[]'::jsonb)
      from public.proposte p where p.stato = 'inviata'
    ),
    'non_in_regola', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'opera_id', o.id, 'titolo', o.titolo, 'socio', coalesce(s.nome, os.email)) order by o.titolo), '[]'::jsonb)
      from privato.opere_soci os
      join public.opere o on o.id = os.opera_id and o.pubblicata
      left join lateral privato.socio_di(os.email) s on true
      where not privato.email_in_regola(os.email)
    ),
    'da_ripubblicare', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'opera_id', o.id, 'titolo', o.titolo, 'socio', coalesce(s.nome, os.email)) order by o.titolo), '[]'::jsonb)
      from privato.opere_soci os
      join public.opere o on o.id = os.opera_id and not o.pubblicata
      left join lateral privato.socio_di(os.email) s on true
      where os.nascosta_per_quota_il is not null
        and privato.email_in_regola(os.email)
        and privato.licenza_valida(o.id)
    ),
    'senza_licenza', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'opera_id', o.id, 'titolo', o.titolo, 'socio', s.nome,
        'serve', case when coalesce(btrim(o.video_url), '') = '' then 'scheda' else 'streaming' end,
        'solo_scheda', exists (select 1 from public.licenze l
                               where l.opera_id = o.id and l.revocata_il is null and l.tipo = 'scheda'))
        order by o.titolo), '[]'::jsonb)
      from public.opere o
      left join privato.opere_soci os on os.opera_id = o.id
      left join lateral privato.socio_di(os.email) s on true
      where o.pubblicata and not o.produzione_cdl
        and not privato.licenza_valida(o.id)
    ),
    'revoche_recenti', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'titolo', l.titolo_opera, 'socio', l.nome_dichiarato, 'quando', l.revocata_il) order by l.revocata_il desc), '[]'::jsonb)
      from public.licenze l
      where l.revocata_il > now() - interval '30 days'
        and coalesce(l.motivo_chiusura, 'revocata') in ('revocata', 'ritirata')
    )
  );
$$;

create or replace function public.cruscotto(p_quante integer default 40)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_anno integer := extract(year from privato.oggi())::integer;
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'numeri', jsonb_build_object(
      'opere_online', (select count(*) from public.opere where pubblicata),
      'corti_soci', (select count(*) from public.opere o
                     join privato.opere_soci os on os.opera_id = o.id where o.pubblicata),
      'con_video', (select count(*) from public.opere where pubblicata and coalesce(btrim(video_url), '') <> ''),
      'proposte_in_attesa', (select count(*) from public.proposte where stato = 'inviata'),
      'bozze_soci', (select count(*) from public.proposte where stato in ('bozza', 'da_rivedere')),
      'soci', (select count(*) from privato.soci where anno = v_anno and rimosso_il is null),
      'soci_in_regola', (select count(*) from privato.soci s
                         where s.anno = v_anno and s.rimosso_il is null
                           and privato.email_in_regola(s.email)),
      'collegamenti', (select count(*) from privato.inviti),
      'collegamenti_usati', (select count(*) from privato.inviti where usato_il is not null),
      'eventi_online', (select count(*) from public.eventi where pubblicato)
    ),
    'attivita', (
      select coalesce(jsonb_agg(a order by a.quando desc), '[]'::jsonb)
      from (
        select * from (
          -- Proposte inviate dai soci
          select p.inviata_il as quando, 'proposta' as tipo,
                 privato.nome_utente(p.autore) || case p.tipo when 'modifica' then ' ha proposto una modifica a «' else ' ha inviato «' end || coalesce(p.dati ->> 'titolo', 'senza titolo') || '»' as testo
          from public.proposte p where p.inviata_il is not null
          union all
          -- Decisioni sulle proposte, e ritiri
          select p.decisa_il, 'decisione',
                 case p.stato
                   when 'approvata' then case p.tipo when 'modifica' then 'Modifica a «' else '«' end || coalesce(p.dati ->> 'titolo', '') || '» approvata da ' || coalesce(privato.nome_utente(p.decisa_da), 'un redattore')
                   when 'rifiutata' then case p.tipo when 'modifica' then 'Modifica a «' else '«' end || coalesce(p.dati ->> 'titolo', '') || '» rifiutata da ' || coalesce(privato.nome_utente(p.decisa_da), 'un redattore')
                   when 'da_rivedere' then 'Chieste modifiche a «' || coalesce(p.dati ->> 'titolo', '') || '» da ' || coalesce(privato.nome_utente(p.decisa_da), 'un redattore')
                   when 'ritirata' then privato.nome_utente(p.autore) || case p.tipo when 'modifica' then ' ha ritirato la modifica a «' else ' ha ritirato la proposta «' end || coalesce(p.dati ->> 'titolo', '') || '»'
                 end
          from public.proposte p
          where p.decisa_il is not null and p.stato in ('approvata', 'rifiutata', 'da_rivedere', 'ritirata')
          union all
          -- Licenze accettate e revocate
          select l.accettata_il, 'licenza',
                 l.nome_dichiarato || ' ha accettato ' ||
                 case l.tipo when 'scheda' then 'l''autorizzazione per la scheda' else 'la licenza' end ||
                 ' per «' || l.titolo_opera || '»'
          from public.licenze l
          union all
          select l.revocata_il, 'revoca',
                 l.nome_dichiarato || ' ha revocato ' ||
                 case l.tipo when 'scheda' then 'l''autorizzazione' else 'la licenza' end ||
                 ' per «' || l.titolo_opera || '»'
          from public.licenze l
          where l.revocata_il is not null and coalesce(l.motivo_chiusura, 'revocata') = 'revocata'
          union all
          -- Collegamenti personali
          select i.creato_il, 'collegamento',
                 'Collegamento personale per ' || coalesce(s.nome, i.email) ||
                 coalesce(', creato da ' || privato.nome_utente(i.creato_da), '')
          from privato.inviti i
          left join lateral privato.socio_di(i.email) s on true
          union all
          -- Opere ed eventi modificati
          select o.modificato_il, 'opera',
                 '«' || o.titolo || '» ' ||
                 case when o.modificato_il - o.creato_il < interval '2 seconds' then 'aggiunta' else 'modificata' end ||
                 coalesce(' da ' || privato.nome_utente(o.modificato_da), '')
          from public.opere o
          union all
          select e.modificato_il, 'evento',
                 'Evento «' || e.titolo || '» ' ||
                 case when e.modificato_il - e.creato_il < interval '2 seconds' then 'aggiunto' else 'modificato' end ||
                 coalesce(' da ' || privato.nome_utente(e.modificato_da), '')
          from public.eventi e
          union all
          -- Opere nascoste per la quota
          select os.nascosta_per_quota_il, 'quota',
                 '«' || o.titolo || '» nascosta: quota non rinnovata'
          from privato.opere_soci os join public.opere o on o.id = os.opera_id
          where os.nascosta_per_quota_il is not null
          union all
          -- Ultima sincronizzazione del foglio dei soci
          select (i.valore ->> 'quando')::timestamptz, 'foglio',
                 'Foglio dei soci sincronizzato' || coalesce(': ' || (i.valore ->> 'righe') || ' soci del ' || (i.valore ->> 'anno'), '')
          from privato.impostazioni i where i.chiave = 'sync_soci' and i.valore ? 'quando'
        ) tutte
        where tutte.quando is not null and tutte.testo is not null
        order by tutte.quando desc
        limit least(greatest(coalesce(p_quante, 40), 1), 200)
      ) a
    )
  );
end;
$$;
