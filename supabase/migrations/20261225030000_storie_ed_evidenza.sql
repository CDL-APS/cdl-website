-- ==========================================================================
-- STORIE E CORTO IN EVIDENZA (25 dicembre 2026, richieste dell'utente)
--
-- 1. Testi della Cortoteca: la licenza per lo streaming passa alla versione 4,
--    l'autorizzazione per la scheda alla scheda-5. In più, all'articolo 1 e
--    quindi obbligatoria per chi accetta, l'immagine per le storie dei social
--    che il tasto Condividi offre a chiunque (assets/js/condividi.js); di
--    conseguenza cambiano gli articoli su divieti, revoca e consenso delle
--    persone nel fotogramma. L'uso promozionale di CDL (art. 3) resta una
--    casella facoltativa. I testi si ricavano da quelli di prima; l'impronta
--    garantisce che siano uguali ai file in supabase/licenze.
-- 2. opere.in_evidenza: il corto che apre la Cortoteca, grande quanto quattro
--    copertine. Uno solo: metterne uno in evidenza toglie quello di prima.
-- ==========================================================================

do $migrazione$
declare
  v record;
  v_testo text;
  v_cambio text[];
begin
  for v in select * from (values
    ('3', '4', 'streaming', '5d910019933a8df93f4992d9d26b1d987453d162a0b3740c1a904633ddef8d54', array[
      array[E'\nVersione 3\n', E'\nVersione 4\n'],
      array[E'il fotogramma forniti dal Concedente.\nIl video', E'il fotogramma forniti dal Concedente;\ne) comporre un''immagine per le storie dei social con il fotogramma, ritagliato quanto serve, il titolo, la regia, i generi, l''anno e la durata, e offrirla nel sito a chiunque voglia salvarla e pubblicarla sui propri profili per far conoscere l''Opera. L''immagine non contiene estratti del video.\nIl video'],
      array[E'né usarla a fini commerciali. Per ogni altro uso', E'né usarla a fini commerciali. L''immagine dell''articolo 1, lettera e), serve solo a far conoscere l''Opera. Per ogni altro uso'],
      array[E'ne interrompe la visione in Cortoteca, ma non revoca la licenza.', E'ne interrompe la visione in Cortoteca, ma non revoca la licenza. Con la rimozione dell''Opera il sito smette di offrire l''immagine dell''articolo 1, lettera e); quelle che altri hanno già salvato o pubblicato non dipendono da CDL.'],
      array[E'hanno acconsentito per iscritto alla sua diffusione online; per i minori', E'hanno acconsentito per iscritto alla sua diffusione online e, se compaiono nel fotogramma, alla sua condivisione sui social; per i minori']]),
    ('scheda-4', 'scheda-5', 'scheda', 'caeb6805e1eb84fe3b9134817dae08a8dcc6ba55ad63bdb87a00b0deb668ff1c', array[
      array[E'\nVersione scheda-4\n', E'\nVersione scheda-5\n'],
      array[E'e può risalire al suo collegamento.\nCDL non pubblica e non diffonde l''Opera intera.', E'e può risalire al suo collegamento.\nCDL può anche comporre un''immagine per le storie dei social con il fotogramma, ritagliato quanto serve, il titolo, la regia, i generi, l''anno e la durata, e offrirla nel sito a chiunque voglia salvarla e pubblicarla sui propri profili per far conoscere l''Opera. L''immagine non contiene estratti del video.\nCDL non pubblica e non diffonde l''Opera intera.'],
      array[E'né usarli a fini commerciali, salvo quanto previsto all''articolo 3.', E'né usarli a fini commerciali, salvo l''immagine per le storie dell''articolo 1 e quanto previsto all''articolo 3.'],
      array[E'nel formato necessario alla corretta visualizzazione nel sito, senza', E'nel formato necessario alla corretta visualizzazione nel sito e nell''immagine per le storie, senza'],
      array[E'che sta su un canale che non è di CDL non dipende da CDL.', E'che sta su un canale che non è di CDL non dipende da CDL. Con la rimozione della scheda il sito smette di offrire l''immagine per le storie; quelle che altri hanno già salvato o pubblicato non dipendono da CDL.'],
      array[E'hanno acconsentito alla loro pubblicazione online; per i minori', E'hanno acconsentito alla loro pubblicazione online e, se compaiono nel fotogramma, alla sua condivisione sui social; per i minori']])
  ) as x (da, a, tipo, impronta, cambi)
  loop
    select testo into strict v_testo from public.testi_licenza where versione = v.da;
    foreach v_cambio slice 1 in array v.cambi loop
      v_testo := replace(v_testo, v_cambio[1], v_cambio[2]);
    end loop;
    if encode(sha256(convert_to(v_testo, 'UTF8')), 'hex') <> v.impronta then
      raise exception 'Il testo % non è uguale al file in supabase/licenze', v.a;
    end if;
    insert into public.testi_licenza (versione, tipo, testo, sha256) values (v.a, v.tipo, v_testo, v.impronta);
  end loop;
end;
$migrazione$;

alter table public.opere add column in_evidenza boolean not null default false;
comment on column public.opere.in_evidenza is
  'Vero: il corto apre la galleria della Cortoteca, più grande degli altri. Uno solo alla volta.';
grant select (in_evidenza) on public.opere to anon;

create function privato.una_in_evidenza()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.opere set in_evidenza = false where in_evidenza and id <> new.id;
  return new;
end;
$$;
revoke all on function privato.una_in_evidenza() from public, anon, authenticated;

create trigger opere_una_in_evidenza before insert or update of in_evidenza on public.opere
  for each row when (new.in_evidenza) execute function privato.una_in_evidenza();
create unique index opere_in_evidenza_unica on public.opere (in_evidenza) where in_evidenza;
