# 21 dicembre 2026 – Campagna 2027 da dicembre, Cortoteca prima della ripresa

Branch `quota-2027`, insieme alla quota e alla privacy
(`storico/2026-12-21-privacy-e-quota-2027.md`).

## Decisioni dell'utente

- Le domande di ammissione valgono per il 2027 **da un giorno di fine
  dicembre che decide il direttivo**. Dallo stesso giorno si raccolgono le
  quote di rinnovo dei soci.
- Per quel giorno si vuole anche una struttura di base della Cortoteca già
  funzionante. L'estetica resta quella che c'è.
- I cinque punti qui sotto si correggono su questo branch, non su uno nuovo.

## I cinque punti, corretti

Migrazione `20261221120000_cortoteca_prima_della_ripresa.sql`.

1. **Da streaming a sola scheda** dopo "Chiedi modifiche" restavano attive
   due licenze e l'opera nasceva come se lo streaming fosse autorizzato. Ora
   una proposta ha al massimo una licenza attiva (indice unico).
2. **Rinvio senza firma.** Ogni invio chiede l'accettazione; quella di prima
   si chiude come `sostituita`. Il questionario resta compilato.
3. **Socio nuovo visibile solo il giorno dopo.** Lo script del foglio
   controlla ogni dieci minuti e manda solo le schede cambiate.
4. **Un errore nel foglio fermava tutto in silenzio.** Ora ferma solo la sua
   scheda, compare in "Da sistemare" e arriva una mail (al secondo giro di
   fila, una volta sola).
5. **Cambio di email.** Opere, proposte e licenze restano al socio: vedi
   CLAUDE.md, "Cortoteca, proposte dei soci".

## L'anno che comincia a dicembre

Senza queste modifiche il piano non avrebbe funzionato:

- web app: `CAMPAGNA_DAL`; la scheda `TESSERATI 2027` nasce da sola quel
  giorno; i rinnovi scritti a mano a dicembre ricevono il numero (prima si
  guardava solo la scheda dell'anno solare); una riga cartacea del 2026
  pagata a gennaio riceve il numero (prima mai);
- database: chi ha pagato il 2027 a dicembre è in regola da subito e compare
  nell'elenco Soci (prima solo dal 1° gennaio);
- pagina: `data-campagna-dal` per il testo della quota.

## Prove fatte

Database: tutte le migrazioni applicate da zero su un Postgres locale
(PGlite), 46 prove. Script di Google con servizi finti, 29 prove. Area socio e
gestione in Chrome con risposte finte. **Non provato dal vivo**: la Edge
Function che sposta un account, e il giro completo di un socio vero (le prove
in fondo a `storico/2026-11-17-cortoteca-in-pausa.md`).

## Ordine di messa online

1. Migrazione sul database (il sito online non se ne accorge: la Cortoteca è
   spenta, e lo script del foglio di oggi continua a funzionare).
2. Edge Function `accesso-socio`, sempre con `verify_jwt = false`.
3. Foglio "Gestione APS (fogli)", Estensioni → Apps Script: incollare
   `supabase/foglio/sincronizza-soci.gs`, ricaricare il foglio, menu
   Cortoteca → **Rifai gli avvii automatici** (non "Collega al sito"), con
   l'account che l'ha collegato; accettare i permessi.
4. Web app delle iscrizioni: incollare `Codice.gs`, aggiornare **i due
   deployment** (`google/iscrizioni/README.md`), scrivere `CAMPAGNA_DAL`,
   eseguire `verifica`.
5. La stessa data in `data-campagna-dal`, poi il branch online. Meglio il
   giorno stesso: la home annuncia già 10 € per il 2027, e prima di quel
   giorno la domanda chiede ancora 5 € per il 2026.

## Cosa manca per quel giorno

- **La data** e la delibera del direttivo: da quel giorno le domande valgono
  per l'esercizio 2027, e chi paga è socio da subito.
- **Testi della Cortoteca** (regolamento, licenza, delibera): sono ancora
  bozze. Per gli articoli 7 e 8 dello statuto i regolamenti li predispone il
  direttivo e li approva l'**assemblea**, convocata con almeno 10 giorni di
  anticipo; la licenza rimanda al regolamento (articolo 7). Da chiarire prima
  di far firmare i soci.
- **Articolo 10 dei due testi**: dice che si entra col collegamento
  personale, oggi si entra con la password. Finché nessuno ha firmato (0
  licenze il 21 dicembre) conviene una versione 2 prima di aprire.
- **Rinnovo online**: non c'è. A mano funziona (riga nella scheda 2027 senza
  `#`, stessa email, `Pagato? = Sì`), ma chi è già socio e apre "Diventa
  socio" trova la domanda di ammissione, con mail di benvenuto e ratifica che
  a lui non servono.
- **Riaccendere la Cortoteca**: "Da fare alla ripresa" in
  `storico/2026-11-17-cortoteca-in-pausa.md`, e le prove con un socio vero.

## Debolezze minori, non corrette

- I file di una proposta si copiano nello spazio pubblico prima
  dell'approvazione: se fallisce e poi la proposta è rifiutata, restano lì.
- Bozze e caricamenti non controllano che l'utente sia un socio.
- Il limite di 30 proposte conta anche quelle ritirate o rifiutate; oltre, il
  messaggio è "Non hai i permessi per questa modifica".
- Dopo l'invio il socio può ancora cancellare i propri file.
- Il collegamento si consuma prima che la sessione esista: se lo scambio
  fallisce ne serve uno nuovo.
- L'area socio scrive "In Cortoteca dal…" anche per un'opera nascosta.
- Dopo l'invio c'è solo "Ritira": per un refuso si rifà tutto.
- In gestione le proposte rifiutate, ritirate o da rivedere non si riaprono.
- "In regola" guarda la quota, non la ratifica del direttivo ("DD?").
- Niente nel database impedisce a chi ha la chiave segreta di modificare
  `licenze`.
