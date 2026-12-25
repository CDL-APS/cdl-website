# 24 dicembre 2026, sera – Handoff: tutto pronto, domani l'unione

> **Fatto.** Unione il 25 dicembre 2026 (PR #23, `ae5769b`): Cortoteca, rinnovo e
> campagna 2027 sono online, il blocco `20261225120000_ok_del_socio_blocco.sql`
> è applicato. Resta come storia; che cosa manca sta nel "Da fare" di
> `CLAUDE.md`.

**Si riparte da qui.** Sostituisce, per i passi del lancio, i documenti del 22 e
del 23 dicembre, che restano come storia e per i dettagli. Convenzioni,
funzionamento e decisioni: `CLAUDE.md`. Che cosa è cambiato: i messaggi dei
commit dal `9dbd44a` in poi.

## Dove siamo

- Branch `quota-2027`, su GitHub, albero pulito. **`main` e cdlaps.com sono
  ancora quelli di prima** (`ba1a370`): nessuna pull request aperta.
- Deploy di prova `https://quota-2027--cdl-aps.netlify.app`, aggiornato
  all'ultimo commit. Usa **il database vero**.
- Database: tutte le migrazioni in `supabase/migrations/` sono applicate,
  tranne `20261225120000_ok_del_socio_blocco.sql`; testi `4` e `scheda-5` in
  vigore.
- Script di Google **incollati dall'utente**: foglio dei soci sincronizzato (63
  righe, nessuna scartata), web app `2026-12-24a` sul deployment del sito. Il
  secondo deployment (tasto della mail a ciao@) non è stato controllato.

## Revisioni del 24 dicembre sera

Codice (regole del progetto e richieste) e sicurezza, sull'intero branch
(`git diff ba1a370...HEAD`). **Sicurezza: nessuna vulnerabilità.** Corretti e
riprovati i difetti trovati: un doppio clic sul play dava il consenso ai video
senza averlo letto; un doppio clic sulla crocetta usciva dalla Cortoteca (e da
Eventi); fra 640 e 1023 px la crocetta copriva un angolo del lettore; "Come
rinnovare" nell'area socio portava in cima a Sostieni; il consenso tolto in
un'altra scheda valeva ancora; i due tasti della domanda non avevano lo stesso
peso; l'informativa del sito non diceva dei dati della domanda nella scheda.

**L'ok del socio** (sera del 24, regole dell'utente): le modifiche del direttivo
ai corti dei soci si propongono, o si applicano senza chiedere; regole e nomi in
`CLAUDE.md`. Database aggiornato (`20261224233000_licenze_refusi.sql`,
`20261224234000_ok_del_socio.sql`), pagine provate con un accesso finto e il
database con una transazione annullata. **Manca il blocco**, da applicare dopo
l'unione (passo 4).

Lasciati così, sapendolo:

- Gli strumenti della Cortoteca su telefoni e tablet sono larghi 38 px (34 sotto
  i 360) invece di 44: è il prezzo della riga sola.
- Cambio di email di un socio: prima di accettarlo va sentita la persona, perché
  il nome non basta. L'avviso è nella finestra della gestione; nella mail a ciao@
  va aggiunto al prossimo aggiornamento di `Codice.gs` (`mandaMailNonTrovato`).
- Ripetizioni nel codice, senza fretta: `streamingDisponibile`/`trailerDisponibile`
  in tre posti, i casi speciali per campo fra `gestione.js`, `area-socio.js` e
  `riservato.js`, `semplice()` in due file.

## Giro di controllo su tutto il sito (24 dicembre, notte)

Lette tutte le pagine pubbliche (testi, parti a comparsa, anteprime dei link), i
PDF, l'area socio, la gestione e le mail della web app; provati i collegamenti,
le date della campagna (dalla mezzanotte del 25 la quota diventa 10 € e compare
il rinnovo) e le copie di riserva. Nessuna pagina rotta.

Corretto nei file: Short Talks #4 mancava da `sitemap.xml`; copie di riserva di
Short Talks #4 e della vetrina riportate al database; `opera.html` diceva "Un
cortometraggio di CDL APS" anche per i corti dei soci; l'invito della slide di un
corto con una pagina sua è "Scopri di più", come in Produzioni; un refuso in Long
Story Short; "sold out"; il bonifico per primo anche nella frase della domanda.

Corretto nel database, con l'ok dell'utente: Short Talks #4 (settima edizione,
nome del festival, luogo); i collegamenti alle schede di La Grande Buca, Migliori
Amici e 120 mm nei programmi; "Emilia-Romagna Filmmakers", "Ippolita di Majo";
"Matteo G. Bernardi" nei crediti delle produzioni CDL; le durate per eccesso
(Quarto Livello 15', Viva Revolution 6', e nei programmi Andrea 10' e La Grande
Buca 13').

**Restano tre dati sui corti dei soci**, che passano dalla gestione ("Proponi al
socio" o "Applica senza chiedere") e sono una buona prima prova del meccanismo:
Due Stupidi dura 10:24, quindi 11' (la scheda dice 10'); Migliori Amici 14' come
nel programma (la scheda dice 13'); in 120 mm il suono è "Matteo G. Bernardi" (la
scheda dice "Matteo Bernardi"). Da proporre al socio anche testi e generi in
italiano per 120 mm e Migliori Amici, e una tagline vera per 120 mm.

Il post Instagram di Short Talks #4 è salvato ma non si vede: compare solo
accanto alle foto della serata, ancora da caricare.

## Condividi: la storia per Instagram (25 dicembre, notte)

Dal pacchetto dell'utente (`Cortoteca_tastoStoriaIG`): `assets/js/condividi.js`,
il tasto in ogni corto. Rispetto al pacchetto: durata con l'apostrofo; spazi fra
genere, anno e durata posati uno per uno (Safari li stringeva); il titolo con
una sfumatura non è più tagliato ai lati; nel riquadro, da telefono, un testo
diverso (di solito è il browser dentro Instagram). Provato con gli 11 corti, in
Chrome e nel motore di Safari, nella pagina e nella sala. **Mai provato su un
telefono vero**: Condividi → Instagram → Storia, da iPhone e da Android.

Poi, la mattina del 25: invito diverso secondo lo streaming, spazi che si
adattano al titolo, e **licenze nuove** (`4` e `scheda-5`, migrazione
`20261225030000_storie_ed_evidenza.sql`, **già applicata**): l'immagine per le
storie sta nell'articolo 1, quindi si accetta per forza. Aggiornati anche area
socio, note legali e le due informative (PDF rifatti con lo stesso nome: non
erano ancora online). I sei corti dei soci già pubblicati hanno firmato la
versione 2 con l'uso promozionale autorizzato.

## Un corto in evidenza in Cortoteca (25 dicembre)

La puntina nell'elenco delle opere in gestione; regole in `CLAUDE.md`. Adesso è
Quarto Livello, ora in streaming (16', aggiornato anche nel programma di Short
Talks #2). Sul telefono è in 16:9, distinto da alone e tagline.

## Filtri a parole (25 dicembre)

Sul telefono e sui tablet le icone non si capivano (niente passaggio del
puntatore): una riga con "Filtri", che apre un pannello scritto a parole, e
dappertutto una frase che dice che cosa si sta guardando. Tolto "Solo anteprima".

## Domani, in quest'ordine

1. **Prima**: l'utente prova su un iPhone vero la Cortoteca (un film dalla
   domanda sul consenso in poi, cast e crediti) e il modulo in Sostieni. Poi
   mette `CAMPAGNA_DAL` = `2026-12-25` nelle proprietà della web app: se fosse
   vuota a sito già unito, i rinnovi risulterebbero del 2026.
2. **Unione**, solo col suo ok: pull request da `quota-2027` a `main`, *Create a
   merge commit*, una volta sola (ogni pubblicazione di `main` consuma crediti
   Netlify). Se il branch cambia dopo il deploy di prova: alzare le `?v=` dei
   file toccati.
3. **Appena il sito nuovo è online**, l'utente cambia `INFORMATIVA` in
   `informativa-soci-v2` (finché non coincide col sito le domande vengono
   rifiutate). Per le proprietà non serve aggiornare i deployment. Poi rilancia
   `verifica`: deve dire "vale per il 2027, quota 10 euro" e "Rinnovi dal sito:
   aperti".
4. **Claude applica il blocco** `20261225120000_ok_del_socio_blocco.sql` al
   database: prima dell'unione fermerebbe la gestione di cdlaps.com, che riscrive
   il cast a ogni salvataggio. L'utente deve confermare la richiesta che compare
   sullo schermo (scade dopo dieci minuti). Le pagine aperte da prima vanno
   ricaricate.
5. **Controllo online**: home, Sostieni (domanda e rinnovo), Cortoteca, area
   socio, gestione, una pagina `/eventi/<codice>`, un vecchio indirizzo con
   `.html`.
6. **Un rinnovo vero di prova.** La pagina del tasto nella mail scrive la
   versione in fondo: dice anche se il secondo deployment è aggiornato. Se non
   lo è: `google/iscrizioni/README.md`, "Aggiornare il codice".

**La mail ai soci non parte domani**: l'utente la vuole nell'anno nuovo (proposto
giovedì 7 gennaio 2027), dopo un rinnovo riuscito. Che cosa ci va: punto 5 di
`storico/2026-12-22-handoff-verso-il-25-dicembre.md`. È ancora da scrivere, con
lui. La seconda, a metà febbraio, solo a chi non ha rinnovato: chi è in regola
per il 2026 lo resta fino al 1° marzo.

## Decisioni del 24 dicembre che non si leggono nel codice

- **Pagamenti**: niente "Amici e familiari" né "Beni e servizi", nessuna
  spiegazione sotto i metodi. La tariffa per enti benefici la chiede lui.
- **Video**: il nostro fotogramma resta sempre la copertina, perché il passaggio
  dalla galleria lo ingrandisce; su Safari il secondo clic è accettato. Il
  pop-up all'ingresso della Cortoteca è stato valutato e scartato.
- **Occhietti attorno ai fotogrammi**: provati e scartati, stanno nella colonna
  di sinistra.
- **Testi legali**: approvati per ora, revisione a priorità bassa. L'elenco
  della verifica legale è dell'utente, fuori dal repository, che è pubblico:
  non scriverne qui.
- **Produzioni CDL**: le autorizzazioni si guardano più avanti, su sua
  richiesta; il sunto è nelle note private di Claude.

## In attesa dell'utente

- Parere dei soci su occhietti, crediti, strumenti e frase giustificata.
- Filtro per genere con gli occhietti: proposto, aspetta un sì.
- Interzona, Quarto Livello e Migliori Amici non hanno il video: arriverà, sola
  scheda, o trailer (ora si può)?
- Tagline di Relatività, Interzona e Andrea: ora su una riga sola; se le vuole
  divise basta un Invio in gestione.
- Titolo grafico di Due Stupidi più leggero (4,6 MB).
- Come l'associazione adotta licenza e regolamento della Cortoteca.
- Lettering o Montserrat nella testata della Cortoteca: è "in prova".

Il resto, senza fretta, è in `CLAUDE.md`, "Da fare più avanti" ("2027" nel piede
a gennaio, revisione dei testi, tariffa PayPal, foto degli Short Talks).

## Mai provato

- Un iPhone vero. Le pagine e il lettore sono stati visti nel motore di Safari
  del Mac, con clic veri; i movimenti lì no.
- Vimeo vero dopo il consenso (YouTube sì, in Chrome e nel motore di Safari).
- Con un accesso vero: rinvio senza modifiche del socio, trailer nel modulo e in
  gestione, una modifica proposta a un socio e la sua risposta. Il ritiro della richiesta invece l'utente l'ha usato, per "120 mm".
- Un pagamento PayPal e un rinnovo veri con la web app nuova.

## Come provare (quello che è costato tempo)

- Gestione: `storico/strumenti/gestione-finta.js`. Iscrizioni:
  `node storico/strumenti/iscrizioni-finte.js`.
- Le funzioni del database si provano su quello vero dentro un blocco `do` che
  finisce con `raise exception`: si annulla tutto da solo. L'identità si finge
  con `set_config('request.jwt.claims', …, true)`.
- Una migrazione si può provare senza toccare il database vero: PGlite
  (`npm i @electric-sql/pglite` in una cartella temporanea) è un Postgres in
  Node. Si creano ruoli e schemi `auth` e `storage` finti e si applicano in ordine
  tutte le migrazioni, che partono da zero.
- Più finestre di Chrome insieme si passano il `localStorage` (consenso ai video
  compreso): una prova, un contesto separato. Le animazioni si fermano nelle
  schede in secondo piano: una finestra per prova.
- Provare sempre anche il **doppio clic**: il 24 ha fatto uscire un difetto vero
  in galleria e in Eventi.
- Le prove che contano i corti vanno aggiornate quando se ne pubblica uno (oggi
  sono 11).

## Skill consigliate

- `engineering:deploy-checklist` prima di unire in `main`.
- `code-review:code-review` e `security-review` di nuovo solo se il branch cambia
  molto.
- `claude-for-nonprofits:org-voice-guide` per la mail ai soci.
- `anthropic-skills:pdf` se si rifanno i documenti in `assets/doc/`.
- `handoff:handoff` la può lanciare solo l'utente.

## Come lavorare con l'utente

Come nel documento del 23 dicembre: in italiano, breve, prima ciò che non va e
ciò che deve fare; per le novità grafiche prima un'anteprima; deploy di prova
sempre aggiornato, mai `--prod`; commit e push quando li chiede.
