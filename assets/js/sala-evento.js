/* ==========================================================================
   LA SALA DI UN EVENTO — l'evento aperto sopra la pagina, senza cambiarla:
   la usano Eventi (eventi.js) e la pagina di Short Talks (short-talks.js),
   come la Cortoteca per i corti. Fino al 10 dicembre 2026 stava in
   eventi.js. Qui anche le schede degli eventi e le edizioni di una serie
   (le schede della pagina Short Talks, anche quando la pagina si apre nella
   sala di Eventi). Si appoggia a dati.js, comune.js e modello-evento.js;
   le regole stanno in pages/evento.css.

   Invece di cambiare pagina, la pagina dell'evento (composta dal database
   con modello-evento.js o, per le pagine scritte a mano, letta dal suo
   file) si apre sopra e l'indirizzo diventa il suo, così si può condividere
   e ricaricare. Al clic l'elemento cliccato (il lettering, il logo della
   scheda) sale fino al suo posto nella pagina dell'evento, prendendone il
   colore, mentre intorno tutto si fa carta. "Indietro", la crocetta o Esc
   tornano alla pagina di sotto.
   Si leggono solo pagine del sito (paginaEvento in dati.js): il contenuto
   viene inserito qui così com'è.
   ========================================================================== */

// Il luogo, senza la città: "C'entro Supercinema, Santarcangelo" diventa "C'entro Supercinema"
function luogoBreve(evento) {
  return (evento.luogo || '').split(',')[0].trim();
}

/* Il logo di un evento è un PNG senza fondo: la colonna logo o, per le
   pagine scritte a mano, il file col nome della pagina
   (blue-hour → assets/img/eventi/loghi/blue-hour.png).
   Se il file non c'è, la scheda mostra la foto del database. */
function logoEvento(evento) {
  if (evento.logo) return urlImmagineEvento(evento.logo);
  const pagina = paginaEvento(evento);
  if (conModello(evento)) return null;
  return pagina ? `assets/img/eventi/loghi/${pagina}.png` : null;
}

/* Un logo caricato dalla gestione (nello spazio immagini) è una sagoma nel
   colore dell'evento, come nella sua pagina, anche sulla scheda; senza
   colore, nero come nella pagina. I loghi nel sito (assets/img/eventi/loghi/,
   gli eventi di prima) sono file già nei loro colori e restano come sono. */
function tintaLogo(evento) {
  if (!evento.logo || !immagineEvento(evento.logo)?.percorso) return null;
  return /^#[0-9a-f]{6}$/i.test(evento.colore || '') ? evento.colore : '#1d1d1b';
}

// La scheda di un evento (schedaG in comune.js)
function schedaEvento(e) {
  return {
    titolo: e.titolo,
    dati: [e.data_inizio ? dataBreve(e.data_inizio) : 'data da annunciare', luogoBreve(e)].filter(Boolean).join(' · '),
    arrivo: inArrivo(e),
    immagine: e.miniatura || e.copertina || fotoEvento(e)[0]?.immagine,
    logo: logoEvento(e),
    tinta: tintaLogo(e),
    href: paginaEvento(e),
  };
}

const pagineEvento = new Map();
const eventiDelModello = new Map(); // codice → evento, per la sala composta dal database
let eventiCaricati = [];
let salaEvento = null;
let titoloSotto = document.title;
// la pagina che sta sotto la sala, per riconoscere i collegamenti che ci tornano
const PAGINA_SOTTO = percorsoPagina(location.pathname);

// Gli eventi letti dalla pagina: servono alla sala e alle edizioni
function ricordaEventi(eventi) {
  eventiCaricati = eventi;
  eventi.forEach((e) => eventiDelModello.set(e.codice, e));
}

/* Le edizioni di una serie, dalla più recente: le liste con
   data-edizioni="<serie>" (la pagina Short Talks). Una lista vuota
   nasconde il suo blocco. */
function riempiEdizioni(radice) {
  radice.querySelectorAll('[data-edizioni]').forEach((lista) => {
    const edizioni = eventiCaricati.filter((e) => e.serie === lista.dataset.edizioni);
    lista.replaceChildren(...edizioni.map((e) => schedaG(schedaEvento(e))));
    const blocco = lista.closest('section');
    if (blocco) blocco.hidden = edizioni.length === 0;
    accostaEdizioni(lista);
  });
}

/* I loghi delle schede stanno appoggiati al filo, in fondo a un riquadro
   16:10: sopra il più alto della prima riga resta del vuoto, che sotto il
   titolo dell'elenco sembra un buco. L'elenco sale di quel vuoto (--su,
   pages/evento.css), misurato quando arrivano i loghi e quando cambia la
   larghezza. */
function accostaEdizioni(lista) {
  const misura = () => {
    const cornici = [...lista.querySelectorAll('.cornice')];
    if (!cornici.length) return;
    const riga = cornici[0].getBoundingClientRect().top;
    const vuoti = cornici
      .filter((c) => Math.abs(c.getBoundingClientRect().top - riga) < 2)
      .map((c) => {
        const contenuto = c.querySelector('img');
        return contenuto ? contenuto.getBoundingClientRect().top - c.getBoundingClientRect().top : 0;
      });
    lista.style.setProperty('--su', Math.max(0, Math.min(...vuoti)).toFixed(0) + 'px');
  };
  // i loghi entrano nelle schede uno a uno, già caricati (schedaG in comune.js)
  new MutationObserver(misura).observe(lista, { childList: true, subtree: true });
  new ResizeObserver(misura).observe(lista);
}

/* Gli indirizzi nella forma che la sala conosce: "short-talks" o
   "eventi/<codice>", senza la barra iniziale (Netlify, pubblicando, scrive
   nell'HTML href="/short-talks") e senza ".html" (un indirizzo di prima
   del 10 dicembre 2026). */
function indirizzoSala(href) {
  return indirizzoPagina(String(href || '').replace(/^\//, ''));
}

// eventi/<codice> → il codice; null per le pagine scritte a mano
function codiceDelModello(href) {
  const m = /^eventi\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(href);
  return m && eventiDelModello.has(m[1]) ? m[1] : null;
}

// Una pagina composta dal modello (un oggetto) o l'HTML di un file del sito
function leggiEvento(href) {
  const codice = codiceDelModello(href);
  if (!codice && !/^[a-z0-9-]+$/.test(href)) return Promise.reject(new Error('Non è una pagina del sito: ' + href));
  if (!pagineEvento.has(href)) {
    pagineEvento.set(href, codice ? componiEvento(eventiDelModello.get(codice)) : fetch(href).then((r) => {
      if (!r.ok) throw new Error('Pagina non trovata: ' + href);
      return r.text();
    }));
    pagineEvento.get(href).catch(() => pagineEvento.delete(href));
  }
  return pagineEvento.get(href);
}

async function costruisciEvento(href) {
  const letta = await leggiEvento(href);
  const nuova = document.createElement('div');
  nuova.setAttribute('role', 'dialog');
  nuova.setAttribute('aria-modal', 'true');
  nuova.setAttribute('aria-labelledby', 'titolo-evento');
  const chiudi = `<button class="sala-evento__chiudi" type="button" aria-label="Chiudi e torna alla pagina">${CHIUDI}</button>`;
  if (typeof letta === 'string') {
    const doc = new DOMParser().parseFromString(letta, 'text/html');
    // le classi del <body> e del <main> (il carattere dell'evento) sul riquadro
    nuova.className = ['sala-evento in-attesa', doc.body.className, doc.querySelector('main').className].join(' ').trim();
    nuova.innerHTML = chiudi + doc.querySelector('main').innerHTML;
    nuova.titolo = doc.title;
    // le edizioni della pagina di una serie (Short Talks) le scrive il
    // suo script, che qui non gira: le scrive la sala
    riempiEdizioni(nuova);
  } else {
    nuova.className = 'sala-evento in-attesa pagina-evento';
    nuova.innerHTML = chiudi + letta.html;
    vestiEvento(nuova, nuova, letta);
    nuova.titolo = letta.titolo;
  }
  nuova.href = href;
  return nuova;
}

// La sala si mostra: le entrate partono, la barra passa alla carta
function mostraEvento(nuova, ritorno, scriviIndirizzo) {
  eventoInArrivo = false;
  salaEvento = nuova;
  nuova.ritorno = ritorno;
  titoloSotto = document.title;
  document.title = nuova.titolo;
  document.documentElement.classList.add('evento-aperto');
  nuova.classList.remove('in-attesa');
  const rullino = nuova.querySelector('.rullino');
  if (rullino) preparaScorre(rullino);
  preparaGiostre(nuova);
  preparaConti(nuova);
  preparaVideo(nuova);
  preparaNastri(nuova);
  // un collegamento interno (#serata) scorre nella sala: cambiare
  // l'indirizzo la chiuderebbe
  nuova.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    const meta = a && nuova.querySelector('#' + CSS.escape(a.getAttribute('href').slice(1)));
    if (!meta) return;
    e.preventDefault();
    meta.scrollIntoView({ behavior: FERMO ? 'auto' : 'smooth' });
  });
  nuova.querySelector('.sala-evento__chiudi').addEventListener('click', chiudiConIndietro);
  // un collegamento alla pagina che sta sotto (da un'edizione di Short
  // Talks, "Tutte le edizioni") chiude la sala invece di ricaricarla
  nuova.querySelectorAll('a[href]').forEach((a) => {
    const meta = new URL(a.href);
    if (meta.origin !== location.origin || meta.search || meta.hash || percorsoPagina(meta.pathname) !== PAGINA_SOTTO) return;
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      chiudiConIndietro();
    });
  });
  if (scriviIndirizzo) history.pushState({ evento: nuova.href }, '', nuova.href);
  nuova.querySelector('.sala-evento__chiudi').focus({ preventScroll: true });
}

// Uno alla volta: il secondo clic di un doppio clic aprirebbe un'altra sala sotto
let eventoInArrivo = false;
async function apriEvento(link, sorgente) {
  if (salaEvento || eventoInArrivo) return;
  eventoInArrivo = true;
  const href = indirizzoSala(link.getAttribute('href'));
  let nuova;
  try {
    nuova = await costruisciEvento(href);
  } catch (errore) {
    eventoInArrivo = false;
    location.href = href;
    return;
  }
  document.body.append(nuova);
  const arrivo = nuova.querySelector('[data-arrivo]');
  const da = sorgente && sorgente.getBoundingClientRect();
  const a = arrivo && arrivo.getBoundingClientRect();
  // senza movimento, o se manca da dove partire o dove arrivare, si apre e basta
  if (FERMO || !da || !a || !da.width || !a.width) { mostraEvento(nuova, link, true); return; }

  const velo = document.createElement('div');
  velo.className = 'passaggio';
  velo.style.background = getComputedStyle(nuova).backgroundColor;
  document.body.append(velo);
  velo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURATA_PASSAGGIO * 0.6, easing: 'ease-out', fill: 'forwards' });

  let copia = sorgente.cloneNode(true);
  let tinta = null;
  if (sorgente.matches('.logo-evento')) {
    // Il logo della scheda ha i suoi colori; quello d'arrivo è la sua
    // sagoma nel colore dell'evento: durante il volo la sagoma compare sopra
    copia = document.createElement('span');
    copia.append(sorgente.cloneNode(true));
    tinta = document.createElement('span');
    tinta.className = 'passaggio-tinta';
    tinta.style.setProperty('--marchio', `url("${sorgente.src}")`);
    tinta.style.background = getComputedStyle(arrivo).color;
    copia.append(tinta);
  }
  copia.classList.add('passaggio-corto');
  copia.setAttribute('aria-hidden', 'true');
  Object.assign(copia.style, {
    left: da.left + 'px', top: da.top + 'px', width: da.width + 'px', height: da.height + 'px', maxWidth: 'none',
    color: getComputedStyle(sorgente).color,
  });
  document.body.append(copia);

  let arrivata = false;
  const fine = () => {
    if (arrivata) return;
    arrivata = true;
    mostraEvento(nuova, link, true);
    // l'immagine d'arrivo, se c'è, deve essere pronta prima che la copia sparisca
    const img = arrivo.querySelector('img');
    const pronto = img && img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    Promise.race([pronto, new Promise((r) => setTimeout(r, 400))]).then(() => {
      copia.remove();
      velo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.then(() => velo.remove());
      setTimeout(() => velo.remove(), 300);
    });
  };
  setTimeout(fine, DURATA_PASSAGGIO + 200);
  copia.animate([
    { transform: 'none', color: getComputedStyle(sorgente).color },
    { transform: `translate(${a.left - da.left}px, ${a.top - da.top}px) scale(${a.width / da.width})`, color: getComputedStyle(arrivo).color },
  ], { duration: DURATA_PASSAGGIO, easing: CURVA_PASSAGGIO, fill: 'forwards' }).finished.then(fine);
  if (tinta) tinta.animate([{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }], { duration: DURATA_PASSAGGIO, easing: 'ease-in-out', fill: 'forwards' });
}

// Una volta sola: la sala che svanisce si può ancora premere, e un secondo
// passo indietro uscirebbe dalla pagina
function chiudiConIndietro() {
  if (!salaEvento || salaEvento.inChiusura) return;
  salaEvento.inChiusura = true;
  history.back();
}

function chiudiEvento() {
  if (!salaEvento) return;
  const chiusa = salaEvento;
  salaEvento = null;
  chiusa.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  document.title = titoloSotto;
  document.documentElement.classList.remove('evento-aperto');
  chiusa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FERMO ? 1 : 320, easing: 'ease-out', fill: 'forwards' })
    .finished.then(() => chiusa.remove());
  setTimeout(() => chiusa.remove(), 450); // di riserva, se l'animazione resta ferma
  if (chiusa.ritorno) chiusa.ritorno.focus({ preventScroll: true });
}

// Al passaggio del puntatore la pagina dell'evento si comincia a leggere; al
// clic si apre qui (con un tasto premuto, il browser fa come sempre). Sale
// il primo elemento trovato fra i selettori, nell'ordine dato.
function preparaEvento(link, ...selettori) {
  if (!link || !link.getAttribute('href')) return;
  link.addEventListener('pointerenter', () => leggiEvento(indirizzoSala(link.getAttribute('href'))).catch(() => {}), { once: true });
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    apriEvento(link, selettori.map((s) => link.querySelector(s)).find(Boolean));
  });
}

window.addEventListener('popstate', (e) => {
  if (salaEvento && !(e.state && e.state.evento)) { chiudiEvento(); return; }
  if (salaEvento) salaEvento.inChiusura = false;
  // Avanti dopo indietro: si riapre l'evento, senza passaggio
  if (!salaEvento && e.state && e.state.evento) {
    costruisciEvento(e.state.evento).then((nuova) => {
      document.body.append(nuova);
      mostraEvento(nuova, null, false);
    }).catch(() => { location.href = e.state.evento; });
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudiConIndietro(); });
