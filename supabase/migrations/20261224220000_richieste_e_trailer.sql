-- ==========================================================================
-- RICHIESTE DI MODIFICA CHE NON BLOCCANO PIÙ, E TRAILER
--
-- 1. Una proposta a cui il direttivo ha chiesto modifiche restava ferma finché
--    il socio non la correggeva. Ora il socio può rinviarla com'era
--    (rinvia_senza_modifiche) e un redattore può ritirare la richiesta
--    (ritira_richiesta). In tutti e due i casi torna la versione inviata,
--    tenuta in dati_inviati: è quella che il socio ha firmato, quindi la sua
--    licenza resta valida e non serve una firma nuova.
-- 2. Il trailer (opere.trailer_url): solo se il corto non è in streaming. O il
--    video del corto o il trailer, mai tutti e due (vincolo).
-- 3. L'autorizzazione per la sola scheda, versione 3: copre anche il trailer.
--    Uguale a supabase/licenze/cortoteca-scheda-v3.txt (l'impronta è
--    controllata qui sotto). Chi ha accettato la versione di prima, per
--    aggiungere il trailer firma questa.
--
-- Le funzioni che c'erano già cambiano solo nelle righe indicate, a partire
-- da quelle nel database: se una riga non si trova esattamente una volta la
-- migrazione si ferma e non cambia nulla.
-- ==========================================================================

-- La versione che il socio aveva inviato quando gli è stata chiesta una modifica
alter table public.proposte add column dati_inviati jsonb
  check (dati_inviati is null or jsonb_typeof(dati_inviati) = 'object');
update public.proposte set dati_inviati = base
  where stato = 'da_rivedere' and tipo = 'nuova' and base is not null;

alter table public.opere add column trailer_url text
  constraint opere_trailer_valido check (trailer_url ~* '^https?://([a-z0-9-]+\.)*(youtube\.com|youtu\.be|vimeo\.com)/'),
  add constraint opere_video_o_trailer check (trailer_url is null or coalesce(btrim(video_url), '') = '');
grant select (trailer_url) on public.opere to anon;

create function privato.controlla_trailer(p_modalita text, p_trailer text)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if coalesce(btrim(p_trailer), '') = '' then
    return;
  end if;
  if p_modalita = 'streaming' then
    raise exception 'O il corto o il trailer: con lo streaming il trailer non si mostra' using errcode = '22023';
  end if;
  if btrim(p_trailer) !~* '^https?://([a-z0-9-]+\.)*(youtube\.com|youtu\.be|vimeo\.com)/' then
    raise exception 'Il trailer deve essere un collegamento di YouTube o di Vimeo' using errcode = '22023';
  end if;
end;
$$;
revoke all on function privato.controlla_trailer(text, text) from public, anon, authenticated;

-- Quando una modifica chiede la firma: il video nuovo, lo streaming che prima
-- non c'era, o il trailer nuovo. La stessa regola è in serveFirma()
-- (assets/js/riservato.js).
create or replace function privato.serve_firma(p_base jsonb, p_dati jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case coalesce(p_dati ->> 'modalita', '')
    when 'streaming' then
      coalesce(p_base ->> 'modalita', '') <> 'streaming'
      or coalesce(btrim(p_dati ->> 'file_url'), '') <> ''
      or (coalesce(btrim(p_dati ->> 'video_url'), '') <> ''
          and btrim(p_dati ->> 'video_url') is distinct from btrim(p_base ->> 'video_url'))
    when 'scheda' then
      coalesce(btrim(p_dati ->> 'trailer_url'), '') <> ''
      and btrim(p_dati ->> 'trailer_url') is distinct from btrim(p_base ->> 'trailer_url')
    else false
  end;
$$;

-- Il socio non ha quello che gli è stato chiesto: rinvia la versione di prima.
-- La nota del direttivo resta, così chi rivede sa che cosa era stato chiesto.
create function public.rinvia_senza_modifiche(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p public.proposte;
begin
  select * into v_p from public.proposte
  where id = p_id and autore = (select auth.uid())
  for update;
  if v_p.id is null then
    raise exception 'Proposta non trovata' using errcode = '42501';
  end if;
  if v_p.stato <> 'da_rivedere' then
    raise exception 'La proposta non è più da correggere: ricarica la pagina per vedere a che punto è'
      using errcode = '55000';
  end if;
  if not privato.email_in_regola(privato.email_utente()) then
    raise exception 'La quota associativa di quest''anno non risulta pagata' using errcode = '42501';
  end if;
  if (v_p.tipo = 'nuova' or privato.serve_firma(v_p.base, coalesce(v_p.dati_inviati, v_p.dati)))
     and not exists (select 1 from public.licenze where proposta_id = p_id and revocata_il is null) then
    raise exception 'Serve di nuovo la tua firma: apri la proposta con "Correggi e rinvia"' using errcode = '55000';
  end if;

  update public.proposte
    set stato = 'inviata', inviata_il = now(), dati = coalesce(dati_inviati, dati)
    where id = p_id;
end;
$$;
revoke all on function public.rinvia_senza_modifiche(bigint) from public, anon;
grant execute on function public.rinvia_senza_modifiche(bigint) to authenticated;

-- Il redattore ci ripensa: la proposta torna da approvare, com'era
create function public.ritira_richiesta(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;
  update public.proposte
    set stato = 'inviata', dati = coalesce(dati_inviati, dati), nota_revisione = null,
        decisa_il = null, decisa_da = null
    where id = p_id and stato = 'da_rivedere';
  if not found then
    raise exception 'La richiesta non è più aperta: il socio ha già rinviato o ritirato la proposta'
      using errcode = '55000';
  end if;
end;
$$;
revoke all on function public.ritira_richiesta(bigint) from public, anon;
grant execute on function public.ritira_richiesta(bigint) to authenticated;

create function privato.ritocca(p_testo text, p_cambi text[])
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_testo text := p_testo;
  i integer;
begin
  for i in 1 .. array_length(p_cambi, 1) loop
    if (length(v_testo) - length(replace(v_testo, p_cambi[i][1], ''))) <> length(p_cambi[i][1]) then
      raise exception 'Non trovo una volta sola: %', p_cambi[i][1];
    end if;
    v_testo := replace(v_testo, p_cambi[i][1], p_cambi[i][2]);
  end loop;
  return v_testo;
end;
$$;

do $migrazione$
declare
  v_testo text;
begin
  execute privato.ritocca(pg_get_functiondef('public.chiedi_modifiche(bigint, text)'::regprocedure), array[
    [$a$else base end,$a$, $b$else base end,
        dati_inviati = dati,$b$]
  ]);

  execute privato.ritocca(pg_get_functiondef('public.invia_proposta(bigint, text, jsonb, jsonb, text)'::regprocedure), array[
    [$a$  if v_font and not coalesce($a$, $b$  perform privato.controlla_trailer(v_modalita, v_dati ->> 'trailer_url');

  if v_font and not coalesce($b$]
  ]);

  execute privato.ritocca(pg_get_functiondef('public.invia_modifica(bigint, boolean, text, jsonb, jsonb, text)'::regprocedure), array[
    [$a$  update public.licenze set revocata_il = now(), motivo_chiusura = 'sostituita'$a$, $b$  perform privato.controlla_trailer(v_d ->> 'modalita', v_d ->> 'trailer_url');

  update public.licenze set revocata_il = now(), motivo_chiusura = 'sostituita'$b$],
    [$a$p_versione, 'streaming');$a$, $b$p_versione, v_d ->> 'modalita');$b$]
  ]);

  -- Con la licenza per lo streaming il trailer l'ha messo la redazione, in
  -- attesa del video: non è una voce del socio
  execute privato.ritocca(pg_get_functiondef('public.proponi_modifica(bigint)'::regprocedure), array[
    [$a$    'video_url', v_o.video_url,$a$, $b$    'video_url', v_o.video_url,
    'trailer_url', case when v_licenza.tipo = 'scheda' then v_o.trailer_url end,$b$]
  ]);

  execute privato.ritocca(pg_get_functiondef('public.approva_proposta(bigint, jsonb, jsonb)'::regprocedure), array[
    [$a$     video_url, letterboxd_url,$a$, $b$     video_url, trailer_url, letterboxd_url,$b$],
    [$a$v_o.video_url, v_o.letterboxd_url,$a$, $b$v_o.video_url, nullif(btrim(v_o.trailer_url), ''), v_o.letterboxd_url,$b$],
    [$a$  insert into public.opere$a$, $b$  perform privato.controlla_trailer(
    case when coalesce(btrim(v_o.video_url), '') <> '' then 'streaming' else 'scheda' end, v_o.trailer_url);

  insert into public.opere$b$]
  ]);

  -- La firma nuova può essere di uno dei due tipi; se non c'è, vale quella
  -- del corto online
  execute privato.ritocca(pg_get_functiondef('public.approva_modifica(bigint, jsonb, jsonb)'::regprocedure), array[
    [$a$  v_nuova bigint;$a$, $b$  v_nuova bigint;
  v_tipo text;$b$],
    [$a$  select id into v_nuova from public.licenze$a$, $b$  select id, tipo into v_nuova, v_tipo from public.licenze$b$],
    [$a$proposta_id = p_id and revocata_il is null and tipo = 'streaming';$a$, $b$proposta_id = p_id and revocata_il is null;$b$],
    [$a$<> '' and v_nuova is null and not exists ($a$, $b$<> '' and coalesce(v_tipo, '') <> 'streaming' and (v_nuova is not null or not exists ($b$],
    [$a$revocata_il is null and tipo = 'streaming'
  ) then$a$, $b$revocata_il is null and tipo = 'streaming'
  )) then$b$],
    [$a$  update public.opere set$a$, $b$  perform privato.controlla_trailer(
    case when coalesce(btrim(v_o.video_url), '') <> '' then 'streaming' else 'scheda' end, v_o.trailer_url);

  update public.opere set$b$],
    [$a$    video_url = v_o.video_url,$a$, $b$    video_url = v_o.video_url,
    trailer_url = nullif(btrim(v_o.trailer_url), ''),$b$]
  ]);

  select privato.ritocca(testo, array[
    ['Versione scheda-2', 'Versione scheda-3'],
    [$a$d) il fotogramma.
CDL non pubblica e non diffonde l'Opera.$a$, $b$d) il fotogramma;
e) il trailer, se il Concedente lo fornisce, mostrando nel sito il video caricato su YouTube o su Vimeo dal Concedente, o da altri con il suo accordo. Se il video non è in elenco, il Concedente sa e accetta che chiunque visiti il sito può vederlo e può risalire al suo collegamento.
CDL non pubblica e non diffonde l'Opera intera.$b$],
    ['senza alterarne il contenuto. Indica', $b$senza alterarne il contenuto. Il trailer resta com'è. Indica$b$],
    ['CDL toglie la scheda dalla Cortoteca entro 15 giorni dalla revoca.', 'CDL toglie la scheda, con il trailer, dalla Cortoteca entro 15 giorni dalla revoca. Il video del trailer che sta su un canale che non è di CDL non dipende da CDL.'],
    ['del fotogramma e della grafica del titolo sono', 'del fotogramma, della grafica del titolo e del trailer sono'],
    ['nel fotogramma hanno acconsentito alla sua pubblicazione;', 'nel fotogramma e nel trailer hanno acconsentito alla loro pubblicazione online;'],
    ['e) i materiali non violano', $b$e) se fornisce il trailer, dispone delle autorizzazioni necessarie alla diffusione online delle musiche che contiene e, se il video sta sul canale di un'altra persona o società, chi gestisce il canale è d'accordo che sia mostrato in Cortoteca;
f) i materiali non violano$b$],
    ['f) le risposte date nel questionario', 'g) le risposte date nel questionario']
  ]) into strict v_testo
  from public.testi_licenza where versione = 'scheda-2';
  if encode(sha256(convert_to(v_testo, 'UTF8')), 'hex')
     <> '719ab6309b4a485ab4c1c27e2c98298aae2d3df5bfa7683c3f1f780788099b9c' then
    raise exception 'Il testo non è uguale a supabase/licenze/cortoteca-scheda-v3.txt';
  end if;
  insert into public.testi_licenza (versione, tipo, testo, sha256)
  values ('scheda-3', 'scheda', v_testo, encode(sha256(convert_to(v_testo, 'UTF8')), 'hex'));
end;
$migrazione$;

drop function privato.ritocca(text, text[]);
