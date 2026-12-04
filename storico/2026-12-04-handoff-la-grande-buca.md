# Handoff 4 dicembre 2026 — La Grande Buca, serata conclusa, vetrina

Branch `la-grande-buca`.

## Cosa è cambiato

- **La Grande Buca** (CDL e I Le Lucertole, 2026, regia di Francesco
  Pasquinelli): pagina scritta a mano `la-grande-buca.html` +
  `assets/css/pages/la-grande-buca.css` + `assets/js/la-grande-buca.js`.
  La prima versione (lettering sulla carta, poi foto staccate da spazi
  bianchi) all'utente non è piaciuta: "impaginata senza gusto, le clip sono
  tutte sconnesse". Quella attuale segue le sue indicazioni:
  - il lettering resta fermo al centro (sticky) mentre sotto scorrono quattro
    still a schermo pieno, attaccate (ivy, bambini, terrazza, festa);
    all'apertura si scrive da sinistra a destra;
  - sulla carta (tutto chiaro sotto le still, scelta dell'utente), il corto su YouTube (https://youtu.be/1McsKZzPRTw, pubblico
    dalle 14 del 4 dicembre): copertina con la torre e un disco chiaro col
    triangolo nel rosso del lettering (al passaggio i colori si scambiano). Il video si carica solo al clic
    (`youtube-nocookie.com`) e parte; lo schermo ha le proporzioni del video
    (988×720). La riproduzione è stata provata in Chrome;
  - in fondo i crediti come titoli di coda, nel rosso del lettering sulla
    carta (sul nero il rosso non si leggeva).
  - Il triangolo del play è centrato a occhio (il suo riquadro sta 1 px a
    destra del centro).
  - Il lettering è `La Grande Buca - titolo.png` (era nei Download
    dell'utente), rifilato, ridotto a 256 colori e con "La Rabbia" passato
    dal rosso al crema, come nella miniatura di YouTube: in rosso sulle foto
    non si leggeva.
  - Ai tre screenshot dello zip sono state tolte le bande nere e il marchio
    CDL.
  - Crediti dai titoli di coda sul Drive (cartella del corto: `2@3x.png`
    troupe, `1@3x.png` cast, `titoli_03_crew_trasparente.png`, più recente,
    da cui viene "Produzione e soggetto: CDL & I Le Lucertole",
    `titoli_04_ringraziamenti_trasparente.png`). Sono anche nel database
    (`opere` id 13, 15 `interpreti`, `video_url`); trucco e costumi stanno
    in tutte e due le colonne.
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

## Ritocchi dopo la pubblicazione (4 dicembre, pomeriggio)

- Il titolo senza "La Rabbia" (`lagrandebuca-titolo.png`) è usato nella
  slide della home e in Produzioni; la pagina del corto tiene quello col
  sottotitolo (`lagrandebuca-crema.png`).
- In Produzioni il lettering resta nei suoi colori (`COLORI_LETTERING`) e
  il blocco si chiama "Fuori ora" quando il corto ha il video.
- Il tasto della slide al passaggio diventa rosso del corto (#a51414).
- I crediti sono in Libre Baskerville come i titoli di coda: ruoli in
  corsivo, nomi in grassetto, righe fitte, gruppi staccati dove lo sono nei
  titoli; i ruoli con le maiuscole dei titoli ("Fotografia e Color").

