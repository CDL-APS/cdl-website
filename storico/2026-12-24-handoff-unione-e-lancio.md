# 24 dicembre 2026, sera – Handoff: tutto pronto, domani l'unione

**Si riparte da qui.** Sostituisce, per i passi del lancio, i documenti del 22 e
del 23 dicembre, che restano come storia e per i dettagli. Convenzioni,
funzionamento e decisioni: `CLAUDE.md`. Che cosa è cambiato: i messaggi dei
commit dal `9dbd44a` al `10a3231`.

## Dove siamo

- Branch `quota-2027`, su GitHub, albero pulito. **`main` e cdlaps.com sono
  ancora quelli di prima** (`ba1a370`): nessuna pull request aperta.
- Deploy di prova `https://quota-2027--cdl-aps.netlify.app`, aggiornato a
  `10a3231`. Usa **il database vero**.
- Database: tutte le migrazioni in `supabase/migrations/` sono applicate,
  comprese `20261224180000_colora_titolo.sql` e
  `20261224220000_richieste_e_trailer.sql`; testo `scheda-3` in vigore.
- Script di Google **incollati dall'utente**: foglio dei soci sincronizzato (63
  righe, nessuna scartata), web app `2026-12-24a` sul deployment del sito. Il
  secondo deployment (tasto della mail a ciao@) non è stato controllato.

## In corso quando questo documento è stato scritto

**Due revisioni sull'intero branch** (`git diff ba1a370...HEAD`), chieste
dall'utente: codice (regole del progetto e richieste) e sicurezza. L'esito non è
ancora arrivato: se manca qui sotto, vanno rilanciate prima di unire
(`/code-review:code-review` con `origin/main`, e `/security-review`).

## Domani, in quest'ordine

1. **Prima**: l'esito delle revisioni, e l'utente prova su un iPhone vero la
   Cortoteca (un film dalla domanda sul consenso in poi, cast e crediti) e il
   modulo in Sostieni.
2. **Unione**, solo col suo ok: pull request da `quota-2027` a `main`, *Create a
   merge commit*, una volta sola (ogni pubblicazione di `main` consuma crediti
   Netlify). Se il branch cambia dopo il deploy di prova: alzare le `?v=` dei
   file toccati.
3. **Subito dopo**, l'utente cambia due proprietà della web app: `INFORMATIVA` =
   `informativa-soci-v2` (se non coincide col sito le domande vengono
   rifiutate) e `CAMPAGNA_DAL` = `2026-12-25`. Per le proprietà non serve
   aggiornare i deployment. Poi rilancia `verifica`: deve dire "vale per il
   2027, quota 10 euro" e "Rinnovi dal sito: aperti".
4. **Controllo online**: home, Sostieni (domanda e rinnovo), Cortoteca, area
   socio, gestione, una pagina `/eventi/<codice>`, un vecchio indirizzo con
   `.html`.
5. **Un rinnovo vero di prova.** La pagina del tasto nella mail scrive la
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
  gestione. Il ritiro della richiesta invece l'utente l'ha usato, per "120 mm".
- Un pagamento PayPal e un rinnovo veri con la web app nuova.

## Come provare (quello che è costato tempo)

- Gestione: `storico/strumenti/gestione-finta.js`. Iscrizioni:
  `node storico/strumenti/iscrizioni-finte.js`.
- Le funzioni del database si provano su quello vero dentro un blocco `do` che
  finisce con `raise exception`: si annulla tutto da solo. L'identità si finge
  con `set_config('request.jwt.claims', …, true)`.
- Più finestre di Chrome insieme si passano il `localStorage` (consenso ai video
  compreso): una prova, un contesto separato. Le animazioni si fermano nelle
  schede in secondo piano: una finestra per prova.
- Provare sempre anche il **doppio clic**: il 24 ha fatto uscire un difetto vero
  in galleria e in Eventi.
- Le prove che contano i corti vanno aggiornate quando se ne pubblica uno (oggi
  sono 11).

## Skill consigliate

- `engineering:deploy-checklist` prima di unire in `main`.
- `code-review:code-review` e `security-review` se l'esito delle revisioni non è
  riportato qui, o se il branch cambia molto.
- `claude-for-nonprofits:org-voice-guide` per la mail ai soci.
- `anthropic-skills:pdf` se si rifanno i documenti in `assets/doc/`.
- `handoff:handoff` la può lanciare solo l'utente.

## Come lavorare con l'utente

Come nel documento del 23 dicembre: in italiano, breve, prima ciò che non va e
ciò che deve fare; per le novità grafiche prima un'anteprima; deploy di prova
sempre aggiornato, mai `--prod`; commit e push quando li chiede.
