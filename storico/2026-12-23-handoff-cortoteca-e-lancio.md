# 23 dicembre 2026 – Handoff: Cortoteca rifinita, ora il lancio del 25

**Si riparte da qui.** Aggiorna, senza sostituirlo, il piano di
`storico/2026-12-22-handoff-verso-il-25-dicembre.md`: quel documento resta
la guida passo per passo per il 25; qui c'è solo che cosa è cambiato.
Convenzioni e funzionamento del sito: `CLAUDE.md`.

## Dove siamo

- Branch `quota-2027`, tutto su GitHub. **Non è unito a `main`: cdlaps.com è
  ancora quello di prima.** Nessuna pull request aperta.
- Deploy di prova `https://quota-2027--cdl-aps.netlify.app`, fermo al commit
  `0007b79`: gestione riordinata e occhi nella home non ci sono ancora. Usa il
  database vero.
- Chi ha una pagina di gestione o area socio aperta da prima deve ricaricarla:
  il codice vecchio dà errori che non esistono più.

## Fatto il 22 e 23 dicembre (dettagli nei commit e in `CLAUDE.md`)

- Modifiche ai corti già in Cortoteca, proposte dal socio e approvate dai
  redattori (`c85f402`); la revisione mostra solo i campi cambiati, limiti di
  peso ai file (`68ce6a8`).
- Lettering, occhi, impianto della pagina, filtro streaming, galleria con la
  didascalia sotto la cover, play e bottone nuovi, esito in pagina col tasto
  "Scrivi al socio" (`b217ce2`, `c7778f7`, `764ced6`, `0007b79`).
- **Giro completo provato con un socio vero**: una proposta e quattro
  modifiche inviate, firmate e approvate sul database vero.

## Che cosa cambia nel piano del 22 dicembre

| Punto del piano | Stato |
|---|---|
| 1. Limiti della web app delle iscrizioni | codice pronto (`VERSIONE` `2026-12-23a`), provato con `storico/strumenti/iscrizioni-finte.js`; va in funzione col punto 3 |
| 2. Informativa soci v2 | **da fare, è il prossimo passo**; la licenza v2 è già in vigore |
| 3. Script di Google (li incolla l'utente) | da fare, dopo 1 e 2, entro il 24 |
| 4. Invio di un corto | fatto |
| 4. Rinnovo vero di prova | da fare, dopo il punto 3 |
| 4. Sincronizzazione notturna dopo la migrazione | fatta: 63 righe il 23 alle 4:20, nessuna scartata |
| 5. Mail ai soci | da scrivere con l'utente |
| 6. Messa online | da fare; il push c'è già. CSS e JS hanno la versione giusta |
| Tre corti in galleria senza firma | risolto: hanno tutti la licenza v2 attiva |
| Come adottare licenza e regolamento | ancora da decidere (utente) |

## Prima dei punti qui sopra: le richieste del 23 dicembre sera

- Fatti, provati solo in locale con una sessione finta: riordino della gestione (quattro schede, Dashboard a
  sezioni, niente descrizioni; `CLAUDE.md`, "Le schede di gestione") e occhi
  nuovi nella home.
- **Scheda Soci**: proposta all'utente un'anteprima (una tabella compatta con
  ricerca, filtri per quota e ordine per colonna); si applica se la approva.
- Occhietti nel Cast e nei Crediti: decide l'utente.

## In attesa dell'utente

- **Titolo grafico di "Due Stupidi"**: è online e pesa 4,6 MB (4352 px di
  larghezza), tre volte il limite nuovo; la galleria lo scarica intero.
  Serve un file più leggero, dal socio o caricato in gestione.
- Durate mancanti: Andrea, La Grande Buca, Interzona. Genere mancante: La
  Grande Buca.
- Interzona e Quarto Livello dicono "Streaming in arrivo": se il video non
  arriverà, segnarli come sola scheda.
- **Animazioni degli occhi per genere**: le prepara l'utente e le consegna.
  Fino ad allora non si fa niente; il piano è nel "Da fare" di `CLAUDE.md`.
- "Scrivi al socio" apre il programma di posta predefinito: l'utente deve dire
  se funziona o se preferisce Gmail nel browser.
- Lettering o nome in Montserrat nella testata: il lettering è "in prova".

## Mai provato

- Safari e un iPhone vero: galleria (doppio tocco), occhi, bottone
  dell'header (SVG richiamato con `<use>`), modulo dell'area socio.
- Un rinnovo vero con la web app nuova.

## Come lavorare con l'utente

- In italiano, resoconti brevi: solo problemi e cose da fare.
- Deploy di prova sempre con lo stesso alias, **mai `--prod`**; commit e push
  solo quando li chiede. Ogni pubblicazione di `main` costa crediti Netlify.
- Il repository è pubblico: niente segreti né dati personali.
- Le interazioni si provano muovendo davvero il puntatore, e a 375 px.

## Skill consigliate

Quasi tutto si fa con le istruzioni di `CLAUDE.md`. Se servono:

- `engineering:deploy-checklist` prima di unire il branch in `main` il 25;
- `code-review` sul branch prima della pull request: la modifica è grande;
- `claude-for-nonprofits:org-voice-guide` per la mail di rinnovo ai soci;
- `anthropic-skills:pdf` per controllare il PDF dell'informativa soci v2;
- `frontend-design:frontend-design` quando arrivano i disegni degli occhi.
