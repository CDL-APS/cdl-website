# 21 dicembre 2026 – Campagna associativa 2027, donazioni, controllo privacy

Branch `quota-2027`, da mandare online "tra qualche giorno" (scelta
dell'utente). Dentro c'è anche la correzione della copia di riserva
`data/eventi.json` (Short Talks al Nòt 2025: il luogo è il Teatro Il
Lavatoio, confermato dall'utente).

## Campagna associativa 2027

- Home, Contatti, Sostieni: "Campagna associativa 2027: la quota annuale è
  di 10 €" al posto della quota ridotta; nastro della home (`data-quota`)
  uguale.
- Domanda di ammissione: il testo nell'HTML è quello del 2027
  (`data-quota-testo="2027"`); se la pagina va online prima del 1° gennaio,
  `vantaggi-tesseramento.js` lo riscrive con la quota del 2026 (5 €) fino
  al 31 dicembre. La web app sceglie la quota dall'anno della domanda
  (`QUOTE`): niente da fare lì.
- Modulo cartaceo 2027 (`documenti/domanda-ammissione-socio-2027.html` →
  `assets/doc/…-2027.pdf`), collegato dalla domanda. Il 2026 resta nel sito,
  non più collegato.
- Nel piede resta "CDL APS, 2026": va portato a 2027 a gennaio.

## Donazioni

"Dona con PayPal" (link a `https://paypal.me/cdlaps`, senza importo, icona
del link esterno) nei tre inviti Sostieni: in home e Contatti fra "Diventa
socio" e "Contattaci", nella pagina Sostieni in cima con "Diventa socio"
(prima l'invito lì non aveva tasti). Sul telefono i tasti vanno uno per
riga, larghi uguale. Non si promette nessuna detrazione fiscale: le
erogazioni a un'APS sono deducibili o detraibili (art. 83 D.Lgs. 117/2017)
solo se l'associazione è iscritta al RUNTS e con pagamenti tracciabili. Se
il direttivo vuole dirlo, va verificato prima.

## Controllo privacy e cookie

Che cosa c'era e che cosa è cambiato:

1. **Font da Google Fonts** su tutte le pagine (e la preconnessione a
   `fonts.gstatic.com`): ogni visita mandava l'IP a Google senza consenso.
   È il caso della sentenza LG München I, 20 gennaio 2022 (3 O 17493/20),
   e di molte diffide in Italia e in Germania. Ora i file sono in
   `assets/fonts/`, dichiarati in `assets/css/caratteri.css`.
   **Licenze**: Montserrat, Inter, VT323 e Libre Baskerville sono tutti
   sotto SIL Open Font License 1.1, che permette di usarli e ridistribuirli
   (anche ridotti) con la licenza accanto (`OFL.txt` in ogni cartella).
   Libre Baskerville ha un "Reserved Font Name": una versione modificata
   (anche solo ridotta a un alfabeto) non potrebbe chiamarsi così, per cui
   ci sono i file interi, non toccati, dal repository google/fonts. La CSP
   di gestione e area socio ora ha `font-src 'self'` e `style-src 'self'`.
   Anche i documenti in `documenti/` usano i font locali (il comando per i
   PDF ha `--allow-file-access-from-files`).
2. **Tailwind e Lucide da CDN** (`cdn.tailwindcss.com`, `unpkg.com/lucide@latest`)
   nella cornice narrativa: stesso problema. Copiati in
   `assets/js/vendor/tailwindcss-play-3.4.17.js` (MIT) e
   `lucide-1.94.0.min.js` (ISC; era la versione che `@latest` dava oggi).
3. **Video di YouTube e Vimeo**: si caricavano già solo al clic, ma senza
   dirlo e, nella pagina del corto, da `youtube.com` (cookie di
   tracciamento al primo play). Ora `getEmbedUrl()` usa
   `youtube-nocookie.com` e `dnt=1` per Vimeo, e sotto lo schermo una riga
   (`.nota-video`) dice che premendo Guarda il servizio riceve l'IP e può
   salvare dati, con il link all'informativa: il clic diventa una scelta
   informata (il cosiddetto "doppio clic").
4. **Cookie**: il sito non ne usa di profilazione né statistici; nessun
   analytics, pixel o widget social. In browser solo dati tecnici
   (`sessionStorage` del passaggio fra le pagine, sessione Supabase nelle
   pagine riservate, un segno in `localStorage` nell'area socio, i dati
   dell'anteprima in gestione). Per le Linee guida del Garante del 10
   giugno 2021 gli strumenti tecnici non chiedono consenso: **niente
   banner**, basta l'informativa.
5. **Informativa**: c'erano quelle dei moduli (Contatti, soci), mancava
   quella del sito (dati di navigazione, cookie, video, fornitori,
   donazioni). Nuova `informativa-sito-v1` (PDF, sorgente in `documenti/`),
   collegata da "Privacy" nel piede di tutte le pagine pubbliche e dalla
   nota sotto i video. Il testo va riletto dall'utente (o dal direttivo)
   prima dell'unione, come le altre due il 17 novembre.

Servizi esterni restati, tutti nell'informativa: Netlify (hosting e
moduli, USA con DPF/SCC), Supabase (dati e immagini, regione eu-west-1,
Irlanda), Google Workspace e Apps Script (posta, domanda di ammissione,
solo all'invio). I link a Instagram, YouTube e PayPal sono collegamenti
semplici: non trasmettono nulla finché non si clicca.

## Da fare per l'utente

- Rileggere `assets/doc/informativa-sito-v1.pdf` (prima di unire si può
  correggere tenendo lo stesso nome).
- Controllare di avere accettato i contratti sul trattamento dei dati (DPA)
  dei fornitori: Netlify lo include nei termini; Supabase lo dà su
  richiesta dalla dashboard dell'organizzazione (documenti legali), va
  firmato una volta.
- A gennaio: "CDL APS, 2027" nel piede.

Le regole da rispettare per le aggiunte future stanno in `CLAUDE.md`,
sezione "Privacy, cookie e servizi esterni".
