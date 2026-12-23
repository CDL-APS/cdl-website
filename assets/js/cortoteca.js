/* ==========================================================================
   CORTOTECA (cortoteca.html) — le opere dei soci in due viste, galleria e
   lista, con ricerca, ordine e filtro sullo streaming; il corto si apre nella sala, sopra la
   galleria, con la pagina del corto (corto.js). Si appoggia a dati.js,
   comune.js, corto.js e occhi.js.
   La vista si può scegliere anche dall'indirizzo (?vista=galleria,
   ?vista=lista).
   ========================================================================== */

async function avviaCortoteca() {
  const contenitore = document.getElementById('opere');
  const cerca = document.getElementById('db-search');
  const richiesta = new URLSearchParams(location.search).get('vista');
  if (richiesta === 'galleria' || richiesta === 'lista') document.getElementById('vista-' + richiesta).checked = true;

  let opere = [];
  const disegna = () => {
    const testo = cerca.value.toLowerCase().trim();
    const perAnno = document.getElementById('ordine-anno').checked;
    const vista = document.getElementById('vista-galleria').checked ? 'galleria' : 'lista';
    const visione = document.querySelector('input[name="visione"]:checked').value;
    const scelte = opere.filter((o) =>
      [o.titolo, o.regista, o.produzione].some((t) => (t || '').toLowerCase().includes(testo))
      && (visione === 'tutto' || streamingDisponibile(o) === (visione === 'streaming')));
    scelte.sort(perAnno ? dallaPiuRecente : (a, b) => a.titolo.localeCompare(b.titolo));

    contenitore.replaceChildren();
    contenitore.dataset.vista = vista;
    if (!scelte.length) {
      const avviso = document.createElement('p');
      avviso.className = 'avviso';
      avviso.textContent = opere.length
        ? 'Nessuna opera trovata. Prova con un altro titolo o un altro nome' + (visione === 'tutto' ? '.' : ', o scegli "Tutto".')
        : 'Le opere non si riescono a caricare. Riprova fra poco.';
      contenitore.append(avviso);
      return;
    }
    (vista === 'galleria' ? galleriaAFuoco : listaConPalco)(scelte, contenitore);
  };

  document.querySelectorAll('input[name="ordine"], input[name="vista"], input[name="visione"]').forEach((r) => r.addEventListener('change', disegna));
  cerca.addEventListener('input', disegna);
  try {
    opere = await caricaOpere();
  } catch (errore) {
    console.error(errore);
  }
  disegna();
}

/* Vista a lista: l'indice dei titoli e, a fianco, il fotogramma dell'opera
   su cui ci si trova, fermo sotto la barra mentre la lista scorre (vedi
   cortoteca.css). Sotto ogni titolo: regista, genere, durata, anno. */
function listaConPalco(scelte, contenitore) {
  contenitore.innerHTML = '<div class="grid"><ol class="righe span-5"></ol><div class="palco span-7 start-6"></div></div>';
  const elenco = contenitore.querySelector('.righe');
  const palco = contenitore.querySelector('.palco');

  const attiva = (i) => {
    const o = scelte[i];
    const guardabile = streamingDisponibile(o);
    elenco.querySelectorAll('.riga').forEach((r, n) => r.classList.toggle('is-attiva', n === i));
    palco.innerHTML = `
      <a class="cornice palco__schermo" href="${esc(schedaCortoteca(o))}" tabindex="-1" aria-hidden="true"></a>
      <a class="palco__azione" href="${esc(schedaCortoteca(o))}">
        ${guardabile ? PLAY + 'Guarda' : 'Informazioni' + FRECCIA_SU}
        <span class="sr-only">: ${esc(o.titolo)}</span>
      </a>`;
    palco.querySelector('.cornice').append(nuovaImmagine(o.fotogramma));
  };

  scelte.forEach((o, i) => {
    const guardabile = streamingDisponibile(o);
    const dati = [o.regista, generePrincipale(o), durata(o), o.anno].filter(Boolean).join(' · ');
    const li = document.createElement('li');
    li.innerHTML = `
      <a class="riga" href="${esc(schedaCortoteca(o))}">
        <span class="riga__mini"></span>
        ${guardabile ? PLAY.replace('<svg', '<svg class="riga__play"') : '<span class="riga__play"></span>'}
        <span class="riga__titolo">${esc(o.titolo)}</span>
        <span class="riga__dati">${esc(dati)}</span>
      </a>`;
    const riga = li.firstElementChild;
    riga.querySelector('.riga__mini').append(nuovaImmagine(o.fotogramma));
    riga.addEventListener('pointerenter', () => attiva(i));
    riga.addEventListener('focus', () => attiva(i));
    elenco.append(li);
  });
  attiva(0);
}

/* Vista a galleria: solo i fotogrammi, e su ognuno il titolo (grafico se
   c'è, vedi titoloGrafico in comune.js). Al passaggio il corto si apre: il
   fotogramma cresce di poco, il titolo sopra svanisce e sotto, nello spazio
   che si crea, compare la didascalia (titolo nel colore del corto, regista,
   durata, anno e "Guarda" se c'è lo streaming). Col dito il primo tocco apre
   la didascalia, il secondo il corto.
   Lo spazio non sposta davvero la pagina: le file sotto scendono con un
   transform (--giu), e il posto per l'ultima fila c'è già (--didascalia).
   Così il movimento resta fluido, anche cambiando corto a metà.
   Nell'ultimo posto della griglia, dove non c'è un fotogramma, due occhi
   guardano i corti. */
const ATTESA_CHIUSURA = 140; // passando fra due corti non si chiude e riapre
let chiudiDidascalia = () => {};

function galleriaAFuoco(scelte, contenitore) {
  const griglia = document.createElement('ul');
  griglia.className = 'galleria';
  scelte.forEach((o) => {
    const dati = [o.regista, durata(o), o.anno].filter(Boolean).join(' · ');
    const li = document.createElement('li');
    li.className = 'posto';
    li.innerHTML = `
      <a class="scheda-corto" href="${esc(schedaCortoteca(o))}">
        <span class="still"><span class="cornice"></span><span class="targa" aria-hidden="true"></span></span>
        <span class="didascalia">
          <span class="didascalia__titolo">${esc(o.titolo)}</span>
          ${streamingDisponibile(o) ? `<span class="didascalia__guarda">${PLAY}Guarda</span>` : ''}
          <span class="didascalia__dati">${esc(dati)}</span>
        </span>
      </a>`;
    const still = li.querySelector('.still');
    still.querySelector('.cornice').append(nuovaImmagine(o.fotogramma));
    still.querySelector('.targa').append(titoloGrafico(o, { classe: 'targa__titolo' }) || titoloScritto(o, 'targa__titolo'));
    coloraDidascalia(o, li);
    li.firstElementChild.opera = o;
    griglia.append(li);
  });
  const vuoto = document.createElement('li');
  vuoto.className = 'galleria__vuoto';
  vuoto.setAttribute('aria-hidden', 'true');
  vuoto.innerHTML = '<span class="occhio-vivo" style="--x:38%;--y:46%;--d:19%"></span>'
    + '<span class="occhio-vivo" style="--x:63%;--y:60%;--d:12%"></span>';
  griglia.append(vuoto);
  contenitore.append(griglia);
  accendiOcchiVivi(vuoto);

  const posti = [...griglia.querySelectorAll('.posto')];
  const alta = (li) => li.querySelector('.didascalia').offsetHeight;
  let aperto = null;
  let attesa = 0;

  // La fila del corto aperto si allarga quanto la sua didascalia più alta
  const disponi = () => {
    const fila = aperto ? aperto.offsetTop : Infinity;
    const giu = Math.max(0, ...posti.filter((li) => li.offsetTop === fila).map(alta));
    [...griglia.children].forEach((li) => li.style.setProperty('--giu', (li.offsetTop > fila ? giu : 0) + 'px'));
  };
  const misura = () => {
    if (!griglia.isConnected) return;
    // il fotogramma cresce, per lato, di due quinti dello spazio fra un corto e l'altro
    const spazio = parseFloat(getComputedStyle(griglia).rowGap) || 0;
    griglia.style.setProperty('--ingrandito', 1 + (spazio * 0.8) / (posti[0].offsetWidth || 1));
    griglia.style.setProperty('--didascalia', Math.max(...posti.map(alta)) + 'px');
    disponi();
  };
  const apri = (li) => {
    clearTimeout(attesa);
    if (li === aperto) return;
    aperto?.classList.remove('is-aperto');
    aperto = li;
    aperto?.classList.add('is-aperto');
    disponi();
  };
  chiudiDidascalia = () => apri(null);

  posti.forEach((li) => {
    const scheda = li.firstElementChild;
    let dito = false;
    li.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') apri(li); });
    li.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      clearTimeout(attesa);
      attesa = setTimeout(chiudiDidascalia, ATTESA_CHIUSURA);
    });
    // il fuoco che arriva da un clic o da un tocco non apre: ci pensano loro
    scheda.addEventListener('focus', () => { if (scheda.matches(':focus-visible')) apri(li); });
    scheda.addEventListener('pointerdown', (e) => { dito = e.pointerType === 'touch'; });
    scheda.addEventListener('click', (e) => {
      const tocco = dito;
      dito = false;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (tocco && li !== aperto) { e.preventDefault(); apri(li); return; }
      if (FERMO) return;
      e.preventDefault();
      passaggioCorto(li.querySelector('.still'), (pulisci) => apriSala(scheda.opera, scheda, pulisci));
    });
  });
  griglia.addEventListener('focusout', (e) => {
    if (e.target.matches(':focus-visible') && !griglia.contains(e.relatedTarget)) chiudiDidascalia();
  });
  new ResizeObserver(misura).observe(griglia);
  document.fonts?.ready.then(misura);
}

/* Il colore del corto per la didascalia (--titolo): quello della sua pagina
   (coloraCorto), o quello del suo lettering. Sul nero, in piccolo, un colore
   scuro non si leggerebbe: lo si schiarisce quanto basta. */
async function coloraDidascalia(o, li) {
  let colore = [o.colore, COLORI_LETTERING[o.codice]].find((c) => /^#[0-9a-f]{6}$/i.test(c || ''));
  if (!colore && !o.titolo_png && !o.titolo_font && /\.svg$/.test(TITOLI_GRAFICI.get(o.codice) || '')) {
    colore = await coloreTitolo(o.codice).catch(() => null);
  }
  if (!colore) return; // resta quello della Cortoteca
  if (luminosita(colore) < 0.02) { li.style.setProperty('--titolo', 'var(--chiaro)'); return; }
  // prima più acceso, fino al suo tono pieno, e solo poi verso il bianco
  const canali = [1, 3, 5].map((i) => parseInt(colore.slice(i, i + 2), 16));
  const massimo = 255 / Math.max(...canali);
  const esadecimale = (cc) => '#' + cc.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
  const toni = [];
  for (let q = 0; q <= 1; q += 0.05) toni.push(esadecimale(canali.map((c) => c * (1 + (massimo - 1) * q))));
  for (let q = 0.05; q <= 1; q += 0.05) toni.push(esadecimale(canali.map((c) => c * massimo + (255 - c * massimo) * q)));
  li.style.setProperty('--titolo', toni.find((t) => contrastoColNero(t) >= 3.6) || 'var(--chiaro)');
}

/* ---- Il passaggio dalla galleria al corto ----
   Il fotogramma si stacca e cresce fino al posto e alla misura dello schermo
   del corto (stessa larghezza del contenuto, sotto la barra), mentre intorno
   tutto si fa nero. Alla fine si apre la sala. */
function passaggioCorto(still, allaFine) {
  const r = still.getBoundingClientRect();
  const wrap = still.closest('.wrap').getBoundingClientRect();
  const arrivo = document.querySelector('.nav').offsetHeight + (innerWidth <= 639 ? 24 : 40);
  const scala = wrap.width / r.width;
  const raggio = parseFloat(getComputedStyle(still).borderTopLeftRadius) || 0;

  const velo = document.createElement('div');
  velo.className = 'passaggio';
  velo.style.background = getComputedStyle(document.documentElement).getPropertyValue('--nero-sala').trim() || '#000';
  document.body.append(velo);
  velo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURATA_PASSAGGIO * 0.6, easing: 'ease-out', fill: 'forwards' });

  const copia = still.cloneNode(true);
  copia.querySelector('.targa')?.remove();
  copia.classList.add('passaggio-corto');
  copia.setAttribute('aria-hidden', 'true');
  Object.assign(copia.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  document.body.append(copia);

  let partito = false;
  const vai = () => {
    if (partito) return;
    partito = true;
    allaFine(() => { copia.remove(); velo.remove(); });
  };
  setTimeout(vai, DURATA_PASSAGGIO + 200);
  copia.animate([
    { transform: 'none', borderRadius: raggio + 'px' },
    // il raggio cresce con la scala: lo si riduce perché all'arrivo sia quello dello schermo
    { transform: `translate(${wrap.left - r.left}px, ${arrivo - r.top}px) scale(${scala})`, borderRadius: (raggio / scala) + 'px' },
  ], { duration: DURATA_PASSAGGIO, easing: CURVA_PASSAGGIO, fill: 'forwards' }).finished.then(vai);
}

/* ---- La sala: il corto aperto dentro la Cortoteca ----
   Invece di cambiare pagina, la Cortoteca mostra la pagina del corto sopra
   la galleria, dove il passaggio ha lasciato il fotogramma. Il video
   parte solo col tasto play (corto.js). L'indirizzo diventa quello del corto (si può
   condividere e ricaricare); "indietro", la crocetta o Esc tornano alla
   galleria. */
let sala = null;
let titoloGalleria = document.title;

function apriSala(o, scheda, pulisci = () => {}, scriviIndirizzo = true) {
  if (sala) return;
  titoloGalleria = document.title;
  sala = document.getElementById('modello-corto').content.firstElementChild.cloneNode(true);
  sala.ritorno = scheda;
  document.body.append(sala);
  document.documentElement.classList.add('sala-aperta');
  mostraCorto(o, sala);
  sala.querySelector('.sala-corto__chiudi').addEventListener('click', () => history.back());
  if (scriviIndirizzo) history.pushState({ sala: o.codice }, '', schedaCortoteca(o));

  // Il fotogramma ingrandito resta sopra finché lo schermo della sala non è pronto
  const img = sala.querySelector('.schermo .cornice img');
  const pronto = img && img.decode ? img.decode().catch(() => {}) : Promise.resolve();
  Promise.race([pronto, new Promise((r) => setTimeout(r, 400))]).then(pulisci);
  sala.querySelector('.sala-corto__chiudi').focus({ preventScroll: true });
}

function chiudiSala() {
  if (!sala) return;
  const chiusa = sala;
  sala = null;
  // la sala che svanisce lascia libero il posto a una che si riapre subito
  chiusa.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  document.title = titoloGalleria;
  document.documentElement.classList.remove('sala-aperta');
  chiudiDidascalia();
  chiusa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FERMO ? 1 : 320, easing: 'ease-out', fill: 'forwards' })
    .finished.then(() => chiusa.remove());
  setTimeout(() => chiusa.remove(), 450); // di riserva, se l'animazione resta ferma
  if (chiusa.ritorno) chiusa.ritorno.focus({ preventScroll: true });
}

window.addEventListener('popstate', (e) => {
  if (sala && !(e.state && e.state.sala)) { chiudiSala(); return; }
  // Avanti dopo indietro: si riapre il corto, senza animazione
  if (!sala && e.state && e.state.sala) {
    const scheda = [...document.querySelectorAll('.scheda-corto')].find((s) => s.opera.codice === e.state.sala);
    if (scheda) apriSala(scheda.opera, scheda, undefined, false);
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sala) history.back(); });

document.addEventListener('DOMContentLoaded', avviaCortoteca);
