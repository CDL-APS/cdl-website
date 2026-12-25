# 22 dicembre 2026 – Handoff: che cosa resta fino al 25 dicembre e dopo

**Si riparte da qui.** Chiude la sessione del 21-22 dicembre. Dettagli e
motivazioni: `storico/2026-12-21-cortoteca-e-campagna.md` (campagna, rinnovo,
Cortoteca) e `storico/2026-12-21-privacy-e-quota-2027.md` (quota, privacy).

## Dove siamo

- Tutto il lavoro è sul branch `quota-2027`, **solo in locale**: mai mandato
  su GitHub, nessuna pull request. cdlaps.com è ancora quello di prima.
- Deploy di prova: `https://quota-2027--cdl-aps.netlify.app`, dal commit
  `db70b7b`. Ha tutto: quota 2027, PayPal, privacy, rinnovo (nascosto fino al
  25) e Cortoteca accesa, invio delle proposte compreso. **Usa il database
  vero**; la domanda di ammissione scrive nel libro soci vero.
- Già sul database vero: la migrazione `cortoteca_prima_della_ripresa` e la
  Edge Function `accesso-socio` (versione 3).
- I due script di Google sono ancora le **versioni vecchie**: nessuno dei due
  va incollato prima dei punti 1 e 2 qui sotto.

## Decisioni dell'utente (21-22 dicembre)

- Dal 25 dicembre 2026 domande e rinnovi valgono per il 2027, a 10 €. La
  delibera del direttivo sulla raccolta delle quote c'è già.
- Rinnovo approvato così: mail ai soci col link, modulo breve, istruzioni per
  pagare solo per mail, conferma dal tasto o con `Pagato? = Sì`. Per rinnovare
  non serve entrare nell'area socio.
- I soci recenti (29 su 63 hanno pagato da novembre) rinnovano come gli altri:
  non è un problema.
- Chi non rinnova riceve una **seconda mail a metà febbraio 2027**, a mano.
- L'accesso all'area socio si dà a chi lo chiede, non a tutti.
- L'invio delle proposte è aperto: lo provano prima i soci fidati.

## Da fare prima del 25, in quest'ordine

### 1. Limiti della web app delle iscrizioni (Claude) – chiesto, non iniziato

L'utente ricorda che con tante richieste insieme le domande non arrivavano
più, e chiede di alzare i limiti perché lo script non si fermi.

Che cosa si sa:

- il blocco documentato è del 27 novembre 2026: la colonna "Conferma
  assemblea?" rinominata in "DD?" faceva fallire ogni domanda, e i tentativi
  falliti consumavano i limiti. Corretto nel commit `4eaed7b` (contano solo
  le domande registrate). Da controllare che i **due deployment** servano
  almeno `2026-11-27a`, e se è questo l'episodio che intende l'utente;
- resta un tetto basso: `LIMITI.allOra` = **10 domande nuove all'ora** da
  chiunque. Dall'undicesima la pagina risponde "arrivano troppe richieste".
  Vale anche nella versione online. I rinnovi hanno il loro, 60 all'ora
  (`rinnoviAllOra`), e i soci sono 63;
- `perEmail` = 3 al giorno per indirizzo: protegge gli indirizzi altrui;
- le richieste si mettono in fila su un blocco (`tryLock`, 30 secondi): se la
  fila dura di più la domanda è rifiutata col messaggio generico.

Da fare:

- alzare `allOra` e `rinnoviAllOra` (proposta da verificare: 60 e 150),
  tenendo un tetto contro gli abusi, e lasciare `perEmail`;
- controllare sulla documentazione di Google le quote dell'account ciao@
  (mail al giorno, esecuzioni contemporanee, durata) e contare quante mail
  servono per ogni domanda e rinnovo: non alzare i limiti oltre quelle.
  `verifica`, dall'editor, dice le mail rimaste nel giorno;
- valutare un'attesa più lunga sul blocco e un avviso a ciao@ quando un
  limite scatta (oggi lo vede solo chi compila);
- provare molte richieste di fila nelle simulazioni, aggiornare `VERSIONE` e
  il README di `google/iscrizioni/`.

### 2. Testi da far rileggere all'utente (Claude prepara)

- **Informativa per i soci, versione 2**: la 1 non nomina Supabase (copia del
  libro soci, dati delle proposte). Nome nuovo del PDF, `data-versione` delle
  caselle, proprietà `INFORMATIVA` della web app, copia nel modulo cartaceo.
- **Licenza e autorizzazione della Cortoteca, versione 2: fatto il 22
  dicembre**, in vigore nel database (`20261222120000_licenze_v2.sql`,
  `supabase/licenze/*-v2.txt`), prima di qualunque firma. Accesso con la
  password (art. 10); i casi in cui CDL nasconde un'opera stanno nel testo,
  senza rimandare al regolamento non ancora adottato (art. 7); video non in
  elenco (art. 1), video su canali altrui (art. 6 e 8 g), festival che
  chiedono un'opera mai diffusa online (art. 8 e). Il testo non è stato visto
  da un legale.

### 3. Script di Google (utente, entro il 24)

Solo dopo i punti 1 e 2, così si incollano una volta sola.

1. Foglio "Gestione APS (fogli)" → Estensioni → Apps Script: incollare
   `supabase/foglio/sincronizza-soci.gs`, ricaricare il foglio, menu Cortoteca
   → **Rifai gli avvii automatici** (non "Collega al sito"), con l'account che
   l'ha collegato.
2. Web app delle iscrizioni: incollare `google/iscrizioni/Codice.gs`,
   proprietà `CAMPAGNA_DAL` = `2026-12-25` e `INFORMATIVA` aggiornata,
   aggiornare **i due deployment**, eseguire `verifica`.

### 4. Prove dal vivo

- **Invio di un corto** (utente, nei prossimi giorni): il collegamento si crea
  dalla gestione **del deploy di prova**, scheda Soci. Prima una persona sola,
  fino all'approvazione, poi le altre. Mai fatto finora con un socio vero.
- **Un rinnovo vero di prova** con la web app nuova, prima di scrivere ai
  soci: finora solo simulato. I rinnovi aprono con la data di `CAMPAGNA_DAL`.
- **Sincronizzazione notturna** dopo la migrazione: l'ultima vista è del 21
  dicembre alle 4:20, prima della migrazione. Guardare `sync_soci` in
  `privato.impostazioni` e la scheda Soci.

### 5. Mail ai soci per il rinnovo (Claude scrive, l'utente rilegge)

L'utente vuole **redigerla per bene**. Ci va:

- quota 2027 di 10 €, da quando, e il link
  `https://cdlaps.com/vantaggi-tesseramento#rinnovo`;
- "usa l'indirizzo a cui hai ricevuto questa mail": il socio si riconosce solo
  dall'email;
- le istruzioni per pagare arrivano dopo il modulo: niente IBAN né PayPal
  nella mail, perché chi paga senza modulo non lascia traccia nel foglio;
- il numero di tessera resta lo stesso;
- una riga sulla Cortoteca: chi vuole proporre un corto risponde alla mail;
- in Ccn, agli indirizzi del libro soci, **solo a sito online e dopo il
  rinnovo di prova**.

La stessa base serve per la mail di metà febbraio, solo a chi non ha rinnovato.

### 6. Messa online (il 25, con l'ok dell'utente)

Push del branch, pull request verso `main`, *Create a merge commit*. Un solo
merge (crediti Netlify). Se il branch è cambiato dopo il deploy di prova,
aggiornare la versione `v=2026-12-21` di CSS e JS toccati. Poi controllare
home, Sostieni (domanda e rinnovo), Cortoteca, area socio, gestione, una
pagina `/eventi/<codice>`.

## Da decidere (utente)

- **Andrea, Lupara Verde e Verso Mare**: di nuovo in galleria senza
  autorizzazione firmata. Lasciarli o nasconderli finché non firmano?
- **Testi della Cortoteca**: licenza e regolamento sono bozze; dalla versione
  2 la licenza non rimanda più al regolamento. Come adottarli prima di aprire a tutti (assemblea, o
  direttivo in via provvisoria)? Se cambiano, far rifirmare i soci della prova.

## Dopo il 25

- Metà febbraio 2027: seconda mail. Chi non rinnova risulta in regola fino al
  1° marzo 2027 (60 giorni di tolleranza).
- Gennaio: "CDL APS, 2026" nel piede di tutte le pagine diventa 2027.
- Grafica della Cortoteca: la prepara l'utente, lavoro a parte.
- Ordinamenti e ricerca globale della Cortoteca:
  `storico/2026-11-17-cortoteca-in-pausa.md`. Debolezze minori note: in fondo
  a `storico/2026-12-21-cortoteca-e-campagna.md`.
- Foto della serata di Short Talks #4 x LAIFF e le altre voci in `CLAUDE.md`,
  "Da fare più avanti".

## Rinnovo: i casi fuori dal percorso

- **Email non riconosciuta**: niente riga, il socio è avvisato di non pagare,
  a ciao@ arriva "Rinnovo da controllare". Se l'email vecchia non si usa più:
  riga a mano in `TESSERATI 2027` con l'email nuova e il vecchio numero in `#`.
- **Paga senza modulo, o in contanti**: riga a mano con la stessa email e
  senza numero, poi `Pagato? = Sì`: lo script rimette il numero.
- **Nome diverso, stessa email**: il rinnovo va avanti, con una nota nella riga.
