/* ==========================================================================
   CONDIVIDI — il tasto "Condividi" nella pagina del corto: compone una
   grafica 1080 × 1920 per le storie di Instagram e la passa al telefono.
   Una sala buia: il fotogramma è lo schermo acceso; le sedie hanno il colore
   del corto; sotto lo schermo il titolo (grafico se c'è), la regia, generi, anno e
   durata; in platea un occhietto per genere, e in fondo il lettering della
   Cortoteca con gli stessi occhi al posto delle O. Tutto dai dati del corto:
   un'opera nuova ha la sua grafica senza fare niente.

   Un sito non può aprire da solo le storie con un'immagine già dentro: lo
   possono fare solo le app. Dal telefono si apre quindi il pannello di
   condivisione, dove si tocca Instagram; dove il pannello non c'è (computer,
   browser interni alle app) si apre un riquadro con l'immagine da scaricare.

   Si appoggia a dati.js, comune.js, occhietti.js e corto.js, che lo chiama
   (tastoCondividi, in mostraCorto). Va caricato prima di opera.js e
   cortoteca.js.
   ========================================================================== */

const STORIA = { l: 1080, a: 1920, lato: 60 };
const INDIRIZZO_CORTOTECA = 'cdlaps.com/cortoteca'; // scritto in fondo alla grafica
const ARANCIO = '#ff751f';
const CHIARO = '#f7f7f7';

/* Il momento del gesto in cui fermare ogni disegno, in ms: quello che si
   capisce meglio da fermo. Un genere che non c'è sta all'inizio del suo gesto. */
const POSE = {
  thriller: 1080, drammatico: 1650, 'commedia-3': 320, romantico: 104, mistero: 2680, noir: 2900,
  azione: 300, fantascienza: 160, fantasy: 900, animazione: 700, musical: 600, western: 1900,
  documentario: 2000, sportivo: 560, famiglia: 2220,
};

// Il lettering della Cortoteca senza le O, che sono i due occhi: [x, tracciato]
const LETTERE_CORTOTECA = (() => {
  const C = 'M278.5 0H431A20 20 0 0 1 451 20V225A20 20 0 0 1 431 245H338A34 34 0 0 0 338 313H431A20 20 0 0 1 451 333V537A20 20 0 0 1 431 557H278.5A278.5 278.5 0 0 1 278.5 0Z';
  const R = 'M20 0H318A130 130 0 0 1 408 224A28 28 0 0 0 408 266A150 150 0 0 1 456 380V537A20 20 0 0 1 436 557H282A20 20 0 0 1 262 537V434A34 34 0 0 0 194 434V537A20 20 0 0 1 174 557H20A20 20 0 0 1 0 537V20A20 20 0 0 1 20 0ZM186 200A42 42 0 1 0 270 200A42 42 0 1 0 186 200Z';
  const T = 'M20 0H476A20 20 0 0 1 496 20V188A20 20 0 0 1 476 208H382A20 20 0 0 0 362 228V537A20 20 0 0 1 342 557H154A20 20 0 0 1 134 537V228A20 20 0 0 0 114 208H20A20 20 0 0 1 0 188V20A20 20 0 0 1 20 0Z';
  const E = 'M20 0H436A20 20 0 0 1 456 20V120A20 20 0 0 1 436 140H262A34 34 0 0 0 262 208H418A20 20 0 0 1 438 228V329A20 20 0 0 1 418 349H262A34 34 0 0 0 262 417H436A20 20 0 0 1 456 437V537A20 20 0 0 1 436 557H200A200 200 0 0 1 0 357V20A20 20 0 0 1 20 0Z';
  const A = 'M262 -3A262 262 0 0 1 524 259V537A20 20 0 0 1 504 557H316A20 20 0 0 1 296 537V434A34 34 0 0 0 228 434V537A20 20 0 0 1 208 557H20A20 20 0 0 1 0 537V259A262 262 0 0 1 262 -3ZM220 200A42 42 0 1 0 304 200A42 42 0 1 0 220 200Z';
  return [[0, C], [1064, R], [1546, T], [2633, T], [3161, E], [3641, C], [4128, A]];
})();
const O_CORTOTECA = [762.5, 2337.5]; // i centri delle due O, a 278.5 dall'alto
const LARGO_LETTERING = 4652;

/* ---- I pezzi ---- */
function caricaPerTela(src) {
  return new Promise((si, no) => {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // senza, la tela non si può più esportare
    img.onload = () => si(img);
    img.onerror = () => no(new Error('Immagine non caricata: ' + src.slice(0, 120)));
    img.src = src;
  });
}

// Il fotogramma: lo spazio immagini, poi la copia nel sito (come mostraImmagine)
async function fotogrammaPerTela(percorso) {
  if (!percorso) return null;
  const locale = urlImmagineLocale(percorso);
  const riserva = urlRiserva(percorso);
  return caricaPerTela(urlImmagine(percorso))
    .catch((errore) => { if (!riserva) throw errore; return caricaPerTela(riserva); })
    .catch(() => (locale ? caricaPerTela(locale) : null))
    .catch(() => null);
}

/* Un occhietto fermo, come immagine. Il disegno va per un attimo nella
   pagina, in uno shadow root (così i nomi del file non si confondono con gli
   altri e "riduci movimento" non lo ferma nella posa sbagliata), si porta al
   momento scelto e si scrivono nel disegno i valori di quell'istante. */
async function occhioFermo(percorso, istante) {
  const risposta = await fetch(`assets/img/occhietti/${percorso}.svg`);
  if (!risposta.ok) throw new Error('Disegno non trovato: ' + percorso);
  const casa = document.createElement('div');
  casa.setAttribute('aria-hidden', 'true');
  casa.style.cssText = 'position:fixed;left:-2000px;top:0;width:660px;height:700px;pointer-events:none';
  const dentro = casa.attachShadow({ mode: 'open' });
  dentro.innerHTML = (await risposta.text()).replace(/@media[^{]*\{[^{}]*\{[^{}]*\}\s*\}/g, '');
  document.body.append(casa);
  try {
    const svg = dentro.querySelector('svg');
    const moti = [...svg.querySelectorAll('*')].flatMap((el) => (el.getAnimations ? el.getAnimations() : []));
    moti.forEach((a) => { a.pause(); a.currentTime = istante; });
    const valori = moti.flatMap((a) => {
      const el = a.effect.target;
      const stile = getComputedStyle(el);
      const nomi = new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)));
      ['offset', 'computedOffset', 'easing', 'composite'].forEach((n) => nomi.delete(n));
      return [...nomi].map((n) => [el, n, stile[n]]);
    });
    valori.forEach(([el, nome, valore]) => { el.style[nome] = valore; });
    svg.querySelectorAll('style').forEach((s) => s.remove());
    svg.setAttribute('width', 660);
    svg.setAttribute('height', 700);
    return await caricaPerTela('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg)));
  } finally {
    casa.remove();
  }
}

/* Gli occhi del corto: uno per ogni genere riconosciuto, al massimo tre */
function occhiCorto(o) {
  return Promise.all(disegniGenere(o).slice(0, 3).map((d) => occhioFermo(d, POSE[d.replace('generi/', '')] ?? 0)));
}

// Tutti i disegni hanno il disco (raggio 281.5) nell'origine del loro riquadro
function disegnaOcchio(ctx, occhio, x, y, raggio) {
  const s = raggio / 281.5;
  ctx.drawImage(occhio, x - 330 * s, y - 340 * s, 660 * s, 700 * s);
}

// Il colore del corto, con le stesse regole della sua pagina (coloraCorto).
// Sul telefono un rosso scuro sul nero si perde: si accende quanto basta
async function coloreStoria(o) {
  let c = /^#[0-9a-f]{6}$/i.test(o.colore || '') ? o.colore : null;
  if (!c && !o.titolo_png && !o.titolo_font && /\.svg$/.test(TITOLI_GRAFICI.get(o.codice) || '')) {
    c = await coloreTitolo(o.codice).catch(() => null);
  }
  if (!c) return ARANCIO;
  if (luminosita(c) <= 0.12) return CHIARO;
  const canali = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const massimo = 255 / Math.max(...canali);
  for (let q = 1; q < massimo && contrastoColNero(c) < 3.2; q += 0.05) {
    c = '#' + canali.map((v) => Math.round(v * Math.min(q, massimo)).toString(16).padStart(2, '0')).join('');
  }
  return c;
}

/* Il titolo grafico su una tela sua, senza i margini trasparenti e nel
   colore del corto (se non tiene i suoi). null se il corto non ne ha uno. */
async function titoloPerTela(o, colore) {
  const src = letteringOpera(o);
  const img = src ? await caricaPerTela(src)
    .catch(() => (o.titolo_png ? caricaPerTela(urlImmagine(o.titolo_png)) : null)) // senza la versione leggera
    .catch(() => caricaPerTela(urlRiserva(o.titolo_png) || ''))
    .catch(() => null) : null;
  if (!img || !img.naturalWidth) return null;
  const scala = Math.min(/\.svg$/.test(src) ? 4 : 1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.round(img.naturalWidth * scala));
  tela.height = Math.max(1, Math.round(img.naturalHeight * scala));
  const ctx = tela.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, tela.width, tela.height);
  const { data } = ctx.getImageData(0, 0, tela.width, tela.height);
  let x0 = tela.width, y0 = tela.height, x1 = -1, y1 = -1, luce = 0, pieni = 0;
  for (let y = 0; y < tela.height; y++) {
    for (let x = 0; x < tela.width; x++) {
      const i = (y * tela.width + x) * 4;
      if (data[i + 3] <= 24) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      luce += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      pieni++;
    }
  }
  if (!pieni) return null;
  const tinta = coloreTitoloGrafico(o) ? colore : (luce / pieni <= 0.12 ? CHIARO : null);
  if (tinta) {
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = tinta;
    ctx.fillRect(0, 0, tela.width, tela.height);
  }
  return { tela, x: x0, y: y0, l: x1 + 1 - x0, a: y1 + 1 - y0 };
}

/* Il testo a capo in una larghezza; se le righe sono troppe il corpo scende */
function righeTesto(ctx, testo, carattere, corpo, larga, massimo) {
  for (let c = corpo; ; c -= 4) {
    ctx.font = carattere(c);
    const righe = [];
    String(testo).split(/ +/).forEach((parola) => {
      const prova = righe.length ? righe[righe.length - 1] + ' ' + parola : parola;
      if (righe.length && ctx.measureText(prova).width <= larga) righe[righe.length - 1] = prova;
      else righe.push(parola);
    });
    const entra = righe.length <= massimo && righe.every((r) => ctx.measureText(r).width <= larga);
    if (entra || c <= 24) return { righe, corpo: c };
  }
}

/* ---- Gli sfondi: nascono tutti dal fotogramma ---- */
function nuovaTela(l, a) {
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.round(l));
  tela.height = Math.max(1, Math.round(a));
  return tela;
}

/* Che parte del fotogramma tenere quando si taglia in verticale: la finestra
   con più pelle e più dettaglio, con una preferenza per il centro */
function centroInteresse(foto, quota) {
  const L = 96;
  const A = Math.round((L * foto.height) / foto.width);
  const t = nuovaTela(L, A);
  const c = t.getContext('2d', { willReadFrequently: true });
  c.drawImage(foto, 0, 0, L, A);
  const { data } = c.getImageData(0, 0, L, A);
  const colonne = new Float32Array(L);
  for (let y = 0; y < A * 0.8; y++) {
    for (let x = 1; x < L; x++) {
      const i = (y * L + x) * 4;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const pelle = r > 60 && r < 225 && r > g * 1.12 && g > b * 1.02 && r - b > 22 && r - b < 120 ? 1 : 0;
      const bordo = Math.abs(r + g + b - data[i - 4] - data[i - 3] - data[i - 2]) / 765;
      colonne[x] += pelle * 0.5 + bordo * 4;
    }
  }
  const larga = Math.max(1, Math.round(L * quota));
  let scelto = 0;
  let massimo = -1;
  for (let x = 0; x + larga <= L; x++) {
    let somma = 0;
    for (let i = 0; i < larga; i++) somma += colonne[x + i] * (0.55 + 0.45 * Math.sin((Math.PI * (i + 0.5)) / larga));
    const lontano = Math.abs(x + larga / 2 - L / 2) / (L / 2);
    somma *= 1 - 0.6 * lontano;
    if (somma > massimo) { massimo = somma; scelto = x; }
  }
  return (scelto + larga / 2) / L;
}

// Il fotogramma che riempie un riquadro, tagliato attorno a chi c'è
function riempi(ctx, foto, x, y, l, a) {
  const s = Math.max(l / foto.width, a / foto.height);
  const lf = l / s;
  const af = a / s;
  const quota = lf / foto.width;
  const cx = quota > 0.97 ? 0.5 : centroInteresse(foto, quota);
  const sx = Math.min(Math.max(cx * foto.width - lf / 2, 0), foto.width - lf);
  ctx.drawImage(foto, sx, (foto.height - af) / 2, lf, af, x, y, l, a);
}

/* Sfocare senza ctx.filter, che Safari non ha: il fotogramma si rimpicciolisce
   e si ringrandisce a passi */
function sfocato(foto, l, a, grana) {
  let t = nuovaTela(l / grana, a / grana);
  const c = t.getContext('2d');
  c.imageSmoothingQuality = 'high';
  const s = Math.max(t.width / foto.width, t.height / foto.height);
  c.drawImage(foto, (t.width - foto.width * s) / 2, (t.height - foto.height * s) / 2, foto.width * s, foto.height * s);
  while (t.width < l) {
    const n = nuovaTela(Math.min(l, t.width * 2), Math.min(a, t.height * 2));
    const k = n.getContext('2d');
    k.imageSmoothingQuality = 'high';
    k.drawImage(t, 0, 0, n.width, n.height);
    // un passo in più, spostato di poco, toglie i quadretti
    k.globalAlpha = 0.5;
    const d = n.width / t.width;
    k.drawImage(t, d / 2, d / 2, n.width, n.height);
    k.drawImage(t, -d / 2, -d / 2, n.width, n.height);
    t = n;
  }
  return t;
}

// Schiarisce una tela sommandola a se stessa: 2 vuol dire il doppio della luce
function illumina(tela, quanto) {
  const copia = nuovaTela(tela.width, tela.height);
  copia.getContext('2d').drawImage(tela, 0, 0);
  const c = tela.getContext('2d');
  c.globalCompositeOperation = 'lighter';
  for (let q = quanto - 1; q > 0.01; q -= 1) {
    c.globalAlpha = Math.min(1, q);
    c.drawImage(copia, 0, 0);
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  return tela;
}

// I colori del fotogramma: la media e il più vivo
function tinteFoto(foto) {
  const t = nuovaTela(16, 10);
  const c = t.getContext('2d', { willReadFrequently: true });
  c.drawImage(foto, 0, 0, 16, 10);
  const { data } = c.getImageData(0, 0, 16, 10);
  const media = [0, 0, 0];
  let viva = [255, 117, 31];
  let punti = -1;
  for (let i = 0; i < data.length; i += 4) {
    const p = [data[i], data[i + 1], data[i + 2]];
    p.forEach((v, k) => { media[k] += v / (data.length / 4); });
    const alto = Math.max(...p);
    const v = (alto - Math.min(...p)) * 0.8 + alto * 0.6;
    if (v > punti) { punti = v; viva = p; }
  }
  const su = 255 / Math.max(60, ...viva);
  // quanto alzare la luce di un fotogramma buio, perché si veda sulle pareti
  const luce = Math.min(3, Math.max(1, 150 / Math.max(1, ...viva)));
  return { media, luce, viva: viva.map((v) => Math.min(255, v * Math.min(su, 2.4))) };
}
const rgba = (c, a) => `rgba(${c.map((v) => Math.round(v)).join(',')},${a})`;
const scuro = (c, q) => c.map((v) => v * q);

function sfuma(ctx, x0, y0, x1, y1, fermate, zona = [0, 0, STORIA.l, STORIA.a]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  fermate.forEach(([p, c]) => g.addColorStop(p, c));
  ctx.fillStyle = g;
  ctx.fillRect(...zona);
}

// La grana della pellicola, sopra tutto lo sfondo
function pellicola(ctx, forza) {
  const t = nuovaTela(270, 270);
  const c = t.getContext('2d');
  const d = c.createImageData(270, 270);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = Math.random() * 255;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  c.putImageData(d, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = forza;
  ctx.fillStyle = ctx.createPattern(t, 'repeat');
  ctx.fillRect(0, 0, STORIA.l, STORIA.a);
  ctx.restore();
}

/* ---- I pezzi in comune ---- */
const mont = (peso) => (corpo) => `${peso} ${corpo}px Montserrat, sans-serif`;
const senzOmbra = (ctx) => { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; };
const ombra = (ctx, colore, sfoca, giu) => { ctx.shadowColor = colore; ctx.shadowBlur = sfoca; ctx.shadowOffsetY = giu; };

// Il titolo misurato, pronto da disegnare: grafico, col suo carattere o
// scritto. L'altezza è quella che si vede, dalle maiuscole all'ultima lettera
function preparaTitolo(ctx, d, larga, alta) {
  if (d.grafico) {
    const g = d.grafico;
    const s = Math.min(larga / g.l, alta / g.a);
    // si misura sul disegno ma si posa il file intero: una sfumatura che esce
    // dal disegno finisce piano invece di essere tagliata
    return { l: g.l * s, a: g.a * s, disegna: (x, y) => { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(g.tela, x - g.x * s, y - g.y * s, g.tela.width * s, g.tela.height * s); } };
  }
  const carattere = d.famiglia ? (c) => `${c}px "${d.famiglia}", Montserrat, sans-serif` : mont(900);
  const spazio = d.famiglia ? '0px' : '-0.04em';
  ctx.letterSpacing = spazio;
  let t;
  for (let c = 132; !t || (t.righe.length * t.corpo * 0.94 > alta && c >= 40); c -= 6) t = righeTesto(ctx, d.o.titolo, carattere, c, larga, 3);
  const misure = t.righe.map((r) => ctx.measureText(r));
  const l = Math.max(...misure.map((m) => m.width));
  const passo = t.corpo * 0.94;
  const su = misure[0].actualBoundingBoxAscent;
  ctx.letterSpacing = '0px';
  return {
    l, a: su + passo * (t.righe.length - 1) + misure[misure.length - 1].actualBoundingBoxDescent,
    disegna: (x, y) => {
      ctx.fillStyle = d.colore;
      ctx.font = carattere(t.corpo);
      ctx.letterSpacing = spazio;
      t.righe.forEach((r, i) => ctx.fillText(r, x + (l - misure[i].width) / 2, y + su + passo * i));
      ctx.letterSpacing = '0px';
    },
  };
}

// Regia, e sotto genere, anno e durata, centrati; y è la cima delle maiuscole,
// q quanto ingrandire. Restituisce quanto è alto ciò che si vede
function scriviDati(ctx, d, y, larga, q, prova = false) {
  const { o } = d;
  const mezzo = STORIA.l / 2;
  let base = null; // la linea di base dell'ultima riga scritta
  const scendi = (corpo, passo) => { base = base === null ? y + corpo * 0.7 : base + passo; };
  if (pieno(o.regista)) {
    const t = righeTesto(ctx, 'di ' + o.regista, mont(700), Math.round(48 * q), larga, 2);
    t.righe.forEach((r) => {
      scendi(t.corpo, t.corpo * 1.24);
      if (!prova) { ctx.fillStyle = CHIARO; ctx.textAlign = 'center'; ctx.fillText(r, mezzo, base); }
    });
    ctx.textAlign = 'left';
  }
  // tutto su una riga, o i generi sopra e anno e durata sotto. Le voci si posano
  // una per una: lo spazio largo scritto nel testo Safari lo stringe
  const generi = (o.generi || []).filter(pieno).join(', ');
  const voci = [generi.charAt(0).toUpperCase() + generi.slice(1), o.anno, durata(o)].filter(pieno).map(String);
  const larghezze = (v, corpo) => { ctx.font = mont(600)(corpo); return v.map((t) => ctx.measureText(t).width); };
  const lunga = (v, corpo) => larghezze(v, corpo).reduce((somma, l) => somma + l, corpo * (v.length - 1));
  const inRiga = (v, corpo, passo) => {
    if (!v.length) return;
    scendi(corpo, passo);
    let qui = mezzo - lunga(v, corpo) / 2;
    larghezze(v, corpo).forEach((l, i) => {
      if (!prova) { ctx.fillStyle = 'rgba(247,247,247,.82)'; ctx.fillText(v[i], qui, base); }
      qui += l + corpo;
    });
  };
  const corpo = Math.round(36 * q);
  if (lunga(voci, corpo) <= larga) inRiga(voci, corpo, corpo * 1.62);
  else {
    const generiCorti = righeTesto(ctx, voci[0], mont(600), corpo, larga, 1).corpo;
    inRiga(voci.slice(0, 1), generiCorti, corpo * 1.62);
    inRiga(voci.slice(1), generiCorti, generiCorti * 1.3);
  }
  return base === null ? 0 : base - y;
}

/* Il lettering. Con un genere le due O hanno lo stesso occhio, con due uno
   per uno */
function lettering(ctx, d, x, y, larga) {
  const s = larga / LARGO_LETTERING;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = ARANCIO;
  LETTERE_CORTOTECA.forEach(([lx, t]) => {
    const lettera = new Path2D();
    lettera.addPath(new Path2D(t), new DOMMatrix([1, 0, 0, 1, lx, 0]));
    ctx.fill(lettera, 'evenodd');
  });
  O_CORTOTECA.forEach((ox, i) => disegnaOcchio(ctx, d.occhi[i % d.occhi.length], ox, 278.5, 281.5));
  ctx.restore();
  return 563 * s;
}

// Che cosa trova chi apre l'indirizzo: la stessa distinzione della pagina del
// corto (mostraCorto, in corto.js)
function invitoStoria(o) {
  if (streamingDisponibile(o)) return 'Guardalo in streaming';
  if (trailerDisponibile(o)) return 'Guarda il trailer';
  return o.solo_scheda ? 'Scopri il corto' : 'Streaming in arrivo';
}

// Il lettering e, a destra, l'invito sopra l'indirizzo, alti insieme uguale
function firma(ctx, d, y) {
  const alto = lettering(ctx, d, STORIA.lato, y, 470);
  const destra = STORIA.l - STORIA.lato;
  ctx.textAlign = 'right';
  ctx.fillStyle = ARANCIO;
  ctx.font = mont(700)(30);
  ctx.fillText(invitoStoria(d.o), destra, y + 21);
  ctx.fillStyle = CHIARO;
  ctx.font = mont(600)(30);
  ctx.fillText(INDIRIZZO_CORTOTECA, destra, y + alto - 1);
  ctx.textAlign = 'left';
}

/* Il sedile di Cortoteca_sedili (sedile.svg, 160 × 200, uno ogni 180): l'orlo
   che prende la luce dello schermo e il corpo in ombra, con un quarto di
   quella luce */
const SEDILE = {
  l: 160, a: 200, passo: 180, corpoLuce: 0.24, scala: 0.85, davanti: 1400,
  orlo: new Path2D('M0 34A34 34 0 0 1 34 0H126A34 34 0 0 1 160 34V48H0Z'),
  corpo: new Path2D('M0 41A32 32 0 0 1 32 9H128A32 32 0 0 1 160 41V166A34 34 0 0 1 126 200H34A34 34 0 0 1 0 166Z'),
};
const OCCHI_SALA = { su: 54, raggio: 58 }; // il centro sopra l'orlo davanti
// Opacità dell'orlo, fila davanti e fila dietro: 1 è il colore pieno del titolo
const LUCE_FILE = [0.6, 0.3];

/* Lo spazio fra lo schermo e gli occhietti. I titoli vanno da una riga
   sottile a un disegno quasi quadrato: il vuoto si divide sempre uguale sopra e
   sotto il blocco di titolo e dati, e quando il titolo è basso il posto che
   avanza va prima alle scritte, che crescono, poi allo schermo, che si alza. */
function disponiSala(ctx, d, larga, ys) {
  const fine = SEDILE.davanti - OCCHI_SALA.su - OCCHI_SALA.raggio;
  const base = Math.round(larga * 0.6);
  const misura = (a, q, stacco) => scriviDati(ctx, d, 0, larga, q, true) + stacco + a;
  // se i dati sono tanti è il titolo ad abbassarsi
  const titolo = preparaTitolo(ctx, d, larga, Math.min(210, fine - ys - base - 46 * 2 - misura(0, 1, 40)));
  const basso = Math.min(1, Math.max(0, (190 - titolo.a) / 150)); // 0 titolo alto, 1 una riga sottile
  const q = 1 + 0.2 * basso;
  const stacco = 40 + 16 * basso;
  const libero = fine - ys - base - misura(titolo.a, q, stacco);
  const alta = base + Math.round(Math.min(72, Math.max(0, libero - 76 * 2)));
  const y = ys + alta + (libero - (alta - base)) / 2;
  return { alta, titolo, y, dati: y + titolo.a + stacco, q };
}

/* ---- La sala: lo schermo acceso e la platea, con l'occhietto fra le poltrone ---- */
function salaBuia(ctx, d) {
  const { l: L, a: A, lato } = STORIA;
  const larga = L - lato * 2;
  const ys = 250;
  const { alta, titolo, y: yTitolo, dati, q: ingrandisci } = disponiSala(ctx, d, larga, ys);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, L, A);
  // solo un filo di luce attorno allo schermo, nei colori del fotogramma; il resto è nero
  if (d.foto) {
    const margine = 190;
    const luce = nuovaTela(larga + margine * 2, alta + margine * 2);
    const c = luce.getContext('2d');
    c.drawImage(illumina(sfocato(d.foto, larga, alta, 120), d.tinte.luce), 0, 0, luce.width, luce.height);
    // si spegne piano allontanandosi dal bordo
    const velo = nuovaTela(luce.width, luce.height);
    const v = velo.getContext('2d');
    ombra(v, '#000', 150, 0);
    v.fillStyle = '#000';
    v.fillRect(margine, margine, larga, alta);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(velo, 0, 0);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(luce, lato - margine, ys - margine);
    ctx.globalAlpha = 1;
  }
  pellicola(ctx, 0.2);
  ctx.save();
  ombra(ctx, rgba(d.tinte.viva, 0.22), 60, 0);
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.roundRect(lato, ys, larga, alta, 10);
  ctx.fill();
  senzOmbra(ctx);
  ctx.clip();
  if (d.foto) riempi(ctx, d.foto, lato, ys, larga, alta);
  ctx.restore();

  ombra(ctx, 'rgba(0,0,0,.6)', 24, 4);
  titolo.disegna((L - titolo.l) / 2, yTitolo);
  scriviDati(ctx, d, dati, larga, ingrandisci);
  senzOmbra(ctx);

  // Due file di sedili (SEDILE), nel colore del corto: quello del titolo e della
  // sua pagina. Ogni occhio sta dietro il suo
  const q = SEDILE.scala;
  const passo = SEDILE.passo * q;
  const davanti = SEDILE.davanti;
  const dietro = davanti - 74;
  const rgb = [1, 3, 5].map((k) => parseInt(d.colore.slice(k, k + 2), 16));
  const fila = (alto, luce, sfasa) => {
    const quante = Math.ceil(L / passo / 2) + 1;
    for (let k = -quante; k <= quante; k++) {
      ctx.save();
      ctx.translate(L / 2 + (k + sfasa) * passo - (SEDILE.l * q) / 2, alto);
      ctx.scale(q, q);
      ctx.fillStyle = rgba(scuro(rgb, luce), 1);
      ctx.fill(SEDILE.orlo);
      ctx.fillStyle = rgba(scuro(rgb, luce * SEDILE.corpoLuce), 1);
      ctx.fill(SEDILE.corpo);
      ctx.restore();
    }
  };
  const pari = d.occhi.length % 2 === 0;
  fila(dietro, LUCE_FILE[1], pari ? 0 : 0.5);
  ctx.fillStyle = '#000'; // fra un sedile e l'altro, sotto, è buio
  ctx.fillRect(0, davanti + 41 * q, L, A);
  d.occhi.forEach((e, i) => disegnaOcchio(ctx, e, L / 2 + (i - (d.occhi.length - 1) / 2) * passo, davanti - OCCHI_SALA.su, OCCHI_SALA.raggio));
  fila(davanti, LUCE_FILE[0], pari ? 0.5 : 0);
  // Instagram copre circa 250 px in alto (nome) e in basso (risposta): fuori
  // da lì non c'è niente da leggere
  firma(ctx, d, 1605);
}

/* ---- La grafica ---- */
async function graficaCorto(o) {
  const colore = await coloreStoria(o);
  const famiglia = o.titolo_font && !o.titolo_png ? await caricaCarattereTitolo(o).catch(() => null) : null;
  const [foto, occhi, grafico] = await Promise.all([
    fotogrammaPerTela(o.fotogramma), occhiCorto(o), titoloPerTela(o, colore),
    ...[600, 700, 900].map((p) => document.fonts.load(mont(p)(40), `${o.titolo} ${o.regista}`).catch(() => {})),
  ]);
  const tela = nuovaTela(STORIA.l, STORIA.a);
  const tinte = foto ? tinteFoto(foto) : { media: [90, 45, 20], luce: 1, viva: [255, 117, 31] };
  salaBuia(tela.getContext('2d'), { o, foto, occhi, grafico, colore, famiglia, tinte });
  return tela;
}

async function fileCorto(o) {
  const tela = await graficaCorto(o);
  const blob = await new Promise((r) => tela.toBlob(r, 'image/jpeg', 0.93));
  if (!blob) throw new Error('Grafica non esportata');
  return new File([blob], `cortoteca-${o.codice}.jpg`, { type: 'image/jpeg' });
}

/* ---- Il tasto ---- */
const MARCHIO_INSTAGRAM = '<svg class="marchio-servizio" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="4.6"/><circle cx="17.4" cy="6.6" r="1.5" fill="currentColor" stroke="none"/></svg>';

function siCondivide(file) {
  return !PUNTATORE && Boolean(navigator.canShare && navigator.canShare({ files: [file] }));
}

function tastoCondividi(o) {
  const tasto = document.createElement('button');
  tasto.type = 'button';
  tasto.className = 'btn btn--servizio';
  tasto.setAttribute('aria-label', 'Condividi su Instagram');
  tasto.innerHTML = `${MARCHIO_INSTAGRAM}<span>Condividi</span>`;
  const scritta = tasto.lastElementChild;

  // La grafica si prepara quando il tasto entra nello schermo: il telefono
  // apre il pannello solo subito dopo il tocco, e così è già pronta
  let grafica = null;
  const prepara = () => {
    if (!grafica) {
      grafica = fileCorto(o);
      grafica.catch(() => { grafica = null; }); // la prossima volta si riprova
    }
    return grafica;
  };
  const vista = new IntersectionObserver((voci) => {
    if (!voci.some((v) => v.isIntersecting)) return;
    vista.disconnect();
    prepara().catch(console.error);
  });
  vista.observe(tasto);

  tasto.addEventListener('click', async () => {
    if (tasto.getAttribute('aria-busy') === 'true') return;
    tasto.setAttribute('aria-busy', 'true');
    const attesa = setTimeout(() => { scritta.textContent = 'Preparo…'; }, 150);
    try {
      const file = await prepara();
      clearTimeout(attesa);
      scritta.textContent = 'Condividi';
      if (!siCondivide(file)) { riquadroCondividi(o, file); return; }
      try {
        await navigator.share({ files: [file] });
      } catch (errore) {
        if (errore.name === 'AbortError') return; // ha chiuso il pannello
        // troppo tempo fra il tocco e la grafica: ora è pronta, basta ritoccare
        if (errore.name === 'NotAllowedError') scritta.textContent = 'Pronta, tocca ancora';
        else riquadroCondividi(o, file);
      }
    } catch (errore) {
      console.error(errore);
      clearTimeout(attesa);
      scritta.textContent = 'Non riuscito, riprova';
    } finally {
      tasto.removeAttribute('aria-busy');
    }
  });
  return tasto;
}

/* Dove il pannello non c'è: l'immagine, il tasto per scaricarla e Instagram */
function riquadroCondividi(o, file) {
  const url = URL.createObjectURL(file);
  const riquadro = document.createElement('dialog');
  riquadro.className = 'condividi pagina-corto';
  riquadro.setAttribute('aria-label', `Condividi ${o.titolo} su Instagram`);
  riquadro.innerHTML = `
    <button class="condividi__chiudi" type="button" aria-label="Chiudi">${CHIUDI}</button>
    <img src="${url}" width="1080" height="1920" alt="La grafica di ${esc(o.titolo)} per le storie">
    <div class="condividi__testo">
      <p>${PUNTATORE
    ? 'Scarica l’immagine e caricala su Instagram. Per metterla nelle storie, apri questa pagina dal telefono.'
    // un telefono senza pannello: di solito il browser dentro Instagram, dove anche scaricare può non funzionare
    : 'Scarica l’immagine e mettila nelle storie. Se non si salva, apri questa pagina in Safari o in Chrome.'}</p>
      <div class="btn-riga">
        <a class="btn btn--pieno" href="${url}" download="${esc(file.name)}">Scarica l’immagine</a>
        <a class="btn" href="https://www.instagram.com/" target="_blank" rel="noopener">Apri Instagram ${ESTERNO}</a>
      </div>
    </div>`;
  document.body.append(riquadro);
  riquadro.querySelector('.condividi__chiudi').addEventListener('click', () => riquadro.close());
  riquadro.addEventListener('click', (e) => { if (e.target === riquadro) riquadro.close(); });
  // Esc chiude il riquadro, non anche la sala del corto (cortoteca.js)
  riquadro.addEventListener('keydown', (e) => e.stopPropagation());
  // e "indietro" chiude tutti e due
  const via = () => riquadro.close();
  window.addEventListener('popstate', via);
  riquadro.addEventListener('close', () => {
    window.removeEventListener('popstate', via);
    riquadro.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000); // lo scaricamento può essere ancora in corso
  });
  riquadro.showModal();
}
