# Note per chi lavora su questo progetto

Sito statico di CDL APS. Nessun build step, nessuna dipendenza npm: i file
sorgente sono quelli pubblicati. Netlify serve la radice del repository così
com'è.

**Vederlo in locale**: dalla cartella del progetto
`python3 storico/strumenti/server.py`, poi `http://localhost:5500` (Ctrl+C
per fermarlo). Dentro Claude Code: `! python3 storico/strumenti/server.py`.
È il server di Python con le due regole di `netlify.toml` che servono
nelle prove: `/eventi/<codice>` risponde con `evento.html` e le pagine
rispondono anche senza `.html` (`python3 -m http.server` non le conosce).

## Cortoteca online dal 25 dicembre 2026

In pausa dal 17 novembre 2026, riaccesa per intero con la PR #23 (branch
`quota-2027`): galleria, area socio, proposte con la firma, schede Proposte e
Soci in gestione. I deploy di prova usano **il database vero** (password,
proposte e licenze restano).

L'interruttore è `CORTOTECA_ATTIVA` in `dati.js`; per rispegnerla vanno
anche tolte le voci dall'HTML e rimessi i rimandi in `netlify.toml`
(`storico/2026-11-17-cortoteca-in-pausa.md`, dove sta anche il da fare
congelato: ordinamenti e ricerca globale, titoli grafici da ricaricare).
All'area socio si arriva da "Sei socio? Proponi il tuo corto" nella
Cortoteca. Com'è andato il lancio e che cosa resta:
`storico/2026-12-24-handoff-unione-e-lancio.md`.

## Da fare più avanti (non prioritario)

- [ ] **La serata del 27 novembre 2026** (`evento-riservato-1.html`): dal 30
  dicembre 2026 ha le foto e i video. Restano da decidere l'eventuale nome
  e che cosa mettere in "In evidenza" in Eventi (si
  riscrive il blocco in `eventi.html`).

- [ ] Forse: impaginazione più curata della mail che arriva dal modulo di
  Contatti (la notifica di Netlify Forms). Funziona, l'utente l'ha provata
  per intero il 19 novembre 2026; non gli piace molto com'è impaginata, ma
  non è detto che valga la pena cambiarla.
- [ ] Controllare le anteprime dei link degli Short Talks su WhatsApp o
  con lo strumento di debug di Facebook (`storico/2026-12-07-piano-short-talks.md`).
- [ ] Decidere se ripulire lo spazio `immagini` di Supabase dai file che un
  redattore ha sostituito o tolto (loghi, foto, locandine): restano lì,
  nessuno li cancella.
- [ ] Copia di riserva: quando si crea o si cambia uno Short Talks dalla
  gestione, aggiornare a mano `data/eventi.json` (come per le altre copie).
- [ ] **A ogni nuova edizione di Short Talks** (e a ogni modifica della
  pagina `short-talks.html`), richiesta dell'utente: aggiornare a mano i
  numeri della pagina (`.st-numeri`): serate organizzate (oggi 10: le
  edizioni in sala più le 4 di OFF) e autori coinvolti (oggi 26: registi
  diversi in tutti i programmi, OFF e edizione in arrivo compresi); durata
  (~100') e spettatori (~150) solo se l'utente lo dice.
- [ ] Facoltativo: aggiornare senza `.html` i collegamenti nelle mail della
  web app delle iscrizioni (`google/iscrizioni/`), che funzionano comunque
  grazie ai 301 (indirizzi senza estensione online dal 10 dicembre 2026,
  PR #22).
- [ ] Cortoteca, il da fare rimasto: `storico/2026-11-17-cortoteca-in-pausa.md`.
- [ ] **Versione internazionale** (chiesta dall'utente il 30 dicembre 2026):
  un interruttore della lingua, italiano e inglese. Da progettare insieme
  prima di scrivere codice: quali pagine, chi traduce i testi del database
  (corti ed eventi), indirizzi e anteprime dei link in inglese.
- [ ] **Feedback e proposte sulla Cortoteca**: si raccolgono nel foglio
  "Tracker Produzione&Cortoteca" (Drive condiviso Produzione), seconda scheda.
  Si guarda lì prima di mettere mano alla Cortoteca; si lavora solo su ciò che
  è "Approvata".
- [ ] **Chiedere a PayPal la tariffa per enti benefici** (la chiede l'utente):
  1,80% + 0,35 € invece di 3,40% + 0,35 €, "soggetta a richiesta e previa
  approvazione". Prima controllare che il conto sia Business e intestato a
  CDL APS.
- [ ] **Far revisionare i testi legali** (priorità bassa, 24 dicembre 2026:
  l'utente li ha approvati così per ora): informativa soci v2, informativa del
  sito, note legali, licenze della Cortoteca. Una modifica dopo la
  pubblicazione vuole una versione nuova, col nome nuovo.
- [ ] **Regolamento pubblico della Cortoteca** (idea dell'utente, 25 dicembre
  2026, prossimamente): chi può proporre un corto, come si sceglie e in quanto
  tempo, modifiche, quando un corto si nasconde o si toglie, segnalazioni. Si
  parte dalla bozza "Cortoteca — regolamento, licenza e delibera (bozze)" su
  claude.ai, da riallineare a licenze `4` e `scheda-5` e alle note legali (punto
  4). Per statuto (artt. 7 e 8) lo prepara il direttivo e lo approva
  l'assemblea, convocata almeno 10 giorni prima. Poi: PDF in `assets/doc/`, col
  sorgente in `documenti/`, e collegamento dalla Cortoteca e dall'area socio.
- [ ] Short Talks: scegliere dalla gestione le foto del carosello della
  pagina `short-talks.html` (e del blocco in Eventi), oggi scritte
  nell'HTML: serve una tabella (con migrazione e permessi), una sezione in
  gestione e la lettura nelle due pagine. Finché è a mano: almeno una foto
  per edizione già avvenuta (niente locandine, scelta dell'utente).
- [ ] **Campagna associativa 2027** (branch `quota-2027`, 21 dicembre
  2026): quota a 10 € in home (nastro, `data-quota`), Contatti e Sostieni
  ("Campagna associativa 2027: la quota annuale è di 10 €"), modulo
  cartaceo 2027, "Dona con PayPal" (paypal.me/cdlaps, senza importo) nei
  tre blocchi Sostieni. **La campagna apre il 25 dicembre 2026**: da lì domande e rinnovi valgono per il 2027 a 10 €. La
  data va scritta in due posti, uguale: `data-campagna-dal` del modulo in
  `vantaggi-tesseramento.html` (il testo della quota) e proprietà
  `CAMPAGNA_DAL` della web app (la quota vera). Vuota, vale dal 1° gennaio.
  Rinnovo online e Cortoteca sono online dal 25 dicembre 2026.
  Informativa soci v2 pronta e script di Google incollati (`VERSIONE`
  `2026-12-24a`; prova senza toccare niente di vero:
  `node storico/strumenti/iscrizioni-finte.js`); la mail ai soci è partita e i
  rinnovi arrivano (30 dicembre 2026; `storico/2026-12-24-handoff-unione-e-lancio.md`). Chi rinnova tiene il suo numero di tessera: lo
  riprende lo script dalla scheda dell'anno prima (stessa email), i nuovi
  soci continuano la numerazione (`google/iscrizioni/README.md`).

## Convenzioni

- **CSS**: `base.css` (colori, misure, griglia, titoli) → `components.css`
  (elementi su più pagine) → `pages/<pagina>.css` (specifico). I fogli si
  caricano sempre in quest'ordine. Eccezioni: `cortoteca.html` carica anche
  `pages/opera.css` (la sala del corto) ed `eventi.html` anche
  `pages/evento.css` (la sala dell'evento), prima del proprio;
  `short-talks.html` carica solo `pages/evento.css`, dove stanno anche le
  sue regole, perché si apre pure nella sala di Eventi;
  `gestione.html` e `area-socio.html` caricano `pages/riservato.css` (barra e
  moduli comuni) prima del proprio. Non reintrodurre blocchi `<style>` nelle
  pagine. Gli attributi `style=` restano solo per i dati di una singola
  pagina pubblica (occhi `--x`/`--y`/`--d`, larghezze dei partner `--w`,
  proporzioni delle foto `--rapporto`); mai in gestione e proposta, dove la
  CSP li blocca. In fondo a `base.css` ci sono gli alias dei nomi vecchi
  (`--cdl-*`, `--riga`…), ormai solo per `area-socio.css` e la cornice:
  `riservato.css` e `gestione.css` usano i nomi nuovi. Nelle pagine
  riservate i campi sono quelli del modulo di Contatti (bordo nero, angoli
  di 14 px), le superfici bianche con gli angoli del marchio, i gruppi
  separati da spazio e da un filo sottile sopra il titolo.
- **JS**: un file per pagina in `assets/js/`, caricato in fondo al `<body>`.
  File comuni: `dati.js` (lettura di opere ed eventi, per primo), `comune.js`
  (scritte a tutta larghezza, occhi, rullini, schede, titolo grafico,
  passaggi fra le pagine: su tutte le pagine pubbliche, dopo `dati.js` dove
  c'è), `occhietti.js` (i disegni animati di generi e mestieri, in
  `opera.html` e `cortoteca.html`, prima di `corto.js`), `corto.js` (la pagina del corto: `opera.html` e la sala di
  `cortoteca.html`), `condividi.js` (la storia per Instagram, nelle stesse due
  pagine, subito dopo `corto.js`), `occhi.js` (gli occhi della Cortoteca, in
  `cortoteca.html` e `index.html`, prima di `cortoteca.js` e `home.js`), `modello-evento.js` (la pagina di un evento composta
  dal database: `evento.html` e la sala), `sala-evento.js` (la sala
  dell'evento e le schede degli eventi, per `eventi.html` e
  `short-talks.html`, dopo `modello-evento.js`) e `riservato.js` (parti condivise da `gestione.html` e
  `area-socio.html`, dopo `dati.js`). Il rullino della Dashboard sta in
  `gestione-rullino.js`, la pagina dell'evento (logo, colore, blocchi,
  anteprima) in `gestione-eventi.js` e il resto della Dashboard (sezioni,
  vetrina della home, pagine del sito) in `gestione-indice.js`, caricati dopo `gestione.js`
  (ne usano client e stato; `gestione-indice.js` anche `caricaFonti` del
  rullino). Non ci sono moduli ES né bundler: le
  funzioni sono globali. Le librerie di terzi stanno copiate in
  `assets/js/vendor/` con la versione nel nome.
- **Identità visiva** (dettagli in `storico/2026-11-11-design-handoff.md`):
  solo Montserrat (500–900), tranne due eventi che parlano col carattere
  della loro grafica: Long Story Short in Inter (quello del lettering) e la
  serata del 27 novembre 2026 in VT323. **I caratteri degli eventi** sono
  definiti solo dalle classi `carattere--<nome>` in fondo a
  `components.css`; la classe sta dove l'evento si presenta da solo: sul
  `<main>` della sua pagina (la sala di Eventi la riprende), sulla sua slide
  della vetrina (`home.js`, dalla colonna `carattere`), sul suo blocco in
  Eventi. Negli elenchi parla il sito, in Montserrat; barra e piede restano
  Montserrat. **I caratteri li serve il sito** (dal 21 dicembre 2026, mai
  più Google Fonts: vedi "Privacy, cookie e servizi esterni"): file in
  `assets/fonts/<famiglia>/` con la loro licenza (`OFL.txt`), dichiarati in
  `assets/css/caratteri.css`, che tutte le pagine caricano per primo (il
  browser scarica un carattere solo se una scritta lo usa). Un carattere
  nuovo: solo con una licenza che permetta di ridistribuirlo (SIL OFL,
  Apache, MIT; attenzione al "Reserved Font Name" dell'OFL, che vieta di
  pubblicare col suo nome una versione ridotta: in quel caso i file
  interi, come Libre Baskerville), i file (`woff2`, alfabeti latin e
  latin-ext) con la licenza accanto, il blocco in `caratteri.css`; per un
  evento anche la classe, il nome in `CARATTERI` (`dati.js`, che dà il
  menu della Dashboard) e il vincolo della colonna. Allo stesso modo i crediti della pagina
  della Grande Buca sono in Baskerville (Libre Baskerville), come i titoli
  di coda del corto; titoli 900
  maiuscoli e stretti, spesso a tutta larghezza (`.fit`); carta `#f7f7f7`.
  Ogni sezione ha il suo fondo pieno: Eventi blu con le scritte azzurre,
  Produzioni lilla e nero, Cortoteca nera con le scritte arancio (`--cortoteca` in `base.css`), Contatti e
  Sostieni arancio; corti ed eventi hanno il loro colore. Angoli del marchio
  arrotondati (`--r` 20 px, rullino della home 16, still della Cortoteca 14);
  le foto delle schede, del primo piano e dei vincitori sono a spigolo vivo,
  chiuse da un filo. **Mai eyebrow**: nessuna etichetta piccola in maiuscolo
  sopra un titolo. Etichette mai sotto gli 11 px, aree toccabili di almeno
  44 px. Tailwind e Lucide restano solo su `cornicenarrativa.html`, perché
  `cornice.js` costruisce i blocchi con quelle classi, copiati in
  `assets/js/vendor/` (non più dalle CDN); altrove le icone sono SVG
  scritte nell'HTML.
- **Barra e piede** sono ripetuti in ogni pagina: una modifica va portata su
  tutti i file HTML. La voce della pagina corrente ha `aria-current="page"`
  (le pagine evento e la cornice narrativa accendono Eventi); il pallino
  colorato di una voce è una classe (`nav__voce--eventi`, `--produzioni`,
  `--contatti`). A destra la pillola nera Cortoteca e Diventa socio. Le
  pagine dei corti (`opera.html`) accendono Cortoteca, la presentazione
  della Grande Buca accende Produzioni; la
  galleria ha la barra ridotta (solo Diventa socio) e il piede arancio.
- **Frecce**: ↗ per aprire un contenuto, → per andare a un elenco o a
  un'altra pagina del sito, l'icona del link esterno solo per ciò che porta
  fuori (Instagram e YouTube nel piede, i tag Instagram nelle pagine evento).
- **Titolo della scheda del browser**: "Pagina – CDL APS"; la home resta
  "CDL APS – Cinema giovane e indipendente a Rimini".
- **Anteprima dei link condivisi** (dal 7 dicembre 2026): ogni pagina
  pubblica ha, sotto la `description`, i tag Open Graph (`og:title` è il
  titolo senza " – CDL APS", `og:description` copia la `description`,
  `og:url` e `og:image` con indirizzo assoluto `https://cdlaps.com/…`) e
  `twitter:card`. L'immagine è un JPG 1200×630 in
  `assets/img/condivisione/<pagina>.jpg`, ricavato dalla copertina o da una
  foto (le locandine intere su bande del loro fondo, senza tagli); `cdl.jpg`
  (il marchio sulla sala vista dall'alto) vale per home, Contatti, Sostieni,
  `opera.html` ed `evento.html`, che non hanno `og:url` perché cambiano col
  parametro. Una pagina evento nuova ha bisogno dei suoi tag e della sua
  immagine. I social leggono l'HTML senza JavaScript: i tag non si
  riempiono dal database.
- **Indirizzi senza estensione** (dal 10 dicembre 2026,
  `storico/2026-12-10-piano-senza-html.md`): le pagine sono
  `cdlaps.com/eventi`, `cdlaps.com/short-talks`…, i file restano
  `eventi.html` ecc. (Netlify e il server locale servono `/eventi` con
  `eventi.html`). Nell'HTML i collegamenti si scrivono senza `.html`
  (`href="eventi"`, la home `href="/"`); il JavaScript passa da
  `indirizzoPagina()` in `dati.js`, perché i dati (le colonne `pagina` di
  eventi, vetrina e rullino, che i vincoli del database vogliono con
  `.html`, `PAGINE_SITO`, `PAGINE_SERIE`, `PAGINE_OPERE`) tengono il nome
  del file. `netlify.toml` rimanda con un 301 ogni `/<pagina>.html` a
  `/<pagina>` (e `/index.html` a `/`): **una pagina nuova va aggiunta
  lì**, oltre che in `sitemap.xml`. Non rimandano `evento.html` (serve
  `/eventi/<codice>` e l'anteprima della gestione), `404.html` e le pagine
  in pausa. Netlify riscrive comunque nell'HTML pubblicato i collegamenti
  `x.html` in `/x`.
- **`sitemap.xml`** (indicata da `robots.txt`, che non blocca nulla) elenca
  a mano le pagine pubbliche, senza estensione: una pagina evento o una
  produzione CDL nuova (`opera?film=<codice>`, o la sua pagina) va aggiunta
  lì, e così un corto della Cortoteca quando si pubblica.
- **Immagini**: sempre sotto `assets/img/<categoria>/`, mai nella radice;
  i video (brevi, in loop, senza audio) sotto `assets/video/<categoria>/`.
  Nomi in minuscolo con trattini.
- **Lingua**: interfaccia, commenti e nomi di file in italiano.

## Punti da conoscere

- **Opere ed eventi stanno su Supabase** (progetto dell'organizzazione CDL
  APS). Schema e dati iniziali sono in `supabase/migrations/`: ogni modifica
  allo schema va aggiunta lì come nuovo file, oltre che applicata. Le regole
  di accesso (RLS) danno a chiunque la sola lettura di ciò che è pubblicato;
  scrive solo chi è in `privato.redattori`.
- **Tabelle nuove in `public`**: dal 30 ottobre 2026 Supabase non dà più in
  automatico l'accesso della Data API alle tabelle create da quel giorno.
  La migrazione che crea una tabella deve contenere anche i suoi `grant`:
  `select` ad `anon` (se il sito la legge), `select, insert, update, delete`
  ad `authenticated` e `service_role`, come nello schema iniziale e in
  `20261021120000_permessi_service_role.sql`. Senza, la Data API risponde
  "permission denied". Attenzione: il 21 novembre 2026 la tabella nuova
  `vetrina` era comunque leggibile da `anon` per intero (permessi
  predefiniti dello schema): una tabella letta dal sito toglie tutto ad
  `anon` (`revoke all`) e gli concede solo le colonne che servono, come in
  `20261121120000_vetrina_home.sql`. Va sempre verificato con la chiave
  pubblica (`curl …/rest/v1/<tabella>?select=<colonna>`).
- **Il progetto Supabase è sul piano gratuito** e va in pausa dopo 7 giorni
  senza attività. Lo tiene sveglio `.github/workflows/sveglia-supabase.yml`,
  una lettura il lunedì e il giovedì con la chiave pubblica. Se fallisce,
  GitHub manda una mail: il progetto va ripreso dalla dashboard (*Resume
  project*). Funziona solo da `main`.
- **La copia di sicurezza** (30 dicembre 2026): uno script di Google nell'account
  ciao@ salva ogni notte database e immagini nel suo Drive, cartella "backup
  database". Passa dalla Edge Function `copia` e da `public.copia_dati()`, che
  prende da sola anche le tabelle nuove di `public` e `privato`. Installazione e
  ripristino: `supabase/copia/README.md`.
- `dati.js` legge dalla Data API con la chiave pubblica (sta nel sito
  apposta), chiedendo le colonne una per una (`COLONNE_OPERE`,
  `COLONNE_EVENTI`), mai `select=*`. Se Supabase non risponde, ripiega su
  `data/opere.json` e `data/eventi.json`, copie di riserva con la stessa
  forma, da cui scarta ciò che non è pubblicato; le immagini, se mancano nel
  bucket `immagini`, ripiegano su `assets/img/`. La chiave segreta
  (*secret* / *service_role*) non va mai nel repository.
- **Colonne pubbliche.** `20261113200000_colonne_pubbliche.sql` limita `anon`
  alle colonne mostrate dal sito (niente `modificato_da` né date di lavoro).
  Va applicata solo quando il sito online usa già l'elenco esplicito di
  `dati.js`. Una colonna nuova da mostrare va aggiunta in `dati.js` e con un
  `grant select (colonna)` ad `anon` in una migrazione.
- Le pagine che leggono i dati (home, cortoteca, produzioni, eventi, short-talks, opera)
  sono gusci riempiti a runtime. I testi arrivano da un modulo: nei modelli
  HTML vanno sempre passati da `esc()`, e i collegamenti da
  `indirizzoSicuro()`. Il campo `pagina` di un evento passa da
  `paginaEvento()`, che accetta solo il nome di un file del sito
  (`blue-hour.html`) e dà l'indirizzo senza estensione (`blue-hour`): la
  sala lo scarica e ne inserisce il `<main>`.
- Fra due produzioni CDL dello stesso anno conta come più recente quella
  inserita per ultima (id più alto).
- `gestione.html` è la pagina dei redattori: accesso con email e password
  via Supabase Auth, più il codice di un'app di autenticazione, obbligatorio
  (un redattore nuovo lo attiva al primo accesso; non si disattiva dalla
  gestione: chi cambia o perde il telefono va sbloccato in Supabase,
  Authentication → utente → fattori). Le scritture sono protette dalla RLS, non
  dalla pagina. Le immagini caricate vengono ridimensionate a 2000 px e
  salvate come `<cartella>/<codice>-<campo>-<orario>.jpg` nel bucket
  `immagini`.
- **Chi è redattore** lo decide `privato.e_redattore()`: utente in
  `privato.redattori`, sessione nata dall'accesso con password (voce
  `password` nel campo `amr` del token) e di livello `aal2` (password più
  codice; `20261113170100_codice_obbligatorio_redattori.sql`).
  `public.redattore_senza_codice()` dice alla gestione quando mostrare
  l'attivazione del codice, senza dare permessi. Il collegamento personale
  dei soci **non vale per i redattori**: `crea_invito` rifiuta l'email di un
  redattore e `verifica_invito` non la riconosce
  (`20261113170000_inviti_non_per_redattori.sql`), perché da quella sessione
  si potrebbe impostare una password e arrivare alla gestione. Un redattore
  che vuole proporre corti come socio usa un altro indirizzo nel libro soci.
- **Cortoteca, proposte dei soci.** Progetto e motivazioni in
  `storico/2026-11-11-cortoteca-infrastruttura.md`; regolamento, licenza e
  delibera sono bozze per il Consiglio direttivo. In breve:
  - il socio entra nell'**area socio** (`area-socio.html`, fino al 13
    novembre 2026 `proponi.html`: `netlify.toml` rimanda i vecchi
    indirizzi) con email e password. La password la sceglie con un
    collegamento personale (`area-socio.html#invito=<64 caratteri>`) che un
    redattore copia dalla scheda Soci di gestione e gli manda a mano, al
    primo accesso o quando l'ha dimenticata. Il collegamento vale una volta
    sola e per 7 giorni (`20261113210000_collegamento_monouso.sql`; in
    gestione `GIORNI_COLLEGAMENTO`); la Edge Function `accesso-socio` (in
    `supabase/functions/`, senza verifica del JWT) lo scambia con una
    sessione, la pagina chiede subito la password (obbligatoria anche se
    il socio chiude a metà: segno `cdl-socio-scegli-password` nel browser)
    e chiude le altre sessioni del socio. In Supabase → Authentication
    restano la password minima di 6 caratteri (`PASSWORD_MINIMA`) e
    "Secure password change" spento: con quella regola un socio che sceglie
    la password più di 24 ore dopo aver aperto il collegamento verrebbe
    rifiutato (scelta dell'utente, 13 novembre 2026). Niente email automatiche: è una
    scelta del direttivo;
  - il socio compila una proposta (`public.proposte`, contenuto in `dati`),
    sceglie se il corto si potrà guardare in Cortoteca (`dati.modalita`:
    `streaming`) o se propone la sola scheda (`scheda`: titolo, testi,
    crediti, fotogramma, niente video), risponde al questionario, accetta e
    invia. Le domande e il testo da accettare dipendono da quella scelta.
    Durata, anno, regia, sinossi e fotogramma sono obbligatori. Lo stato
    della proposta cambia solo tramite funzioni (`invia_proposta`,
    `approva_proposta`, `chiedi_modifiche`, `rifiuta_proposta`,
    `ritira_proposta`, `riprendi_proposta`), mai scrivendo la colonna. Una
    proposta inviata il socio la riprende con "Modifica": torna in bozza, la
    licenza si chiude (`ripresa`) e per rinviarla firma di nuovo;
  - **modifiche ai corti già in Cortoteca** (22 dicembre 2026,
    `20261222190000_modifiche_ai_corti.sql`): dall'area socio "Proponi una
    modifica" (`proponi_modifica`) apre lo stesso modulo compilato con la
    scheda online; online non cambia nulla finché un redattore non approva
    (`approva_modifica`). È una riga di `proposte` con `tipo` `modifica`,
    `opera_id` già scritto e in `base` la scheda di partenza; una sola aperta
    per corto. Serve prima la licenza del corto. La firma si chiede solo se
    cambia il video o si passa dalla scheda allo streaming
    (`privato.serve_firma`, uguale a `serveFirma()` in `riservato.js`);
    altrimenti basta la conferma dei diritti (`conferma_diritti_il`). Il
    confronto fra `base` e `dati` è `differenze()` in `riservato.js`: dà al
    socio i segni "Modificato", "Prima: …" e "Ripristina", e in Proposte
    l'etichetta "Modifica a un corto in Cortoteca". Aprendola, la revisione
    mostra solo i campi cambiati, ognuno con "Prima: …" (`soloVociCambiate()`
    in `gestione.js`; gli altri restano nel modulo, nascosti con `is-fuori`,
    e si salvano coi valori di adesso). Anche una
    proposta nuova ripresa o rimandata indietro tiene in `base` la versione
    di prima ("Rinviata con correzioni");
  - `public.licenze` è un registro: nessuno lo modifica dalla Data API, si
    revoca e basta. **Ogni invio di una proposta chiede l'accettazione**,
    anche dopo "Chiedi modifiche": la licenza di prima si chiude e una
    proposta ne ha al massimo una attiva (indice unico). `motivo_chiusura`
    dice perché una riga non è più attiva (revocata, ritirata, rifiutata,
    sostituita). Ogni riga ha un `tipo`: `streaming` (la licenza
    completa) o `scheda` (l'autorizzazione breve). Un'opera con il video ha
    bisogno di una licenza `streaming`; senza video ne basta una qualsiasi
    (`privato.licenza_valida()`), e `approva_proposta` rifiuta il video se il
    socio ha autorizzato solo la scheda. I testi accettabili stanno in
    `public.testi_licenza`, una riga per versione con il suo tipo, e in
    `supabase/licenze/` (`cortoteca-v<n>.txt`, `cortoteca-scheda-v<n>.txt`):
    file e database devono coincidere (colonna `sha256`). Un testo in vigore
    non si corregge: si aggiunge una versione con una migrazione;
  - **una richiesta di modifiche non blocca** (24 dicembre 2026,
    `20261224220000_richieste_e_trailer.sql`): il socio che non ha quello che
    gli è stato chiesto preme "Rinvia senza modifiche" (`rinvia_senza_modifiche`,
    nell'elenco e in cima al modulo), il redattore "Ritira la richiesta" in
    Proposte (`ritira_richiesta`), che riapre subito la revisione. Torna la
    versione inviata, tenuta in `proposte.dati_inviati`: è quella firmata, quindi
    la licenza resta valida. Una proposta `inviata` con `nota_revisione` è una
    proposta rinviata com'era. La conferma si chiede solo se il socio aveva
    iniziato a correggere, perché quelle correzioni si perdono;
  - **o il corto o il trailer** (`opere.trailer_url`, vincolo
    `opere_video_o_trailer`; solo YouTube o Vimeo): il trailer si può mettere
    solo se il corto non è in streaming, e quando arriva il video se ne va. Nel
    modulo del socio il campo compare con la sola scheda, in gestione quando il
    video è vuoto (`aggiornaTrailer()`). Lo copre l'autorizzazione per la scheda
    dalla versione `scheda-3` (in vigore dal 25 dicembre la `scheda-5` e la `4`:
    correzione dei refusi, art. 5, e immagine per le storie, art. 1, che chi
    accetta non può escludere; l'uso promozionale di CDL, art. 3, resta una
    casella facoltativa): aggiungerlo o cambiarlo su un corto pubblicato
    chiede la firma. Sul sito `trailerDisponibile()` (`dati.js`): stesso lettore,
    con la pillola "Trailer"; nei filtri della Cortoteca il corto resta fra
    quelli senza streaming;
  - **le modifiche del direttivo al corto di un socio** (regole dell'utente, 24
    dicembre 2026, `20261224234000_ok_del_socio.sql`). I contenuti (`CONTENUTI`
    in `gestione.js`, `privato.campi_col_socio()`) si propongono al socio:
    online non cambia nulla finché non accetta da "Da confermare" nell'area
    socio, con prima e dopo; una risposta sola per tutta la proposta, nessuna
    scadenza, una proposta aperta per corto (proponendo altro si aggiorna, e
    `versione` obbliga chi aveva la vecchia a rileggere). "Applica senza
    chiedere" le mette online subito, sotto la responsabilità del redattore, e il
    socio non lo vede: resta in "Storia delle modifiche" e nelle ultime attività
    (stato `diretta`). **Video e trailer mai senza la firma**, che registra quale
    trailer copre (`licenze.trailer_url`); fa eccezione il primo collegamento del
    video di chi aveva mandato il file con lo streaming già firmato. Subito, e
    senza chiedere a nessuno: colore, colore sul titolo, marchio CDL, "solo la
    scheda", spazi e a capo, e **"Pubblicata", che nessuna risposta del socio
    tocca**. I ritocchi fatti approvando una proposta seguono le stesse regole: va
    online la versione del socio. Fuori dalle regole le produzioni CDL e i corti
    senza socio. Proposte ha tre gruppi sempre visibili: "Tocca a te",
    "Aspettano il socio", "Concluse". La licenza (art. 5) e l'informativa dicono che
    refusi ed errori evidenti si possono correggere: i testi per i soci restino
    coerenti con questo. La tabella è `privato.modifiche_direttivo`, si scrive
    solo dalle funzioni; il blocco che ferma le scritture dirette
    (`20261225120000_ok_del_socio_blocco.sql`) è attivo dal 25 dicembre 2026;
  - le bozze sono del socio finché non le invia: i redattori leggono solo
    le proposte inviate e i loro file; in Proposte vedono solo chi ha una
    bozza aperta (`soci_con_bozze()`, il nome e basta);
  - Letterboxd e IMDb (`letterboxd_url`, `imdb_url`, solo indirizzi
    imdb.com) si compilano nella proposta e in gestione; la pagina del
    corto li mostra come tasti coi marchi dei due servizi (SVG in
    `corto.js`);
  - troupe: i ruoli fissi sono colonne di `opere` (fra cui `suono`), gli
    altri stanno in `altri_ruoli`, un elenco di `{ ruolo, nome }`. Il titolo
    grafico, facoltativo, è un PNG (`titolo_png`) o un carattere
    tipografico (`titolo_font`) nello spazio `immagini`, cartella `titoli/`:
    si carica com'è, senza conversioni;
  - il libro soci resta sul foglio Google "Gestione APS (fogli)", schede
    `TESSERATI <anno>`. Lo script `supabase/foglio/sincronizza-soci.gs`,
    incollato nel foglio, manda sei colonne a `public.sincronizza_soci()`
    con una chiave che sta solo nelle proprietà dello script (nel database
    c'è l'impronta). "In regola" = quota dell'anno pagata, o del
    prossimo (chi paga a dicembre nella campagna nuova è socio da subito), o
    di quello prima fino al sessantesimo giorno
    (`privato.giorni_tolleranza()`). Lo script parte a ogni modifica a mano,
    ogni dieci minuti se qualcosa è cambiato (le righe scritte dalla web app
    non fanno partire `onEdit`) e di notte; un errore in una scheda ferma
    solo quella e compare in Dashboard (`segnala_errore_sync`) e per mail;
  - un socio che **cambia email** nel foglio: le sue opere seguono da sole il
    nuovo indirizzo, l'account quando apre un collegamento nuovo. In Soci la
    riga dice "prima …" e "Copia link" chiede se è la stessa
    persona (`crea_invito` con `p_sposta`; lo spostamento lo fa la Edge
    Function). Il suggerimento si basa sul nome: decide il redattore;
  - le opere di un socio che non rinnova non spariscono da sole: compaiono
    in "Da sistemare" in gestione e un redattore le nasconde
    (`nascondi_per_quota`), poi le ripubblica al rinnovo;
  - dopo una decisione (approva, chiedi modifiche, rifiuta) l'esito resta in
    cima all'elenco col tasto "Scrivi al socio", una mail già scritta
    (`avvisoConPosta()` in `gestione.js`); niente finestre di conferma, che
    con "Annulla" sembravano annullare la decisione;
  - **peso dei file** (23 dicembre 2026, `riservato.js`): titoli grafici,
    caratteri, loghi e lettering, che si caricano come sono, al massimo
    1,5 MB (`PESO_MASSIMO_TITOLO`); le foto, che si ridimensionano da sole,
    25 MB (`PESO_MASSIMO_FOTO`). Un titolo più pesante arrivato prima del
    limite è segnalato nella revisione. Il controllo è nella pagina: gli
    spazi di Supabase rifiutano solo oltre i 5 MB;
  - **versioni leggere** (30 dicembre 2026: il piano gratuito di Supabase dà
    5 GB di traffico al mese, superati col lancio; tolleranza fino al 25 gennaio
    2027, poi il servizio può essere bloccato). Di fotogrammi, titoli grafici e
    foto del rullino la gestione salva anche copie ridotte in WebP, nello
    stesso spazio, sotto `leggere/` (1000 px; titoli 1600) e `leggere/grandi/`
    (1600 px): `LEGGERE` in `dati.js`, `salvaLeggere()` in `gestione.js`. Galleria,
    lista, schede e rullino le chiedono con la misura (`nuovaImmagine(percorso,
    alt, 'piccola')`) e senza la copia ripiegano sull'originale; la copertina
    della pagina del corto resta l'originale. Un punto nuovo del sito che mostra
    un'immagine piccola deve chiedere la misura. Le copie che mancano compaiono
    in Da sistemare, col tasto "Crea" (da Chrome: Safari non scrive il WebP).
    **La riserva nel sito** (31 dicembre 2026): `assets/img/riserva/`, una copia
    WebP a 1600 px di fotogrammi e titoli (`urlRiserva()` in `dati.js`), per
    quando Supabase è fermo o bloccato. Si aggiorna a mano con `data/opere.json`
    a ogni corto nuovo: stesso percorso più `.webp`;
  - i fotogrammi e i titoli grafici delle proposte stanno nel bucket privato
    `proposte` (cartella per utente); all'approvazione la pagina di gestione
    li copia in `immagini`;
  - `opere.solo_scheda`: il corto è in Cortoteca senza streaming per scelta
    del socio. La scrivono `approva_proposta` e `accetta_licenza_opera` dal
    tipo di licenza (il pubblico non legge `licenze`); i redattori la
    cambiano in gestione. Senza video e senza `solo_scheda` la pagina del
    corto dice "Streaming in arrivo";
  - il **titolo grafico** sul sito (`titoloGrafico()` in `comune.js`, in
    galleria, nella pagina del corto sotto la copertina e in Prossimamente
    di Produzioni; nelle schede di Produzioni il titolo resta scritto, per
    leggibilità): prima
    `titolo_png`, poi `titolo_font` (caricato con `FontFace` dallo spazio
    `immagini`), poi il file in `assets/img/film/titoli/` per i codici di
    `TITOLI_GRAFICI` (una mappa codice → file in `dati.js`: gli SVG
    provvisori e il PNG della Grande Buca), poi il titolo in Montserrat. Nella pagina
    del corto l'immagine passa da
    `ritagliaTitolo()`, che toglie i margini trasparenti del file (tutti i
    titoli vengono della stessa altezza, `--alto`) e segna i disegni scuri.
    Quei quattro
    SVG (Interzona, Quarto Livello, Relatività, Viva Revolution) sono i
    titoli definitivi: ricaricarli dalla gestione come PNG è solo una
    questione di ordine, perché stiano nel database come quelli degli altri
    corti (voce nel da fare della Cortoteca);
  - **il colore e il titolo grafico** (24 dicembre 2026,
    `20261224180000_colora_titolo.sql`): in gestione la casella "Colora anche
    il titolo grafico" (`opere.colora_titolo`, accesa di norma) decide se il
    colore del corto va anche sul lettering; spenta, il lettering resta coi
    colori del file (`coloreTitoloGrafico()` in `dati.js`);
  - il **colore della pagina del corto** (`--titolo`): `opere.colore`
    (`#rrggbb`, campo in gestione), poi il colore dell'SVG provvisorio, poi
    l'arancio della Cortoteca. In gestione il campo propone i colori che
    coprono più superficie nel titolo grafico (il PNG caricato o il file di
    `TITOLI_GRAFICI`, mostrato anche lui nel modulo) e ha un contagocce:
    con EyeDropper (Chrome, Edge) un punto qualsiasi dello schermo,
    altrove un clic sul titolo o sul fotogramma del modulo (`sceltaColore()`
    in `gestione.js`, usata anche dal modulo evento; le anteprime hanno
    `crossorigin`: le immagini dello spazio `immagini` si
    leggono su una tela perché Supabase manda
    `Access-Control-Allow-Origin: *`). Il colore si salva: il sito non lo
    ricava dai PNG. Un colore troppo scuro per il nero diventa
    il chiaro; sui pieni nel colore del corto (Guarda) la scritta diventa
    chiara se col nero non si leggerebbe (`--sul-titolo`). Se
    l'opera ha un colore, anche il titolo grafico lo prende (galleria, sala,
    pagina del corto: l'immagine fa da maschera); in Produzioni resta nero
    (`colora: false`).
  - la **pagina del corto**: copertina pulita (il fotogramma, senza
    scritte), sotto titolo, tagline e logline (la colonna `sinossi`), a
    destra i dati; dove la produzione è CDL c'è il marchio, alto quanto le
    maiuscole. La tagline va a capo solo dove si è premuto Invio
    (`taglineInRighe()` in `comune.js`, anche in Produzioni).
    Il video parte da un solo tasto play al centro, nel colore del corto
    (niente disco al posto del puntatore, niente pillola "Guarda": scelta
    dell'utente, 22 dicembre 2026), e mai da solo, nemmeno aperto dalla
    Cortoteca. **Al primo play la domanda sul consenso** (24 dicembre 2026,
    `chiediConsenso()` in `corto.js`): compare sul nostro fotogramma, "Guarda" o
    "Non ora"; accettata, vale sei mesi per tutti i corti di quel servizio
    (`cdl-consenso-video` in `localStorage`, `comune.js`) e nel piede compare
    "Togli il consenso ai video". Niente scritte sotto lo schermo. Il
    fotogramma resta sempre il nostro, perché il passaggio dalla galleria lo
    ingrandisce: per questo su Safari serve un secondo clic, sul play di
    YouTube (Safari ignora il nostro, provato nel suo motore), e l'utente lo
    accetta. Note di regia su tutta la larghezza; poi il Cast
    (personaggio sopra e attore sotto, da `interpreti`, con le stesse regole
    dei crediti, `.crediti`) e i Crediti della troupe, con un filo
    sopra ogni voce ma non fra una sezione e l'altra (scelta dell'utente, 23
    dicembre 2026), un nome per riga (i valori separati da virgole diventano un elenco);
    la regia apre i crediti. Da 1024 px i titoli Cast e Crediti stanno a
    sinistra (`.coda`), coi loro occhietti (vedi "Gli occhietti"). Un titolo
    grafico scuro diventa bianco, uno con `colore` prende `--titolo`.
- **Condividi** (`condividi.js`, consegnato dall'utente il 25 dicembre 2026): il
  tasto accanto a Letterboxd e IMDb, in ogni corto. Compone nel browser una
  storia 1080 × 1920 dai dati del corto (fotogramma come schermo, titolo,
  regia, generi, anno, durata, platea nel colore del corto con gli occhietti
  dei generi) e non manda niente a nessuno. Dal telefono apre il pannello di
  condivisione; dove non c'è (computer, browser dentro le app) un riquadro con
  l'immagine da scaricare: un sito non può aprire da solo le storie. Sopra
  l'indirizzo l'invito cambia (`invitoStoria()`): "Guardalo in streaming",
  "Guarda il trailer", "Scopri il corto" (sola scheda) o "Streaming in arrivo".
  Gli spazi li fa `disponiSala()`: il vuoto è uguale sopra e sotto titolo e
  dati, e con un titolo basso (Lupara Verde) crescono le scritte e poi lo
  schermo. Che cosa contiene l'immagine lo dicono le licenze (art. 1): se
  cambia, cambia anche il testo. In cima ai
  blocchi del file: l'indirizzo scritto, la luce dei sedili, la posa in cui
  fermare ogni occhietto (`POSE`: un genere nuovo può averne bisogno). Una
  modifica alla grafica va guardata anche nel motore di Safari, che nel
  disegnare il testo si comporta diversamente (stringe gli spazi larghi).
- **Gli occhi della Cortoteca** (`occhi.js`, classe `.occhio-vivo`, dal 22
  dicembre 2026; quelli della 404 restano `.occhio`, in `comune.js`):
  le due O del lettering, i due accanto al corto in evidenza, i tre dietro
  il piede. **Dal 23 dicembre 2026 anche in home**, nell'indice: le O del
  lettering e i quattro ai bordi (`occhiCortoteca()` in `home.js`), chiusi
  finché puntatore o fuoco non sono sulla Cortoteca (`interruttore`), e
  senza reazioni al clic, che porta alla pagina; nel volo la copia del
  lettering prende la posa dell'arrivo (`volo`). Il disegno sta in
  `components.css`. Orari di chi guarda (`FASCE`): infastiditi 7-9 e 23-2 (le 23
  sono una scelta dell'utente), curiosi 9-23, dormono 2-7; reagiscono a
  puntatore, tocchi, clic su un punto vuoto e 90 secondi di inattività.
  `?ora=23` nell'indirizzo finge un'ora, per le prove. Disegni e tempi
  vengono dal pacchetto "Cortoteca_per_il_sito", di cui l'utente ha voluto
  solo gli occhi e il lettering (niente player, avatar, idee).
- **Gli occhietti** (`occhietti.js`, disegni dell'utente del 24 dicembre 2026
  in `assets/img/occhietti/`: 24 generi e 16 mestieri, SVG col movimento
  dentro). Si inseriscono nella pagina, non in un `<img>`, per poterli fermare
  e rallentare (`PASSO_OCCHIETTI`): regole e id del file vengono resi unici da
  `leggiDisegno()`. Genere e ruolo sono testo libero: il disegno si trova
  dalle parole (`DISEGNI_GENERI`, `DISEGNI_MESTIERI`; videoclip usa Musical);
  senza corrispondenza, gli occhi curiosi (`standard`).
  - **In galleria** (`platea`): aperto un corto, due o tre occhi del suo
    genere spuntano uno alla volta nella colonna di sinistra, sotto il testo,
    in posti e misure sempre diversi. Attorno ai fotogrammi l'utente li ha
    provati e scartati (24 dicembre 2026). Sotto i 1024 px, dove la colonna
    non c'è, non escono. Escono anche di notte (2-7), quando gli altri
    dormono.
  - La commedia (`commedia-3.svg`) è ridisegnata qui su richiesta
    dell'utente: dall'arco del suo disegno, con una risatina, la palpebra sale
    e la guancia scende fino a un occhio tondo, poi si richiude. Solo parti
    che si muovono, niente dissolvenze, come negli altri disegni. Se non
    piace si torna all'originale del pacchetto.
  - **In Cast e Crediti** (`accendiMestieri`): un occhio solo per sezione,
    fermo; col puntatore su una voce prende il suo mestiere e fa il gesto,
    piano, finendolo sempre. Sotto i 1024 px è piccolo, seduto sul filo della
    prima voce, e salta su quella che si tocca.
  - Il lettering della testata non cambia col genere (scelta dell'utente):
    resta quello vivo di `occhi.js`.
- **Impianto della Cortoteca** (23 dicembre 2026, da un riferimento
  dell'utente; `.impianto` in `cortoteca.css`): il nome; sotto, la frase e
  "Sei socio?" nelle prime tre colonne, con sotto "Un errore o un'idea?
  Scrivici" (porta a `contatti?motivo=cortoteca`, dove il motivo si chiama
  "Cortoteca": vale per errori, idee e proposte), da subito sotto il nome, e nelle
  altre nove gli strumenti e i corti, allineati a sinistra fra loro. Sotto i
  1024 px una colonna sola, con la frase prima degli strumenti. La frase è
  giustificata, in prova dal 24 dicembre 2026: il corpo è in proporzione alla
  colonna (7,25%) perché le righe cadano bene a ogni misura, con un solo
  `&shy;` (sco-prire); se il testo cambia il rapporto va cercato di nuovo.
- **Gli strumenti della Cortoteca** (24 dicembre 2026; l'utente vuole meno
  testo possibile): una riga. Ricerca; ordine "2026 → 2024",
  "A → Z" e autore (l'omino); filtro CDL (il marchio: corti prodotti o in
  collaborazione), che si somma a quello streaming
  (`streamingDisponibile()`; "Solo anteprima" tolto il 25 dicembre, era il meno
  chiaro); Azzera (il cerchio con la crocetta, che
  fa mezzo giro: ricerca, filtri e ordine come all'inizio); vista. Scorrendo, strumenti e testo
  restano sotto la barra (`position: sticky`; gli strumenti stanno con le
  opere in `.banco`); sotto i 1024 px solo gli strumenti. Usandoli da più in
  basso si torna al primo corto (`ridisegna()`). Il tasto dell'ordine acceso, premuto di
  nuovo, lo rovescia, e quello del filtro lo toglie. Il nome dei tasti compare
  al passaggio (`data-nota`) e sta in `aria-label`. **Dove il passaggio non c'è**
  (sotto i 768 px e con `hover: none`, 25 dicembre 2026) resta una riga con
  ricerca, "Filtri" e vista: gli stessi tasti stanno nel pannello `.filtri`,
  scritti a parole (`.detto`), con Azzera e "Vedi 8 corti", che lo chiude.
  **Che cosa si sta guardando non si scrive mai** ("5 corti con CDL", "7 corti
  per «rattini»", "15 corti, per autore": frasi tolte dall'utente il 25 e il 28
  dicembre 2026): quanti corti restano lo sanno solo i lettori di schermo
  (`scriviEsito()`). "Per autore" raggruppa i
  corti sotto il nome del regista. La ricerca guarda titolo, regia, generi,
  anno, produzione, troupe e cast (`vociDi()`); se il nome trovato non si
  vede già, prende il posto del regista nei dati ("Nome Cognome, montaggio").
- **La vista a lista** (24 dicembre 2026, scelte dell'utente): ogni corto è
  presentato come sotto il fotogramma in galleria (`presenta()`: titolo in
  minuscolo, "Guarda" e sotto i dati), in arancio; prende il suo colore solo
  la riga su cui ci si trova (i colori di tutti insieme erano troppo simili). A destra il fotogramma,
  con alone e tasto del colore del corto; sotto, il lettering centrato, sempre
  largo il 60% del fotogramma (cambia l'altezza: i disegni vanno da 1,4:1 a
  27:1), e la tagline.
- **La durata** si scrive con l'apostrofo, 10', mai "min" (`durata()`), ed è
  sempre per eccesso, anche per pochi secondi (9:07 è 10'): nelle schede e nei
  programmi degli eventi, che devono coincidere (regola dell'utente, 24 dicembre
  2026).
- **La galleria della Cortoteca** (23 dicembre 2026, `galleriaAFuoco`): il
  corto sotto il puntatore cresce di poco (`--ingrandito`, mai fino ai
  vicini, che non si scuriscono più), perde il titolo sopra e apre sotto la
  didascalia: titolo nel colore del corto (schiarito se sul nero non si
  legge, `coloraDidascalia()`), regista, durata, anno e "Guarda" col play se
  c'è lo streaming. Le file sotto scendono con un `transform` (`--giu`), non
  con l'altezza della griglia: non toccare, è ciò che tiene fluido il
  movimento. Col dito il primo tocco apre la didascalia, il secondo il corto.
- **Il corto in evidenza** (25 dicembre 2026, `opere.in_evidenza`): apre la
  galleria della Cortoteca al posto di quattro copertine (due per due; largo
  tutto sotto i 1024 px; sul telefono è in 16:9 come gli altri, perché un
  quadrato tagliava i volti ai lati), col titolo più grande, la tagline e un filo del suo colore, senza
  etichette (`.posto--evidenza`). Niente alone attorno: scorrendo, la fascia
  degli strumenti lo tagliava. Si apre come tutti gli altri.
  Da 1024 px accanto a lui, in alto, c'è un posto libero con due occhi piccoli
  (`.galleria__accanto`) e il corto dopo sta nella fila di sotto: un corto in quel
  posto, aprendosi, farebbe scendere tutto tranne lui, che occupa due file. Resta
  così (confermato dall'utente il 30 dicembre 2026). Provati e
  scartati: titolo e dati dentro il fotogramma o nel posto libero, occhi che
  spuntano da dietro il corto di sotto, corto di sotto che si accorcia. Vale solo finché non si tocca uno strumento:
  anche Azzera lo riporta alla sua misura e al suo posto, e i corti scivolano
  (`rimetti()` in `cortoteca.js`); nella lista non c'è. Si sceglie con la
  puntina in fondo alla riga, nell'elenco delle opere in gestione
  (`cambiaEvidenza()`); uno solo, lo garantisce il database
  (`20261225030000_storie_ed_evidenza.sql`). Non chiede l'ok del socio.
- **Il play del sito** è uno solo (`PLAY` in `comune.js`, disegno
  dell'utente, 23 dicembre 2026), ricopiato in `index.html` nei tasti che
  fanno ripartire. Il bottone Cortoteca della barra, play e lettering, è
  scritto nell'HTML di ogni pagina (originale in
  `assets/img/brand/bottone-cortoteca.svg`; fino al 30 dicembre 2026 richiamato
  con `<use>`: se quel file non arrivava il bottone restava vuoto, visto solo in
  locale col server di prova sovraccarico): prende il
  colore del testo, gli occhi no; sotto i 400 px perde il play.
- **Lettering della Cortoteca** (22 dicembre 2026, confermato il 30): in
  `cortoteca.html` l'`h1` contiene il lettering su una riga (SVG) e il nome
  in Montserrat, e si vede il primo per la classe `parola--lettering`:
  tolta quella torna il Montserrat. Il lettering è un disegno: non si deforma e gli spazi fra le
  lettere non si toccano.
  Dal 23 dicembre 2026 è anche nell'indice della home (`data-lettering`
  in `index.html`, stesso disegno), alto quanto gli altri nomi: le O chiuse
  a riposo, con la feritoia del logo, si aprono al passaggio; al clic vola
  fino a combaciare con la testata della Cortoteca. Un cambio al disegno va
  fatto in tutti e due i file. La scritta di prima in home, in Montserrat,
  sta nel commit `c7778f7`.
- **Le schede di gestione** (23 dicembre 2026, riordino chiesto
  dall'utente): Dashboard, Cortoteca, Short Talks, Soci. **Niente
  descrizioni sotto i titoli**: una frase solo se senza non si capisce che
  cosa fare. Cortoteca ha due sottoschede, Opere e Proposte (`stato.scheda`
  vale `opere` o `proposte`, come gli indirizzi `#opere` e `#proposte`; la
  barra ricorda l'ultima aperta). Short Talks (`eventi`) elenca solo gli
  Short Talks (`eShortTalks()` in `gestione.js`: la serie, o una pagina
  composta, come OFF #1): gli altri eventi si mettono in evidenza dalla
  Dashboard, e i loro dati si aprono col tasto "Modifica" in Pagine del
  sito.
- **La scheda Soci** (23 dicembre 2026, anteprima approvata dall'utente): una
  tabella, una riga per socio (`rigaSocio()` in `gestione.js`): numero, nome,
  email, quota ("2026 pagata il 12 gen", "Non in regola"), area socio
  (entrato, link valido o scaduto), "Copia link". Ricerca, ordine per
  colonna e filtri coi conteggi: uno per ogni anno di quota pagata che c'è
  (durante la campagna "Quota 2027" dice chi ha già rinnovato, "Quota 2026"
  chi manca), Non in regola, Senza email. Il database dà "non in regola" a chi
  non ha email: per loro decide `inRegola()` nella pagina, con la stessa regola
  sulla riga. Sotto i 1240 px il tasto è solo l'icona, sotto i 1100 px la
  tabella diventa un elenco.
- **Dashboard di gestione**: dove la gestione si apre. In cima l'indice
  delle sezioni (`#indice-dashboard`, sul computer resta sotto la barra),
  poi le sezioni, che si aprono e si chiudono (`.g-sezione`, `<details>`; il
  browser ricorda quali, `cdl-gestione-sezioni`): Da sistemare, Vetrina
  della home, Rullino della home, Pagine del sito, Ultime attività
  ("Numeri" tolta dall'utente il 28 dicembre 2026).
  Una sezione nuova va aggiunta anche all'indice (`data-salto`). La
  **vetrina** (`gestione-indice.js`): le slide, il
  loro ordine, titolo, riga di testo, invito, colore e immagine di
  ciascuna, lettering compreso, accese o spente. Le **pagine del sito** ad
  albero, con "Apri" e "Metti in vetrina": le sezioni (le pagine
  fisse di `PAGINE_SITO` in `dati.js`, dove `dentro` dice in che pagina sta
  una pagina: la domanda di ammissione in Sostieni, la cornice narrativa
  nella pagina di LSS, la pagina Short Talks in Eventi), dentro Eventi ogni
  evento (le edizioni di una serie con una pagina sua, `PAGINE_SERIE`,
  dentro quella pagina), dentro Produzioni i corti
  di CDL, poi la Cortoteca con gli altri corti. Si appoggia a `caricaFonti()` di `gestione-rullino.js`
  (eventi e opere, anche non pubblicati, letti una volta e riletti dopo un
  salvataggio: `dimenticaFonti()`). Le foto fra cui scegliere il rullino si
  caricano solo a sezione aperta. Da sistemare e Ultime attività ci
  sono solo con la Cortoteca accesa (`data-cortoteca`): "Da
  sistemare" contiene solo ciò che chiede un'azione: le
  informazioni vanno altrove (ritiri e revoche fra le ultime attività, i
  soci senza email fra i filtri della scheda Soci); le ultime attività arrivano da
  `public.cruscotto()`. Chi ha fatto l'ultima modifica a un'opera o a un
  evento lo scrive un trigger in `modificato_da`.
- **Header di sicurezza.** `netlify.toml` dà a `gestione.html` e
  `area-socio.html` (e agli stessi indirizzi senza `.html`) una
  Content-Security-Policy: solo script del sito, solo connessioni verso il
  progetto Supabase, stili e caratteri dal sito. Uno script, un font o
  un'immagine da un altro indirizzo in quelle pagine va aggiunto anche lì.
- `supabase/config.toml` tiene `verify_jwt = false` per `accesso-socio` e `copia`:
  una pubblicazione dalla CLI non deve riattivare la verifica.
- I testi in `supabase/licenze/` devono restare identici byte per byte al
  database (`.editorconfig` impedisce all'editor di toccarli).
- `opera.html` legge il codice dell'opera dalla query string (`?film=codice`).
  Senza parametro mostra "Opera non trovata".
- **Le sale** (quella del corto è spenta con la Cortoteca). Un corto si
  apre dentro la Cortoteca e un evento dentro
  Eventi o dentro la pagina Short Talks, sopra la pagina (`apriSala` in
  `cortoteca.js`, `apriEvento` in `sala-evento.js`): l'indirizzo diventa
  quello del corto o dell'evento, e indietro, Esc e la crocetta chiudono.
  Per questo `cortoteca.html` contiene
  il modello della pagina del corto (`<template id="modello-corto">`, da
  tenere allineato a `opera.html`) e la sala degli eventi scarica il
  `<main>` delle pagine scritte a mano (anche `short-talks.html`, di cui
  scrive lei le edizioni: `riempiEdizioni`). Un collegamento, nella sala,
  alla pagina che sta sotto (in un'edizione "Tutte le edizioni di Short
  Talks") chiude la sala invece di ricaricare. Da Produzioni, il clic su un corto fa volare il
  fotogramma al posto della copertina di `opera.html`
  (`passaggioScheda` in `produzioni.js`, segno `cdl-passaggio-scheda` in
  `sessionStorage`). Dalla home, il clic su Eventi, Produzioni o Cortoteca
  allarga il colore della sezione prima di cambiare pagina. Con
  `prefers-reduced-motion` i passaggi diventano cambi di pagina e i rullini
  restano fermi.
- **Gli Short Talks si fanno dalla gestione** (dal 7 dicembre 2026:
  `storico/2026-12-07-piano-short-talks.md`; storia nei piani del 12 e 13
  novembre). Gli altri eventi (Long Story Short, Blue Hour, la serata del 27
  novembre) hanno pagine scritte a mano: con una sola edizione uno standard
  non serve. Le sei pagine Short Talks scritte a mano sono state portate nei
  blocchi da uno script (`storico/strumenti/estrai-evento.js`) e confrontate
  con le originali (`confronta-evento.js`: struttura e schermate uguali);
  i loro vecchi indirizzi rimandano ai nuovi (`netlify.toml`).
  **Indirizzi**: ogni evento composto ha `/eventi/<codice>`; `netlify.toml`
  lo serve con `evento.html`, che ha `<base href="/">` (anche `eventi.html`
  ce l'ha, perché la sala cambia l'indirizzo in `/eventi/<codice>`: senza,
  i percorsi relativi si risolverebbero dentro `/eventi/`). Per lo stesso
  motivo gli indirizzi calcolati nel JavaScript partono da
  `document.baseURI`, non da `location.href`, e un collegamento `#…` lo
  tiene nella pagina `comune.js`. Il vecchio `evento.html?e=<codice>`
  diventa il nuovo indirizzo (`evento.js`). **Anteprime dei link**: i
  social non eseguono il JavaScript, quindi titolo, descrizione (colonna
  `descrizione`, o `riassunto`), copertina e `og:url` li scrive nell'HTML
  l'edge function `netlify/edge-functions/evento.js` (dichiarata in
  `netlify.toml`, legge con la chiave pubblica; se il database non risponde
  la pagina arriva con l'anteprima generica, un evento che non c'è dà 404).
  Il testo è la colonna `descrizione` (gli eventi scritti a mano e gli
  Short Talks di prima) o il primo paragrafo della presentazione;
  l'immagine la locandina (colonna `copertina`) o la prima foto delle
  serate.
  In locale non gira: si vede solo online. **In arrivo** (colonna
  `in_arrivo`, `20261207130000_short_talks_nomi_e_in_arrivo.sql`): un
  evento annunciato e non ancora avvenuto, segnato a mano in gestione e
  tolto a evento passato; ha l'etichetta col pallino (`.in-arrivo`,
  `ETICHETTA_IN_ARRIVO` in `comune.js`) sulla scheda di Eventi e in cima al
  racconto della sua pagina (mai sopra il titolo), lì con la data se è
  fissata (`quandoEvento()` in `dati.js`: "12 febbraio 2027", "dal 24 al 28
  giugno 2026", "data da annunciare"), "in arrivo" nell'elenco
  della home, "Prossimo evento" nel nastro. Solo un evento in arrivo può
  non avere la data (vincolo `eventi_data_o_in_arrivo`): sta in cima agli
  elenchi e dice "data da annunciare". **Il modello** (`modello-evento.js`)
  disegna testata e blocchi dalle colonne `logo`, `colore`, `instagram`,
  `sfondo`, `presentazione` e `blocchi` di `eventi`
  (`20261112210000_eventi_a_blocchi.sql`); tipi di blocco e sintassi del
  testo sono descritti in cima a `modello-evento.js`. Un evento usa il
  modello se ha una presentazione o un blocco (`conModello()` in `dati.js`):
  allora `paginaEvento()` dà l'indirizzo del modello, la sala di Eventi lo
  compone invece di scaricare un file e il rullino della Dashboard prende le foto dai
  blocchi. **Il modulo degli Short Talks è minimo** (7 dicembre 2026,
  dall'uso dei sei Short Talks): evento (titolo, luogo, date, In arrivo),
  pagina (logo, colore, presentazione, post Instagram), serate (titolo e
  nota facoltativi, i corti con titolo, riga e corto collegato, "Dividi la
  serata in parti" con un titolo per parte, foto, post della serata se le
  serate sono più d'una), locandina. Non ci sono più riassunto, miniatura,
  descrizione (per gli Short Talks), sfondo, blocchi "Testo", nota ed
  elenco senza numeri delle parti, descrizione delle foto, nome della
  striscia (lo ricava `nomeStriscia()` in `modello-evento.js`): le colonne e
  i campi dei blocchi restano, e il modello li disegna se un evento li ha.
  La **locandina** (colonna `copertina`, qualsiasi formato: PDF, PNG o JPG,
  subito sotto l'evento nel modulo; di un PDF si prende la prima pagina,
  con pdf.js in `assets/js/vendor/pdfjs-6.5.438/`, la versione "legacy" per
  Safari, caricata solo quando serve, senza eval e coi caratteri disegnati
  come tracciati per la CSP; si salva come JPG) serve soprattutto a
  ricavare i colori della pagina,
  poi all'anteprima dei link e al fondo della slide della vetrina; la miniatura
  il sito non la mostra più (sulle schede c'è il logo). In gestione (scheda
  Short Talks, "Nuovo Short Talks", che parte con una serata pronta) la serie non si
  sceglie: un evento nuovo è uno Short Talks, gli altri tengono la loro. Il
  modulo mostra i campi del tipo di pagina dell'evento (`tipoDiPagina()` in
  `gestione.js`): composta (nuovi, o con presentazione o blocchi, o senza
  file) con presentazione, post, sfondo e blocchi; scritta a mano col nome
  del file, e senza presentazione e blocchi, che ne farebbero una pagina
  composta. Il colore propone i colori principali del logo e della
  copertina e ha il contagocce (`sceltaColore()` in `gestione.js`, la stessa
  del colore delle opere). La pagina si compone nel modulo evento (`gestione-eventi.js`): logo PNG caricato com'è, foto ridimensionate
  in `immagini/eventi/<codice>/`, misure salvate nel blocco. "Anteprima"
  apre `evento.html?anteprima`, che legge i dati del modulo dalla memoria
  del browser (`localStorage`, chiave `cdl-anteprima-evento`) e mostra le
  immagini non ancora caricate dagli indirizzi `blob:`. Il modulo non
  mostra i corti nati dall'evento (`eventi_opere`): la tabella resta. Col
  modello acceso, senza logo e senza miniatura la scheda di Eventi usa la
  prima foto dei blocchi.
- Le pagine degli eventi che non sono Short Talks (`blue-hour.html`,
  `longstoryshort.html`, `evento-riservato-1.html`) sono scritte a mano e
  condividono
  `pages/evento.css`, dove stanno il colore di ciascuna (`evento--<pagina>`
  sul `<body>`) e il suo logo (`marchio--<pagina>`, PNG senza fondo in
  `assets/img/eventi/loghi/<pagina>.png`, usato come maschera; percorso
  assoluto, perché un `url()` dentro una variabile si risolve rispetto al
  foglio che la usa). La scheda di Eventi mostra lo stesso PNG; senza logo,
  la foto del database. Un logo caricato dalla gestione (nello spazio
  immagini: gli Short Talks nuovi) sulla scheda è invece la sagoma nel
  colore dell'evento, come nella sua pagina (`tintaLogo()` in `eventi.js`,
  `.logo-evento--tinta`); i loghi in `assets/img/eventi/loghi/` sono file
  già nei loro colori e restano così (quello di OFF #1 è bianco e rosso). La scheda porta alla pagina solo se il campo
  `pagina` del database contiene il nome del file: si compila quando la
  pagina è già online.
- La pagina Eventi apre con "In evidenza": un evento scelto nell'HTML, nella
  sua grafica (dal 21 novembre 2026 la serata del 27 novembre,
  `#evidenza` con `data-evento="evento-interzona"`: `eventi.js` ne prende
  l'indirizzo dal database e lo toglie da "Altri eventi"; per cambiarlo si
  riscrive il blocco). Poi divide gli eventi per `serie` (colonna di
  `eventi`, scelta dal modulo di gestione): l'ultima edizione con
  `long-story-short` ha un blocco suo col lettering e le foto che scorrono
  (`#blocco-lss`); Short Talks un blocco uguale scritto nell'HTML
  (`#blocco-short-talks`: lettering, due righe, foto delle edizioni) che
  porta alla sua pagina; entrambi senza titolo (fa da titolo il lettering)
  e con "Scopri di più", e al clic il lettering sale al suo posto nella
  sala. Gli eventi senza serie finiscono in "Altri eventi".
- **La pagina Short Talks** (`short-talks.html`, dal 10 dicembre 2026;
  prima le edizioni stavano in Eventi): come quella di Long Story Short, il
  lettering (`assets/img/brand/short-talks.png`, `.marchio-serie--st`) e il
  racconto, le foto che scorrono (scelte fra quelle delle edizioni in
  `assets/img/eventi/short-talks-*/`), la storia e i numeri (dal deck
  "Short Talks" sul Drive Eventi), tutte le edizioni (gli eventi con serie
  `short-talks`, letti dal database: un nuovo Short Talks creato in
  gestione compare da solo) e "Porta Short Talks nel tuo cinema" verso
  Contatti. Rosso (`--rosso`, quello del deck e delle prime locandine) su
  carta, solo Montserrat. Un'edizione si apre lì sopra, nella sala, e la
  pagina composta di ogni edizione finisce con "Tutte le edizioni di Short
  Talks" (`rimandoSerie` in `modello-evento.js`, da `PAGINE_SERIE` in
  `dati.js`). Le regole stanno in `evento.css` su classi `st-…`: le pagine
  delle edizioni, aperte nella sala dentro il `<body>` della pagina, non
  devono prenderle. Short Talks OFF #1 ha la serie vuota e resta in "Altri
  eventi" (scelta dell'utente). I numeri delle serate (le edizioni in sala
  più le 4 di OFF) e degli autori coinvolti (registi diversi di tutte le
  edizioni, OFF compreso) sono scritti nell'HTML: vanno aggiornati a mano
  dopo ogni edizione. Netlify riscrive nell'HTML i
  collegamenti in `/pagina`: la sala li riporta alla forma che conosce,
  `pagina` (`indirizzoSala()`), e i passaggi verso le pagine scritte a
  mano vanno provati anche sul deploy di prova, non solo in locale.
- **La serata del 27 novembre 2026** (`evento-riservato-1.html`; in
  pagina, nelle schede e nella scheda del browser si chiama "Evento
  riservato ai soci"; "A/V LIVE SET" è solo la scritta grafica). Fino al
  22 novembre 2026 la pagina era `evento-interzona.html`: `netlify.toml`
  rimanda il vecchio indirizzo (e il vecchio logo) al nuovo. Il codice
  dell'evento nel database e i nomi di foto e video sono rimasti
  `evento-interzona`. Niente `#` nei nomi delle pagine: in un indirizzo
  tutto ciò che segue `#` non arriva al server.
  Materiale di Studio JAM sul Drive condiviso (post e manifesti nella
  cartella della serata, in Eventi). In cima una schermata, come il
  manifesto, con le sole informazioni del post, niente di più; la freccia
  gialla dei cartelli della serata, a sinistra dell'indirizzo (`.iz-giu`; sul
  telefono in basso a destra), porta alle foto: un tasto scritto l'utente non
  l'ha voluto. **Le foto e i video** (30 dicembre
  2026, `.iz-serata`): quelli scelti per il post del recap più otto
  dall'archivio (scelta finale dell'utente), senza primi piani degli ospiti e senza didascalie, in
  `assets/img/eventi/evento-interzona/serata/`. In ogni riga le immagini
  crescono in proporzione a `--rapporto`: tutte alte uguali, intere, da un
  margine all'altro; sul telefono quelle con `iz-foto--larga` stanno da sole.
  I tre video (`.iz-video`, muti, in loop, circa 1 MB in tutto: mp4 e non
  GIF, che peserebbero molto di più) partono quando si vedono e si fermano dal
  loro tasto (`preparaNastri` in `comune.js`); quello al buio è schiarito. Le
  ore degli scatti non sono affidabili: non scriverle. In chiusura i loghi,
  come l'ultima immagine del post. La scritta glitch è un PNG a maschera preso
  dal video del post (`assets/img/eventi/loghi/evento-riservato-1.png`); la
  figura che all'apertura emerge dal buio e resta è un video di due
  secondi ricavato dal reel del post, senza ripetizione
  (`assets/video/eventi/evento-interzona-figura.mp4`, poster
  `figura-video.jpg`, il suo ultimo fotogramma; `figura.jpg` serve al blocco
  in evidenza). Il fondo è il nero pieno del post (`#000`, `--iz-nero`), e
  video e immagini hanno il fondo portato allo stesso nero. Il conto
  alla rovescia (`preparaConti` in `comune.js`, su `[data-conto]`) e i
  video in loop fermi con "riduci movimento" (`preparaVideo`) partono
  nella pagina, nella sala e nel blocco in evidenza. Regole in
  `evento.css` sotto `.evento--evento-riservato-1`.
- **Corti con una pagina di presentazione.** Ogni corto ha la sua scheda
  in Cortoteca, `opera?film=<codice>` (il file è `opera.html`), col lettore:
  ci portano la Cortoteca e i programmi degli eventi (`schedaCortoteca()` in
  `dati.js`). Un corto in `PAGINE_OPERE` (`dati.js`, codice → file) ha in
  più una pagina scritta a mano che presenta il lavoro, **senza streaming**
  (scelta dell'utente, 22 dicembre 2026: il video sta solo in Cortoteca), e
  `indirizzoOpera()` (lo usa anche la gestione) porta lì da Produzioni,
  home, vetrina, rullino e Dashboard; in Produzioni il tasto dice "Scopri di
  più" e il fotogramma non fa il volo. Finora uno: **La Grande Buca** (`la-grande-buca.html`, codice `lagrandebuca`,
  produzione CDL con I Le Lucertole, 2026). Disegno chiesto dall'utente il
  4 dicembre 2026: il lettering (`assets/img/film/titoli/lagrandebuca-crema.png`,
  nei suoi colori, con "La Rabbia" in crema come nella miniatura di
  YouTube, perché in rosso sulle foto non si leggeva) resta fermo al centro
  (sticky) mentre sotto scorrono quattro still a schermo pieno, attaccate,
  senza spazi; all'apertura si scrive da sinistra a destra. Poi, sulla
  carta (tutto chiaro sotto le still, scelta dell'utente), i crediti come
  titoli di coda, nel rosso del lettering
  (`--lgb-rosso`; sul nero non si leggerebbe), scritti nell'HTML dai titoli
  del corto sul Drive (gli stessi sono nel database, `opere` e
  `interpreti`), in Baskerville: ruoli in corsivo, nomi in grassetto, come
  nei titoli; in fondo la torre e "Guardalo in streaming", verso la
  scheda in Cortoteca. Il titolo grafico ha due file: `lagrandebuca-crema.png`, con
  "La Rabbia", nella pagina; `lagrandebuca-titolo.png`, senza, per la slide
  della home e Produzioni (`TITOLI_GRAFICI`). Il corto ha
  `colora_titolo` spenta: il lettering resta nei suoi colori dappertutto,
  anche se il corto ha un colore, che va solo alla pagina, al titolo scritto e
  al tasto della slide al passaggio. Foto in `assets/img/film/la-grande-buca/`, ognuna anche
  a 1200 px. L'indirizzo del video sta solo in `video_url`. YouTube rifiuta gli embed senza Referer (errore 153): il
  sito manda `strict-origin-when-cross-origin` (`netlify.toml`), non va
  stretto. Il fotogramma `opere/lagrandebuca.jpg` non è nello spazio
  immagini: lo serve la copia locale (`IMMAGINI_LOCALI`).
- In Produzioni mancano apposta alcune produzioni CDL vecchie (Estate '05, La
  Partenza, Il Martello), citate solo nei programmi degli eventi.
- La pagina Produzioni mette in "Prossimamente" (o "Fuori ora", se ha già il
  video: `produzioni.js`) il lavoro più recente, poi il
  blocco delle produzioni originali (`produzione_cdl`) e quello delle
  collaborazioni (`collaborazione_cdl`, nascosto finché è vuoto). Le due
  colonne di `opere` si escludono (vincolo nel database). Le schede
  (`.scheda-g`) stanno in `components.css`, condivise con Eventi.
- **Sostieni** (`vantaggi-tesseramento.html`, il nome del file è rimasto
  quello di prima; dal 19 novembre 2026 al posto di "Vantaggi per i soci"):
  in cima l'invito arancio di Sostieni, lo stesso che chiude home e
  Contatti, con la frase sui vantaggi riservati ai soci; sotto, tre sezioni
  a comparsa uguali, "Tutti i vantaggi per i soci" (`#vantaggi`), la
  domanda di ammissione (`#associati`) e il rinnovo (`#rinnovo`), che si aprono da sole su quegli
  indirizzi. Fra i vantaggi c'è la Cortoteca, con "coming soon" finché è
  in pausa. Il piede è quello semplice. Dal 21 dicembre 2026 l'invito ha
  due tasti, Diventa socio e Dona con PayPal (in home e Contatti c'è anche
  Contattaci): la donazione è un link a paypal.me/cdlaps senza importo,
  niente pagamenti sul sito.
- Eventi, Produzioni, Cortoteca e 404 aprono con il nome della
  pagina a tutta larghezza (`.parola` con `.fit`, misurato da `adatta()`) e
  una presentazione (`.presentazione`) chiusa da un filo.
- La home ha quattro parti: la **vetrina** (sotto), con al piede il nastro
  delle ultime notizie ("Prossimo evento" se la data è futura, "Ultimo
  evento" altrimenti);
  l'indice (Eventi e Produzioni, la Cortoteca, tutti dello stesso corpo, centrati
  e misurati sul disegno delle lettere con `data-preciso` e `data-uguali`:
  il nome più lungo tocca i margini; nel cambio di pagina il nome
  si allarga alla misura della testata; al passaggio prendono il colore della sezione e, tranne la
  Cortoteca, mostrano i tre più recenti e "Vedi tutti…");
  il rullino di fotografie, senza titolo; Sostieni in arancio. Nastro,
  elenchi e rullino li riempie `home.js`; il testo della campagna
  associativa del nastro sta in `data-quota`, nell'HTML.
- **La vetrina della home**: il primo blocco scorre in orizzontale, una
  slide per schermo (`scroll-snap`): col dito, coi segmenti in basso (uno
  per slide, solo la linea, senza scritte), con le frecce della tastiera e
  da sola. Il tempo di ogni slide è la linea del suo segmento che si
  riempie in 8 secondi (`GIRO_VETRINA` in `home.js`, animazione
  `vetrina-avanza`): alla fine dell'animazione si passa alla dopo, e la
  linea si ferma col puntatore sopra, col fuoco da tastiera dentro e col
  tasto pausa; con "riduci movimento" non scorre da sola. I comandi
  prendono il colore delle scritte della slide in vista. Le slide fuori
  vista sono `inert`; le foto non si ingrandiscono al passaggio (sulla
  grana sfarfallano). Una slide è
  la sala vista dall'alto, al buio, con l'icona CDL
  (`assets/img/brand/icona-cdl.png`) e la torcia che segue il puntatore
  (si ferma quando la sala non si vede): è scritta nell'HTML ed è sempre
  presente. Le altre sono contenuti in evidenza, scelti nella Dashboard
  della gestione: tabella `public.vetrina`
  (`20261121120000_vetrina_home.sql`, copia di riserva
  `data/vetrina.json`), una riga per slide, `tipo` `apertura` (una sola,
  non si elimina) o `contenuto`, che porta a un evento, a un corto o a una
  pagina del sito; titolo, testo, invito, immagine e colore vuoti si
  ricavano da lì (`ricavaSlide` in `home.js`). Il **lettering** (un PNG
  senza fondo, a maschera nel colore della slide; se né la slide né
  l'evento o il corto hanno un colore, resta nei suoi colori, come quello
  della Grande Buca) prende il posto del
  titolo scritto: quello caricato per la slide (colonna `lettering`,
  `20261121130000_vetrina_lettering.sql`, cartella `vetrina/` dello spazio
  immagini, caricato com'è) o, se la slide non ha un titolo suo, quello che
  il sito ha già (`letteringEvento` e `letteringOpera` in `dati.js`: il
  `logo` dell'evento, il lettering di LSS, il PNG in
  `assets/img/eventi/loghi/` col nome della pagina, il titolo grafico del
  corto); se il file non c'è resta il titolo scritto. Mentre il file
  arriva il titolo scritto è nascosto (`vetrina__titolo--attesa`), così
  non compare per un istante prima del lettering, che entra con una breve
  dissolvenza. Due colori per slide,
  scelti in Dashboard: `colore` per il titolo o il lettering, `colore_testo`
  (`20261121140000_vetrina_colore_testo.sql`) per la riga di testo e il
  tasto, che se vuoto segue il colore del titolo; con un testo scuro su
  una foto il velo diventa chiaro, e la scritta del tasto va in contrasto
  da sola (`coloreChiaro` in `home.js`). La slide di un evento usa il suo
  **carattere** (colonna `carattere` di `eventi`,
  `20261121150000_carattere_eventi.sql`: Inter per LSS, VT323 per la serata
  del 27 novembre; vuota, Montserrat) per titolo, testo e tasto (la
  classe `carattere--<nome>`, vedi Identità visiva); si sceglie nella
  Dashboard, sulla riga dell'evento. Una pagina evento scritta a mano
  mette la stessa classe sul suo `<main>`: deve coincidere con la colonna. Porta alla pagina
  solo il tasto, che al passaggio sale e basta: niente slide tutta
  cliccabile (cambiava il tasto a ogni movimento del puntatore e
  sfarfallava sui comandi). Il pubblico legge solo le slide
  attive, e una slide verso un evento o un corto non pubblicato non si
  vede. Finché i dati non arrivano (al massimo 1,2 secondi) la vetrina
  resta nascosta, così parte già dalla slide giusta; senza contenuti resta
  la sola sala, senza comandi. L'unico `h1` è in sola lettura ("CDL APS").
- **La slide della Cortoteca** (28 dicembre 2026, `vetrina-cortoteca.js`, stile
  in `home.css`, `.slide-ct`): una slide verso `cortoteca.html` senza immagine
  né lettering suoi non è quella comune, è disegnata col materiale del post di
  lancio (Drive condiviso Amministrazione, cartella Cortoteca): lettering vivo,
  l'occhio il cui fascio scopre "vanno visti.", platea lilla. Dalla Dashboard
  si accende, si sposta e se ne cambiano riga e invito; titolo e colori no.
  Provate e scartate dall'utente: la sala coi fotogrammi, l'occhio più grande
  tagliato dal bordo, il tasto in basso a sinistra come nelle altre slide.
- **Il rullino della home**: fermandosi sopra una foto per 1,5 secondi
  (`ATTESA_LENTE` in `home.js`, solo con un puntatore vero) la foto si
  ingrandisce di una volta e mezza e mostra la didascalia (evento e data,
  corto e produzione, o la descrizione). Si sceglie in gestione, nella Dashboard (tabella
  `public.rullino`, `20261112200000_rullino_home.sql`; copia di riserva
  `data/rullino.json`, da aggiornare a mano come le altre). Tre
  provenienze: le gallerie delle pagine evento (lette dall'HTML della
  pagina: una galleria nuova compare da sola, senza loghi e partner), il
  fotogramma di ogni corto, altre foto caricate nella cartella `rullino/`
  dello spazio immagini. Ogni foto porta al suo evento (`evento_id`), al
  suo corto (`opera_id`) o a una pagina del sito (`pagina`, per le altre).
- **Contatti** (`contatti.html`): in cima il modulo con Netlify Forms
  (`#contatti`, la meta di "Contatti"), sotto Sostieni (`#socio`), che
  contiene anche il piede, come nella home. Il titolo Scrivici prende
  l'altezza della frase a fianco (`contatti.js`). Il tasto "Diventa socio"
  della barra porta invece a `vantaggi-tesseramento.html`. Tre moduli, uno per indirizzo
  (`contatti` → ciao@, `contatti-eventi` → eventi@, `contatti-produzione` →
  produzione@cdlaps.com): il motivo sceglie modulo e oggetto
  (`contatti.js`); `?motivo=short-talks` (l'id senza `motivo-`) lo preseleziona; il motivo "Diventare socio" non c'è più dal 17 novembre 2026, perché c'è la domanda di ammissione. Dopo l'invio Netlify
  apre `contatti.html#grazie`, che mostra la conferma: per questo anche i
  due moduli nascosti, che servono a Netlify per riconoscerli, hanno la
  stessa `action` (Netlify usa quella del modulo che riceve il messaggio).
  Il rilevamento dei moduli è attivo sul progetto e c'è una notifica email
  per modulo (Netlify → Forms → Form notifications); un modulo con un nome
  nuovo va riconosciuto da un deploy e ha bisogno della sua notifica. Netlify
  scarta come spam, senza mandare mail, molti invii fatti da browser
  automatici: le prove si fanno a mano. La casella in fondo è "Ho letto
  l'informativa" (campo `informativa`, il valore porta la versione del
  PDF; dal 17 novembre 2026 al posto di `consenso`, anche nei due moduli
  nascosti): è obbligatoria, ma dal 19 novembre 2026 (scelta dell'utente)
  si può spuntare senza aprire il PDF.
- **Caselle "dopo lettura"** (`caselleDopoLettura()` in `comune.js`): una
  casella con `data-dopo-lettura="<id del link>"` non si spunta finché il
  link non è stato aperto (clic o clic centrale); non è `disabled`, perché
  il browser non controllerebbe il `required`. La usa la domanda di
  ammissione (statuto e informativa); Contatti non più.
- **Documenti in PDF** (informative, statuto, modulo cartaceo) in
  `assets/doc/`, sorgenti HTML in `documenti/` (come rifarli:
  `documenti/README.md`). Il regolamento di Long Story Short 2026
  (`regolamento-long-story-short-2026.pdf`, linkato da `longstoryshort.html`)
  è una copia del PDF sul Drive condiviso, che è privato: non ha un
  sorgente in `documenti/`. Una versione nuova prende un nome nuovo, per la
  cache di `/assets/*` e perché la versione letta resta registrata.
- **Domanda di ammissione a socio** (`vantaggi-tesseramento.html#associati`,
  `vantaggi-tesseramento.js`): la riceve una web app di Google Apps Script
  (`google/iscrizioni/`, progetto autonomo dell'account ciao@, indirizzo in
  `data-indirizzo` del modulo; vuoto = modulo non attivo), che scrive in
  `TESSERATI <anno>` senza numero di tessera e con `Pagato? = No`, crea il
  PDF riepilogativo e manda le mail a ciao@ e al candidato. Il tesoriere
  preme il tasto nella mail a ciao@ (pagina riservata a ciao@ con il
  numero da scrivere sulla tessera, poi "Conferma") o mette
  `Pagato? = Sì` nel foglio, e lo script assegna il numero e manda la
  conferma.
  **I numeri di tessera li assegna solo lo script**, anche alle righe
  scritte a mano (domande cartacee): nessuno li scrive in anticipo. Il
  numero è della persona: chi rinnova riprende il suo, un socio nuovo prende
  il successivo al più alto di tutte le schede `TESSERATI`. Nella
  pagina la domanda è una sezione a comparsa (`<details>`), aperta da sola
  su `#associati`; il modulo cartaceo è
  `assets/doc/domanda-ammissione-socio-<anno>.pdf`.
  **Rinnovo** (`#rinnovo`, `riceviRinnovo` in `Codice.gs`): per l'art. 3 dello
  statuto lo status di socio è permanente, quindi bastano nome, email e modo di
  pagamento, niente statuto né ratifica. Va alla stessa web app con
  `tipo: 'rinnovo'`; il socio si riconosce dall'email e tiene il suo numero.
  La pagina risponde uguale a tutti e le istruzioni per pagare vanno solo per
  mail, perché nessuno scopra dalla pagina chi è socio. Prima di
  `data-campagna-dal` ciò che ha `data-rinnovo` è nascosto, e la web app
  rifiuta.
  **PayPal** (24 dicembre 2026, condizioni d'uso PayPal, p. 3, 24 e 34): mai
  chiedere di pagare come "Amici e familiari"; il tipo di pagamento non si
  indica (scelta dell'utente). La commissione resta a CDL: farla pagare al
  socio è vietato anche dall'art. 3 D.lgs. 11/2010. I metodi sono caselle
  senza spiegazioni, una sola scelta; sotto il bonifico "Zero commissioni per
  noi 👍🏼" (testo dell'utente).
  IBAN e PayPal compaiono solo dopo la risposta della
  web app. Quote (`QUOTE`) e versioni dei documenti stanno nelle proprietà
  dello script; `data-versione` delle caselle deve coincidere. Progetto,
  decisioni e casi limite: `storico/2026-11-17-piano-iscrizione-online.md`;
  installazione e lavoro del tesoriere: `google/iscrizioni/README.md`.
- `404.html` usa solo percorsi assoluti: Netlify la serve a qualsiasi
  profondità.
- **Pubblicazione**: dal 19 novembre 2026 il repository è
  `CDL-APS/cdl-website`, di un'organizzazione GitHub, ed è **pubblico**
  (Netlify gratuito non costruisce i repository privati delle
  organizzazioni). Netlify è ricollegato a quel repository e pubblica `main`
  a ogni push o merge. Con il repository pubblico non vale più il blocco
  "Unrecognized Git contributor" che fino a ottobre costringeva a unire con
  l'account `cdl-aps`. Essendo pubblico, **niente segreti né dati personali
  nel repository** (nemmeno nei commit: restano nella storia); gli
  indirizzi interni (`CLAUDE.md`, `storico/`, `google/`…) sono leggibili su
  GitHub, anche se il sito risponde 404.
  Si lavora su un branch (il 10 dicembre 2026, unite le PR #21, pagina
  Short Talks, e #22, indirizzi senza estensione, nessun lavoro è in
  corso), si prova su un deploy di prova e si unisce con una pull
  request verso `main` (*Create a merge commit*). Deploy di prova: copiare
  i file del branch in una cartella pulita
  (`git ls-files -z -c -o --exclude-standard | xargs -0 -I{} rsync -R "{}" <cartella>/`),
  poi da lì `npx -y netlify-cli@17 deploy --dir . --site
  f4a10032-1dee-4d84-944d-8e2708a5c8cd --alias <nome-del-branch>`, che
  pubblica su `https://<nome-del-branch>--cdl-aps.netlify.app`. **Mai
  `--prod`.**
- Netlify pubblica tutta la radice: `netlify.toml` risponde 404 a
  `README.md`, `CLAUDE.md`, `supabase/`, `.github/`, `storico/`, `google/`,
  `documenti/` e `revisione-design-2026-11-11.md`. Nuovi file
  interni vanno aggiunti lì.
- `storico/` raccoglie i passaggi di consegne fra una sessione di lavoro e
  l'altra (handoff e specifiche di design), con la data nel nome. L'ultimo:
  `storico/2026-12-30-handoff-push-di-capodanno.md` (prima:
  `storico/2026-12-24-handoff-unione-e-lancio.md`,
  `storico/2026-12-23-handoff-cortoteca-e-lancio.md`).
- `netlify.toml` mantiene in vita gli indirizzi precedenti alla
  riorganizzazione (in particolare `/cortoteca/info_film2?film=...`, oggi
  `/opera.html?film=...`). Vanno conservati, e con loro i file a cui puntano
  (per esempio le nuvolette in `assets/img/nuvole/`, non più usate dalle
  pagine).
- CSS e JS sono richiamati con una versione nell'indirizzo
  (`base.css?v=2026-11-12`), perché Netlify li fa tenere in cache una
  settimana: quando li modifichi aggiorna la data in tutte le pagine
  (`sed -i '' 's/v=VECCHIA/v=NUOVA/g' *.html`). Vale anche per una seconda
  modifica nello stesso giorno, già pubblicata in un'anteprima: si aggiunge
  una lettera (`v=2026-12-04b`, poi `c`…), altrimenti chi ha già aperto l'anteprima
  continua a vedere il foglio vecchio. Lo stesso per un'immagine sotto
  `assets/` rifatta: prende un nome nuovo (è successo il 4 dicembre 2026
  con la pagina della Grande Buca).
- `assets/js/cornice.js` è il generatore interattivo di Long Story Short 2026:
  autonomo, con i propri dati incorporati, e alcune funzioni sono richiamate da
  attributi `onclick` nell'HTML — vanno mantenute globali. La pagina ha barra
  e piede del sito; il suo `<body>` ha la classe `pagina-cornice` (non
  `cornice`, che nel sito è la cornice delle immagini).

## Privacy, cookie e servizi esterni

Controllo del 21 dicembre 2026 (`storico/2026-12-21-privacy-e-quota-2027.md`).
Stato: il sito non ha statistiche, pixel, pulsanti social caricati né
cookie di profilazione; nel browser salva solo dati tecnici
(`sessionStorage` per il passaggio fra le pagine, la scelta sui video, la sessione di Supabase
nelle pagine riservate, un segno in `localStorage` nell'area socio). Per
questi strumenti tecnici non serve il consenso (art. 122 Codice privacy,
Linee guida del Garante sui cookie del 10 giugno 2021): **niente banner**.
L'informativa generale è `assets/doc/informativa-sito-v1.pdf` (sorgente in
`documenti/`), collegata da "Privacy" nel piede di ogni pagina e dalla domanda
sul consenso ai video; "Note legali" (`note-legali-v1.pdf`) dice chi pubblica, di chi
sono i contenuti e come segnalarne uno; accanto ai moduli restano le informative dedicate (Contatti,
soci). **Prima di aggiungere qualcosa, controllare:**

- **Niente risorse da altri server al caricamento della pagina**: caratteri,
  script, fogli di stile, icone, immagini stanno nel sito (`assets/`,
  librerie in `assets/js/vendor/`). Un `<link>` o uno `<script>` verso Google
  Fonts, unpkg, jsDelivr, cdnjs e simili manda l'IP del visitatore a terzi
  senza consenso (LG München I, 20 gennaio 2022, per Google Fonts). Le
  eccezioni ammesse sono i servizi che fanno funzionare il sito per nostro
  conto (Supabase, in Irlanda; Netlify; la web app di Google della domanda,
  solo all'invio), elencati nell'informativa.
- **Contenuti incorporati di altri servizi** (video, mappe, post social,
  moduli esterni): si caricano solo dopo un consenso dato lì, prima
  del caricamento, con una domanda che dice chi riceve che cosa, i collegamenti a
  termini e privacy del servizio e due scelte di pari peso (`chiediConsenso()` in
  `corto.js`); si può ricordare la scelta, ma allora si deve poter togliere dal
  piede. Niente pop-up all'ingresso: chi arriva dritto su un corto non lo
  vedrebbe. **Niente davanti al
  lettore**, nemmeno trasparente, e mai più basso di 200 px (regole di YouTube,
  "Required Minimum Functionality"): al clic copertina e tasto si tolgono
  dalla pagina (`lettore()` in `corto.js`). YouTube da `youtube-nocookie.com`, Vimeo con `dnt=1`
  (`getEmbedUrl()` in `dati.js`). Mai un `<iframe>` che parte da solo.
- **Statistiche, pixel, cookie non tecnici**: non si aggiungono senza un
  banner di consenso vero (rifiuto facile quanto l'accettazione, nessun
  caricamento prima della scelta). Uno strumento di statistica senza cookie
  e senza dati personali (aggregato, IP non salvato) può farne a meno, ma
  va descritto nell'informativa.
- **Moduli nuovi o dati nuovi** (anche una casella in più, un servizio di
  pagamento, una newsletter): informativa aggiornata o dedicata, collegata
  accanto al modulo.
- **L'informativa si aggiorna prima di pubblicare** una di queste novità:
  versione nuova col nome nuovo (`informativa-sito-v2`, vedi
  `documenti/README.md`) e link aggiornato nel piede di tutte le pagine,
  e in `corto.js`.
- **Licenze**: caratteri, librerie e immagini di altri si copiano nel sito
  solo con una licenza che lo permette, con il testo della licenza accanto
  ai file quando la licenza lo chiede (OFL, MIT).

## Verifica prima di pubblicare

```bash
python3 -m json.tool data/opere.json > /dev/null  # le copie di riserva sono valide
python3 -m json.tool data/eventi.json > /dev/null
python3 -m json.tool data/rullino.json > /dev/null
python3 -m json.tool data/vetrina.json > /dev/null
python3 storico/strumenti/server.py                # poi http://localhost:5500
```

Aprire almeno home, produzioni, eventi e una pagina di un corto: sono le
pagine che dipendono dal database, e quindi le prime a rompersi. Con
`?riserva` nell'indirizzo (`dati.js`, `SOLO_RISERVA`) quella pagina legge
solo le copie in `data/` e una striscia rossa in basso lo dice: serve a
guardare un evento o una slide nuovi prima di scriverli nel database. Vale
solo per la pagina che ce l'ha nell'indirizzo. La gestione
si prova in locale con `storico/strumenti/gestione-finta.js`, che simula
anche le scritture sulla vetrina. Provare
anche la sala di Eventi (clic su una scheda, poi Esc e indietro), una
pagina `/eventi/<codice>`, la
domanda di ammissione in Sostieni e le pagine a 375 px. Il server Python non manda
gli header di `netlify.toml` e non esegue l'edge function: la CSP di
gestione e proposta e le anteprime dei link degli eventi si vedono solo
online (su un deploy di prova: `curl -s <indirizzo>/eventi/<codice> | grep og:`).
