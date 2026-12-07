-- Short Talks dalla gestione (storico/2026-12-07-piano-short-talks.md).
--
-- 1. I nomi di tre Short Talks diventano quelli delle loro pagine (scelta
--    dell'utente, 7 dicembre 2026): il modello prende il nome dal database
--    per il titolo della scheda del browser e per gli screen reader.
update public.eventi set titolo = 'Short Talks #1' where codice = 'short-talks-1';
update public.eventi set titolo = 'Short Talks #2' where codice = 'short-talks-2';
update public.eventi set titolo = 'Short Talks OFF #1' where codice = 'short-talks-off-1';

-- 2. In arrivo: un evento annunciato e non ancora avvenuto, segnato a mano
--    dal redattore (che toglie il segno a evento passato). Il sito mostra
--    l'etichetta "In arrivo" sulla scheda in Eventi, nella testata della
--    pagina e nell'elenco della home. La data può mancare ("data da
--    annunciare"), ma solo per un evento in arrivo.
alter table public.eventi add column in_arrivo boolean not null default false;
alter table public.eventi alter column data_inizio drop not null;
alter table public.eventi add constraint eventi_data_o_in_arrivo
  check (data_inizio is not null or in_arrivo);

-- Il pubblico legge le colonne una per una (20261113200000_colonne_pubbliche.sql)
grant select (in_arrivo) on public.eventi to anon;
