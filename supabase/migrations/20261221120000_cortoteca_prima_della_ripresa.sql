-- ==========================================================================
-- CORTOTECA, PRIMA DELLA RIPRESA — i cinque punti emersi dal controllo del 21
-- dicembre 2026 (storico/2026-12-21-cortoteca-e-campagna.md) e l'anno
-- associativo che comincia a dicembre.
--
-- 1. Una proposta ha al massimo una licenza attiva. Prima, passando da
--    streaming a sola scheda dopo una richiesta di modifiche, restava attiva
--    anche quella di prima, e l'opera nasceva come se lo streaming fosse
--    autorizzato.
-- 2. Ogni invio chiede di nuovo l'accettazione. Prima, dopo una richiesta di
--    modifiche, il socio poteva cambiare tutto e rinviare senza firmare.
-- 3. Un socio nuovo si vede subito: qui conta anche la quota dell'anno
--    prossimo; l'arrivo in pochi minuti lo fa lo script del foglio.
-- 4. L'errore di una scheda del foglio ferma solo quella, e si vede in
--    gestione (segnala_errore_sync).
-- 5. Un socio che cambia email tiene account, proposte, licenze e opere.
--
-- Le funzioni riscritte per intero sono uguali alle versioni precedenti,
-- tranne dove un commento lo dice.
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 1 e 2. Licenze: una sola attiva per proposta, e perché si è chiusa
-- --------------------------------------------------------------------------
alter table public.licenze
  add column motivo_chiusura text
    check (motivo_chiusura in ('revocata', 'ritirata', 'rifiutata', 'sostituita'));

comment on column public.licenze.motivo_chiusura is
  'Perché la licenza non è più attiva (con revocata_il): "revocata" dal socio, '
  '"ritirata" con la proposta, "rifiutata" dal direttivo, "sostituita" da una '
  'nuova accettazione allo stesso corto.';

create unique index licenze_una_attiva_per_proposta
  on public.licenze (proposta_id) where revocata_il is null;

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
  end if;
  if v_licenza.proposta_id is not null then
    update public.proposte
      set stato = 'ritirata', decisa_il = now()
      where id = v_licenza.proposta_id;
  end if;
end;
$$;

create or replace function public.ritira_proposta(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.proposte
    set stato = 'ritirata', decisa_il = now()
    where id = p_id and autore = (select auth.uid())
      and stato in ('inviata', 'da_rivedere', 'rifiutata');

  if not found then
    raise exception 'Proposta non trovata, o già pubblicata: in quel caso revoca la licenza'
      using errcode = '42501';
  end if;

  update public.licenze
    set revocata_il = now(), motivo_chiusura = 'ritirata'
    where proposta_id = p_id and revocata_il is null;
end;
$$;

create or replace function public.rifiuta_proposta(p_id bigint, p_nota text)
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
    raise exception 'Indica il motivo del rifiuto' using errcode = '22023';
  end if;
  update public.proposte
    set stato = 'rifiutata', nota_revisione = btrim(p_nota),
        decisa_il = now(), decisa_da = (select auth.uid())
    where id = p_id and stato = 'inviata';
  if not found then
    raise exception 'La proposta non è in attesa di revisione' using errcode = '55000';
  end if;
  update public.licenze set revocata_il = now(), motivo_chiusura = 'rifiutata'
    where proposta_id = p_id and revocata_il is null;
end;
$$;

-- --------------------------------------------------------------------------
-- 3. Quota: vale anche quella dell'anno prossimo
-- --------------------------------------------------------------------------
-- Dal giorno in cui apre la campagna (deciso dal direttivo, a dicembre) le
-- domande e i rinnovi sono già dell'anno dopo: chi ha pagato è socio da
-- subito, non dal 1° gennaio.
create or replace function privato.email_in_regola(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from privato.soci s
    where s.email = privato.normalizza_email(p_email)
      and s.pagato
      and s.rimosso_il is null
      and (
        s.anno >= extract(year from privato.oggi())
        or (
          s.anno = extract(year from privato.oggi()) - 1
          and privato.oggi() < make_date(extract(year from privato.oggi())::int, 1, 1)
                               + privato.giorni_tolleranza()
        )
      )
  );
$$;

-- --------------------------------------------------------------------------
-- 5. Cambio di email
-- --------------------------------------------------------------------------
-- La stessa persona, a meno di maiuscole e spazi
create function privato.stesso_nome(p_uno text, p_altro text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select lower(regexp_replace(btrim(p_uno), '\s+', ' ', 'g'))
       = lower(regexp_replace(btrim(p_altro), '\s+', ' ', 'g'));
$$;

create table privato.email_cambiate (
  email text primary key,
  nome text not null,
  quando timestamptz not null default now()
);

comment on table privato.email_cambiate is
  'Indirizzi che un socio non usa più nel libro soci ma a cui è ancora legato '
  'un account o un''opera. La sincronizzazione toglie la riga quando non c''è '
  'più niente da spostare.';

alter table privato.email_cambiate enable row level security;
revoke all on privato.email_cambiate from anon, authenticated;

-- Con il nuovo collegamento, l'account che prende il nuovo indirizzo
alter table privato.inviti
  add column sposta_utente uuid references auth.users (id) on delete set null;

-- Nel foglio una persona ha cambiato email (stessa riga, o stesso numero e
-- stesso nome dell'anno prima): le sue opere passano subito al nuovo
-- indirizzo; l'account resta da spostare col prossimo collegamento.
create function privato.segui_cambio_email(
  p_anno integer, p_numero text, p_nome text, p_prima text, p_adesso text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_prima is null then return; end if;
  -- Un indirizzo in comune con un altro socio resta com'è
  if exists (
    select 1 from privato.soci s
    where s.email = p_prima and s.rimosso_il is null and s.anno >= p_anno
      and not privato.stesso_nome(s.nome, p_nome)
  ) then
    return;
  end if;

  if p_adesso is not null then
    update privato.opere_soci set email = p_adesso where email = p_prima;
  end if;
  if exists (select 1 from auth.users u where privato.normalizza_email(u.email) = p_prima)
     or exists (select 1 from privato.opere_soci o where o.email = p_prima) then
    insert into privato.email_cambiate (email, nome) values (p_prima, p_nome)
    on conflict (email) do update set nome = excluded.nome, quando = now();
  end if;
end;
$$;

-- L'indirizzo che il socio aveva prima, se lì c'è ancora qualcosa di suo (un
-- account, delle opere). È un suggerimento basato sul nome: lo conferma il
-- redattore che crea il collegamento. Mai l'indirizzo di un redattore, né
-- uno che nel libro soci è ancora di qualcuno.
create function privato.email_precedente(p_email text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  with io as (
    select s.anno, s.nome, s.email from privato.socio_di(p_email) s where s.numero is not null
  ), prima as (
    select c.email, c.quando
      from privato.email_cambiate c join io on privato.stesso_nome(c.nome, io.nome)
    union all
    select v.email, v.sincronizzato_il
      from privato.soci v join io on v.anno < io.anno and privato.stesso_nome(v.nome, io.nome)
  )
  select p.email
  from prima p cross join io
  where p.email <> io.email
    and not privato.email_di_redattore(p.email)
    and not exists (
      select 1 from privato.soci a
      where a.email = p.email and a.rimosso_il is null and a.anno >= io.anno)
    and (
      exists (select 1 from privato.opere_soci o where o.email = p.email)
      or (exists (select 1 from auth.users u where privato.normalizza_email(u.email) = p.email)
          and not exists (select 1 from auth.users u where privato.normalizza_email(u.email) = io.email))
    )
  order by p.quando desc
  limit 1;
$$;

revoke all on function
  privato.stesso_nome(text, text), privato.email_precedente(text),
  privato.segui_cambio_email(integer, text, text, text, text)
  from public, anon, authenticated;

-- Il collegamento personale. Nuovo: p_sposta, quando il redattore conferma
-- che il socio è la persona dell'indirizzo di prima (email_precedente).
drop function public.crea_invito(text);

create function public.crea_invito(p_email text, p_sposta boolean default false)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := privato.normalizza_email(p_email);
  v_prima text;
  v_utente uuid;
  v_segreto text;
begin
  if not privato.e_redattore() then
    raise exception 'Riservato ai redattori' using errcode = '42501';
  end if;
  if v_email is null or (privato.socio_di(v_email)).numero is null then
    raise exception 'Nessun socio con questo indirizzo' using errcode = '22023';
  end if;
  if privato.email_di_redattore(v_email) then
    raise exception 'È l''indirizzo di un redattore: il collegamento personale non vale per la gestione. Per proporre corti come socio serve un altro indirizzo nel libro soci.' using errcode = '22023';
  end if;

  if coalesce(p_sposta, false) then
    v_prima := privato.email_precedente(v_email);
    if v_prima is null then
      raise exception 'Non c''è più niente da spostare: ricarica la scheda Soci' using errcode = '22023';
    end if;
    update privato.opere_soci set email = v_email where email = v_prima;
    -- L'account cambia indirizzo quando il socio apre il collegamento
    if not exists (select 1 from auth.users u where privato.normalizza_email(u.email) = v_email) then
      select u.id into v_utente from auth.users u where privato.normalizza_email(u.email) = v_prima;
    end if;
  end if;

  v_segreto := encode(extensions.gen_random_bytes(32), 'hex');

  insert into privato.inviti (email, impronta, creato_da, sposta_utente)
  values (v_email, privato.impronta(v_segreto), (select auth.uid()), v_utente)
  on conflict (email) do update
    set impronta = excluded.impronta,
        creato_il = now(),
        creato_da = excluded.creato_da,
        sposta_utente = excluded.sposta_utente,
        usato_il = null;

  return v_segreto;
end;
$$;

revoke all on function public.crea_invito(text, boolean) from public, anon;
grant execute on function public.crea_invito(text, boolean) to authenticated;

-- Come 20261113210000, più "sposta": l'account a cui la Edge Function dà il
-- nuovo indirizzo prima di aprire la sessione.
create or replace function public.verifica_invito(p_segreto text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_sposta uuid;
  v_socio privato.soci;
begin
  -- usato adesso, o mai: solo se non è già stato usato e non è scaduto
  update privato.inviti i
    set usato_il = now()
    where i.impronta = privato.impronta(p_segreto)
      and i.usato_il is null
      and i.creato_il > now() - interval '7 days'
    returning i.email, i.sposta_utente into v_email, v_sposta;

  -- invito sconosciuto, già usato, scaduto, o di un redattore: nessuna sessione
  if v_email is null or privato.email_di_redattore(v_email) then
    return null;
  end if;
  -- chi nel frattempo è diventato redattore non si sposta da qui
  if v_sposta is not null and exists (select 1 from privato.redattori r where r.user_id = v_sposta) then
    return null;
  end if;

  v_socio := privato.socio_di(v_email);
  if v_socio.numero is null then
    return null;
  end if;

  return jsonb_build_object('email', v_email, 'nome', v_socio.nome, 'sposta', v_sposta);
end;
$$;

-- Una riga per persona, la più recente fra l'anno scorso e il prossimo (prima
-- l'anno prossimo non c'era, e un socio di dicembre non si vedeva), più
-- l'indirizzo di prima se c'è qualcosa da spostare.
drop function public.elenco_soci();

create function public.elenco_soci()
returns table (
  anno smallint,
  numero text,
  nome text,
  email text,
  pagato boolean,
  data_pagamento date,
  in_regola boolean,
  invito_creato_il timestamptz,
  ultimo_accesso timestamptz,
  email_precedente text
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
    select s.anno, s.numero, s.nome, s.email, s.pagato, s.data_pagamento,
           coalesce(privato.email_in_regola(s.email), false),
           i.creato_il, i.usato_il,
           privato.email_precedente(s.email)
    from privato.soci s
    left join privato.inviti i on i.email = s.email
    where s.rimosso_il is null
      and s.anno >= extract(year from privato.oggi()) - 1
      and not exists (
        select 1 from privato.soci n
        where n.anno > s.anno and n.rimosso_il is null
          and (n.email = s.email or privato.stesso_nome(n.nome, s.nome))
      )
    order by s.anno desc, s.numero;
end;
$$;

revoke all on function public.elenco_soci() from public, anon;
grant execute on function public.elenco_soci() to authenticated;

-- --------------------------------------------------------------------------
-- 4. Sincronizzazione: esito di ogni scheda, ed errori in vista
-- --------------------------------------------------------------------------
create or replace function public.sincronizza_soci(p_chiave text, p_anno integer, p_righe jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attesa text;
  v_riga jsonb;
  v_numero text;
  v_nome text;
  v_email text;
  v_email_prima text;
  v_numeri text[] := '{}';
  v_senza_email text[] := '{}';
  v_scartate integer := 0;
  v_rimossi integer;
  v_esito jsonb;
begin
  select valore ->> 'impronta' into v_attesa
  from privato.impostazioni where chiave = 'sync_chiave';

  if v_attesa is null or p_chiave is null
     or privato.impronta(p_chiave) <> v_attesa then
    raise exception 'Chiave di sincronizzazione non valida' using errcode = '42501';
  end if;

  if p_anno is null
     or abs(p_anno - extract(year from privato.oggi())::int) > 1 then
    raise exception 'Anno non valido: %', p_anno using errcode = '22023';
  end if;

  if jsonb_typeof(p_righe) <> 'array' or jsonb_array_length(p_righe) = 0 then
    raise exception 'Nessuna riga: la sincronizzazione non cancella l''elenco' using errcode = '22023';
  end if;

  for v_riga in select * from jsonb_array_elements(p_righe) loop
    v_numero := nullif(btrim(v_riga ->> 'numero'), '');
    v_nome := nullif(btrim(v_riga ->> 'nome'), '');
    if v_numero is null or v_nome is null then
      v_scartate := v_scartate + 1;
      continue;
    end if;

    v_email := privato.normalizza_email(v_riga ->> 'email');
    if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
      v_email := null;
    end if;
    if v_email is null then
      v_senza_email := v_senza_email || (v_numero || ' ' || v_nome);
    end if;

    -- L'email di questa persona prima di adesso: nella stessa riga o, se la
    -- riga è nuova, in quella dell'anno prima con lo stesso numero (il numero
    -- di tessera è della persona) e lo stesso nome
    select s.email into v_email_prima
      from privato.soci s
      where s.numero = v_numero
        and s.anno in (p_anno, p_anno - 1)
        and privato.stesso_nome(s.nome, v_nome)
      order by s.anno desc
      limit 1;
    if v_email_prima is distinct from v_email then
      perform privato.segui_cambio_email(p_anno, v_numero, v_nome, v_email_prima, v_email);
    end if;

    insert into privato.soci
      (anno, numero, nome, email, pagato, data_pagamento, data_tesseramento,
       sincronizzato_il, rimosso_il)
    values
      (p_anno, v_numero, v_nome, v_email,
       coalesce((v_riga ->> 'pagato')::boolean, false),
       nullif(v_riga ->> 'data_pagamento', '')::date,
       nullif(v_riga ->> 'data_tesseramento', '')::date,
       now(), null)
    on conflict (anno, numero) do update
      set nome = excluded.nome,
          email = excluded.email,
          pagato = excluded.pagato,
          data_pagamento = excluded.data_pagamento,
          data_tesseramento = excluded.data_tesseramento,
          sincronizzato_il = excluded.sincronizzato_il,
          rimosso_il = null;

    v_numeri := v_numeri || v_numero;
  end loop;

  update privato.soci
    set rimosso_il = now()
    where anno = p_anno and rimosso_il is null and numero <> all (v_numeri);
  get diagnostics v_rimossi = row_count;

  v_esito := jsonb_build_object(
    'anno', p_anno,
    'quando', now(),
    'righe', coalesce(array_length(v_numeri, 1), 0),
    'scartate', v_scartate,
    'senza_email', to_jsonb(v_senza_email),
    'rimossi', v_rimossi
  );

  -- In cima l'ultimo esito, in "anni" l'ultimo di ogni scheda: a cavallo
  -- dell'anno le schede vive sono due
  insert into privato.impostazioni as i (chiave, valore)
  values ('sync_soci', v_esito || jsonb_build_object('anni', jsonb_build_object(p_anno::text, v_esito)))
  on conflict (chiave) do update
    set valore = v_esito || jsonb_build_object('anni',
          coalesce(i.valore -> 'anni', '{}'::jsonb) || jsonb_build_object(p_anno::text, v_esito)),
        modificato_il = now();

  -- La scheda è a posto: l'errore di prima non vale più
  update privato.impostazioni
    set valore = valore - p_anno::text, modificato_il = now()
    where chiave = 'sync_errori' and valore ? p_anno::text;

  -- I vecchi indirizzi servono finché c'è qualcosa da spostare
  delete from privato.email_cambiate c
    where not exists (select 1 from auth.users u where privato.normalizza_email(u.email) = c.email)
      and not exists (select 1 from privato.opere_soci o where o.email = c.email);

  return v_esito;
end;
$$;

-- Lo script del foglio non riesce a leggere una scheda (un numero doppio, una
-- colonna rinominata): i soci di quella scheda restano com'erano, e la
-- Dashboard lo dice finché la scheda non torna a posto.
create function public.segnala_errore_sync(p_chiave text, p_anno integer, p_messaggio text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attesa text;
  v_errore jsonb;
begin
  select valore ->> 'impronta' into v_attesa
  from privato.impostazioni where chiave = 'sync_chiave';
  if v_attesa is null or p_chiave is null or privato.impronta(p_chiave) <> v_attesa then
    raise exception 'Chiave di sincronizzazione non valida' using errcode = '42501';
  end if;
  if p_anno is null or abs(p_anno - extract(year from privato.oggi())::int) > 1 then
    raise exception 'Anno non valido: %', p_anno using errcode = '22023';
  end if;

  v_errore := jsonb_build_object(p_anno::text, jsonb_build_object(
    'messaggio', left(coalesce(nullif(btrim(p_messaggio), ''), 'errore sconosciuto'), 500), 'quando', now()));
  insert into privato.impostazioni as i (chiave, valore) values ('sync_errori', v_errore)
  on conflict (chiave) do update set valore = i.valore || v_errore, modificato_il = now();
end;
$$;

revoke all on function public.segnala_errore_sync(text, integer, text) from public;
grant execute on function public.segnala_errore_sync(text, integer, text) to anon, authenticated, service_role;

-- Gli errori delle schede ancora in uso
create function privato.errori_sync()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'anno', e.anno::int, 'messaggio', e.voce ->> 'messaggio', 'quando', e.voce ->> 'quando')
           order by e.anno), '[]'::jsonb)
  from privato.impostazioni i, jsonb_each(i.valore) as e (anno, voce)
  where i.chiave = 'sync_errori'
    and abs(e.anno::int - extract(year from privato.oggi())::int) <= 1;
$$;

revoke all on function privato.errori_sync() from public, anon, authenticated;

-- Nuovo: gli errori delle schede; le licenze sostituite o rifiutate non sono
-- revoche del socio.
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
        'id', p.id, 'titolo', p.dati ->> 'titolo', 'inviata_il', p.inviata_il) order by p.inviata_il), '[]'::jsonb)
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

-- Nuovo: fra le attività, "ha revocato" solo se lo ha fatto il socio.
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
                 privato.nome_utente(p.autore) || ' ha inviato «' || coalesce(p.dati ->> 'titolo', 'senza titolo') || '»' as testo
          from public.proposte p where p.inviata_il is not null
          union all
          -- Decisioni sulle proposte, e ritiri
          select p.decisa_il, 'decisione',
                 case p.stato
                   when 'approvata' then '«' || coalesce(p.dati ->> 'titolo', '') || '» approvata da ' || coalesce(privato.nome_utente(p.decisa_da), 'un redattore')
                   when 'rifiutata' then '«' || coalesce(p.dati ->> 'titolo', '') || '» rifiutata da ' || coalesce(privato.nome_utente(p.decisa_da), 'un redattore')
                   when 'da_rivedere' then 'Chieste modifiche a «' || coalesce(p.dati ->> 'titolo', '') || '» da ' || coalesce(privato.nome_utente(p.decisa_da), 'un redattore')
                   when 'ritirata' then privato.nome_utente(p.autore) || ' ha ritirato la proposta «' || coalesce(p.dati ->> 'titolo', '') || '»'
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
