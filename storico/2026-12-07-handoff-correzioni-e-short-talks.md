# Handoff — correzioni e Short Talks dalla gestione (7 dicembre 2026)

Una sessione lunga, partita da un controllo generale del sito. Tutto è
online su `main` (PR #20 unita, poi alcuni commit diretti su `main`
autorizzati dall'utente per modifiche piccole). Niente lavoro in corso:
il prossimo branch parte da `main`.

## Cosa è stato fatto

**Dal controllo del sito** (nessun errore in console, nessun collegamento
rotto; trovati e sistemati):
- regolamento di Long Story Short: era un PDF privato sul Drive, ora è in
  `assets/doc/regolamento-long-story-short-2026.pdf`;
- tag Open Graph su tutte le pagine pubbliche, immagini 1200×630 in
  `assets/img/condivisione/` (`cdl.jpg` per home, Contatti, Sostieni, opera);
- `robots.txt` ridotto, nuova `sitemap.xml` (da aggiornare a mano);
- fotogrammi dei corti ricaricati dall'utente dalla gestione (erano di 1–4
  MB); tessera di Sostieni da 830 KB a 35 KB (WebP);
- crediti della Grande Buca allineati al database.

**Home**: passando su Eventi o Produzioni il colore della sezione arriva
anche sotto il rullino (regole su `#top`, `home.css`).

**Caratteri degli eventi** in un posto solo: classi `carattere--inter` e
`carattere--vt323` in fondo a `components.css`, sul `<main>` delle pagine,
sulle slide della vetrina, sui blocchi di Eventi; lo stesso `<link>` a
Google Fonts su tutte le pagine. Le opere restano senza carattere (il loro
`titolo_font` serve solo al titolo grafico).

**Colori in gestione** (`sceltaColore()` in `gestione.js`, usata da opere
ed eventi): i colori principali del titolo grafico (opere) o di logo e
locandina (eventi), e il contagocce (EyeDropper in Chrome, clic sulle
immagini del modulo altrove).

**Short Talks dalla gestione** (dettagli in
`storico/2026-12-07-piano-short-talks.md`):
- le sei pagine Short Talks sono composte dal database
  (`modello-evento.js`), identiche pixel per pixel alle originali; i file
  scritti a mano sono tolti, i vecchi indirizzi rimandano (301);
- indirizzi `/eventi/<codice>`, con `<base href="/">` in `evento.html` ed
  `eventi.html`; l'edge function `netlify/edge-functions/evento.js` scrive
  titolo, testo e immagine delle anteprime dei link;
- **In arrivo** (colonna `in_arrivo`): etichetta su scheda, pagina (con la
  data se fissata), home, nastro; la data può mancare solo così;
- modulo minimo: evento, locandina (PDF, PNG o JPG; da un PDF la prima
  pagina, con pdf.js in `assets/js/vendor/pdfjs-6.5.438/`), pagina (logo,
  colore, presentazione, post), serate (corti, parti, foto); serie fissa;
  campi secondo il tipo di pagina (composta o scritta a mano);
- sulle schede di Eventi un logo caricato dalla gestione prende il colore
  dell'evento (`tintaLogo()`); i loghi in `assets/` restano nei loro colori.

**Primo Short Talks creato dalla gestione**: Short Talks #4 x LAIFF (13
dicembre 2026), pubblicato e in arrivo; è anche nella copia di riserva.

**Database** (migrazioni in `supabase/migrations/`, tutte applicate):
`20261207120000_short_talks_a_blocchi`, `…130000_short_talks_nomi_e_in_arrivo`,
`…140000_short_talks_senza_pagina`, `…150000_short_talks_4_presentazione`.

**Strumenti nuovi** in `storico/strumenti/`: `server.py` (il sito in
locale con `/eventi/<codice>` e gli indirizzi senza `.html`: è il comando
nuovo per provarlo), `estrai-evento.js` e `confronta-evento.js` (dalla
pagina scritta a mano ai blocchi, e confronto pixel per pixel).

## Da sapere per la prossima sessione

- La copia di riserva `data/eventi.json` va aggiornata a mano quando si
  crea uno Short Talks; le sue immagini stanno solo nello spazio
  `immagini` di Supabase.
- Le foto e i loghi sostituiti o tolti da un evento restano nello spazio
  `immagini` (nessuno li cancella).
- "In evidenza" in Eventi mostra ancora la serata del 27 novembre
  (`#evidenza` in `eventi.html`, scritto a mano): si cambia quando l'utente
  lo chiede.
- Il post Instagram della serata di Short Talks #4 è stato incollato con i
  parametri di tracciamento (`?utm_source=…`): funziona, si può ripulire.
- Il permesso di pubblicare direttamente su `main` l'utente lo dà caso per
  caso: di norma si lavora su un branch con una pull request.

## Da fare (anche in `CLAUDE.md`)

1. Controllare le anteprime dei link degli Short Talks su WhatsApp o con lo
   strumento di debug di Facebook.
2. Togliere `.html` dagli indirizzi del sito (deciso, dopo gli Short Talks).
3. Decidere se ripulire le immagini orfane dello spazio `immagini`.
