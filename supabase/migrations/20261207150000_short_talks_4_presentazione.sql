-- Short Talks #4 x LAIFF, creato il 7 dicembre 2026 col modulo di allora:
-- il racconto della serata era finito nella descrizione e la presentazione
-- (il testo della pagina) era vuota. Dal modulo semplificato dello stesso
-- giorno gli Short Talks non hanno più la descrizione: il testo passa nella
-- presentazione (la descrizione resta, per l'anteprima dei link).
update public.eventi
set presentazione = descrizione
where codice = 'short-talks-4-x-laiff' and presentazione is null and descrizione is not null;
