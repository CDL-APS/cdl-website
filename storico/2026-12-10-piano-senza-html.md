# Piano — gli indirizzi senza `.html` (10 dicembre 2026)

**Unito in `main` il 10 dicembre 2026 (PR #22) e online**: rimandi,
collegamenti e sale controllati su cdlaps.com dopo l'unione.

Branch `senza-html`, partito da `main` dopo la PR #21 (pagina Short Talks).
Deciso il 7 dicembre 2026 (da fare in `CLAUDE.md`), avviato su richiesta
dell'utente il 10 dicembre: le pagine si chiamano `cdlaps.com/eventi`,
`cdlaps.com/short-talks`, ecc., senza estensione.

## Come stanno le cose oggi

- I file restano `eventi.html` ecc.: Netlify (opzione "Pretty URLs") serve
  già `/eventi` con `eventi.html`, e il server locale
  (`storico/strumenti/server.py`) fa lo stesso.
- Netlify **riscrive già nell'HTML pubblicato** i collegamenti scritti a
  mano (`href="short-talks.html"` diventa `href='/short-talks'`): per questo
  esiste `indirizzoSala()` in `sala-evento.js`. Non riscrive quelli che
  costruisce il JavaScript (schede, elenchi della home, vetrina, rullino,
  sala, Dashboard), che quindi mostrano ancora `.html` nella barra
  dell'indirizzo, né `og:url` e `sitemap.xml`.
- `/eventi.html` risponde 200, non rimanda a `/eventi`: oggi esistono due
  indirizzi per ogni pagina.

## Scelte

1. **I dati restano come sono.** Nel database `eventi.pagina`,
   `vetrina.pagina` e `rullino.pagina` contengono `blue-hour.html` ecc., e
   i vincoli delle tabelle accettano solo quella forma; `PAGINE_SITO` in
   `dati.js` usa le stesse chiavi. Niente migrazioni: l'estensione si toglie
   solo quando il sito scrive un indirizzo, con una funzione sola in
   `dati.js` (per esempio `indirizzoPagina('blue-hour.html')` → `blue-hour`,
   `index.html` → `/`). La gestione non cambia.
2. **HTML e JavaScript scrivono gli indirizzi senza estensione**: barra,
   piede, rimandi fra le pagine, `paginaEvento()`, `indirizzoOpera()`
   (`opera?film=…`, `la-grande-buca`), home, vetrina, rullino, sala
   (`leggiEvento` accetta `blue-hour`; `indirizzoSala` porta `/x` a `x`),
   Dashboard ("Apri"), gestione (collegamenti mandati ai soci, anteprima
   `evento?anteprima`), `percorsoPagina()` in `comune.js` (già toglie
   `.html`). Relativi come oggi (le pagine con `<base href="/">` restano
   giuste), la home `/`. `404.html` resta con percorsi assoluti.
3. **Rimandi 301** in `netlify.toml` da ogni `/<pagina>.html` a
   `/<pagina>` (con `force = true`, perché il file esiste) e da
   `/index.html` a `/`; la query string passa da sola
   (`/opera.html?film=x` → `/opera?film=x`). I rimandi che oggi puntano a
   un `.html` (Cortoteca in pausa, vecchi indirizzi di Short Talks e della
   serata del 27 novembre, `/cortoteca/info_film2`) puntano alla forma
   nuova. **Rischio**: che il rimando e la regola interna di Netlify si
   rincorrano (giro infinito), anche con la riscrittura `/eventi/*` →
   `/evento.html` (200). Va provato per primo, sul deploy di prova, con
   `curl -I`.
4. **Anteprime dei link e motori**: `og:url` di tutte le pagine,
   `sitemap.xml`, l'`og:url` scritto dall'edge function
   (`netlify/edge-functions/evento.js`, già `/eventi/<codice>`).
5. **Da controllare a parte**: `action` dei moduli Netlify Forms di
   Contatti (`contatti.html#grazie`) e i loro due moduli nascosti; gli
   header di sicurezza (CSP) di `gestione` e `area-socio`, che hanno già
   anche la forma senza estensione; i collegamenti nelle mail della web app
   delle iscrizioni (`google/iscrizioni/`: vanno comunque, grazie ai 301;
   aggiornarli è facoltativo e si fa incollando lo script).

## Fasi

1. `netlify.toml`: i 301 e i rimandi aggiornati; deploy di prova
   (`--alias senza-html`) e prova con `curl -I` di ogni pagina, con e senza
   `.html`, di `/eventi/<codice>`, `/opera.html?film=…`, dei vecchi
   indirizzi. Se c'è un giro, ripiegare sul solo rimando lato pagina
   (`history.replaceState`) e decidere con l'utente.
2. `dati.js` (funzione unica), poi tutti i file JS dell'elenco sopra.
3. Tutti i file HTML (barra, piede, collegamenti), `og:url`, `sitemap.xml`.
4. Prove: il server locale; uno script che apre ogni pagina e segnala
   collegamenti con `.html` e collegamenti rotti; sale di Eventi e Short
   Talks; gestione finta (Dashboard, Apri, vetrina); domanda di ammissione;
   modulo di Contatti a mano (Netlify scarta gli invii automatici); sul
   deploy di prova di nuovo `curl -I` e le anteprime (`curl … | grep og:`).
5. `CLAUDE.md` (gli indirizzi, i 301, la funzione nuova; togliere il
   punto dai "Da fare") e pull request.

## Stato (10 dicembre 2026, sera)

Fasi 1–4 fatte sul branch `senza-html`, deploy di prova
https://senza-html--cdl-aps.netlify.app:

- **301**: ogni indirizzo con `.html` arriva al nuovo con un solo rimando,
  nessun giro; `/eventi/<codice>`, `/opera?film=…`, i vecchi indirizzi degli
  Short Talks, la Cortoteca e l'area socio in pausa, i file interni (404),
  la CSP di `/gestione` e le anteprime dell'edge function provati con
  `curl`.
- **Codice**: `indirizzoPagina()` in `dati.js`; `paginaEvento()`,
  `indirizzoOpera()`, `indirizzoSicuro()` (accetta anche `x.html` nei testi
  di prima e lo scrive `x`), sala, home, modello evento, Dashboard (gli
  indirizzi si mostrano senza estensione, i confronti usano il file), area
  socio, collegamenti mandati ai soci; HTML (barra, piede, rimandi,
  `action` dei moduli di Contatti `/contatti#grazie`, `og:url`),
  `sitemap.xml`.
- **Prove**: uno script ha aperto ogni pagina (in locale e sul deploy) e
  controllato tutti i collegamenti, anche quelli scritti dal JavaScript:
  nessun `.html`, nessuno rotto. Sale di Eventi (Short Talks, Blue Hour,
  LSS) e di Short Talks, in locale e online. Dashboard con la gestione
  finta (indice e vetrina; la vetrina salva sempre `pagina.html` nel
  database, come vogliono i vincoli).

Modulo di Contatti provato a mano dall'utente sul deploy di prova: funziona
(conferma in pagina e mail). Pull request aperta lo stesso giorno.
