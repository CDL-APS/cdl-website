# Handoff 4 dicembre 2026 — La Grande Buca, serata conclusa, vetrina

Branch `la-grande-buca`.

## Cosa è cambiato

- **La Grande Buca** (CDL e I Le Lucertole, 2026, regia di Francesco
  Pasquinelli): pagina scritta a mano `la-grande-buca.html` +
  `assets/css/pages/la-grande-buca.css`. Contiene il lettering (PNG nei suoi
  colori) che all'apertura si scrive da sinistra a destra, poi il corto e quattro
  fotogrammi a schermo, senza testo, perché l'utente non ne ha chiesto.
  Movimenti: la scrittura all'apertura e lo zoom leggero dell'ultima foto
  mentre entra (CSS, `animation-timeline: view()`). Con "riduci movimento"
  tutto è fermo.
  - Fonti: il lettering è `La Grande Buca - titolo.png` (era nei Download
    dell'utente), rifilato e ridotto a 256 colori. I fotogrammi vengono
    dallo zip dell'utente; ai tre screenshot sono state tolte le bande nere
    laterali e il marchio CDL in basso a destra.
  - I crediti sono solo nel database: `opere` id 13 e i 15 `interpreti`.
    Sono stati presi dai titoli di coda sul Drive (cartella del corto:
    `2@3x.png` troupe, `1@3x.png` cast). Trucco e costumi, che nei titoli
    sono un ruolo solo, stanno in tutte e due le colonne. Non c'è un
    soggetto/sceneggiatura: nei titoli c'è "Produzione e soggetto: CDL &
    I Le Lucertole" in una versione e "Una produzione" in un'altra.
- **Il corto su YouTube** (https://youtu.be/1McsKZzPRTw, pubblico dalle 14
  del 4 dicembre) è nella seconda schermata della pagina. Prima del clic c'è
  la copertina (`passaggio.jpg`) con un tasto tondo nei colori del
  lettering; al clic YouTube si carica (`youtube-nocookie.com`,
  `la-grande-buca.js`) e parte. Lo schermo ha le proporzioni del video
  (988×720). La riproduzione è stata provata in Chrome: il video parte e
  scorre. `video_url` è anche nel database, così Produzioni mostra
  "Guarda". L'ultima foto (la torre) ha preso lo zoom allo scorrimento che
  prima era della foto diventata copertina.
- `PAGINE_OPERE` e `indirizzoOpera()` sono in `dati.js` (prima stava in
  `comune.js`); `TITOLI_GRAFICI` ora è una mappa codice → file.
  `opera.html?film=lagrandebuca` rimanda alla pagina.
- **Vetrina**: un lettering senza colore (né della slide né del corto o
  dell'evento) resta nei suoi colori, in home e nell'anteprima della
  Dashboard. Le slide esistenti hanno tutte un colore, quindi per loro non
  cambia niente.
- **Serata del 27 novembre**: al posto del tasto Associati c'è "Contenuti in
  arrivo" con un cursore che lampeggia. Il resto è invariato.

## Database

- L'opera 13 è stata inserita il 4 dicembre **non pubblicata**, prima
  dell'unione.
- Dopo l'unione su `main`:
  - `pubblicata = true`;
  - una nuova riga di `vetrina`: `opera_id` 13, testo "Quando smettono di
    giocare i bambini?", immagine `assets/img/film/la-grande-buca/torre.jpg`,
    `colore` vuoto, `colore_testo` `#f7f7f7`, posizione 1;
  - l'ordine delle slide diventa: serata 2, sala 3, Long Story Short 4.

  Le copie di riserva (`data/opere.json`, `data/vetrina.json`) hanno già lo
  stato finale.

## Da sapere

- Il fotogramma (`opere/lagrandebuca.jpg`) non è nello spazio immagini: la
  prima richiesta a Supabase risponde 404 e poi lo serve la copia locale.
  Ricaricarlo dalla gestione (scheda Opere) toglie il 404, ma è una
  questione di ordine.
- Il controllo finale della skill di design (`gate.mjs`) non è stato
  attivato: le sue regole sul testo (un h1 che dice cosa si vende, un
  "fatto" nella prima schermata) vanno contro "niente testo".
  `assets/layout/check.mjs` non trova niente a 1440 e a 1024. Sotto i
  1024 px segnala le sezioni più basse di uno schermo: è voluto, è la
  regola del sito (`components.css`).
