/* ==========================================================================
   CORTOTECA (cortoteca.html) — le opere dei soci in due viste, galleria e
   lista, con la ricerca, l'ordine (per anno, titolo o autore, nei due versi)
   e i filtri, streaming e partecipazione di CDL; il corto si apre nella sala, sopra la
   galleria, con la pagina del corto (corto.js). Si appoggia a dati.js,
   comune.js, occhietti.js, corto.js e occhi.js.
   La vista si può scegliere anche dall'indirizzo (?vista=galleria,
   ?vista=lista).
   ========================================================================== */

const alfabeto = (a, b) => a.localeCompare(b, 'it', { sensitivity: 'base', numeric: true });

/* ---- Gli strumenti ----
   Il meno testo possibile (richiesta dell'utente, 24 dicembre 2026): icone,
   e i due ordini scritti come si leggono, "2026 → 2024" e "A → Z". Il tasto
   dice l'ordine che dà; quello acceso, premuto di nuovo, si rovescia. Il nome
   di ogni tasto compare al passaggio (data-nota) e lo leggono i lettori di
   schermo (aria-label). Dove il passaggio non c'è (telefono e tablet) gli
   stessi tasti sono scritti a parole, nel pannello di "Filtri"; dappertutto,
   toccato uno strumento, una frase dice che cosa si sta guardando (25 dicembre
   2026). */
const DETTO_ORDINE = {
  anno: ['Dal più recente', 'Dal meno recente'],
  titolo: ['Dalla A alla Z', 'Dalla Z alla A'],
  autore: ['Per autore', 'Per autore, dalla Z'],
};
const ROVESCIA = '<svg class="rovescia" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 20V4M4 8l4-4 4 4M16 4v16M12 16l4 4 4-4"/></svg>';
const quanti = (n) => (n === 1 ? '1 corto' : `${n} corti`);

let pubblico = null; // gli occhi sotto il testo (platea, in occhietti.js)

async function avviaCortoteca() {
  pubblico = platea(document.querySelector('.intro-cortoteca'));
  const contenitore = document.getElementById('opere');
  const cerca = document.getElementById('db-search');
  const ordini = [...document.querySelectorAll('[data-ordine]')];
  const inStreaming = document.querySelector('[data-streaming]');
  const conCdl = document.querySelector('[data-cdl]');
  const azzera = document.querySelector('.azzera');
  const esito = document.querySelector('.esito');
  const filtri = document.getElementById('filtri');
  const tastoFiltri = document.querySelector('.tasto-filtri');
  const vedi = document.querySelector('.filtri__vedi');
  ordini.forEach((tasto) => tasto.insertAdjacentHTML('beforeend', '<span class="detto"></span>' + ROVESCIA));
  const richiesta = new URLSearchParams(location.search).get('vista');
  if (richiesta === 'galleria' || richiesta === 'lista') document.getElementById('vista-' + richiesta).checked = true;

  let opere = [];
  let ordine = 'anno';
  let streaming = false; // solo i corti che si possono guardare
  let cdl = false; // solo i corti con CDL, prodotti o in collaborazione
  // Il corto in evidenza (in_evidenza, scelto in gestione) apre la galleria,
  // grande quanto quattro; al primo strumento toccato, anche Azzera, torna
  // della sua misura e al suo posto fra gli altri
  let evidenza = true;
  // 1 dal più recente e dalla A, -1 al contrario. Ogni ordine ricorda il suo
  const versi = { anno: 1, titolo: 1, autore: 1 };
  const capi = { titolo: ['A', 'Z'] };

  const scriviStrumenti = () => {
    ordini.forEach((tasto) => {
      const nome = tasto.dataset.ordine;
      const dritto = versi[nome] > 0;
      if (capi[nome]) {
        const scritte = dritto ? capi[nome] : [...capi[nome]].reverse();
        tasto.querySelectorAll('.da-a > span').forEach((capo, i) => { capo.innerHTML = scritte[i]; });
      }
      tasto.setAttribute('aria-pressed', String(nome === ordine));
      const detto = DETTO_ORDINE[nome][dritto ? 0 : 1];
      tasto.querySelector('.detto').textContent = detto;
      tasto.setAttribute('aria-label', nome === 'titolo' ? `${detto}, per titolo` : detto);
    });
    inStreaming.setAttribute('aria-pressed', String(streaming));
    conCdl.setAttribute('aria-pressed', String(cdl));
    tastoFiltri.classList.toggle('is-acceso', streaming || cdl || ordine !== 'anno' || versi.anno < 0);
    // la pillola che scivola copia le scritte (preparaScelte, in comune.js)
    document.querySelectorAll('.scelte--ordine, .scelte--visione, .scelte--cdl').forEach((g) => g.dispatchEvent(new Event('change')));
  };

  // I due capi dell'ordine si scambiano di posto, passando uno sopra e uno sotto
  const incrocia = (tasto) => {
    if (FERMO) return;
    const copia = tasto.parentElement.querySelector(`.scelte__pillola .scelta:nth-child(${ordini.indexOf(tasto) + 1})`);
    [tasto, copia].forEach((dove) => {
      const [primo, ultimo] = dove ? dove.querySelectorAll('.da-a > span') : [];
      if (!ultimo) return;
      const salto = ultimo.offsetLeft - primo.offsetLeft;
      const modo = { duration: 380, easing: 'ease-in-out' };
      primo.animate([{ transform: `translate(${salto}px, 0)` }, { transform: `translate(${salto / 2}px, -9px)` }, { transform: 'none' }], modo);
      ultimo.animate([{ transform: `translate(${-salto}px, 0)` }, { transform: `translate(${-salto / 2}px, 9px)` }, { transform: 'none' }], modo);
    });
  };

  // "5 corti con CDL, dalla A alla Z": quanti sono e che cosa è acceso. Niente,
  // finché tutto è come all'inizio
  const scriviEsito = (n) => {
    vedi.textContent = n ? `Vedi ${quanti(n)}` : 'Nessun corto';
    const cercato = cerca.value.trim();
    const ordinati = ordine !== 'anno' || versi.anno < 0 ? DETTO_ORDINE[ordine][versi[ordine] > 0 ? 0 : 1] : '';
    if (!n || !(streaming || cdl || cercato || ordinati)) { esito.replaceChildren(); return; }
    const frase = document.createElement('span');
    frase.textContent = quanti(n) + (streaming ? ' in streaming' : '') + (cdl ? ' con CDL' : '')
      + (cercato ? ` per «${cercato}»` : '') + (ordinati ? ', ' + ordinati.charAt(0).toLowerCase() + ordinati.slice(1) : '');
    const togli = document.createElement('button');
    togli.type = 'button';
    togli.className = 'link';
    togli.textContent = 'Azzera';
    togli.addEventListener('click', () => azzera.click());
    esito.replaceChildren(frase, togli);
  };

  const disegna = () => {
    const parole = semplice(cerca.value).split(/\s+/).filter(Boolean);
    const vista = document.getElementById('vista-galleria').checked ? 'galleria' : 'lista';
    const scelte = opere.filter((o) =>
      (!streaming || streamingDisponibile(o))
      && (!cdl || o.produzione_cdl || o.collaborazione_cdl)
      && parole.every((p) => vociDi(o).some((v) => v.semplice.includes(p))));

    scriviEsito(scelte.length);
    pubblico.svuota();
    contenitore.replaceChildren();
    contenitore.dataset.vista = vista;
    if (!scelte.length) {
      const avviso = document.createElement('p');
      avviso.className = 'avviso';
      avviso.setAttribute('role', 'status');
      avviso.textContent = opere.length ? 'Nessun corto trovato.' : 'Le opere non si riescono a caricare. Riprova fra poco.';
      contenitore.append(avviso);
      if (opere.length) {
        const tutto = document.createElement('button');
        tutto.type = 'button';
        tutto.className = 'link';
        tutto.textContent = 'Mostra tutto';
        tutto.addEventListener('click', () => azzera.click());
        avviso.append(' ', tutto);
      }
      return;
    }
    const gruppi = ordinate(scelte, ordine, versi[ordine]);
    if (vista === 'lista') { listaConPalco(gruppi, contenitore, parole); return; }
    const primo = evidenza ? gruppi[0].opere.find((o) => o.in_evidenza) : null;
    if (primo) gruppi[0].opere = [primo, ...gruppi[0].opere.filter((o) => o !== primo)];
    galleriaAFuoco(gruppi, contenitore, parole, primo);
  };

  // Da uno strumento: se si era già scesi fra i corti, si torna al primo
  const ridisegna = () => {
    const prima = contenitore.querySelector('.posto--evidenza') ? posizioni(contenitore) : null;
    evidenza = false;
    disegna();
    const strumenti = document.querySelector('.strumenti');
    const inizio = strumenti.parentElement.getBoundingClientRect().top + (parseFloat(getComputedStyle(strumenti).marginTop) || 0);
    const barra = document.querySelector('.nav').offsetHeight;
    if (inizio < barra) window.scrollBy(0, inizio - barra);
    if (prima) rimetti(contenitore, prima);
  };

  ordini.forEach((tasto) => tasto.addEventListener('click', () => {
    const nome = tasto.dataset.ordine;
    const acceso = nome === ordine;
    if (acceso) versi[nome] = -versi[nome];
    ordine = nome;
    scriviStrumenti();
    if (acceso) incrocia(tasto);
    ridisegna();
  }));
  inStreaming.addEventListener('click', () => {
    streaming = !streaming;
    scriviStrumenti();
    ridisegna();
  });
  conCdl.addEventListener('click', () => {
    cdl = !cdl;
    scriviStrumenti();
    ridisegna();
  });
  // Azzera: ricerca, filtri e ordine come all'inizio (la vista resta). La
  // crocetta fa mezzo giro e si ritrova com'era
  azzera.addEventListener('click', () => {
    if (!FERMO) azzera.firstElementChild.animate([{ rotate: '0deg' }, { rotate: '180deg' }], { duration: 480, easing: CURVA_PASSAGGIO });
    cerca.value = '';
    streaming = false;
    cdl = false;
    ordine = 'anno';
    Object.keys(versi).forEach((nome) => { versi[nome] = 1; });
    scriviStrumenti();
    ridisegna();
  });
  document.querySelectorAll('input[name="vista"]').forEach((r) => r.addEventListener('change', ridisegna));
  cerca.addEventListener('input', ridisegna);

  // Il pannello dei filtri, dove c'è: si apre sopra i corti, che intanto
  // cambiano; lo chiudono "Vedi…", Esc e un tocco fuori, che non fa altro
  const apriFiltri = (si) => {
    filtri.classList.toggle('is-aperto', si);
    tastoFiltri.setAttribute('aria-expanded', String(si));
  };
  tastoFiltri.addEventListener('click', () => apriFiltri(!filtri.classList.contains('is-aperto')));
  vedi.addEventListener('click', () => { apriFiltri(false); tastoFiltri.focus({ preventScroll: true }); });
  document.addEventListener('click', (e) => {
    if (!filtri.classList.contains('is-aperto') || e.target.closest('.filtri, .tasto-filtri')) return;
    apriFiltri(false);
    if (!e.target.closest('.strumenti')) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !filtri.classList.contains('is-aperto')) return;
    apriFiltri(false);
    tastoFiltri.focus({ preventScroll: true });
  });

  try {
    opere = await caricaOpere();
  } catch (errore) {
    console.error(errore);
  }
  // Gli anni del tasto sono quelli dei corti che ci sono. Il secolo sta a
  // parte: dove lo spazio è poco diventa un apostrofo (cortoteca.css)
  const anni = opere.map((o) => Number(o.anno)).filter(Boolean);
  if (anni.length) {
    capi.anno = [Math.max(...anni), Math.min(...anni)].map((a) => `<span class="secolo">${String(a).slice(0, 2)}</span>${String(a).slice(2)}`);
    document.querySelector('[data-ordine="anno"] .da-a')?.classList.toggle('da-a--uno', capi.anno[0] === capi.anno[1]);
  }
  scriviStrumenti();
  disegna();
}

/* Quando il corto in evidenza torna della sua misura i corti scivolano dal
   posto di prima a quello nuovo, invece di cambiare di colpo */
function posizioni(contenitore) {
  return new Map([...contenitore.querySelectorAll('.scheda-corto')].map((s) => [s.opera.id, s.querySelector('.still').getBoundingClientRect()]));
}
function rimetti(contenitore, prima) {
  if (FERMO) return;
  contenitore.querySelectorAll('.galleria .scheda-corto').forEach((s) => {
    const da = prima.get(s.opera.id);
    if (!da) return;
    const a = s.getBoundingClientRect();
    const li = s.parentElement;
    li.classList.toggle('is-in-viaggio', da.width > a.width * 1.2);
    s.animate([
      { transformOrigin: '0 0', transform: `translate(${da.left - a.left}px, ${da.top - a.top}px) scale(${da.width / a.width}, ${da.height / a.height})` },
      { transformOrigin: '0 0', transform: 'none' },
    ], { duration: 620, easing: CURVA_PASSAGGIO }).finished.catch(() => {}).then(() => li.classList.remove('is-in-viaggio'));
  });
}

/* Le opere nell'ordine scelto, in gruppi: uno solo senza nome per anno e per
   titolo; per autore uno per ogni regista, col suo nome, e dentro i suoi corti
   dal più recente (un corto con due registi, separati da una virgola, sta con
   tutti e due). */
function ordinate(opere, ordine, verso) {
  if (ordine !== 'autore') {
    const confronto = ordine === 'anno' ? dallaPiuRecente : (a, b) => alfabeto(a.titolo, b.titolo);
    return [{ autore: null, opere: [...opere].sort((a, b) => verso * confronto(a, b)) }];
  }
  const gruppi = new Map();
  opere.forEach((o) => {
    const registi = String(o.regista || '').split(/\s*[,;]\s*/).filter(Boolean);
    (registi.length ? registi : ['Altri corti']).forEach((autore) => {
      const chiave = semplice(autore).trim();
      if (!gruppi.has(chiave)) gruppi.set(chiave, { autore: autore.trim(), opere: [] });
      gruppi.get(chiave).opere.push(o);
    });
  });
  gruppi.forEach((g) => g.opere.sort(dallaPiuRecente));
  return [...gruppi.values()].sort((a, b) => verso * alfabeto(a.autore, b.autore));
}

/* ---- La ricerca ----
   Cerca in tutto ciò che di un corto ha un nome: titolo, regia, generi, anno,
   produzione, troupe, attori e personaggi. Ogni voce tiene il ruolo; quelle
   senza ruolo si vedono già accanto al corto. */
const vociLette = new WeakMap();
function vociDi(o) {
  if (!vociLette.has(o)) {
    const nomi = (valore) => String(valore ?? '').split(/\s*[,;\n]\s*/).filter(Boolean);
    vociLette.set(o, [
      ...[o.titolo, o.regista, o.anno, ...(o.generi || [])].map((testo) => ({ testo })),
      ...[['Produzione', 'produzione'], ...CREDITI].flatMap(([ruolo, colonna]) => nomi(o[colonna]).map((testo) => ({ testo, ruolo: ruolo.toLowerCase() }))),
      ...(Array.isArray(o.altri_ruoli) ? o.altri_ruoli : []).flatMap((r) => nomi(r?.nome).map((testo) => ({ testo, ruolo: String(r.ruolo || 'troupe').toLowerCase() }))),
      ...(o.interpreti || []).map((i) => ({ testo: i.nome || '', ruolo: i.ruolo || 'cast', personaggio: i.ruolo || '' })),
    ].map((v) => ({ ...v, semplice: semplice(`${v.testo ?? ''} ${v.personaggio || ''}`) })));
  }
  return vociLette.get(o);
}

/* La riga di dati di un corto: regista (non sotto il suo nome), durata, anno.
   Se la ricerca l'ha trovato per qualcosa che non si
   vede, un nome della troupe o del cast, al posto del regista c'è quello:
   "Nome Cognome, montaggio". */
function rigaDati(o, parole, regista) {
  const voci = vociDi(o);
  const nascosta = parole.find((p) => !voci.some((v) => !v.ruolo && v.semplice.includes(p)));
  const trovata = nascosta && (voci.find((v) => v.ruolo && parole.every((p) => v.semplice.includes(p)))
    || voci.find((v) => v.ruolo && v.semplice.includes(nascosta)));
  return [
    trovata ? `${trovata.testo}, ${trovata.ruolo}` : regista && o.regista,
    durata(o), o.anno,
  ].filter(Boolean).join('\u00a0· '); // il punto resta in fondo alla riga, mai a capo
}

/* Come si presenta un corto, uguale sotto il fotogramma in galleria e nelle
   righe della lista: titolo e "Guarda" (nel suo colore in galleria e sulla
   riga attiva, coloraDidascalia), sotto i dati. */
function presenta(o, parole, regista) {
  return `
    <span class="didascalia__titolo">${esc(o.titolo)}</span>
    ${streamingDisponibile(o) || trailerDisponibile(o) ? `<span class="didascalia__guarda">${PLAY}${streamingDisponibile(o) ? 'Guarda' : 'Trailer'}</span>` : ''}
    <span class="didascalia__dati">${esc(rigaDati(o, parole, regista))}</span>`;
}

// Il nome dell'autore sopra i suoi corti, in tutte e due le viste
function testaAutore(autore) {
  const li = document.createElement('li');
  li.className = 'autore';
  li.innerHTML = `<h2>${esc(autore)}</h2>`;
  return li;
}

/* Vista a lista: i corti presentati come in galleria (presenta), nel colore
   della Cortoteca; quello su cui ci si trova prende il suo. A fianco, il
   fotogramma di quello su cui ci si trova, con l'alone del suo colore;
   sotto, il lettering, centrato e sempre della stessa larghezza, e la
   tagline. Resta fermo sotto la barra mentre la lista scorre (vedi
   cortoteca.css). */
function listaConPalco(gruppi, contenitore, parole) {
  contenitore.innerHTML = '<div class="grid"><ol class="righe span-5"></ol><div class="palco span-7 start-6"></div></div>';
  const elenco = contenitore.querySelector('.righe');
  const palco = contenitore.querySelector('.palco');
  const titoli = new Map(); // opera → il suo lettering, già ritagliato
  let attivo = null;

  const attiva = (o, li) => {
    if (li === attivo) return;
    attivo?.classList.remove('is-attivo');
    attivo = li;
    li.classList.add('is-attivo');
    // il colore può arrivare dopo (dall'SVG del titolo)
    li.colore.then(() => {
      if (li === attivo) ['--titolo', '--sul-titolo'].forEach((v) => palco.style.setProperty(v, li.style.getPropertyValue(v)));
    });
    palco.innerHTML = `
      <div class="palco__still">
        <a class="cornice palco__schermo" href="${esc(schedaCortoteca(o))}" tabindex="-1" aria-hidden="true"></a>
        <a class="palco__azione" href="${esc(schedaCortoteca(o))}">
          ${streamingDisponibile(o) ? PLAY + 'Guarda' : trailerDisponibile(o) ? PLAY + 'Trailer' : 'Informazioni' + FRECCIA_SU}
          <span class="sr-only">: ${esc(o.titolo)}</span>
        </a>
      </div>`;
    palco.querySelector('.cornice').append(nuovaImmagine(o.fotogramma));
    if (!titoli.has(o)) {
      const titolo = document.createElement('p');
      titolo.className = 'corto__titolo palco__titolo';
      titolo.setAttribute('aria-hidden', 'true'); // è già scritto nella riga
      coloraCorto(o, titolo);
      scriviTitolo(o, titolo);
      titoli.set(o, titolo);
    }
    const titolo = titoli.get(o);
    palco.append(titolo);
    if (o.tagline) palco.insertAdjacentHTML('beforeend', `<p class="palco__frase">${taglineInRighe(o.tagline)}</p>`);
    allargaTitolo(titolo);
    caratteriTitolo.get(o.codice)?.then(() => allargaTitolo(titolo), () => {});
  };

  gruppi.forEach(({ autore, opere }) => {
    if (autore) elenco.append(testaAutore(autore));
    opere.forEach((o) => {
      const li = document.createElement('li');
      li.innerHTML = `
      <a class="riga" href="${esc(schedaCortoteca(o))}">
        <span class="riga__mini"></span>
        <span class="riga__testo">${presenta(o, parole, !autore)}</span>
      </a>`;
      li.colore = coloraDidascalia(o, li);
      const riga = li.firstElementChild;
      riga.querySelector('.riga__mini').append(nuovaImmagine(o.fotogramma));
      riga.addEventListener('pointerenter', () => attiva(o, li));
      riga.addEventListener('focus', () => attiva(o, li));
      elenco.append(li);
    });
  });
  attiva(gruppi[0].opere[0], elenco.querySelector('.riga').parentElement);
}

/* Un titolo scritto (un corto senza lettering) prende la larghezza degli
   altri: il corpo si misura, fra 24 e 64 px; se è lungo va a capo */
function allargaTitolo(titolo) {
  if (!titolo.isConnected || titolo.querySelector('img')) return;
  const testo = titolo.firstElementChild || titolo;
  const riga = document.createRange();
  riga.selectNodeContents(testo);
  testo.style.whiteSpace = 'nowrap';
  titolo.style.fontSize = '40px';
  const largo = riga.getBoundingClientRect().width;
  if (largo) titolo.style.fontSize = Math.min(64, Math.max(24, 39 * titolo.clientWidth / largo)).toFixed(1) + 'px';
  testo.style.whiteSpace = '';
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
   Intanto, nella colonna di sinistra, spuntano gli occhi del suo genere
   (platea, in occhietti.js).
   Nell'ultimo posto della griglia, se è senza corto, due occhi guardano. */
const ATTESA_CHIUSURA = 140; // passando fra due corti non si chiude e riapre
let chiudiDidascalia = () => {};

function galleriaAFuoco(gruppi, contenitore, parole, evidenza = null) {
  const griglia = document.createElement('ul');
  griglia.className = 'galleria';
  gruppi.forEach(({ autore, opere }) => {
    if (autore) griglia.append(testaAutore(autore));
    opere.forEach((o) => {
      const li = document.createElement('li');
      li.className = 'posto';
      li.innerHTML = `
      <a class="scheda-corto" href="${esc(schedaCortoteca(o))}">
        <span class="still"><span class="cornice"></span><span class="targa" aria-hidden="true"></span></span>
        <span class="didascalia">${presenta(o, parole, !autore)}</span>
      </a>`;
      const still = li.querySelector('.still');
      still.querySelector('.cornice').append(nuovaImmagine(o.fotogramma));
      still.querySelector('.targa').append(titoloGrafico(o, { classe: 'targa__titolo' }) || titoloScritto(o, 'targa__titolo'));
      coloraDidascalia(o, li);
      if (o === evidenza) {
        li.classList.add('posto--evidenza');
        if (o.tagline) still.querySelector('.targa').insertAdjacentHTML('beforeend', `<span class="targa__frase">${taglineInRighe(o.tagline)}</span>`);
      }
      li.firstElementChild.opera = o;
      griglia.append(li);
    });
  });
  const vuoto = document.createElement('li');
  vuoto.className = 'galleria__vuoto';
  vuoto.setAttribute('aria-hidden', 'true');
  vuoto.innerHTML = '<span class="occhio-vivo" style="--x:38%;--y:46%;--d:19%"></span>'
    + '<span class="occhio-vivo" style="--x:63%;--y:60%;--d:12%"></span>';
  griglia.append(vuoto);
  contenitore.append(griglia);

  const posti = [...griglia.querySelectorAll('.posto')];
  const alta = (li) => li.querySelector('.didascalia').offsetHeight;
  let aperto = null;
  let attesa = 0;

  // La fila del corto aperto si allarga quanto la sua didascalia più alta:
  // scende ciò che comincia dove il corto finisce (quello in evidenza occupa
  // due file, e chi gli sta accanto resta fermo)
  const disponi = () => {
    const fondo = (li) => li.offsetTop + li.offsetHeight;
    const fine = aperto ? fondo(aperto) - 2 : Infinity;
    const vicini = posti.filter((li) => aperto && Math.abs(fondo(li) - fondo(aperto)) < 2);
    const giu = Math.max(0, ...vicini.map(alta));
    [...griglia.children].forEach((li) => li.style.setProperty('--giu', (li.offsetTop > fine ? giu : 0) + 'px'));
  };
  const misura = () => {
    if (!griglia.isConnected) return;
    const spazio = parseFloat(getComputedStyle(griglia).rowGap) || 0;
    // il posto vuoto c'è solo se l'ultima fila ne ha uno
    const ultimo = posti[posti.length - 1];
    vuoto.hidden = ultimo.offsetLeft + ultimo.offsetWidth > griglia.clientWidth - 4;
    // il fotogramma cresce, per lato, di due quinti dello spazio fra un corto e l'altro
    // (quello in evidenza degli stessi pixel, non della stessa proporzione)
    posti.forEach((li) => li.style.setProperty('--ingrandito', 1 + (spazio * 0.8) / (li.offsetWidth || 1)));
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
    if (!aperto) { pubblico.svuota(); return; }
    const r = aperto.getBoundingClientRect();
    pubblico.chiama(disegniGenere(aperto.firstElementChild.opera), r.top + r.height / 2);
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
      pubblico.svuota();
      passaggioCorto(li.querySelector('.still'), (pulisci) => apriSala(scheda.opera, scheda, pulisci));
    });
  });
  griglia.addEventListener('focusout', (e) => {
    if (e.target.matches(':focus-visible') && !griglia.contains(e.relatedTarget)) chiudiDidascalia();
  });
  misura();
  accendiOcchiVivi(vuoto);
  new ResizeObserver(misura).observe(griglia);
  document.fonts?.ready.then(misura);
  // i disegni dei generi che ci sono, pronti al primo passaggio (col dito non escono)
  if (PUNTATORE) new Set(posti.flatMap((li) => disegniGenere(li.firstElementChild.opera))).forEach((d) => leggiDisegno(d).catch(() => {}));
}

/* Il colore del corto per la didascalia (--titolo): quello della sua pagina
   (coloraCorto), o quello del suo lettering. Sul nero, in piccolo, un colore
   scuro non si leggerebbe: lo si schiarisce quanto basta. --sul-titolo è la
   scritta che si legge sopra quel colore (il tasto della lista). */
async function coloraDidascalia(o, li) {
  let colore = /^#[0-9a-f]{6}$/i.test(o.colore || '') ? o.colore : null;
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
  const scelto = toni.find((t) => contrastoColNero(t) >= 3.6);
  li.style.setProperty('--titolo', scelto || 'var(--chiaro)');
  if (scelto && contrastoColNero(scelto) < 4.5) li.style.setProperty('--sul-titolo', 'var(--chiaro)');
}

/* ---- Il passaggio dalla galleria al corto ----
   Il fotogramma si stacca e cresce fino al posto e alla misura dello schermo
   del corto (stessa larghezza del contenuto, sotto la barra), mentre intorno
   tutto si fa nero. Alla fine si apre la sala. Uno alla volta: il secondo
   clic di un doppio clic lascerebbe una copia sopra la sala. */
let cortoInVolo = false;
function passaggioCorto(still, allaFine) {
  if (cortoInVolo || sala) return;
  cortoInVolo = true;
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
  // Il corto in evidenza non è in 16:9: lo diventa mentre cresce
  const altezza = still.closest('.posto--evidenza') ? (r.width * 9) / 16 : r.height;
  copia.querySelector('.cornice').style.cssText = 'aspect-ratio: auto; height: 100%';
  document.body.append(copia);

  let partito = false;
  const vai = () => {
    if (partito) return;
    partito = true;
    cortoInVolo = false;
    allaFine(() => { copia.remove(); velo.remove(); });
  };
  setTimeout(vai, DURATA_PASSAGGIO + 200);
  copia.animate([
    { transform: 'none', height: r.height + 'px', borderRadius: raggio + 'px' },
    // il raggio cresce con la scala: lo si riduce perché all'arrivo sia quello dello schermo
    { transform: `translate(${wrap.left - r.left}px, ${arrivo - r.top}px) scale(${scala})`, height: altezza + 'px', borderRadius: (raggio / scala) + 'px' },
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
  if (sala) { pulisci(); return; }
  titoloGalleria = document.title;
  sala = document.getElementById('modello-corto').content.firstElementChild.cloneNode(true);
  sala.ritorno = scheda;
  document.body.append(sala);
  document.documentElement.classList.add('sala-aperta');
  mostraCorto(o, sala);
  sala.querySelector('.sala-corto__chiudi').addEventListener('click', chiudiConIndietro);
  if (scriviIndirizzo) history.pushState({ sala: o.codice }, '', schedaCortoteca(o));

  // Il fotogramma ingrandito resta sopra finché lo schermo della sala non è pronto
  const img = sala.querySelector('.schermo .cornice img');
  const pronto = img && img.decode ? img.decode().catch(() => {}) : Promise.resolve();
  Promise.race([pronto, new Promise((r) => setTimeout(r, 400))]).then(pulisci);
  sala.querySelector('.sala-corto__chiudi').focus({ preventScroll: true });
}

// La crocetta ed Esc tornano indietro una volta sola: la sala che svanisce si
// può ancora premere, e un secondo passo indietro uscirebbe dalla Cortoteca
function chiudiConIndietro() {
  if (!sala || sala.inChiusura) return;
  sala.inChiusura = true;
  history.back();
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
  if (sala) sala.inChiusura = false;
  // Avanti dopo indietro: si riapre il corto, senza animazione
  if (!sala && e.state && e.state.sala) {
    const scheda = [...document.querySelectorAll('.scheda-corto')].find((s) => s.opera.codice === e.state.sala);
    if (scheda) apriSala(scheda.opera, scheda, undefined, false);
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudiConIndietro(); });

document.addEventListener('DOMContentLoaded', avviaCortoteca);
