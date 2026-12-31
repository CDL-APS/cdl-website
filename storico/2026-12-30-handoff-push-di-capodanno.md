# 30 dicembre 2026 – Handoff: tutto pronto in locale, un solo push il 1° gennaio

**Si riparte da qui.** Convenzioni, funzionamento e decisioni: `CLAUDE.md`.
Il lancio della Cortoteca e della campagna 2027 è chiuso
(`storico/2026-12-24-handoff-unione-e-lancio.md`, ora solo storia).

## Aggiornamento del 31 dicembre 2026

Il push è stato anticipato a oggi: Supabase ha accorciato la tolleranza al **2
gennaio 2027** (15,09 GB di traffico su 5,5). Dopo, le richieste possono avere
errore 402 fino al rinnovo del ciclo (verso il 9 gennaio, da controllare in
Billing) o al passaggio a Pro: ferme area socio, gestione, foglio dei soci e
copia notturna. Il sito pubblico regge con `data/` e con `assets/img/riserva/`
(aggiunta oggi, provata simulando il 402). "Crea" va premuto entro il 2 gennaio.

## Dove siamo

- `main` in locale, ultimo commit `6f5463e`, uguale a GitHub e a cdlaps.com.
  **Tutto il lavoro di questa sessione è senza commit** (`git status`, `git diff`).
- Nessun deploy di prova: per questi aggiornamenti l'utente vuole lavorare
  direttamente su `main` e guardare in locale.
- Mail ai soci partita, rinnovi in arrivo, tutto funziona: per l'utente è chiuso.

Che cosa c'è da pubblicare:

| Cosa | Dove |
|---|---|
| Serata del 27 novembre: 16 foto, 3 video, la proiezione in apertura, i loghi in chiusura, la freccia gialla | `evento-riservato-1.html`, `evento.css` (`.iz-…`), `preparaNastri` in `comune.js`, `sala-evento.js`, `assets/img/eventi/evento-interzona/`, `assets/video/eventi/` |
| Short Talks #4 x LAIFF: 12 foto, più una nei caroselli | `assets/img/eventi/short-talks-4-x-laiff/`, `short-talks.html`, `eventi.html` |
| Path e Il Crepuscolo Della Serratura | `sitemap.xml` |
| Copie di riserva riallineate al database | `data/opere.json`, `data/eventi.json`, `data/vetrina.json` |
| Versioni nuove di CSS e JS, note | tutte le pagine, `CLAUDE.md` |

## Il 1° gennaio, in quest'ordine

L'utente ha detto ok al piano (30 dicembre). Si parte **quando scrive lui**, non da
soli e non prima; se scrive "push" prima, si pubblica quello che c'è.

1. **Piede**: già portato a "CDL APS, 2027" in locale il 30 dicembre.
2. Rileggere le copie di riserva contro il database, se nel frattempo è cambiato
   qualcosa in gestione.
3. Giro di "Verifica prima di pubblicare" (`CLAUDE.md`), poi commit e **un solo
   push** su `main`: ogni pubblicazione consuma crediti Netlify.
4. **Appena è online**, collegare le foto a Short Talks #4 nel database. Prima no:
   le foto stanno in `assets/` e non si vedrebbero. La colonna `blocchi`
   dell'evento `short-talks-4-x-laiff` diventa uguale a quella in
   `data/eventi.json`: le stesse voci, più `foto`, meno `instagram` del blocco (il
   post d'annuncio; accanto alle foto vale quello del recap, già nella colonna
   `instagram` dell'evento). Il 30 dicembre il resto del blocco coincideva: se
   non coincide più, si aggiungono solo le foto e si tiene il resto dal database.
5. **Versioni leggere delle immagini** (aggiunto dopo, stessa sera): appena è
   online l'utente apre la gestione **da Chrome** e in Da sistemare preme "Crea"
   (31 immagini). Finché non lo fa il sito mostra gli originali e il traffico
   non scende. Perché: Supabase ha avvisato il 25 dicembre che il traffico
   gratuito (5 GB al mese) è superato; tolleranza fino al 25 gennaio 2027, e il
   conteggio riparte quasi certamente il 9 di ogni mese. Regole in `CLAUDE.md`,
   "versioni leggere". Provato in locale con Supabase finto, mai con quello vero:
   dopo il clic controllare che la Cortoteca chieda i file sotto `leggere/`.
6. Controllo online: `/evento-riservato-1`, anche aperta da Eventi;
   `/eventi/short-talks-4-x-laiff`; `/short-talks`; il piede.

## La pagina della serata: decisioni dell'utente

- Prima schermata com'era. Il tasto "Guarda la serata" **scartato**: c'è la
  freccia dei cartelli, a 12 px dall'indirizzo; sul telefono in basso a destra,
  perché a sinistra non c'è margine (detto all'utente, nessuna obiezione).
- Quattro foto tolte da lui: figura nel rumore video, scia di luce, manichino
  alla vetrata, corridoio. Non rimetterle.
- Video: quelli del post, in mp4 e non in GIF. Quello al buio è schiarito.
- "Il resto è ok e a posto così": senza didascalie, senza crediti delle foto,
  senza collegamento alla scheda di Interzona. Proposti, non raccolti: non
  riproporli.
- Se un ospite che si riconosce chiede di non esserci, la foto si cambia.

## Resta aperto

- **Copia di sicurezza notturna**: attiva dal 30 dicembre, prima copia riuscita
  (16 tabelle, 325 righe, 90 file). Da vedere, la prima volta che capita, che
  l'avvio delle 3 di notte sia partito da solo (`supabase/copia/README.md`).
- File di prova e versioni vecchie nello spazio `immagini` (22, circa 17 MB): non
  fanno traffico; si tolgono solo se l'utente lo chiede.
- Serata del 27 novembre: eventuale nome, e che cosa mettere in "In evidenza".
- **Versione in inglese**: chiesta, "ci lavoriamo un'altra volta". Le due domande
  da cui partire: tutto il sito o solo la Cortoteca, e chi traduce i testi dei
  corti. È anche nel foglio dei feedback, approvata e a priorità alta.
- **Foglio dei feedback sulla Cortoteca** (Drive Produzione, seconda scheda): si
  legge prima di toccare la Cortoteca; si lavora solo sulle voci approvate.
- Destiny in bozza e il resto: note private di Claude e `CLAUDE.md`, "Da fare
  più avanti".

Chiusi dall'utente, non riaprirli: lettering nella testata della Cortoteca,
posto libero accanto al corto in evidenza, occhietti in Cast e Crediti, filtro
per genere con gli occhi.

## Quello che è costato tempo

- Il Drive è anche in copia locale (`~/Library/CloudStorage/…`): le foto si
  copiano da lì. Mai un `find` su tutto il Drive condiviso: prima `ls`, poi la
  cartella precisa.
- `chrome --screenshot` scatta prima che la pagina si riempia: serve Chrome
  pilotato (CDP) con un'attesa sull'elemento. Più schede insieme rallentano
  quelle dietro: la sala si prova da sola.
- Sulla porta 5500 può girare il server di un'altra sessione: non chiuderlo, per
  le prove `python3 storico/strumenti/server.py 5533`.
- Le ore degli scatti della serata sono sfasate fra una macchina e l'altra: non
  scriverle in pagina.
- Il database accetta modifiche ai corti dei soci solo dalla gestione, con
  password e codice: le fa l'utente ("Applica senza chiedere").

## Mai provato

- Un iPhone vero (l'utente non lo ritiene importante: non riproporlo).

## Skill consigliate

- `engineering:deploy-checklist` prima del push.
- `code-review:code-review` sulle modifiche a `comune.js` e `sala-evento.js`, che
  servono a tutto il sito.
- `anthropic-skills:google-workspace` prima di leggere il foglio dei feedback.
- `engineering:system-design` quando si progetta la versione in inglese.
- `taste-skill:design-taste-frontend` solo se la chiede l'utente, e solo per i
  criteri: la sua procedura sceglie font e colori nuovi, contro le regole del sito.

## Come lavorare con l'utente

In italiano, breve, prima ciò che non va e ciò che deve fare. "Ok" approva il
lavoro, non la pubblicazione: commit e push quando li chiede.
