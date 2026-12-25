/* ==========================================================================
   LA PAGINA DEL CORTO — la riempie mostraCorto(), usata da opera.html e
   dalla sala della Cortoteca (lo stesso modello HTML, in una <template>).
   In alto lo schermo, la copertina: il fotogramma pulito; se il corto è in
   streaming lo schermo è anche il lettore. Sotto, a sinistra, il titolo
   (grafico se c'è), la tagline e la logline (la sinossi); a destra i dati.
   Poi le note di regia, per tutta la larghezza, il cast (personaggio e
   attore) e i crediti della troupe, un nome per riga, ognuno con l'occhietto
   dei mestieri (occhietti.js). Si appoggia a dati.js, comune.js e
   occhietti.js.
   ========================================================================== */

/* I crediti, nell'ordine in cui compaiono. La regia li apre anche se sta già
   nei dati accanto alla sinossi, dove resta la produzione. La chiave è la
   colonna di opere; i ruoli vuoti si saltano. Poi vengono i ruoli senza
   colonna (altri_ruoli), nel loro ordine. Il cast ha una sezione sua. La
   ricerca della Cortoteca guarda gli stessi ruoli. */
const CREDITI = [
  ['Regia', 'regista'],
  ['Produttore', 'produttore'],
  ['Fotografia', 'fotografia'],
  ['Sceneggiatura', 'sceneggiatura'],
  ['Montaggio', 'montaggio'],
  ['Trucco', 'trucco'],
  ['Costumi', 'costumi'],
  ['Scenografia', 'scenografia'],
  ['Colonna sonora', 'colonna_sonora'],
  ['Suono', 'suono'],
];

function pieno(valore) {
  return valore !== null && valore !== undefined && String(valore).trim() !== '';
}

// Il colore più usato nei tracciati dell'SVG del titolo (solo per le copie
// locali di TITOLI_GRAFICI: per gli altri corti c'è la colonna colore)
async function coloreTitolo(codice) {
  const testo = await fetch(`assets/img/film/titoli/${encodeURIComponent(codice)}.svg`).then((r) => r.text());
  const conta = {};
  (testo.match(/fill="(#[0-9a-fA-F]{6})"/g) || []).forEach((f) => {
    const c = f.slice(6, 13).toLowerCase();
    conta[c] = (conta[c] || 0) + 1;
  });
  return Object.keys(conta).sort((a, b) => conta[b] - conta[a])[0] || null;
}

// Luminosità percepita di un colore #rrggbb, da 0 (nero) a 1 (bianco)
function luminosita(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Contrasto WCAG fra un colore #rrggbb e il nero del sito (#1d1d1b)
function contrastoColNero(hex) {
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  return (lum(hex) + 0.05) / (lum('#1d1d1b') + 0.05);
}

/* Il colore della pagina del corto (--titolo, sulla radice della pagina o
   della sala): la colonna colore scelta in gestione; se manca, il colore
   del titolo grafico locale; se manca anche quello, il colore della Cortoteca del foglio.
   Un colore troppo scuro sul nero non si leggerebbe: diventa il chiaro.
   Sui pieni nel colore del corto (il tasto play, i pulsanti, la crocetta della
   sala) la scritta è nera, o chiara se col nero il contrasto è troppo
   basso (--sul-titolo). */
function coloraCorto(o, radice) {
  const applica = (c) => {
    if (!c) return;
    const leggibile = luminosita(c) > 0.12;
    radice.style.setProperty('--titolo', leggibile ? c : 'var(--chiaro)');
    radice.style.setProperty('--sul-titolo', leggibile && contrastoColNero(c) < 4.5 ? 'var(--chiaro)' : 'var(--nero)');
  };
  if (/^#[0-9a-f]{6}$/i.test(o.colore || '')) applica(o.colore.toLowerCase());
  else if (!o.titolo_png && !o.titolo_font && /\.svg$/.test(TITOLI_GRAFICI.get(o.codice) || '')) coloreTitolo(o.codice).then(applica).catch(console.error);
}

/* Il video sta su un altro servizio, che al caricamento riceve l'indirizzo IP
   e può salvare dati: prima serve il consenso di chi guarda. La domanda
   compare al primo play, sul nostro fotogramma, quando il lettore del servizio
   non c'è ancora; accettata, non torna per sei mesi (comune.js). "Non ora"
   vale quanto "Guarda", e lascia la pagina com'era. */
const SERVIZI_VIDEO = {
  YouTube: { privacy: 'https://policies.google.com/privacy?hl=it', termini: 'https://www.youtube.com/t/terms', di: 'di Google' },
  Vimeo: { privacy: 'https://vimeo.com/legal/privacy', termini: 'https://vimeo.com/legal/terms', di: 'di Vimeo' }
};

function chiediConsenso(schermo, servizio, accetta, rinuncia) {
  const { privacy, termini, di } = SERVIZI_VIDEO[servizio];
  const fuori = (href, testo) => `<a href="${href}" target="_blank" rel="noopener">${testo}</a>`;
  const domanda = document.createElement('div');
  domanda.className = 'consenso';
  domanda.tabIndex = -1;
  domanda.setAttribute('role', 'group');
  domanda.setAttribute('aria-labelledby', 'consenso-testo');
  domanda.innerHTML = `
    <p class="consenso__testo" id="consenso-testo">Il video arriva da ${servizio}, che riceve il tuo indirizzo IP e può salvare dati nel browser.</p>
    <div class="consenso__tasti">
      <button type="button" class="consenso__si">${PLAY}Guarda</button>
      <button type="button">Non ora</button>
    </div>
    <p class="consenso__nota">Vale per tutti i corti su ${servizio} per sei mesi. Puoi cambiare idea in fondo al sito.<br>${fuori(privacy, 'Privacy ' + di)} · ${fuori(termini, 'Termini')} · ${fuori('/assets/doc/informativa-sito-v1.pdf', 'La nostra informativa')}</p>`;
  const [si, no] = domanda.querySelectorAll('button');
  // I tasti compaiono sotto il puntatore di chi ha appena premuto play: il
  // secondo clic di un doppio clic non è una scelta
  const nata = performance.now();
  const scelta = (fai) => (e) => { if (e.detail < 2 && performance.now() - nata > 500) fai(); };
  si.addEventListener('click', scelta(accetta));
  no.addEventListener('click', scelta(rinuncia));
  // lo schermo sotto è un tasto, e nella sala Esc chiude il corto: qui dentro
  // clic e tastiera riguardano solo la domanda
  domanda.addEventListener('click', (e) => e.stopPropagation());
  domanda.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') rinuncia();
  });
  schermo.querySelector('.cornice').append(domanda);
  schermo.classList.add('is-chiede');
  // il fuoco sulla domanda, non su una delle due risposte
  domanda.focus({ preventScroll: true });
  return domanda;
}

/* Lo schermo del corto come lettore. Il fotogramma fa da copertina, col tasto
   play al centro; toccando lo schermo (o con Invio) copertina e tasto se ne
   vanno e parte il video. YouTube vieta qualsiasi elemento davanti al suo
   lettore, anche trasparente, e lo vuole di almeno 200 × 200 px (Required
   Minimum Functionality). Non parte mai da solo, nemmeno aperto dalla
   Cortoteca. Su Safari serve un secondo clic, sul play del servizio: ignora
   il nostro, perché il lettore nasce dopo. L'unico rimedio sarebbe caricarlo
   prima, al posto del nostro fotogramma, che invece deve restare (scelta
   dell'utente, 24 dicembre 2026). */
function lettore(schermo, embed, titolo, trailer = false) {
  const servizio = embed.includes('vimeo') ? 'Vimeo' : 'YouTube';
  const comeTasto = (si) => {
    if (si) {
      schermo.setAttribute('role', 'button');
      schermo.setAttribute('tabindex', '0');
      schermo.setAttribute('aria-label', (trailer ? 'Guarda il trailer di ' : 'Guarda ') + titolo);
    } else ['role', 'tabindex', 'aria-label'].forEach((a) => schermo.removeAttribute(a));
  };
  schermo.classList.add('schermo--lettore');
  comeTasto(true);
  // Un solo invito, il tasto al centro
  schermo.insertAdjacentHTML('beforeend', `<span class="schermo__play" aria-hidden="true">${PLAY}</span>`);
  // Non è il corto: lo si dice prima del clic
  if (trailer) schermo.insertAdjacentHTML('beforeend', '<span class="disco schermo__attesa">Trailer</span>');

  let domanda = null;
  let partito = false;
  const parti = () => {
    partito = true;
    const indirizzo = embed.replace('autoplay=0', 'autoplay=1') + (embed.includes('youtube') ? '&playsinline=1' : '');
    const video = document.createElement('iframe');
    video.title = trailer ? 'Trailer di ' + titolo : titolo;
    video.allow = 'autoplay; fullscreen; picture-in-picture';
    video.allowFullscreen = true;
    video.src = indirizzo;
    schermo.querySelectorAll('.cornice img, .schermo__play, .schermo__attesa, .consenso').forEach((el) => el.remove());
    schermo.classList.remove('is-chiede');
    schermo.classList.add('is-in-onda');
    schermo.querySelector('.cornice').append(video);
    comeTasto(false);
  };
  const avvia = () => {
    if (partito || domanda) return;
    if (consensoVideo(servizio)) { parti(); return; }
    comeTasto(false);
    domanda = chiediConsenso(schermo, servizio, () => {
      daiConsensoVideo(servizio);
      parti();
    }, () => {
      domanda.remove();
      domanda = null;
      schermo.classList.remove('is-chiede');
      comeTasto(true);
      schermo.focus({ preventScroll: true });
    });
  };
  schermo.addEventListener('click', avvia);
  schermo.addEventListener('keydown', (e) => {
    if (domanda || partito) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); avvia(); }
  });
}

/* La produzione nei dati del corto: dove c'è CDL (da sola, o fra più
   case separate da virgole) al posto della scritta va il marchio, alto
   quanto le maiuscole del testo accanto (vedi .logo--testo in opera.css) */
function vocePresentata(nome, valore) {
  if (!pieno(valore)) return '';
  const produttori = String(valore).split(/\s*,\s*/).filter(pieno)
    .map((c) => (/^CDL(\s+APS)?$/i.test(c) ? `<span class="logo logo--testo" role="img" aria-label="${esc(c)}"></span>` : esc(c)));
  return `<div><dt>${esc(nome)}</dt><dd>${produttori.join(', ')}</dd></div>`;
}

/* I marchi di Letterboxd (i tre punti) e IMDb (la targa gialla), disegnati
   qui come le altre icone del sito, per i collegamenti della pagina del corto */
const MARCHIO_LETTERBOXD = '<svg class="marchio-servizio" viewBox="0 0 46 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="#ff8000"/><circle cx="23" cy="9" r="8" fill="#00e054"/><circle cx="37" cy="9" r="8" fill="#40bcf4"/></svg>';
const MARCHIO_IMDB = '<svg class="marchio-servizio marchio-servizio--imdb" viewBox="0 0 64 32" aria-hidden="true"><rect width="64" height="32" rx="5" fill="#f5c518"/><text x="32" y="23" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="900" letter-spacing="-0.5" fill="#000">IMDb</text></svg>';

/* Il titolo sotto la copertina, e sotto il fotogramma della lista in
   Cortoteca: grafico (l'immagine ha il titolo come alt, ritagliata sul
   disegno), o scritto. Sul fondo nero il titolo grafico prende il colore del
   corto (--titolo) se l'opera ne ha uno, o diventa chiaro se il disegno è
   troppo scuro (vedi opera.css). */
function scriviTitolo(o, dove) {
  const grafica = titoloGrafico(o, { classe: 'corto__titolo-font', colora: false });
  if (grafica && grafica.tagName === 'IMG') {
    const riquadro = ritagliaTitolo(grafica);
    riquadro.classList.toggle('is-tinto', Boolean(coloreTitoloGrafico(o)));
    dove.replaceChildren(riquadro);
  } else if (grafica) dove.replaceChildren(grafica);
  else dove.textContent = o.titolo;
  dove.classList.toggle('corto__titolo--grafico', Boolean(grafica));
}

/* Riempie la pagina del corto. radice è dove si posa il colore del corto
   (il body della pagina, o la sala aperta dentro la Cortoteca). */
function mostraCorto(o, radice) {
  document.title = `${o.titolo} – CDL APS`;
  coloraCorto(o, radice);

  // Lo schermo: il fotogramma, senza scritte
  const schermo = document.getElementById('schermo');
  schermo.querySelector('.cornice').append(nuovaImmagine(o.fotogramma));
  scriviTitolo(o, document.getElementById('titolo-corto'));

  document.getElementById('corto-frase').innerHTML = taglineInRighe(o.tagline);
  document.getElementById('corto-sinossi').textContent = o.sinossi || '';

  // In streaming lo schermo è già il lettore, del corto o, finché non c'è,
  // del trailer; senza video lo schermo resta un'immagine, e dice "Streaming in arrivo" solo se il socio non ha
  // scelto la sola scheda (e mai con la Cortoteca in pausa)
  const embed = getEmbedUrl(o.video_url);
  if (embed) lettore(schermo, embed, o.titolo);
  else if (trailerDisponibile(o)) lettore(schermo, getEmbedUrl(o.trailer_url), o.titolo, true);
  else if (CORTOTECA_ATTIVA && !o.solo_scheda) schermo.insertAdjacentHTML('beforeend', '<span class="disco schermo__attesa">Streaming in arrivo</span>');

  // Letterboxd e IMDb, coi loro marchi: solo indirizzi web veri (IMDb solo
  // imdb.com, come vuole anche il database), i campi arrivano da un modulo
  const fuori = [];
  if (pieno(o.letterboxd_url) && /^https?:\/\//i.test(o.letterboxd_url)) {
    fuori.push(`<a class="btn btn--servizio" href="${esc(o.letterboxd_url)}" target="_blank" rel="noopener">${MARCHIO_LETTERBOXD}Letterboxd ${ESTERNO}</a>`);
  }
  if (pieno(o.imdb_url) && /^https:\/\/(www\.|m\.)?imdb\.com\//i.test(o.imdb_url)) {
    fuori.push(`<a class="btn btn--servizio" href="${esc(o.imdb_url)}" target="_blank" rel="noopener">${MARCHIO_IMDB}<span class="sr-only">IMDb</span>${ESTERNO}</a>`);
  }
  // Il tasto Condividi, che c'è anche senza Letterboxd e IMDb (condividi.js)
  const azioni = document.getElementById('corto-azioni');
  azioni.innerHTML = fuori.join('');
  if (typeof tastoCondividi === 'function') azioni.append(tastoCondividi(o));
  azioni.hidden = !azioni.children.length;

  const voce = (nome, valore, classe = '') => (pieno(valore) ? `<div${classe ? ` class="${classe}"` : ''}><dt>${esc(nome)}</dt><dd>${esc(valore)}</dd></div>` : '');
  document.getElementById('corto-dati').innerHTML = [
    voce('Regia', o.regista),
    voce('Anno', o.anno),
    voce('Genere', (o.generi || []).map((g) => g.charAt(0).toUpperCase() + g.slice(1)).join(', ')),
    voce('Durata', durata(o)),
    vocePresentata('Produzione', o.produzione),
  ].join('');
  document.getElementById('corto').hidden = false;

  // Le note di regia, un paragrafo per ogni a capo
  if (pieno(o.note_regia)) {
    document.getElementById('note-regia').innerHTML = o.note_regia.split(/\n+/).filter((p) => p.trim())
      .map((p) => `<p>${esc(p.trim())}</p>`).join('');
    document.getElementById('blocco-note').hidden = false;
  }

  // Cast e troupe: un nome per riga, senza virgole. Un ruolo con più nomi
  // (scritti nel modulo separati da virgole) diventa un elenco. Ogni voce
  // porta il disegno del suo mestiere (accendiMestieri, in occhietti.js)
  const elenco = (nome, nomi) => {
    const righe = nomi.filter(pieno);
    return righe.length ? `<div data-disegno="${disegnoMestiere(nome)}"><dt>${esc(nome)}</dt>${righe.map((n) => `<dd>${esc(n)}</dd>`).join('')}</div>` : '';
  };
  const nomi = (valore) => (pieno(valore) ? String(valore).split(/\s*[,;\n]\s*/) : []);
  const altri = (Array.isArray(o.altri_ruoli) ? o.altri_ruoli : [])
    .filter((r) => r && pieno(r.ruolo) && pieno(r.nome));
  const crediti = [
    ...CREDITI.map(([nome, colonna]) => elenco(nome, nomi(o[colonna]))),
    ...altri.map((r) => elenco(r.ruolo, nomi(r.nome))),
  ].join('');
  if (crediti) {
    document.getElementById('crediti').innerHTML = crediti;
    const blocco = document.getElementById('blocco-crediti');
    blocco.hidden = false;
    accendiMestieri(blocco);
  }

  // Il cast, come i crediti: sopra il personaggio, sotto l'attore, nell'ordine
  // scelto in gestione (posizione)
  const interpreti = (o.interpreti || []).filter((i) => i && pieno(i.nome));
  if (interpreti.length) {
    document.getElementById('cast').innerHTML = interpreti.map((i) =>
      `<div data-disegno="mestieri/cast">${pieno(i.ruolo) ? `<dt>${esc(i.ruolo)}</dt>` : '<dt class="sr-only">Interprete</dt>'}<dd>${esc(i.nome)}</dd></div>`).join('');
    const blocco = document.getElementById('blocco-cast');
    blocco.hidden = false;
    accendiMestieri(blocco);
  }
}
