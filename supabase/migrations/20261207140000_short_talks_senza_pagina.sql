-- Gli Short Talks non hanno più una pagina scritta a mano: le compone il
-- modello da /eventi/<codice> (storico/2026-12-07-piano-short-talks.md) e i
-- vecchi file rimandano lì (netlify.toml). Il campo pagina, che puntava a
-- quei file, si svuota.
--
-- DA APPLICARE SOLO DOPO L'UNIONE IN MAIN: fino a quel momento il sito
-- online usa ancora le pagine scritte a mano e il campo pagina per arrivarci.
update public.eventi set pagina = null
where codice in ('short-talks-1', 'short-talks-2', 'short-talks-3-x-laiff',
                 'short-talks-al-not-2025', 'short-talks-al-not-2026', 'short-talks-off-1');
