# 21 dicembre 2026 – Campagna 2027 da dicembre, Cortoteca prima della ripresa

Branch `quota-2027`, insieme alla quota e alla privacy
(`storico/2026-12-21-privacy-e-quota-2027.md`).

> **Che cosa resta da fare, aggiornato al 22 dicembre:**
> `storico/2026-12-22-handoff-verso-il-25-dicembre.md`. Si parte da quello.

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

Il sito online è quello di prima. Il branch è solo sul deploy di prova e i due script
di Google sono ancora le versioni vecchie. La sincronizzazione notturna col
database nuovo va guardata il 22 dicembre (`sync_soci` in
`privato.impostazioni`).

## Piano fino al 25 dicembre

Dal 25 dicembre 2026 (deciso il 21): domande e rinnovi valgono per il 2027 a
10 €, chi è già socio può rinnovare dal sito, la Cortoteca è accesa. **Chi
rinnova tiene il numero di tessera dell'anno prima.** La grafica della
Cortoteca è un lavoro a parte: qui solo il funzionamento.

### 1. Rinnovo online: fatto (commit sul branch, non ancora online)

Sezione `#rinnovo` in Sostieni e `riceviRinnovo` in `Codice.gs`
(versione `2026-12-21b`, da incollare). Come funziona: `CLAUDE.md` e
`google/iscrizioni/README.md`. Due scelte prese scrivendolo:

- le istruzioni per pagare arrivano solo per mail, non sulla pagina;
- `DD?` si copia dall'anno prima, perché chi rinnova non va ratificato di
  nuovo.

Provato con servizi finti (37 prove, più le 29 di prima) e in Chrome, anche a
375 px. **Mai provato con la web app vera**: serve dopo che il codice è stato
incollato, meglio sulla copia di prova del foglio.

### 2. Cortoteca accesa: fatto sul branch

Accesa per intero, **compreso l'invio delle proposte** (deciso dall'utente la
sera del 21: lo provano prima i soci fidati), quindi senza un interruttore a
parte. In più rispetto a prima della pausa: il collegamento all'area socio
nella Cortoteca (prima non c'era in nessuna pagina), la barra più stretta sui
tablet, i tag di anteprima della galleria.

Restano, da far rileggere all'utente:

- Versione 2 di licenza e autorizzazione (articolo 10: si entra con la
  password), da far rileggere prima di metterla in vigore.

- Informativa per i soci, versione 2: la 1 non nomina **Supabase**, dove dal
  novembre 2026 sta una copia del libro soci e dove finiscono i dati delle
  proposte. Cambia anche la proprietà `INFORMATIVA` della web app: va decisa
  prima che l'utente incolli gli script.

### 3. Prove sul deploy di prova (Claude, poi l'utente con i soci)

Decisione del 21 dicembre: nei giorni prima del 25 alcuni soci fidati provano
la piattaforma sul deploy di prova e caricano lì i loro corti veri.

- Il deploy usa **lo stesso database del sito vero**: password, bozze,
  fotogrammi e licenze restano. Il collegamento personale va creato dalla
  gestione del deploy (contiene il suo indirizzo); dopo il 25 si entra da
  cdlaps.com con la stessa password.
- Una licenza firmata lì è firmata davvero, sul testo in vigore quel giorno:
  se poi cambia la versione, quella firmata vale finché il socio non accetta
  la nuova (articolo 12). Ai soci della prova si può chiedere di rifirmare.
- La domanda di ammissione del deploy scrive nel libro soci vero.
- I soci devono essere nel libro soci con un'email che non sia di un redattore.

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
si incolla una volta sola, dopo i limiti e l'informativa (handoff del 22
dicembre). Prima del 25 si comporta
come adesso (2026, 5 €).

## Da decidere

- **Invio delle proposte.** Per gli articoli 7 e 8 dello statuto il
  regolamento lo approva l'assemblea, convocata con almeno 10 giorni di
  anticipo: convocata il 22 dicembre, non prima del 1° gennaio. La licenza
  rimanda al regolamento (articolo 7). Il 21 l'utente ha scelto di aprire
  l'invio per la prova con i soci fidati; resta da decidere come adottare i
  testi (assemblea, o in via provvisoria il direttivo) prima di aprirlo a
  tutti il 25.
- **Tre corti di soci già pubblicati senza autorizzazione** (senza video, la
  sola scheda): alla riaccensione tornano nella galleria. Farli autorizzare
  appena si può firmare, o nasconderli fino ad allora.

La delibera del direttivo sulla raccolta delle quote dal 25 dicembre è già
stata fatta (detto dall'utente il 21).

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
