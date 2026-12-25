# 23 dicembre 2026, sera – Handoff: gestione riordinata, ora il lancio del 25

**Superato da `storico/2026-12-24-handoff-unione-e-lancio.md`: si riparte da
lì.** Aggiornava, senza sostituirlo, il piano di
`storico/2026-12-22-handoff-verso-il-25-dicembre.md`: quel documento resta
la guida passo per passo per il 25; qui c'è solo che cosa è cambiato.
Convenzioni e funzionamento del sito: `CLAUDE.md`.

## Prima cosa da fare

1. **Unione in `main`**: il 25 dicembre, decisa dall'utente. Il branch è su
   GitHub con tutto il lavoro del 23 e del 24.
2. **Documenti legali, approvati per ora dall'utente** (24 dicembre; una
   revisione vera è fra le cose da fare, senza fretta): informativa soci
   v2, informativa del sito aggiornata, note legali, modulo cartaceo 2027. Le
   pagine li collegano già. All'unione la web app delle iscrizioni deve avere
   `INFORMATIVA` = `informativa-soci-v2`, altrimenti rifiuta le domande.
3. L'elenco della verifica legale del 24 dicembre è dell'utente, fuori dal
   repository, che è pubblico.
4. Ogni gennaio: cancellare da `privato.soci` le righe di due anni prima e gli
   account di chi non è più socio da 12 mesi (informativa soci v2, punto 6).

## Fatto il 24 dicembre (dettagli in `CLAUDE.md`)

- **Occhietti animati** dell'utente: aperto un corto in galleria, due o tre
  spuntano nella colonna di sinistra, secondo il genere; in Cast e Crediti un occhio fa il mestiere
  della voce. File nuovi: `assets/js/occhietti.js`, `assets/img/occhietti/`.
- **Strumenti della Cortoteca** senza parole: anno e titolo nei due versi,
  autore, streaming o anteprima, vista; ricerca in tutti i nomi.
- Lista rifatta coi colori dei corti, lettering a larghezza fissa e tagline.
  Frase giustificata, in prova.
- Database: genere della Grande Buca, `videoclip` (e in `data/opere.json`).
- Sul deploy di prova dal pomeriggio del 24: l'utente lo mostra ai soci e
  torna con le correzioni, soprattutto su Cast e Crediti.
- Testo e strumenti seguono lo scorrimento; filtro col marchio CDL; nella
  lista il colore del corto solo sulla riga attiva.
- Casella "Colora anche il titolo grafico" in gestione, con la migrazione
  `20261224180000_colora_titolo.sql` **applicata**; tasto Azzera fra i filtri.
- **La Grande Buca**: l'utente toglie il colore dalla gestione, perché online
  (`main` è senza la casella) ricolorava il lettering in home. **Dopo l'unione
  va rimesso** `#a51414`: la casella per lei è già spenta.
- `data/opere.json` rifatto dal database, con Due Stupidi.
- Rinvio senza modifiche, ritiro della richiesta e trailer (migrazione
  `20261224220000_richieste_e_trailer.sql`, **applicata**; testo `scheda-3` in
  vigore). Il ritiro della richiesta l'utente l'ha usato davvero, per "120 mm".
- **Consenso ai video** al primo play, sul fotogramma, una volta sola per sei
  mesi; niente più scritte sotto lo schermo. Informativa del sito aggiornata
  (resta v1: non era ancora online). La tagline va a capo solo con Invio.
- Corretto il doppio clic su un corto in galleria e su una scheda di Eventi:
  lasciava una copia sopra la sala.
- Script di Google incollati dall'utente (web app `2026-12-24a`). All'unione
  restano due proprietà: `INFORMATIVA` = `informativa-soci-v2` e
  `CAMPAGNA_DAL` = `2026-12-25`. La mail ai soci va nell'anno nuovo.

## Dove siamo

- Branch `quota-2027`. **Non è unito a `main`: cdlaps.com è ancora quello di
  prima.** Nessuna pull request aperta.
- Deploy di prova `https://quota-2027--cdl-aps.netlify.app`, aggiornato il 24
  con tutto. Usa il **database vero**.
- Le versioni `?v=` nell'HTML sono quelle già pubblicate: un altro ritocco a
  un CSS o a un JS vuole la lettera dopo.
- Chi ha gestione o area socio aperte da prima deve ricaricarle.

## Fatto il 22 e 23 dicembre (dettagli nei commit e in `CLAUDE.md`)

- Modifiche ai corti già in Cortoteca (`c85f402`), revisione coi soli campi
  cambiati e limiti di peso ai file (`68ce6a8`), galleria, lettering, occhi,
  play, "Scrivi al socio" (`b217ce2`, `c7778f7`, `764ced6`, `0007b79`). Giro
  completo provato con un socio vero.
- Gestione in quattro schede, Dashboard a sezioni, occhi della Cortoteca nella
  home, limiti della web app delle iscrizioni (`67fdd5f`).
- Scheda Soci a tabella, dall'anteprima approvata dall'utente (`CLAUDE.md`, "La
  scheda Soci").

## Il piano del 22 dicembre, a che punto è

| Punto del piano | Stato |
|---|---|
| 1. Limiti della web app delle iscrizioni | codice pronto (`VERSIONE` `2026-12-24a`), provato con `storico/strumenti/iscrizioni-finte.js`; va in funzione col punto 3 |
| 2. Informativa soci v2 | fatta il 24 dicembre, con informativa del sito e note legali; la revisione dei testi è fra le cose da fare di `CLAUDE.md`, a priorità bassa |
| 3. Script di Google (li incolla l'utente) | **pronti da incollare**, una volta sola; `INFORMATIVA` = `informativa-soci-v2` va cambiata nel momento dell'unione |
| 4. Invio di un corto | fatto |
| 4. Rinnovo vero di prova | da fare, dopo il punto 3 |
| 4. Sincronizzazione notturna dopo la migrazione | fatta: 63 righe il 23 alle 4:20, nessuna scartata |
| 5. Mail ai soci | da scrivere con l'utente |
| 6. Messa online | da fare: pull request e unione il 25, col suo ok |
| Tre corti in galleria senza firma | risolto: hanno tutti la licenza v2 attiva |
| Come adottare licenza e regolamento | ancora da decidere (utente) |

## In attesa dell'utente

- **Gestione col suo accesso vero** (Dashboard e Soci) e **iPhone**: gli è
  stato chiesto di provarli sul deploy.
- **Il parere dei soci** sul deploy di prova: occhietti in galleria e nei
  crediti, strumenti, frase giustificata.
- **Filtro per genere con gli occhi** al posto delle parole: proposto il 24,
  aspetta un sì.
- **Titolo grafico di "Due Stupidi"**: online pesa 4,6 MB, tre volte il limite
  nuovo. Serve un file più leggero.
- Durate mancanti: Andrea, La Grande Buca, Interzona.
- Interzona e Quarto Livello dicono "Streaming in arrivo": se il video non
  arriverà, segnarli come sola scheda.
- "Scrivi al socio" apre il programma di posta predefinito: dire se funziona o
  se preferisce Gmail nel browser.
- Lettering o nome in Montserrat nella testata della Cortoteca: è "in prova".

## Mai provato

- La gestione nuova con un accesso vero: solo con la sessione finta, in locale
  e sul deploy (con la CSP).
- Un iPhone vero: galleria (doppio tocco), occhi, bottone dell'header (SVG
  richiamato con `<use>`), area socio, tabella dei soci. Il 24 Cortoteca e
  pagina del corto sono state viste ferme nel motore di Safari del Mac: a
  posto, ma i movimenti lì non sono provati.
- Un rinnovo vero con la web app nuova.

## Come provare

- Gestione: `storico/strumenti/gestione-finta.js` (istruzioni in cima), a 1280
  e 375. Per provarla **sul deploy** basta cambiare l'indirizzo in una copia:
  le risposte del database restano finte, la CSP è quella vera.
- "Copia link" con un accesso vero crea un collegamento vero e **annulla quello
  precedente** del socio: non premerlo per prova.
- Iscrizioni: `node storico/strumenti/iscrizioni-finte.js`.

## Come lavorare con l'utente

- In italiano, resoconti brevi: solo problemi e cose da fare. In gestione,
  niente descrizioni sotto i titoli.
- Per una novità grafica: prima un'anteprima, si applica quando la approva.
- Deploy di prova sempre con lo stesso alias, **mai `--prod`**; commit e push
  solo quando li chiede. Il deploy di prova non consuma crediti Netlify, ogni
  pubblicazione di `main` sì.
- Il repository è pubblico: niente segreti né dati personali.
- Le interazioni si provano muovendo davvero il puntatore, e a 375 px.

## Skill consigliate

Quasi tutto si fa con le istruzioni di `CLAUDE.md`. Se servono:

- `anthropic-skills:pdf` per controllare il PDF dell'informativa soci v2;
- `claude-for-nonprofits:org-voice-guide` per la mail di rinnovo ai soci;
- `code-review` sul branch prima della pull request: la modifica è grande;
- `engineering:deploy-checklist` prima di unire il branch in `main` il 25;
- `frontend-design:frontend-design` quando arrivano i disegni degli occhi.
