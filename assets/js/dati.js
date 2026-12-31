/* ==========================================================================
   DATI — opere, eventi, il rullino e la vetrina della home, comune a tutte le pagine
   che li mostrano: home, Cortoteca, Produzioni, pagina del corto, Eventi. Lo usano anche gestione
   e proposta (urlImmagine, esc, indirizzoSicuro).

   La fonte è il database Supabase dell'associazione. Se non risponde (per
   esempio perché il progetto è in pausa) le pagine ripiegano sulla copia di
   riserva in data/opere.json, data/eventi.json, data/rullino.json e
   data/vetrina.json, che ha la stessa forma dei dati del database. Le immagini seguono la stessa logica: prima lo spazio
   immagini di Supabase, poi le copie in assets/img/.

   Va caricato prima dello script della pagina, che ne usa le funzioni.
   ========================================================================== */

// Indirizzo del progetto e chiave pubblica: stanno nel sito apposta. La
// chiave permette solo ciò che le regole del database concedono a chi non ha
// fatto l'accesso, cioè leggere opere ed eventi pubblicati.
const SUPABASE_URL = 'https://rsspmqhhrykbmrkmwqcg.supabase.co';
const SUPABASE_CHIAVE = 'sb_publishable_GL627ST9nccoDrMVDhsxAQ_dUpRdVmh';

const BUCKET_IMMAGINI = 'immagini';
const ATTESA_MASSIMA = 6000; // ms prima di passare alla copia di riserva

// Dove stanno nel sito le copie locali delle immagini, per cartella del bucket
const IMMAGINI_LOCALI = {
  'opere/': 'assets/img/film/',
  'eventi/': 'assets/img/eventi/'
};

const RISERVA = {
  opere: 'data/opere.json',
  eventi: 'data/eventi.json',
  rullino: 'data/rullino.json',
  vetrina: 'data/vetrina.json'
};

/* Prove senza toccare il database: ?riserva nell'indirizzo fa leggere a
   quella pagina solo le copie di riserva in data/, così un evento o una
   slide nuovi si guardano prima di scriverli nel database. Vale solo per
   la pagina che ce l'ha nell'indirizzo (fino al 21 novembre 2026 restava
   acceso per tutta la scheda, e la home non corrispondeva più alla
   gestione), e una striscia in basso lo ricorda, col collegamento per
   tornare ai dati veri. */
const SOLO_RISERVA = (() => {
  try {
    sessionStorage.removeItem('cdl-solo-riserva'); // il segno di prima
    const scelta = new URLSearchParams(location.search).get('riserva');
    return scelta !== null && scelta !== 'no';
  } catch (errore) {
    return false;
  }
})();
if (SOLO_RISERVA) {
  document.addEventListener('DOMContentLoaded', () => {
    const indirizzo = new URL(location.href);
    indirizzo.searchParams.delete('riserva');
    const striscia = document.createElement('p');
    striscia.className = 'avviso-riserva';
    striscia.setAttribute('role', 'status');
    striscia.innerHTML = `Stai guardando le copie di riserva, non il database. <a href="${esc(indirizzo.pathname + indirizzo.search + indirizzo.hash)}">Torna ai dati veri</a>`;
    document.body.append(striscia);
  });
}

/* Legge una tabella dalla Data API di Supabase. `query` è la parte dopo il
   punto di domanda, per esempio "select=*&order=id". */
async function leggiSupabase(tabella, query) {
  const controllo = new AbortController();
  const timer = setTimeout(() => controllo.abort(), ATTESA_MASSIMA);
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${tabella}?${query}`, {
      headers: { apikey: SUPABASE_CHIAVE },
      signal: controllo.signal
    });
    if (!response.ok) throw new Error(`Supabase: ${tabella} ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/* La copia di riserva contiene anche ciò che non è pubblicato (per esempio
   un'opera nascosta perché il socio non ha rinnovato la quota): qui si tiene
   solo ciò che il database darebbe a chi visita il sito */
async function leggiRiserva(tabella) {
  const response = await fetch(RISERVA[tabella]);
  if (!response.ok) throw new Error('Copia di riserva non trovata: ' + RISERVA[tabella]);
  const righe = await response.json();
  const campo = { opere: 'pubblicata', eventi: 'pubblicato', vetrina: 'attiva' }[tabella];
  return campo ? righe.filter((riga) => riga[campo] === true) : righe;
}

/* Prima il database, poi la copia di riserva */
async function leggi(tabella, query) {
  if (SOLO_RISERVA) return leggiRiserva(tabella);
  try {
    return await leggiSupabase(tabella, query);
  } catch (errore) {
    console.warn(errore, '— uso la copia di riserva');
    return leggiRiserva(tabella);
  }
}

/* Le colonne che il sito legge, una per una. Chi visita il sito (ruolo anon)
   può leggere solo queste: la data di creazione o chi ha fatto l'ultima
   modifica restano alla gestione. Una colonna nuova da mostrare va aggiunta
   qui e nei permessi del database (vedi supabase/migrations/, "colonne
   pubbliche"). */
const COLONNE_OPERE = [
  'id', 'codice', 'titolo', 'anno', 'durata', 'regista', 'produzione', 'produzione_cdl', 'collaborazione_cdl',
  'generi', 'tagline', 'sinossi', 'note_regia', 'fotogramma', 'video_url', 'trailer_url', 'letterboxd_url', 'imdb_url',
  'sceneggiatura', 'produttore', 'fotografia', 'montaggio', 'colonna_sonora', 'scenografia', 'trucco', 'costumi',
  'suono', 'altri_ruoli', 'titolo_png', 'titolo_font', 'colore', 'colora_titolo', 'solo_scheda', 'in_evidenza', 'pubblicata'
].join(',');

const COLONNE_EVENTI = [
  'id', 'codice', 'titolo', 'data_inizio', 'data_fine', 'luogo', 'riassunto', 'descrizione',
  'copertina', 'miniatura', 'pagina', 'serie', 'pubblicato',
  'logo', 'colore', 'instagram', 'sfondo', 'presentazione', 'blocchi', 'carattere', 'in_arrivo'
].join(',');

/* I caratteri che un evento può avere al posto di Montserrat (colonna
   carattere, 20261121150000_carattere_eventi.sql). Come sono fatti lo dice
   solo la loro classe carattere--<nome> in components.css; tutte le pagine
   li hanno già nel <link> a Google Fonts. Un carattere nuovo: il nome qui,
   la classe, la famiglia nel <link> e il vincolo della colonna. */
const CARATTERI = ['Inter', 'VT323'];

// La classe di un carattere di CARATTERI (null per Montserrat o un nome sconosciuto)
function classeCarattere(nome) {
  return CARATTERI.includes(nome) ? 'carattere--' + nome.toLowerCase() : null;
}

// Gli interpreti arrivano già annidati in ogni opera, nell'ordine del cast
const QUERY_OPERE =
  `select=${COLONNE_OPERE},interpreti(posizione,nome,ruolo)&pubblicata=eq.true&order=id&interpreti.order=posizione`;

async function caricaOpere() {
  return leggi('opere', QUERY_OPERE);
}

async function caricaOpera(codice) {
  const opere = await leggi('opere', QUERY_OPERE + '&codice=eq.' + encodeURIComponent(codice));
  return opere.find((o) => o.codice === codice) || null;
}

/* Eventi pubblicati, dal più recente. Un evento in arrivo può non avere
   ancora la data: sta in cima, come il più lontano nel futuro. */
async function caricaEventi() {
  const eventi = await leggi('eventi', `select=${COLONNE_EVENTI}&pubblicato=eq.true&order=data_inizio.desc.nullsfirst`);
  return eventi.sort((a, b) => (b.data_inizio || '9999').localeCompare(a.data_inizio || '9999'));
}

/* Un evento annunciato e non ancora avvenuto: lo segna il redattore in
   gestione (colonna in_arrivo) e lo toglie quando è passato */
function inArrivo(evento) {
  return Boolean(evento && evento.in_arrivo);
}

// Quando: "12 febbraio 2027", "dal 24 al 28 giugno 2026" o, per un evento
// in arrivo senza data, "data da annunciare"
function quandoEvento(evento) {
  const { data_inizio: inizio, data_fine: fine } = evento || {};
  if (!inizio) return 'data da annunciare';
  const lunga = (g, conAnno = true) => new Date(g + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', ...(conAnno ? { year: 'numeric' } : {}) });
  if (!fine || fine === inizio) return lunga(inizio);
  const stessoMese = inizio.slice(0, 7) === fine.slice(0, 7);
  const stessoAnno = inizio.slice(0, 4) === fine.slice(0, 4);
  const primo = stessoMese ? String(Number(inizio.slice(8))) : lunga(inizio, !stessoAnno);
  return `dal ${primo} al ${lunga(fine)}`;
}

/* Il rullino della home, nell'ordine scelto in gestione. Ogni foto porta a
   un evento, a un corto o a una pagina del sito (vedi home.js) */
async function caricaRullino() {
  return leggi('rullino', 'select=immagine,descrizione,evento_id,opera_id,pagina,posizione&order=posizione,id');
}

/* La vetrina della home: le slide attive (la sala e i contenuti in
   evidenza), nell'ordine scelto nella Dashboard della gestione (vedi
   home.js) */
async function caricaVetrina() {
  return leggi('vetrina', 'select=tipo,evento_id,opera_id,pagina,titolo,testo,invito,immagine,lettering,colore,colore_testo,posizione&order=posizione,id');
}

/* I corti che hanno un titolo grafico fra i file del sito, in
   assets/img/film/titoli/ (vedi titoloGrafico in comune.js): gli SVG
   provvisori dei primi quattro e il PNG della Grande Buca senza "La Rabbia"
   (lo usano la slide della home e Prossimamente/Fuori ora di Produzioni; la
   sua pagina, scritta a mano, usa lagrandebuca-crema.png, col sottotitolo). */
const TITOLI_GRAFICI = new Map([
  ['interzona', 'interzona.svg'],
  ['quartolivello', 'quartolivello.svg'],
  ['relativita', 'relativita.svg'],
  ['vivarevolution', 'vivarevolution.svg'],
  ['lagrandebuca', 'lagrandebuca-titolo.png'],
]);

// L'indirizzo del titolo grafico locale di un corto, se ne ha uno
function titoloLocale(codice) {
  const file = TITOLI_GRAFICI.get(codice);
  return file ? `assets/img/film/titoli/${file}` : null;
}

/* Il colore del titolo grafico: quello del corto, o null se il titolo resta
   coi colori del suo file, perché il corto non ha un colore o perché in
   gestione è spenta "Colora anche il titolo grafico" (colora_titolo: un
   lettering a più colori, come quello della Grande Buca). */
function coloreTitoloGrafico(opera) {
  if (opera.colora_titolo === false) return null;
  return /^#[0-9a-f]{6}$/i.test(opera.colore || '') ? opera.colore : null;
}

/* Gli indirizzi delle pagine sono senza ".html" (dal 10 dicembre 2026,
   storico/2026-12-10-piano-senza-html.md): cdlaps.com/eventi, non
   eventi.html. I dati (le colonne pagina di eventi, vetrina e rullino,
   PAGINE_SITO, PAGINE_SERIE) tengono il nome del file, come i vincoli del
   database; quando il sito scrive un indirizzo passa da qui.
   "blue-hour.html" → "blue-hour", "index.html" → "/",
   "vantaggi-tesseramento.html#associati" → "vantaggi-tesseramento#associati".
   netlify.toml rimanda i vecchi indirizzi con l'estensione ai nuovi. */
function indirizzoPagina(pagina) {
  if (!pagina) return pagina;
  return String(pagina).replace(/^index\.html(?=$|[?#])/, '/').replace(/\.html(?=$|[?#])/, '');
}

/* I corti presentati da una pagina scritta a mano (in Produzioni, home,
   vetrina, rullino): codice → file. La presentazione non ha lo streaming:
   quello sta nella scheda in Cortoteca (schedaCortoteca). */
const PAGINE_OPERE = {
  lagrandebuca: 'la-grande-buca.html',
};

/* La pagina che presenta un'opera: la sua, se ne ha una (PAGINE_OPERE),
   altrimenti la scheda in Cortoteca */
function indirizzoOpera(opera) {
  return indirizzoPagina(PAGINE_OPERE[opera.codice]) || schedaCortoteca(opera);
}

/* La scheda di un corto in Cortoteca, col lettore: per tutti opera?film=codice */
function schedaCortoteca(opera) {
  return 'opera?film=' + encodeURIComponent(opera.codice);
}

/* Il lettering di un evento o di un corto, se il sito ne ha uno: la
   vetrina della home lo usa al posto del titolo scritto, se la slide non ne
   ha uno suo (colonna lettering). Per un evento: il logo del database, il
   lettering di Long Story Short, o il PNG col nome della pagina in
   assets/img/eventi/loghi/ (se il file non c'è, chi lo usa torna al titolo
   scritto). Per un corto: il titolo grafico caricato, o quello locale. */
function letteringEvento(evento) {
  if (!evento) return null;
  if (evento.logo) return urlImmagineEvento(evento.logo);
  if (evento.serie === 'long-story-short') return 'assets/img/brand/long-story-short.png';
  const pagina = paginaEvento(evento);
  return pagina && /^[a-z0-9-]+$/.test(pagina) ? `assets/img/eventi/loghi/${pagina}.png` : null;
}

function letteringOpera(opera) {
  if (!opera) return null;
  if (opera.titolo_png) return urlLeggera(opera.titolo_png, 'titolo') || urlImmagine(opera.titolo_png);
  return titoloLocale(opera.codice);
}

/* L'indirizzo del lettering caricato per una slide: un file del sito o un
   percorso nello spazio immagini */
function indirizzoLettering(percorso) {
  if (!percorso || percorso.includes('..')) return null;
  if (/^assets\/img\/[A-Za-z0-9\/._-]+\.png$/.test(percorso)) return percorso;
  if (/^(vetrina|eventi)\/[A-Za-z0-9\/._-]+\.png$/.test(percorso)) return urlImmagine(percorso);
  return null;
}

/* Ordine dalla più recente. A parità di anno conta come più recente l'opera
   inserita per ultima, cioè con l'id più alto. */
function dallaPiuRecente(a, b) {
  return b.anno - a.anno || b.id - a.id;
}

/* Le opere prodotte da CDL, dalla più recente */
function produzioniCdl(opere) {
  return opere.filter((o) => o.produzione_cdl).sort(dallaPiuRecente);
}

/* Le opere a cui CDL ha collaborato senza produrle, dalla più recente */
function collaborazioniCdl(opere) {
  return opere.filter((o) => o.collaborazione_cdl).sort(dallaPiuRecente);
}

/* Trasforma un link YouTube o Vimeo nel corrispondente URL di embed.
   Restituisce null se il campo è vuoto o non riconosciuto: la pagina del
   corto resta un'immagine (con "Streaming in arrivo", se l'opera non è
   segnata come sola scheda) e la Cortoteca non mostra il tasto Guarda. */
function getEmbedUrl(url) {
  if (!url || url.trim() === '') return null;

  const ytRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|shorts\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const ytMatch = url.match(ytRegex);
  // youtube-nocookie e dnt=1: i due servizi nella modalità che salva meno
  // dati nel browser (informativa del sito)
  if (ytMatch) return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=0&rel=0`;

  const vimeoRegex = /(?:vimeo\.com\/|player\.vimeo\.com\/video\/)([0-9]+)/i;
  const vimeoMatch = url.match(vimeoRegex);
  // Un video Vimeo non in elenco ha un codice in più (vimeo.com/<id>/<codice>
  // oppure ?h=<codice>): senza, il lettore lo rifiuta
  const codice = url.match(/vimeo\.com\/(?:video\/)?[0-9]+(?:\/|\?(?:.*&)?h=)([0-9a-f]{6,})/i);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}?${codice ? 'h=' + codice[1] + '&' : ''}badge=0&autopause=0&player_id=0&app_id=58479&dnt=1`;

  return null;
}

/* Vero se l'opera si può vedere in streaming sul sito */
function streamingDisponibile(opera) {
  return getEmbedUrl(opera.video_url) !== null;
}

/* Vero se al posto del corto si può vedere il trailer: solo finché il corto
   non è in streaming */
function trailerDisponibile(opera) {
  return !streamingDisponibile(opera) && getEmbedUrl(opera.trailer_url) !== null;
}

/* Primo genere della lista, con l'iniziale maiuscola: ["thriller",
   "mistero"] diventa "Thriller" */
function generePrincipale(opera) {
  const primo = (opera.generi || [])[0] || '';
  return primo.charAt(0).toUpperCase() + primo.slice(1);
}

/* Indirizzi di un'immagine: quello nello spazio immagini di Supabase e la
   copia locale, se la cartella ne ha una */
function urlImmagine(percorso) {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_IMMAGINI}/${percorso}`;
}

function urlImmagineLocale(percorso) {
  const cartella = Object.keys(IMMAGINI_LOCALI).find((c) => percorso.startsWith(c));
  return cartella ? IMMAGINI_LOCALI[cartella] + percorso.slice(cartella.length) : null;
}

/* La riserva: una copia leggera (WebP, 1600 px) dei fotogrammi e dei titoli
   grafici dentro il sito, per quando Supabase non risponde o è bloccato per
   il traffico. Come data/opere.json si aggiorna a mano: un corto nuovo può
   non averla, e allora l'immagine manca. */
function urlRiserva(percorso) {
  return /^(opere|titoli)\/[A-Za-z0-9._-]+$/.test(percorso || '') ? `assets/img/riserva/${percorso}.webp` : null;
}

/* Le versioni leggere (30 dicembre 2026): il traffico gratuito di Supabase è
   di 5 GB al mese e gli originali in galleria lo superavano. Di ogni
   fotogramma, titolo grafico e foto del rullino la gestione salva, accanto
   all'originale, una copia ridotta con lo stesso percorso dentro la cartella
   della sua misura (salvaLeggere in gestione.js). Il file può essere WebP
   anche se il nome finisce in .jpg o .png: vale il tipo dichiarato. */
const LEGGERE = {
  piccola: { cartella: 'leggere/', lato: 1000 },
  grande: { cartella: 'leggere/grandi/', lato: 1600 },
  titolo: { cartella: 'leggere/', lato: 1600 }
};

// Le misure che servono di un'immagine; nessuna per ciò che resta com'è
function misureLeggere(percorso) {
  if (/^(opere|rullino)\/[^/]+$/.test(percorso || '')) return ['piccola', 'grande'];
  if (/^titoli\/[^/]+\.png$/i.test(percorso || '')) return ['titolo'];
  return [];
}

function urlLeggera(percorso, misura) {
  return misureLeggere(percorso).includes(misura) ? urlImmagine(LEGGERE[misura].cartella + percorso) : null;
}

/* Carica un'immagine in un <img>: la versione leggera, se la si chiede
   (misura), poi l'originale da Supabase, poi le copie nel sito; se mancano
   tutte la toglie, lasciando il fondo neutro del contenitore */
function mostraImmagine(img, percorso, misura = null) {
  if (!percorso) {
    img.remove();
    return;
  }
  const fonti = [urlLeggera(percorso, misura), urlImmagine(percorso), urlRiserva(percorso), urlImmagineLocale(percorso)].filter(Boolean);
  const prossima = () => {
    if (fonti.length) {
      img.src = fonti.shift();
    } else {
      img.onerror = null;
      img.remove();
    }
  };
  img.onerror = prossima;
  img.richiesta = [percorso, misura]; // per chi la doppia (preparaScorre in comune.js)
  prossima();
}

/* Indirizzo sicuro per un collegamento: una pagina del sito
   (longstoryshort, o longstoryshort.html come nei testi scritti prima del
   10 dicembre 2026: diventa longstoryshort) o un indirizzo web. Qualsiasi
   altra cosa, come un "javascript:", viene scartata. */
function indirizzoSicuro(indirizzo) {
  if (!indirizzo) return null;
  if (/^https?:\/\//i.test(indirizzo)) return indirizzo;
  return /^[a-z0-9-]+(\.html)?([?#].*)?$/i.test(indirizzo) ? indirizzoPagina(indirizzo) : null;
}

/* Le pagine evento composte dal database (modello-evento.js): dal 7
   dicembre 2026 tutti gli Short Talks, che si creano dalla gestione (vedi
   storico/2026-12-07-piano-short-talks.md). Gli altri eventi hanno la loro
   pagina scritta a mano. Spento, ogni evento torna alla pagina del campo
   pagina, che per gli Short Talks non c'è più. */
const MODELLO_EVENTI = true;

/* L'interruttore della Cortoteca: in pausa dal 17 novembre 2026, riaccesa
   il 21 dicembre 2026. Spento (false) toglie la voce del nastro della home,
   "Streaming in arrivo" sulle pagine dei corti, i rimandi alla galleria; in
   gestione le schede Proposte e Soci, il cruscotto e il titolare delle
   opere. Per spegnerla davvero vanno tolte anche le voci nell'HTML e messi
   i rimandi in netlify.toml: storico/2026-11-17-cortoteca-in-pausa.md. */
const CORTOTECA_ATTIVA = true;

/* Le pagine fisse del sito, con il nome e i colori della loro sezione
   (fondo e scritte): le usano la vetrina della home (una slide che porta a
   una pagina) e la gestione (l'indice nella Dashboard, i collegamenti del
   rullino). Le sezioni sono quelle della barra, più la home; una pagina che
   sta dentro un'altra lo dice con dentro (la pagina che la contiene: una
   sezione o la pagina di un evento). Le pagine dei corti e degli eventi
   vengono dal database: stanno dentro Produzioni (o la Cortoteca) e Eventi,
   le edizioni di una serie dentro la sua pagina (PAGINE_SERIE). lettering:
   il PNG senza fondo che la slide della vetrina mostra al posto del nome,
   nel colore della pagina. */
const PAGINE_SITO = [
  { pagina: 'index.html', nome: 'Home', fondo: '#1d1d1b', colore: '#b9bbf8' },
  { pagina: 'eventi.html', nome: 'Eventi', fondo: '#004aad', colore: '#84f1f7' },
  { pagina: 'short-talks.html', nome: 'Short Talks', dentro: 'eventi.html', fondo: '#f7f7f7', colore: '#ff0000', lettering: 'assets/img/brand/short-talks.png' },
  { pagina: 'produzioni.html', nome: 'Produzioni', fondo: '#b9bbf8', colore: '#1d1d1b' },
  ...(CORTOTECA_ATTIVA ? [{ pagina: 'cortoteca.html', nome: 'Cortoteca', fondo: '#000000', colore: '#ff751f' }] : []),
  { pagina: 'contatti.html', nome: 'Contatti', fondo: '#ff751f', colore: '#1d1d1b' },
  { pagina: 'vantaggi-tesseramento.html', nome: 'Sostieni', fondo: '#ff751f', colore: '#1d1d1b' },
  { pagina: 'vantaggi-tesseramento.html#associati', nome: 'Domanda di ammissione', dentro: 'vantaggi-tesseramento.html', fondo: '#ff751f', colore: '#1d1d1b' },
  { pagina: 'cornicenarrativa.html', nome: 'Cornice narrativa', dentro: 'longstoryshort.html', fondo: '#1d1d1b', colore: '#f7f7f7' }
];

/* Le serie con una pagina loro, che raccoglie tutte le edizioni (dal 10
   dicembre 2026 Short Talks, short-talks.html): le loro edizioni non stanno
   fra le schede di Eventi ma in quella pagina (sala-evento.js, data-edizioni),
   la pagina di un'edizione rimanda lì (modello-evento.js) e nell'indice della
   Dashboard le edizioni stanno dentro la pagina della serie. */
const PAGINE_SERIE = {
  'short-talks': { pagina: 'short-talks.html', nome: 'Short Talks' },
};

/* Vero se la pagina dell'evento si compone dal database (evento.html, vedi
   modello-evento.js): ha una presentazione o almeno un blocco */
function conModello(evento) {
  return MODELLO_EVENTI && Boolean(evento && evento.codice && ((evento.presentazione || '').trim()
    || (Array.isArray(evento.blocchi) && evento.blocchi.length)));
}

/* L'indirizzo della pagina di un evento: quella composta dal modello
   (eventi/short-talks-1, che netlify.toml serve con evento.html) o, per gli
   altri, una pagina del sito scritta a mano: il campo pagina contiene il
   nome del file (blue-hour.html), niente indirizzi esterni né parametri, e
   l'indirizzo è senza estensione (blue-hour). La sala scarica quella
   pagina e ne inserisce il contenuto: un indirizzo esterno porterebbe
   dentro il sito una pagina di altri. */
function paginaEvento(evento) {
  if (conModello(evento)) return 'eventi/' + evento.codice;
  const pagina = (evento && evento.pagina) || '';
  return /^[a-z0-9-]+\.html$/.test(pagina) ? indirizzoPagina(pagina) : null;
}

/* Un'immagine di un evento: una copia nel sito (assets/img/eventi/…, le foto
   degli eventi di prima) o un percorso nello spazio immagini. Qualsiasi
   altra cosa è scartata. */
function immagineEvento(percorso) {
  if (typeof percorso !== 'string') return null;
  if (/^assets\/img\/eventi\/[a-z0-9\/._-]+$/i.test(percorso) && !percorso.includes('..')) return { locale: percorso };
  if (/^eventi\/[a-z0-9\/._-]+$/i.test(percorso) && !percorso.includes('..')) return { percorso };
  return null;
}

/* L'indirizzo da cui caricare un'immagine di un evento (il ripiego sulla
   copia locale lo fa mostraImmagine) */
function urlImmagineEvento(percorso) {
  const i = immagineEvento(percorso);
  return i ? (i.locale || urlImmagine(i.percorso)) : null;
}

/* Le foto delle pagine composte dal modello, blocco per blocco (le usa il
   rullino della gestione) */
function fotoEvento(evento) {
  const viste = new Set();
  return (Array.isArray(evento && evento.blocchi) ? evento.blocchi : [])
    .flatMap((b) => (b && Array.isArray(b.foto) ? b.foto.filter(Boolean).map((f, i, tutte) => ({
      immagine: f.immagine,
      descrizione: f.descrizione || (b.descrizione_foto ? `${b.descrizione_foto}, ${i + 1} di ${tutte.length}` : '')
    })) : []))
    .filter((f) => immagineEvento(f.immagine) && !viste.has(f.immagine) && viste.add(f.immagine));
}

/* Testo sicuro da inserire in un modello HTML: i dati arrivano da un modulo
   compilato dai redattori, non vanno interpretati come codice */
function esc(testo) {
  return String(testo ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
