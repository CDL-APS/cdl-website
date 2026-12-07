# Sito CDL APS

Sito dell'associazione CDL APS (Rimini). È un sito **statico**: solo HTML, CSS
e JavaScript, senza server né database. Non c'è niente da installare né da
compilare — i file che vedi sono esattamente quelli che finiscono online.

---

## Come vederlo in locale

Da terminale, nella cartella del progetto:

```bash
cd ~/Code/CDL-Web
python3 storico/strumenti/server.py
```

poi apri `http://localhost:5500` nel browser (Ctrl+C nel terminale per
fermarlo). Dentro Claude Code basta scrivere `! python3 storico/strumenti/server.py`.
È il server di Python con le regole di Netlify che servono per provare le
pagine degli Short Talks (`/eventi/<codice>`).

In alternativa, apri la cartella in VS Code, poi clic destro su `index.html` →
**Open with Live Server**: si apre sullo stesso indirizzo e si ricarica da solo
a ogni salvataggio.

> **Serve un server, non basta il doppio clic sul file.** Le pagine leggono
> opere ed eventi dal database con richieste di rete, e la copia di riserva
> in `data/` con altre richieste che i browser bloccano quando la pagina è
> aperta come `file://`. Con Live Server funziona
> tutto. L'estensione è già fra quelle consigliate in `.vscode/extensions.json`:
> VS Code te la propone da solo la prima volta che apri il progetto.

---

## Com'è organizzato

```
.
├── index.html                 Home (in cima la vetrina, slide scelte in gestione)
├── produzioni.html            Le produzioni CDL
├── eventi.html                Gli eventi CDL, divisi in blocchi per serie
├── contatti.html              Diventa socio e modulo per scriverci (Netlify Forms)
├── longstoryshort.html        Pagina dell'evento Long Story Short (in Inter)
├── evento-riservato-1.html    La serata per i soci del 27 novembre 2026 (in VT323)
├── evento.html                Pagina di un evento composto dal database (/eventi/codice): gli Short Talks
├── blue-hour.html             Pagina scritta a mano di Blue Hour
├── cornicenarrativa.html      Generatore del "biglietto" di LSS 2026
├── cortoteca.html             Archivio dei cortometraggi (in pausa: rimanda a Produzioni)
├── opera.html                 Pagina di un singolo corto (opera.html?film=codice)
├── vantaggi-tesseramento.html Sostieni: vantaggi per i soci e domanda di ammissione online
├── 404.html                   Pagina non trovata (percorsi assoluti)
├── gestione.html              Pagina riservata ai redattori (non indicizzata)
├── area-socio.html            Area socio: accesso con password, proposte (in pausa: rimanda alla home)
│
├── data/                      Copie di riserva del database (vedi sotto)
│   ├── opere.json
│   ├── eventi.json
│   ├── rullino.json
│   └── vetrina.json
│
├── supabase/
│   ├── migrations/            Struttura del database, un file SQL per modifica
│   ├── functions/             Edge Function (accesso dei soci alla Cortoteca)
│   ├── licenze/               Testi della licenza della Cortoteca, uno per versione
│   └── foglio/                Script da incollare nel foglio dei soci (Apps Script)
│
├── google/iscrizioni/         Web app Apps Script della domanda di ammissione (vedi il suo README)
├── documenti/                 Sorgenti HTML dei PDF in assets/doc/ (informative, statuto)
│
├── assets/
│   ├── css/
│   │   ├── base.css           Colori, misure, griglia e titoli del brand
│   │   ├── components.css     Pezzi ricorrenti: barra, pulsanti, cornici, schede, piede
│   │   └── pages/             Uno per pagina, solo ciò che è specifico
│   │                          (riservato.css: comune a gestione e area socio)
│   ├── js/
│   │   ├── dati.js            Lettura di opere ed eventi, comune a più pagine
│   │   ├── comune.js          Scritte a tutta larghezza, occhi, rullini, schede,
│   │   │                      titolo grafico, passaggi fra le pagine
│   │   ├── corto.js           La pagina del corto (opera.html e la sala della Cortoteca)
│   │   ├── home.js            Vetrina, torcia, nastro delle notizie, indice
│   │   ├── cortoteca.js       Galleria e lista, ricerca, ordine, la sala
│   │   ├── opera.js           opera.html: legge ?film= e riempie la pagina
│   │   ├── eventi.js          Blocchi della pagina Eventi e la sala dell'evento
│   │   ├── produzioni.js      Produzioni e collaborazioni CDL
│   │   ├── contatti.js        Modulo di Contatti: destinatario e oggetto
│   │   ├── riservato.js       Parti comuni a gestione e area socio
│   │   ├── gestione.js        Pagina dei redattori
│   │   ├── gestione-indice.js Dashboard: vetrina della home e albero delle pagine
│   │   ├── gestione-rullino.js Scheda Rullino
│   │   ├── area-socio.js      Area socio
│   │   ├── vendor/            Librerie di terzi copiate nel sito (supabase-js)
│   │   └── cornice.js         Generatore del biglietto LSS
│   └── img/
│       ├── brand/             Logo, icona, favicon, lettering di LSS
│       ├── partner/           Loghi dei partner, tessera
│       ├── nuvole/            Nuvolette della vecchia home (servono ai redirect)
│       ├── sfondi/            Wallpaper della home
│       ├── eventi/            Copertine e miniature (copie locali); loghi degli
│       │                      eventi (loghi/), foto delle pagine evento, una
│       │                      cartella per evento
│       └── film/              Fotogrammi dei primi corti (copie locali) e titoli
│                              grafici provvisori (titoli/)
│   └── video/                 Video brevi delle pagine evento (in loop o d'entrata)
│
├── netlify.toml               Redirect dai vecchi indirizzi e cache
└── robots.txt
```

**Regola pratica per il CSS**: se una regola serve a una sola pagina va in
`assets/css/pages/`; se ricorre su due o più pagine va in `components.css`.
`base.css` contiene solo i colori del brand e le fondamenta, e cambia di rado.
Due pagine caricano anche il foglio di un'altra, perché la mostrano al loro
interno: `cortoteca.html` carica `pages/opera.css` (la sala del corto) ed
`eventi.html` carica `pages/evento.css` (la sala dell'evento).

---

## Aggiungere o modificare opere ed eventi

Opere ed eventi stanno in un database **Supabase**, nell'organizzazione *CDL
APS* (account `ciao@cdlaps.com`). Non si modificano più file né si fa un push:

1. Vai su `cdlaps.com/gestione.html` e accedi con email, password e il
   codice dell'app di autenticazione (al primo accesso la pagina chiede di
   attivarla).
2. Scegli *Opere*, poi *Nuova opera*, oppure clicca su un'opera esistente
   per modificarla. La scheda *Eventi* è ferma ("In sviluppo"): per ora gli
   eventi si cambiano dalla dashboard di Supabase.
3. Compila i campi e scegli l'immagine: viene ridimensionata e caricata da
   sola.
4. Spunta **Pubblicata** quando è pronta e salva. Senza spunta resta una
   bozza, visibile solo nella pagina di gestione.

Le modifiche sono online subito, senza ripubblicare il sito. Alcune cose da
sapere:

- Il **codice** è l'identificativo nell'indirizzo (`opera.html?film=codice`).
  Si genera dal titolo e dopo il primo salvataggio non si cambia più, per non
  rompere i link già condivisi.
- La **serie** di un evento decide dove compare nella pagina Eventi:
  l'ultima edizione di Long Story Short ha un blocco suo col lettering, le
  edizioni di Short Talks un altro, gli eventi senza serie finiscono fra gli
  altri eventi. In cima, *In evidenza*, c'è un evento scelto a mano
  nell'HTML di `eventi.html` (dal 21 novembre 2026 la serata del 27
  novembre): per cambiarlo si riscrive quel blocco.
- Un'opera con **Prodotta da CDL** compare fra le produzioni originali della
  pagina Produzioni e nell'elenco breve della home. Fra due produzioni dello
  stesso anno conta come più recente l'ultima inserita.
- Un'opera con **Collaborazione CDL** (non prodotta da CDL, ma con il suo
  contributo) va nel blocco Collaborazioni della pagina Produzioni, che
  compare solo quando ce n'è almeno una. Le due spunte si escludono.
- In testa alla pagina Produzioni, a tutta larghezza, c'è il lavoro più
  recente fra produzioni e collaborazioni.
- Se manca il **video**, la pagina del corto dice "Streaming in arrivo"
  (non durante la pausa della Cortoteca, dal 17 novembre 2026),
  a meno che l'opera sia segnata **Solo la scheda** (il socio ha autorizzato
  la sola scheda, o la redazione ha deciso così): allora la pagina mostra la
  scheda e basta.
- Il **colore della pagina** del corto si sceglie nel modulo dell'opera; se
  manca, è quello del titolo grafico o il lilla.
- Il **titolo grafico** (PNG o carattere tipografico) si carica nel modulo
  dell'opera e compare in Cortoteca, nella pagina del corto e in Produzioni.
- Per togliere qualcosa dal sito senza perderlo, togli la spunta
  *Pubblicata* invece di eliminarlo.

### La vetrina della home (Dashboard)

Il primo blocco della home scorre in orizzontale: una slide per schermo,
che passa da sola ogni 8 secondi (le linee in basso dicono quanto manca) e
si ferma col mouse sopra o col tasto pausa. Cosa mostra si decide nella
**Dashboard** di `gestione.html`, la prima scheda:

- in cima, **Vetrina della home**: le slide nell'ordine in cui scorrono, da
  spostare con ↑ ↓ e togliere con ✕. La sala vista dall'alto (l'apertura di
  sempre) c'è sempre: si sposta ma non si toglie. Per ogni slide si possono
  riscrivere titolo, riga di testo e invito del tasto, scegliere il colore
  del titolo (vale anche per il lettering) e quello del testo e del tasto
  (vuoto: come il titolo), caricare un'altra immagine o un **lettering**
  (un PNG senza fondo, che prende il posto del titolo scritto), spegnerla
  per un po' con *Mostra in home*. Un campo vuoto prende il valore della
  pagina a cui la slide porta, scritto in grigio;
- sotto, **Pagine del sito**: tutte le pagine ad albero (sezioni, eventi,
  corti, pagine interne), ognuna con *Apri* e *Metti in vetrina*. Sulla
  riga di un evento si sceglie anche il suo **carattere** (Montserrat,
  Inter, VT323), che la sua slide usa per titolo e testo.

Senza un lettering caricato, la slide di un evento o di un corto usa quello
che il sito ha già (il logo dell'evento, il lettering di Long Story Short,
il titolo grafico del corto). Una slide che porta a un evento o a un corto
non pubblicato in home non si vede: la Dashboard lo segnala. Le modifiche
sono online subito.

### Pagine dei singoli eventi

**Gli Short Talks si fanno tutti dalla gestione**, scheda Eventi, tasto
*Nuovo Short Talks*: titolo, luogo e data; logo (un PNG senza fondo),
colore e presentazione; le serate, con i corti e le foto; la locandina. Il
sito compone la pagina all'indirizzo `cdlaps.com/eventi/<codice>`, e la
scheda in Eventi e in home ci porta da sola. *Anteprima* mostra la pagina
prima di salvarla. La casella *In arrivo* segna un evento annunciato e non
ancora avvenuto (la data può mancare: il sito scrive "data da
annunciare"); va tolta a evento passato. Quando qualcuno condivide il link
dell'evento, l'anteprima mostra l'inizio della presentazione e la
locandina (in qualsiasi formato: da lì il modulo propone anche i colori
della pagina; senza locandina, l'anteprima usa la prima foto delle serate).

Gli altri eventi (Long Story Short, Blue Hour, la serata del 27 novembre
2026) hanno una pagina scritta a mano, ognuna a sé: sono file HTML nella
radice, con lo stile in `assets/css/pages/evento.css`, dove stanno anche il
colore di ogni evento (classe `evento--<pagina>` sul `<body>`) e il suo
logo (classe `marchio--<pagina>`, PNG senza fondo in
`assets/img/eventi/loghi/<pagina>.png`, lo stesso che compare nella scheda
di Eventi). Una pagina così va online con una pull request, come il resto
del sito; il campo *Pagina scritta a mano* del modulo (il nome del file) si
compila solo dopo, altrimenti la scheda porta a una pagina che non c'è
ancora.

### Il modulo di Contatti

`contatti.html` usa Netlify Forms: tre moduli, uno per destinatario
(`contatti` → ciao@, `contatti-eventi` → eventi@, `contatti-produzione` →
produzione@cdlaps.com). Il motivo scelto decide il modulo e l'oggetto della
mail (`contatti.js`). Le notifiche email, una per modulo, stanno nel pannello
di Netlify, *Forms → Form notifications*; dopo l'invio la pagina mostra la
conferma (`contatti.html#grazie`). In locale il modulo non invia nulla.

### Chi può modificare

Gli account si creano dalla dashboard di Supabase: *Authentication* → *Users*
→ *Add user* → *Create new user*, con *Auto Confirm User* attivo. Un account
da solo non basta: va anche aggiunto ai redattori, dal *Table Editor*, schema
`privato`, tabella `redattori` (serve l'id dell'utente, che si copia dalla
lista degli utenti). Le regole del database lasciano scrivere solo chi è in
quella tabella, e solo con il codice dell'app di autenticazione: il redattore
nuovo lo attiva al primo accesso, e chi cambia o perde il telefono va
sbloccato da Supabase (*Authentication* → utente → fattori). Un redattore non
può usare il collegamento dei soci: se vuole proporre corti come socio, usa
un altro indirizzo nel libro soci.

### Copie di riserva

Se Supabase non risponde (per esempio perché il progetto gratuito è stato
messo in pausa dopo una settimana senza attività), il sito ripiega su
`data/opere.json`, `data/eventi.json`, `data/rullino.json` e
`data/vetrina.json`, e sulle immagini in `assets/img/`. Per guardare una
pagina con le sole copie di riserva basta aggiungere `?riserva`
all'indirizzo: una striscia rossa ricorda che non sono i dati veri.

Le copie non si aggiornano da sole: le ultime righe aggiornate sono del 21 novembre 2026 (eventi e vetrina). Per
rinfrescarle si scaricano le righe pubblicate dalla Data API con la stessa
richiesta del sito (colonne e chiave pubblica di `dati.js`), e si copiano in
`assets/img/` le immagini nuove con lo stesso nome che hanno nel bucket. Con
Node, dalla cartella del progetto:

```bash
node -e "
const fs = require('fs');
eval(fs.readFileSync('assets/js/dati.js', 'utf8').replace(/^const /gm, 'var '));
const h = { headers: { apikey: SUPABASE_CHIAVE } };
fetch(SUPABASE_URL + '/rest/v1/opere?' + QUERY_OPERE, h).then((r) => r.json())
  .then((d) => fs.writeFileSync('data/opere.json', JSON.stringify(d, null, 2) + '\n'));
fetch(SUPABASE_URL + '/rest/v1/eventi?select=' + COLONNE_EVENTI + '&pubblicato=eq.true&order=data_inizio.desc', h)
  .then((r) => r.json()).then((d) => fs.writeFileSync('data/eventi.json', JSON.stringify(d, null, 2) + '\n'));
"
```

Anche se la copia contenesse opere non pubblicate, il sito le scarta.

---

## Pubblicazione

Il sito è ospitato su Netlify e si aggiorna da solo: ogni commit sul ramo
`main` fa partire una nuova pubblicazione in un paio di minuti.

Dal 19 novembre 2026 il repository (`CDL-APS/cdl-website`) è **pubblico**:
il piano gratuito di Netlify non costruisce i repository privati di
un'organizzazione GitHub. Quindi niente password, chiavi segrete o dati
personali nei file e nei commit. Con il repository pubblico non c'è più il
blocco "Unrecognized Git contributor": si può unire da qualsiasi account
del team.

Il modo di lavorare:

1. Le modifiche si fanno su un ramo dedicato e si apre una pull request
   verso `main`.
2. Prima di unire, si prova tutto su un deploy di prova (comandi in
   `CLAUDE.md`, voce "Pubblicazione").
3. La pull request si unisce da GitHub scegliendo *Create a merge commit*:
   la pubblicazione parte da sola.

`netlify.toml` contiene i redirect dai vecchi indirizzi: **non vanno rimossi**,
servono a non rompere i link già condivisi su Instagram e nelle chat.

---

## Nota su Tailwind

Solo la cornice narrativa carica ancora Tailwind e le icone Lucide da CDN,
cioè da un server esterno, con un `<script>` nell'`<head>`: il suo script
costruisce i blocchi con classi Tailwind. Due conseguenze da tenere a mente:
quella pagina non funziona offline, e Tailwind in versione CDN è più lento di
una versione compilata. Tutte le altre pagine usano solo i fogli in
`assets/css/` e icone SVG scritte nell'HTML.
