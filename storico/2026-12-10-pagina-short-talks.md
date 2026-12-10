# Short Talks in una pagina sua (10 dicembre 2026)

**Unito in `main` il 10 dicembre 2026 (PR #21) e online.** Il lavoro
successivo è `storico/2026-12-10-piano-senza-html.md`.

Branch `short-talks` (PR #21). Richiesta dell'utente: Short Talks passa da Eventi a
una pagina a sé, come Long Story Short; in Eventi resta un'introduzione che
porta lì, col lettering che sale al suo posto. Prima impostazione, i
ritocchi vengono dopo averla vista su un deploy di prova.

## Fatto

**Eventi** (`eventi.html`, `eventi.js`, `eventi.css`):
- in cima, in grassetto "cultura cinematografica locale" e "arte
  trasversale";
- tolta l'intestazione "Long Story Short" (fa da titolo il lettering);
- Short Talks: un blocco come quello di LSS, scritto nell'HTML: lettering
  (`assets/img/brand/short-talks.png`, già nel sito), due righe sul format,
  "Scopri di più", foto delle edizioni che scorrono (con le loro
  proporzioni, `--rapporto`); tutto porta a `short-talks.html`, che si apre
  nella sala col lettering che vola, come LSS. Le edizioni non sono più in
  Eventi;
- anche LSS ha ora "Scopri di più" (tasto al posto del tondo con la
  freccia), perché i due blocchi stiano insieme: da confermare con
  l'utente;
- Altri eventi: "strade alternative" al posto di "trasversali".

**La pagina** `short-talks.html` (+ `short-talks.js`, regole in
`evento.css` su classi `st-…`): lettering rosso, racconto (cos'è, il nome),
11 foto delle edizioni, la storia e i numeri (deck "Short Talks" sul Drive
Eventi: "La storia di Short Talks", "I numeri di Short Talks"), tutte le
edizioni dal database, "Porta Short Talks nel tuo cinema". Rosso su carta
come il deck e le prime locandine; i numeri stanno fra i due quadratini
del lettering. Anteprima dei link: `assets/img/condivisione/short-talks.jpg`
(lettering rosso su carta). In `sitemap.xml`.

**La sala** è passata da `eventi.js` a `sala-evento.js` (con le schede
degli eventi), le sue regole da `eventi.css` a `evento.css`: ora si apre
anche sulla pagina Short Talks. Nella sala di Eventi le edizioni della
pagina Short Talks le scrive la sala (`riempiEdizioni`). Un collegamento
alla pagina che sta sotto chiude la sala.

**Il resto del sito**:
- `PAGINE_SERIE` in `dati.js` (`short-talks` → `short-talks.html`): Eventi
  non mostra le edizioni, la pagina composta di un'edizione finisce con
  "Tutte le edizioni di Short Talks" (`rimandoSerie` in
  `modello-evento.js`), nella Dashboard le edizioni stanno dentro la pagina;
- `PAGINE_SITO`: la pagina Short Talks (dentro Eventi) col suo lettering,
  che la slide della vetrina usa al posto del nome (home e anteprima in
  Dashboard);
- gestione: testi d'aiuto ("compaiono da soli nella pagina Short Talks").
  Un nuovo Short Talks creato dalla gestione ha serie `short-talks` e
  compare da solo fra le edizioni: niente da cambiare nel modulo.

## Provato in locale (Chrome, copie di riserva)

Pagina a 1440 e 375 px; Eventi a 1440 e 375; sala da Eventi (indirizzo,
titolo, 6 edizioni, Indietro); edizione aperta dalla pagina, "Tutte le
edizioni" che chiude la sala; indice della Dashboard (gestione finta);
slide della vetrina verso la pagina. Nessun errore in console.
`storico/strumenti/gestione-finta.js` si ferma alla scheda Proposte, spenta
con la Cortoteca dal 17 novembre: lo strumento è rimasto indietro, non
dipende da questo lavoro.

## Ritocchi dopo il primo deploy di prova (10 dicembre)

- **Il volo del lettering verso la pagina Short Talks non partiva online**:
  Netlify, pubblicando, riscrive `href="short-talks.html"` in
  `href="/short-talks"` e la sala accettava solo `nome.html`, quindi
  cambiava pagina. `indirizzoSala()` in `sala-evento.js` riporta
  l'indirizzo alla forma che la sala conosce. In locale non si vede (il
  server Python non riscrive): va provato sul deploy di prova.
- Eventi: LSS allineato (margini negativi che tolgono i bordi trasparenti
  del PNG: lettere sul bordo sinistro, base di "Short" al fondo del tasto);
  Short Talks col lettering a tutta larghezza, testo e tasto sotto, più
  spazio.
- Pagina: i numeri sono ora ~100' (durata; prima 90–120', troppo massiccio), 150 (spettatori in media in
  sala), 26 autori (registi diversi in tutti i programmi, OFF e #4 x LAIFF
  compresi: 22 senza OFF; si aggiorna a mano); "Tutte le edizioni";
  "rassegna itinerante".

- Sotto "Tutte le edizioni" c'era troppo spazio (il vuoto sopra i loghi,
  appoggiati in fondo al riquadro 16:10): `accostaEdizioni()` in
  `sala-evento.js` misura il vuoto sopra il logo più alto della prima riga
  e l'elenco sale di tanto (`--su`).

- Carosello: almeno una foto per ogni edizione già avvenuta; niente
  locandina per #4 x LAIFF (scelta dell'utente): dopo il 13 dicembre va
  aggiunta una foto della serata. La scelta delle foto dalla gestione è
  rimandata (Da fare in `CLAUDE.md`).

## Decisioni dell'utente

- Short Talks OFF #1 resta in "Altri eventi" (serie vuota).
- "Scopri di più" resta anche su Long Story Short.
- Numeri finali: ~100' (durata), 10 serate organizzate (6 in sala, 4 di
  OFF, quella in arrivo compresa), ~150 spettatori in media, 26 autori.
- 26 autori va bene. In Eventi il lettering di Short Talks ha la misura
  della sua pagina (a tutta larghezza era troppo).

## Da decidere (superato, vedi sopra)

- **Short Talks OFF #1** ha la serie vuota nel database: resta in "Altri
  eventi" e non è fra le edizioni della pagina. Per spostarlo basta
  `serie = 'short-talks'` (una migrazione).
- "Scopri di più" anche su Long Story Short.
- La copia di riserva `data/eventi.json` non cambia.
