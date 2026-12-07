# Piano — gli Short Talks dalla gestione (7 dicembre 2026)

Decisioni dell'utente (7 dicembre 2026):

- gli **Short Talks** si creano e si modificano dalla gestione, con il
  modello che compone già Short Talks #1 (`evento.html`,
  `modello-evento.js`, `gestione-eventi.js`: vedi
  `2026-11-13-piano-eventi-gestione.md`, che resta il riferimento tecnico);
- **tutte e sei** le pagine Short Talks già online passano al modello
  (#1, #2, #3 x LAIFF, Nòt 2025 e 2026, OFF #1), **senza cambiare niente
  di come appaiono** le pagine degli eventi passati;
- un evento si può segnare **In arrivo** a mano (una casella in gestione):
  l'etichetta compare sulla sua scheda in Eventi, nella sua pagina e
  nell'elenco della home; la data può mancare ("data da annunciare"); il
  segno lo toglie il redattore;
- gli eventi che non sono Short Talks (Long Story Short, Blue Hour, la
  serata del 27 novembre) restano pagine scritte a mano: per eventi con
  una sola edizione uno standard non serve;
- togliere `.html` dagli indirizzi si fa **dopo**, su una base ferma.

## Fatto il 7 dicembre (branch `correzioni`)

1. **Dati delle cinque pagine nei blocchi**, senza ricopiarli a mano: uno
   script (in Chrome, sul DOM della pagina) ricava logo, colore, post
   Instagram, presentazione e serate nella forma del modello. Da
   `short-talks-1.html` ricava esattamente i blocchi già nel database:
   è la prova che l'estrazione è fedele.
2. **Copie di riserva**: i dati stanno in `data/eventi.json`.
3. **Verifica**: con `MODELLO_EVENTI` acceso solo in locale e `?riserva`,
   `evento.html?e=<codice>` confrontata con la pagina scritta a mano:
   - struttura del `<main>` (tag, classi, testi, link, immagini, misure,
     attributi di accessibilità) uguale riga per riga in tutte e sei;
   - schermate a pagina intera uguali pixel per pixel a 1440 e 375 px
     (un pixel di sfumatura in Short Talks #1);
   - unica differenza: il nome dell'evento (vedi "Da decidere").
4. **Migrazione pronta, non ancora applicata**:
   `supabase/migrations/20261207120000_short_talks_a_blocchi.sql`.

## Decisioni (7 dicembre 2026)

- I nomi restano quelli delle pagine: "Short Talks #1", "#2", "OFF #1"
  (database aggiornato).
- **Indirizzi e anteprime: opzione A.** Ogni evento composto ha
  `/eventi/<codice>`; titolo, descrizione, copertina e indirizzo li scrive
  nell'HTML l'edge function `netlify/edge-functions/evento.js`.

## Fatto, dopo le decisioni

- **Database**: dati dei blocchi applicati e confrontati con la copia di
  riserva (uguali); nomi; colonna `in_arrivo`, `data_inizio` facoltativa
  solo per un evento in arrivo, `grant select (in_arrivo)` ad `anon`
  (verificato con la chiave pubblica; le colonne private restano chiuse).
- **Modello acceso** (`MODELLO_EVENTI`), indirizzi `/eventi/<codice>`,
  `<base href="/">` in `evento.html` ed `eventi.html` (con la sala
  l'indirizzo cambia in `/eventi/…`: senza, barra e collegamenti
  porterebbero dentro `/eventi/`), indirizzi calcolati da
  `document.baseURI`, salti `#…` tenuti nella pagina (`comune.js`).
- **Verifica finale**: le sei pagine composte in locale da
  `/eventi/<codice>` confrontate con le pagine scritte a mano ancora online
  su `main`: schermate uguali pixel per pixel a 1440 e 375 px; struttura
  uguale tranne i collegamenti ai corti, che Netlify scrive `/opera?film=`
  e il modello `opera.html?film=` (stessa pagina).
- **Pagine scritte a mano tolte**, con le loro regole in `evento.css`; i
  vecchi indirizzi (`/short-talks-1.html`, `/short-talks-1`) rimandano con un
  301. `sitemap.xml` aggiornata.
- **In arrivo**: etichetta sulla scheda di Eventi, in cima al racconto
  della pagina, "in arrivo" nell'elenco della home, "Prossimo evento" nel
  nastro; provato con un evento di prova nelle copie di riserva (poi tolto).
- **Gestione**: scheda Eventi accesa, "Nuovo Short Talks" (serie già
  scelta), casella In arrivo (la data diventa facoltativa), note su
  descrizione e copertina (servono alle anteprime). Provata con
  `gestione-finta.js` a 1280 e 375 px: salvare Short Talks #2 senza
  modifiche manderebbe esattamente i dati letti; un nuovo Short Talks in
  arrivo parte senza data.
- **Revisione di sicurezza mirata** (i punti del n. 5 del piano del 13
  novembre): collegamenti dei testi da `indirizzoSicuro()`, tag Instagram e
  post con espressioni chiuse, immagini solo da `assets/img/eventi/` o
  `eventi/`, anteprima solo da `blob:` dello stesso sito, testi da `esc()`;
  nello spazio `immagini` scrivono solo i redattori, come in `eventi`.

## Da fare

Fatti il 7 dicembre: deploy di prova (edge function, rimandi, sala),
unione in `main` (PR #20), `20261207140000_short_talks_senza_pagina.sql`
applicata, controllo sul sito online, prova dell'utente con l'accesso vero.

1. Le anteprime dei link su WhatsApp o Facebook (strumento di debug di
   Facebook).
2. Le foto tolte da un evento restano nello spazio `immagini/eventi/<codice>/`
   (nessuno le cancella): decidere se serve ripulirle.

## Strumenti

- `storico/strumenti/estrai-evento.js` — ricava i dati del modello da una
  pagina evento scritta a mano;
- `storico/strumenti/confronta-evento.js` — confronta pagina a mano e
  pagina del modello (struttura e schermate);
- `storico/strumenti/gestione-finta.js` — la gestione con l'accesso
  simulato.

Tutti richiedono `puppeteer-core` e Chrome (uso nel commento in cima).

## Il modulo minimo (7 dicembre 2026, pomeriggio)

Su richiesta dell'utente, dopo l'unione della PR #20 e direttamente su
`main`: il modulo degli Short Talks tiene solo quello che i sei Short Talks
usano. Fuori: riassunto e miniatura (il sito non li mostrava), descrizione
per gli Short Talks (l'anteprima dei link usa il primo paragrafo della
presentazione), sfondo, blocchi "Testo", nota ed elenco senza numeri delle
parti, descrizione delle foto, nome della striscia (ricavato). La copertina
diventa la **locandina** (in qualsiasi formato, subito sotto l'evento nel
modulo: soprattutto la fonte dei colori proposti per la pagina, poi
anteprima dei link e vetrina della home); senza, l'anteprima usa la prima foto delle serate. Un nuovo Short
Talks parte con una serata pronta. Le sei pagine, confrontate di nuovo con
quelle online: identiche.

Short Talks #4 x LAIFF, creato quel giorno col modulo di prima, aveva il
racconto nella descrizione e la presentazione vuota: il testo è passato
nella presentazione (`20261207150000_short_talks_4_presentazione.sql`).

