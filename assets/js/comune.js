/* ==========================================================================
   COMUNE — funzioni che servono a tutte le pagine pubbliche: scritte
   adattate alla larghezza, occhi che seguono il puntatore,
   strisce che scorrono, schede, titolo grafico delle opere,
   passaggi animati fra una pagina e l'altra, strisce di foto delle serate.

   Va caricato dopo dati.js e prima dello script della pagina, che ne usa
   le funzioni. Le funzioni sono globali: niente moduli.
   ========================================================================== */

// Il play del sito (dicembre 2026), dal disegno del lettering della Cortoteca.
// Dove serve nell'HTML è ricopiato (home: i tasti che fanno ripartire)
const PLAY = '<svg viewBox="-61 -85.2 155 170.3" aria-hidden="true"><path d="M66 0-33 57.2V-57.2Z" fill="currentColor" stroke="currentColor" stroke-width="56" stroke-linejoin="round"/></svg>';
// → verso un elenco o un'altra pagina, ↗ per aprire un contenuto
const FRECCIA = '<svg class="freccia" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15"/><path d="m13 6 6 6-6 6"/></svg>';
const FRECCIA_SU = '<svg class="freccia" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';
// l'icona del link esterno: solo per ciò che porta fuori dal sito
const ESTERNO = '<svg class="freccia" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h6"/></svg>';
const CHIUDI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

// Movimento ridotto: niente passaggi animati, rullini fermi
const FERMO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Un puntatore vero (mouse o trackpad): senza, gli occhi seguono lo scorrimento
const PUNTATORE = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
// La curva e la durata di tutti i passaggi fra le pagine
const CURVA_PASSAGGIO = 'cubic-bezier(0.65, 0, 0.25, 1)';
const DURATA_PASSAGGIO = 820;

/* ---- Righe a tutta larghezza (.fit): si misura il testo a 100 px e si
   scala, restando un filo sotto la larghezza piena ---- */
function adatta() {
  document.querySelectorAll('.fit').forEach((riga) => {
    const testo = riga.querySelector('.fit-testo');
    // data-fermo: il corpo è già quello giusto (arriva da un'altra pagina)
    if (!testo || !riga.clientWidth || riga.dataset.fermo) return;
    if ('preciso' in riga.dataset) return adattaPreciso(riga, testo);
    riga.style.fontSize = '100px';
    const largo = testo.getBoundingClientRect().width;
    if (largo) riga.style.fontSize = (99.4 * riga.clientWidth / largo).toFixed(2) + 'px';
  });
  document.querySelectorAll('[data-uguali]').forEach(uguaglia);
}

/* ---- Righe a tutta larghezza misurate sull'inchiostro (.fit con
   data-preciso, i nomi dell'indice della home): non conta la scatola delle
   lettere ma il loro disegno, così righe con iniziali e finali diverse (la
   E, la P, la C) cominciano e finiscono esattamente ai margini. Dal
   carattere (a 100 px, su una tela) si leggono la larghezza della parola e
   lo spazio a sinistra della prima lettera e a destra dell'ultima. La
   spaziatura fra le lettere può arrivare fissa in px (ereditata dal titolo)
   o in em: la si legge a 100 e a 200 px, e conta solo fra una lettera e
   l'altra. ---- */
const tela = document.createElement('canvas').getContext('2d');

function adattaPreciso(riga, testo) {
  testo.style.marginLeft = '';
  const spazioA = (corpo) => {
    riga.style.fontSize = corpo + 'px';
    return parseFloat(getComputedStyle(testo).letterSpacing) || 0;
  };
  const s200 = spazioA(200);
  const s100 = spazioA(100);
  const stile = getComputedStyle(testo);
  const parola = stile.textTransform === 'uppercase' ? testo.textContent.toUpperCase() : testo.textContent;
  tela.font = `${stile.fontWeight} 100px ${stile.fontFamily}`;
  const prima = tela.measureText(parola[0]);
  const ultima = tela.measureText(parola[parola.length - 1]);
  const aSinistra = -prima.actualBoundingBoxLeft;
  const aDestra = ultima.width - ultima.actualBoundingBoxRight;
  // il disegno a 100 px senza spaziatura; la spaziatura vale a + b × corpo
  const disegno = tela.measureText(parola).width - aSinistra - aDestra;
  const b = (s200 - s100) / 100;
  const a = s100 - 100 * b;
  const fra = parola.length - 1;
  const corpo = (riga.clientWidth - fra * a) / (disegno / 100 + fra * b);
  if (!(corpo > 0)) return;
  riga.style.fontSize = corpo.toFixed(2) + 'px';
  testo.style.marginLeft = (-aSinistra * corpo / 100).toFixed(2) + 'px';
  // per uguaglia() e per il passaggio verso la pagina della sezione
  riga.dataset.pieno = corpo.toFixed(2);
  riga.dataset.sinistra = aSinistra / 100;
  riga.dataset.destra = aDestra / 100;
}

/* ---- Righe dello stesso corpo (data-uguali sul contenitore, i nomi
   dell'indice della home): tutte prendono il corpo della più lunga e il
   disegno delle lettere si centra nella riga. Un nome disegnato
   (data-lettering, la Cortoteca) è un SVG misurato in em: prende lo stesso
   corpo e si centra da solo. ---- */
function uguaglia(gruppo) {
  const righe = [...gruppo.querySelectorAll('.fit[data-preciso]')].filter((r) => r.dataset.pieno && !r.dataset.fermo);
  if (righe.length < 2) return;
  // Il disegno di ogni riga a un corpo dato, misurato nella pagina
  const disegno = (riga, corpo) => {
    const testo = riga.querySelector('.fit-testo');
    riga.style.fontSize = corpo.toFixed(2) + 'px';
    testo.style.marginLeft = '0px';
    return testo.getBoundingClientRect().width - (Number(riga.dataset.sinistra) + Number(riga.dataset.destra)) * corpo;
  };
  let corpo = Math.min(...righe.map((r) => Number(r.dataset.pieno)));
  // la stima dalla tela può sbagliare di qualche px: la riga più larga si
  // riporta esattamente alla misura (spaziatura in em, quindi in proporzione)
  const largo = Math.max(...righe.map((r) => disegno(r, corpo)));
  if (largo > 0) corpo *= righe[0].clientWidth / largo;
  righe.forEach((riga) => {
    const inchiostro = disegno(riga, corpo);
    const sinistra = riga.dataset.sinistra * corpo;
    riga.querySelector('.fit-testo').style.marginLeft = ((riga.clientWidth - inchiostro) / 2 - sinistra).toFixed(2) + 'px';
  });
  gruppo.querySelectorAll('.fit[data-lettering]').forEach((riga) => {
    riga.style.fontSize = corpo.toFixed(2) + 'px';
    const largoSvg = riga.querySelector('svg').getBoundingClientRect().width;
    // il corpo con cui il disegno riempie la riga, per il passaggio
    if (largoSvg) riga.dataset.pieno = (corpo * riga.clientWidth / largoSvg).toFixed(2);
  });
}

/* ---- Occhi della 404: la pupilla va verso il punto guardato; ogni tanto un
   battito. Quelli di home e Cortoteca stanno in occhi.js. ---- */
function guarda(x, y) {
  document.querySelectorAll('.occhio').forEach((occhio) => {
    const r = occhio.getBoundingClientRect();
    if (!r.width) return;
    const dx = x - (r.left + r.width / 2);
    const dy = y - (r.top + r.height / 2);
    const distanza = Math.hypot(dx, dy) || 1;
    const forza = Math.min(1, distanza / 140);
    occhio.style.setProperty('--px', (dx / distanza) * r.width * 0.2 * forza + 'px');
    occhio.style.setProperty('--py', (dy / distanza) * r.height * 0.2 * forza + 'px');
  });
}

function accendiOcchi() {
  if (!document.querySelector('.occhio')) return;
  guarda(window.innerWidth * 0.5, window.innerHeight * 1.2);
  if (FERMO) return;

  let attesa = false;
  const segui = (x, y) => {
    if (attesa) return;
    attesa = true;
    requestAnimationFrame(() => { guarda(x, y); attesa = false; });
  };
  window.addEventListener('pointermove', (e) => segui(e.clientX, e.clientY));
  document.addEventListener('focusin', (e) => {
    const r = e.target.getBoundingClientRect();
    segui(r.left + r.width / 2, r.top + r.height / 2);
  });
  // Senza puntatore gli occhi seguono lo scorrimento
  if (!PUNTATORE) {
    window.addEventListener('scroll', () => {
      segui(window.innerWidth * (0.5 + 0.45 * Math.sin(window.scrollY / 160)), window.innerHeight);
    }, { passive: true });
  }

  document.querySelectorAll('.occhio').forEach(battito);
}

// Ogni occhio sbatte la palpebra per conto suo, a intervalli irregolari
function battito(occhio) {
  if (FERMO) return;
  const batti = () => {
    if (!occhio.isConnected) return;
    occhio.classList.add('is-chiuso');
    setTimeout(() => occhio.classList.remove('is-chiuso'), 130);
    setTimeout(batti, 4500 + Math.random() * 7000);
  };
  setTimeout(batti, 3000 + Math.random() * 7000);
}

/* ---- Strisce che scorrono: il contenuto è raddoppiato perché il giro non
   abbia stacco (le copie sono nascoste ai lettori di schermo e fuori dal
   Tab); un pulsante le ferma ---- */
function preparaScorre(blocco) {
  const pista = blocco && blocco.querySelector('.scorre__pista');
  if (!pista || pista.dataset.pronta) return;
  Array.from(pista.children).forEach((figlio) => {
    const copia = figlio.cloneNode(true);
    // una copia non eredita il ripiego sull'originale: l'immagine si richiede
    const foto = figlio.querySelectorAll('img');
    copia.querySelectorAll('img').forEach((img, i) => {
      if (foto[i].richiesta) mostraImmagine(img, ...foto[i].richiesta);
    });
    copia.setAttribute('aria-hidden', 'true');
    copia.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
    if (copia.matches('a')) copia.setAttribute('tabindex', '-1');
    pista.append(copia);
  });
  pista.dataset.pronta = 'si';

  const pausa = blocco.querySelector('.scorre__pausa');
  if (!pausa) return;
  pausa.addEventListener('click', () => {
    const ferma = blocco.classList.toggle('is-ferma');
    pausa.setAttribute('aria-pressed', String(ferma));
  });
}

/* ---- Dati: piccole formule usate da più pagine ---- */
// misura: 'piccola' o 'grande', la versione leggera (LEGGERE in dati.js); senza, l'originale
function nuovaImmagine(percorso, alt, misura = null) {
  const img = document.createElement('img');
  img.alt = alt || '';
  // le foto degli eventi di prima stanno nel sito (assets/…), le altre nello spazio immagini
  if (immagineEvento(percorso)?.locale) img.src = percorso;
  else mostraImmagine(img, percorso, misura);
  return img;
}

// indirizzoOpera sta in dati.js: lo usa anche la gestione

// Le date degli eventi: un evento in arrivo può non averla ancora (vuota)
function dataLunga(giorno) {
  if (!giorno) return '';
  return new Date(giorno + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
}

function dataBreve(giorno) {
  if (!giorno) return '';
  return new Date(giorno + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '');
}

// Un testo per i confronti: minuscolo e senza accenti ("Relatività" → "relativita")
function semplice(testo) {
  return String(testo ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Durata in minuti, se l'opera ce l'ha: 10' (mai "min", scelta dell'utente)
function durata(opera) {
  const minuti = Number(opera.durata);
  return minuti > 0 ? `${minuti}'` : '';
}

/* ---- La tagline in righe: gli a capo sono solo quelli scritti nel campo
   con Invio, in gestione o nella proposta (la divisione automatica alla prima
   virgola l'utente l'ha tolta il 24 dicembre 2026). HTML già sicuro. ---- */
function taglineInRighe(tagline) {
  return String(tagline || '').split(/\r?\n/).map((r) => r.trim()).filter(Boolean).map(esc).join('<br>');
}

/* ---- Il titolo grafico di un'opera, nell'ordine:
   1. titolo_png: l'immagine nello spazio immagini di Supabase;
   2. titolo_font: il titolo scritto nel carattere del corto, caricato dallo
      stesso spazio;
   3. un file in assets/img/film/titoli/, solo per i codici di TITOLI_GRAFICI
      (gli SVG sono copie provvisorie, da ricaricare dalla gestione);
   4. nessuno: restituisce null e chi chiama scrive il titolo in Montserrat.
   Se l'immagine non arriva, al suo posto compare il titolo scritto.
   Se l'opera ha un colore (colonna colore, da gestione) il titolo grafico
   prende quel colore: l'immagine fa da maschera a un fondo pieno, così la
   forma resta quella del file (coloreTitoloGrafico in dati.js: in gestione si
   può scegliere di lasciarlo nei suoi colori). Con colora: false (Produzioni, che lo vuole
   nero) resta com'è. ---- */
// TITOLI_GRAFICI sta in dati.js: lo usa anche la vetrina della home (e la gestione)
const caratteriTitolo = new Map();

// Il titolo scritto, in Montserrat (o nel carattere del corto, vedi sotto)
function titoloScritto(opera, classe = '') {
  const span = document.createElement('span');
  if (classe) span.className = classe;
  span.textContent = opera.titolo;
  return span;
}

function titoloGrafico(opera, { classe = '', alt = opera.titolo, colora = true } = {}) {
  const colore = colora ? coloreTitoloGrafico(opera) : null;
  const testo = () => {
    const span = titoloScritto(opera, classe);
    if (colore) span.style.color = colore;
    return span;
  };
  // ripieghi: i file da provare, in ordine, se il primo non arriva
  const immagine = (src, ...ripieghi) => {
    const img = document.createElement('img');
    img.className = 'targa__grafica';
    img.alt = alt;
    const usa = (indirizzo) => {
      img.src = indirizzo;
      if (!colore) return;
      // il disegno esce dal riquadro, che resta della sua misura; resta il
      // fondo colorato, ritagliato dalla stessa immagine (come object-fit: contain)
      const maschera = `url(${JSON.stringify(indirizzo)}) center / contain no-repeat`;
      img.style.backgroundColor = colore;
      img.style.objectPosition = '-99999px 0';
      img.style.webkitMask = maschera;
      img.style.mask = maschera;
    };
    img.ripieghi = [...ripieghi]; // per la sonda di ritagliaTitolo
    img.addEventListener('error', () => {
      if (!ripieghi.length) { img.replaceWith(testo()); return; }
      usa(ripieghi.shift());
    });
    usa(src);
    return img;
  };
  if (opera.titolo_png) {
    return immagine(...[urlLeggera(opera.titolo_png, 'titolo'), urlImmagine(opera.titolo_png), urlRiserva(opera.titolo_png)].filter(Boolean));
  }
  if (opera.titolo_font) {
    const span = testo();
    span.classList.add('targa__font');
    caricaCarattereTitolo(opera)
      .then((famiglia) => { span.style.fontFamily = `"${famiglia}", var(--f-titoli)`; })
      .catch(() => span.classList.remove('targa__font'));
    return span;
  }
  const locale = titoloLocale(opera.codice);
  if (locale) return immagine(locale);
  return null;
}

/* ---- Il titolo grafico senza i margini vuoti del file: i PNG e gli SVG
   dei titoli hanno spesso molto spazio trasparente intorno, diverso da un
   corto all'altro, e a parità di riquadro i disegni verrebbero di misure
   diverse. Una copia dell'immagine, disegnata su una tela, dice dove sta
   il disegno; il riquadro (.titolo-ritagliato) prende le sue proporzioni e
   l'immagine vi si sposta dentro (components.css). L'altezza la dà --alto,
   messa dalla pagina. Dalla stessa lettura si sa se il disegno è scuro
   (is-scuro: su un fondo nero non si vedrebbe) e --disegno porta
   l'immagine, per chi la vuole usare come maschera e ricolorarla (la
   pagina del corto). Se la copia non si può leggere (un indirizzo senza
   CORS) il titolo resta com'è. ---- */
function ritagliaTitolo(img) {
  const riquadro = document.createElement('span');
  riquadro.className = 'titolo-ritagliato';
  const disegno = (src) => riquadro.style.setProperty('--disegno', `url(${JSON.stringify(src)})`);
  disegno(img.src);
  riquadro.append(img);
  const sonda = new Image();
  sonda.crossOrigin = 'anonymous';
  sonda.onload = () => {
    try {
      const scala = Math.min(1, 600 / Math.max(sonda.naturalWidth, sonda.naturalHeight));
      const w = Math.max(1, Math.round(sonda.naturalWidth * scala));
      const h = Math.max(1, Math.round(sonda.naturalHeight * scala));
      const tela = document.createElement('canvas');
      tela.width = w;
      tela.height = h;
      const ctx = tela.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(sonda, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);
      let x0 = w, y0 = h, x1 = -1, y1 = -1, luce = 0, pieni = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (data[i + 3] > 24) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
            luce += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
            pieni++;
          }
        }
      }
      if (x1 < 0) return;
      // la stessa soglia di coloraCorto (corto.js) per un colore che sul nero non si legge
      riquadro.classList.toggle('is-scuro', luce / pieni <= 0.12);
      const bw = (x1 + 1 - x0) / w;
      const bh = (y1 + 1 - y0) / h;
      if (bw > 0.97 && bh > 0.97) return; // già senza margini
      riquadro.style.setProperty('--l', (x0 / w).toFixed(4));
      riquadro.style.setProperty('--t', (y0 / h).toFixed(4));
      riquadro.style.setProperty('--w', bw.toFixed(4));
      riquadro.style.setProperty('--h', bh.toFixed(4));
      riquadro.style.setProperty('--rapporto', ((bw * w) / (bh * h)).toFixed(4));
      riquadro.classList.add('is-ritagliato');
    } catch (errore) { /* immagine non leggibile: resta com'è */ }
  };
  // se il file non arriva si provano gli stessi ripieghi dell'immagine
  const ripieghi = [...(img.ripieghi || [])];
  sonda.onerror = () => {
    if (!ripieghi.length) return;
    const ripiego = ripieghi.shift();
    disegno(new URL(ripiego, document.baseURI).href);
    sonda.src = ripiego;
  };
  sonda.src = img.src;
  return riquadro;
}

// Il carattere del titolo, caricato una volta sola per opera
function caricaCarattereTitolo(opera) {
  if (!caratteriTitolo.has(opera.codice)) {
    const famiglia = 'titolo-' + opera.codice.replace(/[^a-z0-9-]/gi, '');
    const carattere = new FontFace(famiglia, `url(${JSON.stringify(urlImmagine(opera.titolo_font))})`);
    caratteriTitolo.set(opera.codice, carattere.load().then((pronto) => {
      document.fonts.add(pronto);
      return famiglia;
    }));
  }
  return caratteriTitolo.get(opera.codice);
}

/* ---- Schede (Eventi, Produzioni): foto, e sotto il filo titolo e dati.
   Diventa un collegamento solo se ha un indirizzo. Con un logo (gli eventi)
   la scheda mostra il PNG coi suoi colori; se il logo non c'è, la foto. ---- */
// L'etichetta di un evento in arrivo (colonna in_arrivo), col pallino che pulsa
const ETICHETTA_IN_ARRIVO = '<span class="in-arrivo"><span class="rec" aria-hidden="true"></span>In arrivo</span>';

function schedaG({ titolo, dati, immagine, logo, tinta = null, href, arrivo = false }) {
  const li = document.createElement('li');
  const tag = href ? 'a' : 'div';
  li.innerHTML = `
    <${tag} class="scheda-g"${href ? ` href="${esc(href)}"` : ''}>
      <span class="cornice"></span>
      <span class="scheda-g__testo">
        <span class="scheda-g__titolo">${esc(titolo)}</span>
        <span class="scheda-g__dati">${arrivo ? ETICHETTA_IN_ARRIVO : ''}${esc(dati)}</span>
      </span>
    </${tag}>`;
  const cornice = li.querySelector('.cornice');
  if (logo) {
    // --ar (larghezza / altezza) ne regola la misura, vedi components.css
    cornice.classList.add('cornice--logo');
    const img = new Image();
    img.className = 'logo-evento';
    img.alt = '';
    // tinta: il logo è una sagoma in quel colore (vedi .logo-evento--tinta)
    if (tinta) {
      img.classList.add('logo-evento--tinta');
      img.style.setProperty('--tinta', tinta);
      img.style.setProperty('--marchio', `url("${new URL(logo, document.baseURI).href}")`);
    }
    img.onload = () => {
      img.style.setProperty('--ar', (img.naturalWidth / img.naturalHeight).toFixed(4));
      cornice.append(img);
    };
    img.onerror = () => {
      cornice.classList.remove('cornice--logo');
      cornice.append(nuovaImmagine(immagine, '', 'grande'));
    };
    img.src = logo;
  } else {
    cornice.append(nuovaImmagine(immagine, '', 'grande'));
  }
  return li;
}

/* Riempie un blocco di schede; senza schede il blocco resta nascosto */
function riempiSchede(id, schede) {
  const blocco = document.getElementById(id);
  blocco.querySelector('.schede').append(...schede.map(schedaG));
  blocco.hidden = schede.length === 0;
}

/* ---- Il passaggio dalla home a una sezione ----
   Al clic su un nome dell'indice il colore della sezione, che il passaggio
   del puntatore ha già acceso, si allarga fino a coprire lo schermo; il nome
   resta sopra e sale fin dove la pagina d'arrivo ha il suo titolo, alla
   stessa misura. Poi si cambia pagina: chi arriva trova il nome già lì. */
const COLORI_SEZIONE = {
  eventi: ['--blu', '--azzurro'],
  produzioni: ['--lilla', '--nero'],
  cortoteca: ['--nero-sala', '--cortoteca'],
};

// Con Netlify una pagina risponde anche senza ".html" (e la home anche come
// "/"): per confrontare due indirizzi si tolgono entrambe le cose
function percorsoPagina(indirizzo) {
  return indirizzo.replace(/\.html$/, '').replace(/\/index$/, '/');
}

function preparaPassaggi() {
  const indice = document.getElementById('indice');
  if (!indice) return;

  indice.querySelectorAll('.sezione').forEach((sezione) => {
    const nome = Object.keys(COLORI_SEZIONE).find((k) => sezione.classList.contains('sezione--' + k));
    const link = sezione.querySelector('.sezione__nome a');
    // Al passaggio del puntatore la pagina si comincia a caricare
    link.addEventListener('pointerenter', () => {
      if (document.querySelector(`link[rel="prefetch"][href="${link.href}"]`)) return;
      const pre = document.createElement('link');
      pre.rel = 'prefetch';
      pre.href = link.href;
      document.head.append(pre);
    }, { once: true });
    link.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (FERMO) return; // con il movimento ridotto si cambia pagina e basta
      e.preventDefault();
      passaggio(indice, link, COLORI_SEZIONE[nome]);
    });
  });
}

function passaggio(indice, link, [fondo, scritta]) {
  const stile = getComputedStyle(document.documentElement);
  const colore = stile.getPropertyValue(fondo).trim();
  const inchiostro = stile.getPropertyValue(scritta).trim();
  const r = indice.getBoundingClientRect();
  const alto = Math.max(0, r.top);
  const basso = Math.max(0, innerHeight - r.bottom);

  // Il velo parte dal rettangolo della sezione e si allarga a tutto lo schermo
  const velo = document.createElement('div');
  velo.className = 'passaggio';
  velo.style.background = colore;
  document.body.append(velo);
  velo.animate(
    [{ clipPath: `inset(${alto}px 0 ${basso}px 0)` }, { clipPath: 'inset(0 0 0 0)' }],
    { duration: DURATA_PASSAGGIO, easing: CURVA_PASSAGGIO, fill: 'forwards' });

  // Si cambia pagina alla fine dell'animazione; il timer è di riserva, se
  // l'animazione resta ferma (scheda in secondo piano)
  let partito = false;
  const vai = () => { if (!partito) { partito = true; location.href = link.href; } };
  setTimeout(vai, DURATA_PASSAGGIO + 200);

  // Il nome si stacca dalla pagina e sale dove lo aspetta la testata d'arrivo
  const titolo = link.closest('.sezione__nome');
  const t = titolo.getBoundingClientRect();
  const copia = titolo.cloneNode(true);
  copia.classList.add('passaggio__parola');
  Object.assign(copia.style, { left: t.left + 'px', top: t.top + 'px', width: t.width + 'px', color: getComputedStyle(titolo).color });
  document.body.append(copia);
  // Nell'indice i nomi hanno tutti lo stesso corpo, centrati: in volo il
  // nome si allarga a tutta la riga e va al margine, come nella testata
  const riga = titolo.querySelector('.fit');
  const pieno = Number(riga.dataset.pieno);
  const corpo = pieno ? pieno.toFixed(2) + 'px' : riga.style.fontSize;
  const volo = { duration: DURATA_PASSAGGIO, easing: CURVA_PASSAGGIO, fill: 'forwards' };
  const lettering = titolo.querySelector('.lettering');
  if (pieno) copia.querySelector('.fit').animate([{ fontSize: riga.style.fontSize }, { fontSize: corpo }], volo);
  if (pieno && lettering) {
    // arriva identico al lettering della Cortoteca: in cima alla riga, a occhi
    // aperti e con lo sguardo di lì (occhi.js)
    copia.querySelector('.lettering').animate([{ top: getComputedStyle(lettering).top }, { top: '0px' }], volo);
    accendiOcchiVivi(copia.querySelector('.lettering'), { volo: lettering });
  } else if (pieno) {
    copia.querySelector('.fit-testo').animate(
      [{ marginLeft: riga.querySelector('.fit-testo').style.marginLeft }, { marginLeft: (-riga.dataset.sinistra * pieno).toFixed(2) + 'px' }], volo);
  }
  // La pagina d'arrivo userà lo stesso corpo, senza aspettare di misurarlo
  try {
    sessionStorage.setItem('cdl-passaggio', JSON.stringify({
      pagina: percorsoPagina(new URL(link.href).pathname),
      corpo: lettering ? null : corpo, // il lettering si misura da solo
      larghezza: innerWidth,
    }));
  } catch (errore) { /* senza memoria di sessione si arriva lo stesso */ }
  const barra = document.querySelector('.nav').offsetHeight;
  const arrivo = barra + (innerWidth <= 639 ? 24 : 40);
  copia.animate(
    [{ transform: 'translateY(0)', color: copia.style.color }, { transform: `translateY(${arrivo - t.top}px)`, color: inchiostro }],
    { duration: DURATA_PASSAGGIO, easing: CURVA_PASSAGGIO, fill: 'forwards' })
    .finished.then(vai);
}

/* Arrivo da un passaggio: il titolo prende subito il corpo che aveva nella
   home e lo tiene finché i caratteri non sono pronti, così non si muove;
   barra e filo compaiono piano (vedi .da-passaggio in components.css).
   Gira appena lo script è letto, prima che la pagina si mostri. */
(function arrivo() {
  let dato = null;
  try {
    dato = JSON.parse(sessionStorage.getItem('cdl-passaggio'));
    sessionStorage.removeItem('cdl-passaggio');
  } catch (errore) { return; }
  if (!dato || dato.pagina !== percorsoPagina(location.pathname)) return;
  document.documentElement.classList.add('da-passaggio');
  const fit = document.querySelector('.parola .fit');
  if (!fit || Math.abs(dato.larghezza - innerWidth) > 1 || !dato.corpo) return;
  fit.style.fontSize = dato.corpo;
  fit.dataset.fermo = 'si';
  const libera = () => { delete fit.dataset.fermo; adatta(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(libera);
  else window.addEventListener('load', libera);
}());

/* Tornando indietro il browser può riaprire la pagina com'era al momento
   del clic: col velo del passaggio e l'immagine ingrandita. Il velo si
   dissolve, il resto torna com'era. */
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  document.querySelectorAll('.passaggio-corto, .passaggio__parola').forEach((el) => el.remove());
  document.querySelectorAll('.passaggio').forEach((velo) => {
    velo.getAnimations().forEach((a) => a.cancel());
    velo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FERMO ? 1 : 420, easing: 'ease-out', fill: 'forwards' })
      .finished.then(() => velo.remove());
  });
});

/* ---- Le strisce di foto delle serate (pagine degli eventi): le foto del
   post Instagram di ogni serata, alte quanto l'elenco accanto, si scorrono
   col dito, col trackpad, con le frecce della tastiera o coi due tasti, una
   foto alla volta. La linea dice quanto della striscia si è visto. ---- */
function preparaGiostre(radice) {
  radice.querySelectorAll('.giostra').forEach((giostra) => {
    if (giostra.dataset.pronta) return;
    giostra.dataset.pronta = 'si';
    const pista = giostra.querySelector('.giostra__pista');
    const linea = giostra.querySelector('.giostra__linea');
    const [prima, dopo] = giostra.querySelectorAll('.giostra__tasto');
    // Il passo è una foto più lo spazio fra due foto
    const passo = () => {
      const [a, b] = pista.querySelectorAll('img');
      return b ? b.offsetLeft - a.offsetLeft : pista.clientWidth;
    };
    const fine = () => pista.scrollWidth - pista.clientWidth;
    let meta = null;
    const aggiorna = () => {
      const x = pista.scrollLeft;
      if (meta !== null && Math.abs(x - Math.min(meta * passo(), fine())) < 2) meta = null; // arrivata
      linea.style.transform = `scaleX(${pista.scrollWidth ? (x + pista.clientWidth) / pista.scrollWidth : 1})`;
      prima.disabled = x < 2;
      dopo.disabled = x > fine() - 2;
    };
    // Verso una foto precisa: due clic di fila avanzano di due anche se il
    // primo scorrimento non è ancora finito
    const vai = (verso) => {
      const ultima = Math.ceil(fine() / passo());
      meta = Math.min(Math.max((meta ?? Math.round(pista.scrollLeft / passo())) + verso, 0), ultima);
      pista.scrollTo({ left: Math.min(meta * passo(), fine()), behavior: FERMO ? 'auto' : 'smooth' });
    };
    prima.addEventListener('click', () => vai(-1));
    dopo.addEventListener('click', () => vai(1));
    pista.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); vai(e.key === 'ArrowLeft' ? -1 : 1); }
    });
    pista.addEventListener('scroll', aggiorna, { passive: true });
    // le foto arrivano dopo, e la striscia cambia misura con la finestra
    new ResizeObserver(aggiorna).observe(pista);
    pista.querySelectorAll('img').forEach((img) => img.addEventListener('load', aggiorna, { once: true }));
    aggiorna();
  });
}

/* ---- Conto alla rovescia da videocassetta (la serata del 27.11.2026, nella
   sua pagina, nella sala e nel blocco in evidenza di Eventi):
   data-conto="<inizio ISO>" sull'elemento, data-conto-valore dove scrivere,
   data-dopo il testo che resta a serata finita. Fino all'inizio
   -GG:HH:MM:SS (senza secondi con il movimento ridotto), durante la serata
   LIVE, poi data-dopo. data-stato dice in che fase è, per il CSS. ---- */
const DURATA_SERATA = 6 * 3600 * 1000; // "22:00 – late": fino alle 4
function preparaConti(radice) {
  radice.querySelectorAll('[data-conto]').forEach((conto) => {
    if (conto.dataset.pronto) return;
    const inizio = Date.parse(conto.dataset.conto);
    const valore = conto.querySelector('[data-conto-valore]');
    if (Number.isNaN(inizio) || !valore) return;
    conto.dataset.pronto = 'si';
    const due = (n) => String(n).padStart(2, '0');
    const scrivi = () => {
      const ora = Date.now();
      if (ora >= inizio + DURATA_SERATA) {
        conto.dataset.stato = 'finito';
        valore.textContent = conto.dataset.dopo || '';
        return false;
      }
      if (ora >= inizio) {
        conto.dataset.stato = 'live';
        valore.textContent = 'LIVE';
        return true;
      }
      conto.dataset.stato = 'attesa';
      const s = Math.floor((inizio - ora) / 1000);
      const parti = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60];
      if (!FERMO) parti.push(s % 60);
      valore.textContent = '-' + parti.map(due).join(':');
      return true;
    };
    if (!scrivi()) return;
    const giro = setInterval(() => {
      // la sala chiusa porta via il suo conto: il giro si ferma
      if (!conto.isConnected || !scrivi()) clearInterval(giro);
    }, FERMO ? 30000 : 1000);
  });
}

/* ---- I video in loop delle pagine evento partono da soli e senza audio;
   con il movimento ridotto restano fermi sul loro poster ---- */
function preparaVideo(radice) {
  if (!FERMO) return;
  radice.querySelectorAll('video[autoplay]').forEach((video) => {
    video.removeAttribute('autoplay');
    video.pause();
  });
}

/* ---- I video della serata del 27.11.2026 (.iz-video): si scaricano e
   partono quando si vedono, si fermano quando escono dallo schermo. Il tasto
   li ferma e li fa ripartire, e chi li ha fermati li ritrova fermi; con il
   movimento ridotto partono solo dal tasto ---- */
function preparaNastri(radice) {
  const nastri = [...radice.querySelectorAll('.iz-video')].filter((n) => !n.dataset.pronto);
  if (!nastri.length) return;
  const voluto = new Map(nastri.map((n) => [n, !FERMO]));
  const inVista = new Set();
  const aggiorna = (nastro) => {
    const video = nastro.querySelector('video');
    video.muted = true;
    if (voluto.get(nastro) && inVista.has(nastro)) video.play().catch(() => {}); // il browser può rifiutare
    else video.pause();
  };
  const occhio = new IntersectionObserver((voci) => voci.forEach((v) => {
    if (v.isIntersecting) inVista.add(v.target); else inVista.delete(v.target);
    aggiorna(v.target);
  }), { rootMargin: '15% 0px' });
  nastri.forEach((nastro) => {
    nastro.dataset.pronto = 'si';
    const video = nastro.querySelector('video');
    const tasto = nastro.querySelector('.iz-video__tasto');
    const scrivi = () => {
      nastro.classList.toggle('is-attivo', !video.paused);
      tasto.setAttribute('aria-label', `${video.paused ? 'Fai partire' : 'Ferma'} il video: ${video.getAttribute('aria-label')}`);
    };
    video.addEventListener('play', scrivi);
    video.addEventListener('pause', scrivi);
    tasto.addEventListener('click', () => { voluto.set(nastro, video.paused); inVista.add(nastro); aggiorna(nastro); });
    occhio.observe(nastro);
  });
}

/* ---- Scelte a pillole (.scelte: gli strumenti della Cortoteca): la
   pillola scivola dalla scelta di prima a quella nuova. Sopra le scelte va
   una loro copia a colori invertiti (aria-hidden, senza clic), ritagliata
   con clip-path sulla scelta accesa; le regole in components.css. Una scelta
   è l'etichetta di un radio o un tasto con aria-pressed: coi tasti può non
   essercene nessuna accesa, e chi li cambia (anche solo la scritta) manda un
   evento change al gruppo. ---- */
function preparaScelte(radice = document) {
  radice.querySelectorAll('.scelte').forEach((gruppo) => {
    if (gruppo.classList.contains('con-pillola')) return;
    const etichette = [...gruppo.querySelectorAll(':scope > .scelta')];
    const accesa = (e) => (e.htmlFor ? document.getElementById(e.htmlFor)?.checked : e.getAttribute('aria-pressed') === 'true');
    if (!etichette.length || etichette.some((e) => e.htmlFor && !document.getElementById(e.htmlFor))) return;
    const pillola = document.createElement('div');
    pillola.className = 'scelte__pillola';
    pillola.setAttribute('aria-hidden', 'true');
    const copie = etichette.map((e) => {
      const copia = document.createElement('span');
      copia.className = e.className;
      pillola.append(copia);
      return copia;
    });
    gruppo.append(pillola);
    gruppo.classList.add('con-pillola');

    let attuale = -1;
    const posa = (anima) => {
      copie.forEach((copia, n) => { if (copia.innerHTML !== etichette[n].innerHTML) copia.innerHTML = etichette[n].innerHTML; });
      const i = etichette.findIndex(accesa);
      pillola.classList.toggle('is-spenta', i < 0);
      if (i < 0) { attuale = -1; return; }
      // la prima che si accende compare al suo posto, senza scivolare
      if (!anima || attuale < 0) pillola.classList.remove('verso-destra', 'verso-sinistra');
      else if (i !== attuale) {
        pillola.classList.toggle('verso-destra', i > attuale);
        pillola.classList.toggle('verso-sinistra', i < attuale);
      }
      attuale = i;
      const box = pillola.getBoundingClientRect();
      const r = etichette[i].getBoundingClientRect();
      if (!box.width) return; // gruppo nascosto: ci pensa l'osservatore quando ricompare
      pillola.style.setProperty('--pillola-sx', r.left - box.left + 'px');
      pillola.style.setProperty('--pillola-dx', box.right - r.right + 'px');
    };
    gruppo.addEventListener('change', () => posa(true));
    // carattere arrivato, finestra cambiata, scelta rimessa dal browser
    // (indietro, ?vista= nell'indirizzo): la pillola si posa senza scivolare
    new ResizeObserver(() => posa(false)).observe(gruppo);
    window.addEventListener('pageshow', () => posa(false));
    posa(false);
  });
}

/* ---- Il consenso ai video di YouTube e Vimeo, chiesto al primo play
   (chiediConsenso in corto.js): vale per tutti i corti di quel servizio, per
   sei mesi, su questo browser. Chi l'ha dato trova nel piede, accanto a
   Privacy, la voce per toglierlo (informativa del sito, punto 4). ---- */
const CONSENSO_VIDEO = 'cdl-consenso-video';
const DURATA_CONSENSO = 183 * 864e5;
let consensiVideo = null; // solo se il browser non fa salvare: vale finché la pagina è aperta

// Si rilegge ogni volta: il consenso può essere stato tolto in un'altra scheda
function leggiConsensiVideo() {
  if (consensiVideo) return consensiVideo;
  try { return JSON.parse(localStorage.getItem(CONSENSO_VIDEO)) || {}; } catch { return {}; }
}

function consensoVideo(servizio) {
  const quando = Number(leggiConsensiVideo()[servizio]);
  return quando > 0 && Date.now() - quando < DURATA_CONSENSO;
}

function daiConsensoVideo(servizio) {
  const scelte = { ...leggiConsensiVideo(), [servizio]: Date.now() };
  try { localStorage.setItem(CONSENSO_VIDEO, JSON.stringify(scelte)); } catch { consensiVideo = scelte; }
  voceConsensoVideo();
}

function togliConsensoVideo() {
  consensiVideo = null;
  try { localStorage.removeItem(CONSENSO_VIDEO); } catch { /* non c'era niente di salvato */ }
}

function voceConsensoVideo() {
  document.getElementById('togli-consenso')?.remove();
  const privacy = document.querySelector('.piede__collegamenti a[href*="informativa-sito"]');
  if (!privacy || !['YouTube', 'Vimeo'].some(consensoVideo)) return;
  const voce = document.createElement('li');
  voce.id = 'togli-consenso';
  voce.innerHTML = '<button type="button">Togli il consenso ai video</button>';
  voce.firstElementChild.addEventListener('click', () => {
    togliConsensoVideo();
    voce.innerHTML = '<span role="status">Consenso tolto: te lo richiediamo al prossimo play</span>';
  });
  privacy.closest('li').after(voce);
}

document.addEventListener('DOMContentLoaded', () => {
  adatta();
  voceConsensoVideo();
  preparaScelte();
  window.addEventListener('resize', adatta);
  window.addEventListener('load', adatta);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(adatta);
  accendiOcchi();
  // Pagina di un evento aperta da sola: la galleria scorre di continuo,
  // come quando si apre dentro Eventi
  if (document.body.classList.contains('pagina-evento')) {
    document.querySelectorAll('.rullino').forEach(preparaScorre);
    preparaGiostre(document);
    preparaConti(document);
    preparaVideo(document);
    preparaNastri(document);
  }
});

/* Caselle "dopo lettura" (informativa privacy, statuto): una casella con
   data-dopo-lettura="<id del link>" si spunta solo dopo aver aperto quel
   link. Non è disabilitata (una casella disabilitata non viene controllata
   dal browser, e il modulo partirebbe senza): finché il link non è stato
   aperto il clic sulla casella non ha effetto e la nota sotto dice perché.
   Lo fa lo script, non l'HTML: senza JavaScript la casella funziona come
   una casella qualsiasi. La nota si può cambiare con data-nota-lettura. */
function caselleDopoLettura(radice = document) {
  radice.querySelectorAll('input[type="checkbox"][data-dopo-lettura]').forEach((casella) => {
    const link = document.getElementById(casella.dataset.dopoLettura);
    if (!link) return;
    const nota = document.createElement('small');
    nota.className = 'modulo__nota-lettura';
    nota.id = link.id + '-nota';
    nota.textContent = casella.dataset.notaLettura || 'Apri il documento per poter spuntare la casella.';
    (casella.closest('label')?.querySelector('span') || casella.parentElement).append(nota);
    casella.setAttribute('aria-disabled', 'true');
    casella.setAttribute('aria-describedby', nota.id);

    // Una spunta rimessa dal browser ricaricando la pagina (Firefox) non
    // vale: il documento va riaperto in questa pagina
    casella.checked = false;
    let aperto = false;
    casella.addEventListener('click', (e) => {
      if (aperto) return;
      e.preventDefault();
      nota.classList.add('is-evidente');
    });
    const apri = () => {
      if (aperto) return;
      aperto = true;
      casella.removeAttribute('aria-disabled');
      casella.removeAttribute('aria-describedby');
      nota.remove();
    };
    link.addEventListener('click', apri);
    link.addEventListener('auxclick', apri);
  });
}

/* Le pagine con <base href="/"> (eventi.html ed evento.html, che stanno
   anche a /eventi/<codice>): lì un collegamento "#top" porterebbe alla home,
   perché si risolve rispetto alla radice. Resta nella pagina. */
if (document.querySelector('base')) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    location.hash = a.getAttribute('href');
  });
}
