# 21 dicembre 2026 – Campagna 2027 da dicembre, Cortoteca prima della ripresa

Branch `quota-2027`, insieme alla quota e alla privacy
(`storico/2026-12-21-privacy-e-quota-2027.md`).

## Decisioni dell'utente

- Le domande di ammissione valgono per il 2027 **dal 25 dicembre
  2026**. Dallo stesso giorno si raccolgono le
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

## Già applicato (sera del 21 dicembre 2026)

- Migrazione sul database vero (`cortoteca_prima_della_ripresa`): le 16
  funzioni coincidono col file, il pubblico non vede niente in più.
- Edge Function `accesso-socio`, versione 3, sempre con `verify_jwt = false`.
- `data-campagna-dal="2026-12-25"` nella pagina Sostieni (sul branch).

Il sito online è quello di prima. Il branch non è pubblicato e i due script
di Google sono ancora le versioni vecchie. La sincronizzazione notturna col
database nuovo va guardata il 22 dicembre (`sync_soci` in
`privato.impostazioni`).

## Piano fino al 25 dicembre

Dal 25 dicembre 2026 (deciso il 21): domande e rinnovi valgono per il 2027 a
10 €, chi è già socio può rinnovare dal sito, la Cortoteca è accesa. **Chi
rinnova tiene il numero di tessera dell'anno prima.** La grafica della
Cortoteca è un lavoro a parte: qui solo il funzionamento.

### 1. Rinnovo online (Claude)

- In Sostieni, accanto alla domanda di ammissione, "Sei già socio? Rinnova":
  nome e cognome, email, modo di pagamento, informativa. Niente statuto,
  dati anagrafici o ratifica: per l'articolo 3 lo status è permanente.
- Stessa web app e stesso giro del tesoriere: riga in `TESSERATI 2027` senza
  `#` e con `Pagato? = No`, mail a ciao@ col tasto di conferma; alla conferma
  lo script rimette il numero dell'anno prima e manda al socio una mail di
  rinnovo, non quella di benvenuto.
- Il socio si riconosce dall'email (i 63 soci del 2026 ce l'hanno tutti, e
  tutte diverse). Email non trovata: la pagina risponde allo stesso modo, per
  non dire a chiunque chi è socio, e la mail a ciao@ lo segnala con il numero
  probabile, cercato per nome.
- Un socio che compila per sbaglio la domanda di ammissione viene trattato
  come un rinnovo. Chi ha già rinnovato non crea una seconda riga.
- Prima del 25 il rinnovo non si vede e la web app lo rifiuta.
- Da controllare: che `informativa-soci-v1` copra anche il rinnovo.

### 2. Cortoteca accesa (Claude)

- "Da fare alla ripresa" in `storico/2026-11-17-cortoteca-in-pausa.md`, punti
  1-3 e 5, sullo stesso branch.
- Interruttore per l'**invio delle proposte**, separato da quello della
  Cortoteca e controllato anche dal database: il socio entra e prepara la
  bozza, l'invio con la firma si apre quando i testi sono approvati.
- Versione 2 di licenza e autorizzazione (articolo 10: si entra con la
  password), da far rileggere prima di metterla in vigore.

### 3. Prove sul deploy di prova (Claude, poi l'utente)

Rinnovo e domanda prima e dopo la data; giro completo di un socio di prova
(serve un indirizzo che non sia di un redattore); pagine a 375 px.

### 4. Messa online

1. Utente, entro il 24: i due script di Google (istruzioni sotto).
2. Il 25: unione del branch in `main`, poi controllo di home, Sostieni,
   Cortoteca, area socio e gestione.
3. Mail ai 63 soci col collegamento al rinnovo: la manda l'associazione.

Script: nel foglio "Gestione APS (fogli)", Estensioni → Apps Script,
incollare `supabase/foglio/sincronizza-soci.gs`, ricaricare il foglio, menu
Cortoteca → **Rifai gli avvii automatici** (non "Collega al sito"), con
l'account che l'ha collegato. Per la web app delle iscrizioni: incollare
`google/iscrizioni/Codice.gs`, `CAMPAGNA_DAL` = `2026-12-25`, aggiornare **i
due deployment**, eseguire `verifica`. `Codice.gs` cambia ancora col rinnovo:
si incolla una volta sola, alla fine del punto 1. Prima del 25 si comporta
come adesso (2026, 5 €).

## Da decidere

- **Invio delle proposte.** Per gli articoli 7 e 8 dello statuto il
  regolamento lo approva l'assemblea, convocata con almeno 10 giorni di
  anticipo: convocata il 22 dicembre, non prima del 1° gennaio. La licenza
  rimanda al regolamento (articolo 7). Proposta: il 25 si apre tutto tranne
  l'invio. In alternativa il direttivo adotta i testi in via provvisoria, se
  chi li verifica dice che basta.
- **Tre corti di soci già pubblicati senza autorizzazione** (senza video, la
  sola scheda): alla riaccensione tornano nella galleria. Farli autorizzare
  appena si può firmare, o nasconderli fino ad allora.
- **Delibera del direttivo** su data ed effetto: chi paga dal 25 dicembre è
  socio da subito e la quota copre tutto il 2027.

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
