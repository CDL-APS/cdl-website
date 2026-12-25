-- ---------------------------------------------------------------------------
-- IL COLORE DEL CORTO, ANCHE SUL TITOLO O NO (24 dicembre 2026, richiesta
-- dell'utente). Finora il colore scelto in gestione ricolorava sempre anche il
-- titolo grafico: un lettering a più colori, come quello della Grande Buca,
-- diventava una macchia sola.
--
-- colora_titolo: accesa (di norma, come prima) il titolo grafico prende il
-- colore del corto; spenta resta coi colori del suo file, e il colore vale
-- per il resto (titolo scritto, fili, alone, tasti).
--
-- Il sito la legge (anon). Le due funzioni che scrivono un'opera da una
-- proposta la portano con sé: sono quelle di
-- 20261222190000_modifiche_ai_corti.sql, con questa colonna in più.
-- ---------------------------------------------------------------------------

alter table public.opere
  add column colora_titolo boolean not null default true;

comment on column public.opere.colora_titolo is
  'Vero: il titolo grafico prende il colore del corto. Falso: resta coi colori del suo file.';

grant select (colora_titolo) on public.opere to anon;

-- Il lettering della Grande Buca è crema e rosso
update public.opere set colora_titolo = false where codice = 'lagrandebuca';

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
     altri_ruoli, titolo_png, titolo_font, colore, colora_titolo, solo_scheda, pubblicata)
  values
    (v_o.codice, v_o.titolo, v_o.anno, v_o.durata, v_o.regista, v_o.produzione,
     coalesce(v_o.produzione_cdl, false), coalesce(v_o.collaborazione_cdl, false),
     coalesce(v_o.generi, '{}'), v_o.tagline, v_o.sinossi, v_o.note_regia,
     v_o.fotogramma, v_o.video_url, v_o.letterboxd_url, v_o.imdb_url, v_o.sceneggiatura,
     v_o.produttore, v_o.fotografia, v_o.montaggio, v_o.colonna_sonora,
     v_o.scenografia, v_o.suono, v_o.trucco, v_o.costumi,
     coalesce(v_o.altri_ruoli, '[]'), v_o.titolo_png, v_o.titolo_font,
     lower(nullif(btrim(v_o.colore), '')), coalesce(v_o.colora_titolo, true), not v_streaming,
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

create or replace function public.approva_modifica(p_id bigint, p_opera jsonb, p_interpreti jsonb default '[]')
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
    colora_titolo = coalesce(v_o.colora_titolo, true),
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
