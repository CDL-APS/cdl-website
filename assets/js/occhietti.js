/* ==========================================================================
   OCCHIETTI — i disegni animati della Cortoteca, consegnati dall'utente il 24
   dicembre 2026 ("Cortoteca_occhietti_animati"), in assets/img/occhietti/:
     generi/    un'emozione per genere: aperto un corto in galleria, due o
                tre spuntano nella colonna di sinistra, sotto il testo
                (platea, usata da cortoteca.js);
     mestieri/  un gesto per mestiere: un occhio solo accanto a Cast e
                Crediti, nella pagina del corto (accendiMestieri, usata da
                corto.js).
   Il movimento è dentro i file; qui si decide quando parte e quanto va
   piano. Non seguono il puntatore: quelli del lettering, del posto vuoto e
   del piede sono un'altra cosa, occhi.js.

   Va caricato dopo comune.js (FERMO, semplice) e prima di corto.js e
   cortoteca.js.
   ========================================================================== */

// Criterio dell'utente: non appesantire la pagina. I disegni si muovono a
// poco più di metà della velocità con cui sono nati.
const PASSO_OCCHIETTI = 0.6;

/* Il genere è testo libero ("thriller psicologico metafisico"): si cercano le
   parole, senza accenti e in minuscolo. Un genere può accendere più disegni
   ("commedia nera"). Un genere nuovo: il file in generi/ e una riga qui. */
const DISEGNI_GENERI = [
  ['horror', /horror|orrore|splatter|slasher/],
  ['thriller', /thriller|suspense/],
  ['drammatico', /dramm|\bdrama/],
  ['commedia-3', /commedia|comic|comed|parodi|satir|demenzial|mockumentary/],
  ['romantico', /romantic|sentimental|amore/],
  ['mistero', /mister|mystery|paranormal|soprannatural|esoteric/],
  ['noir', /noir|giallo|poliziesc|crime|gangster|investigativ/],
  ['azione', /\bazione|action|arti marziali/],
  ['avventura', /avventur|road ?movie|viaggio/],
  ['fantascienza', /fantascien|sci-?fi|distopi|cyberpunk/],
  ['fantasy', /fantasy|fantastic|fiab|favol|realismo magico/],
  ['animazione', /animazion|animat|cartoon|stop ?motion|\banime\b/],
  ['musical', /music|video ?clip|danza|ballo/],
  ['western', /western/],
  ['guerra', /guerra|bellic/],
  ['storico', /storic|in costume/],
  ['biografico', /biogra|biopic/],
  ['documentario', /documentari|reportage|found footage/],
  ['sociale', /social|politic|civile|denuncia/],
  ['sportivo', /sport/],
  ['famiglia', /famigli|ragazz|bambin|infanzia|adolescen|formazione|coming of age/],
  ['grottesco', /grottesc|commedia nera|black comedy|assurd/],
  ['sperimentale', /sperimental|surreal|oniric|astratt|video ?arte/],
];

/* Lo stesso per i ruoli della troupe, che nei crediti possono essere liberi
   (altri_ruoli): vale la prima riga che corrisponde. */
const DISEGNI_MESTIERI = [
  ['aiuto-regia', /aiuto[- ]?regi|assistente (alla |di )?regi|edizione|script supervisor|ciak/],
  ['regia', /regi[ast]/],
  ['assistente-produzione', /(assistente|segretari|aiuto).*produzione|runner/],
  ['backstage', /backstage|fot\w+ di scena|making of/],
  ['mix-audio', /\bmix/],
  ['colonna-sonora', /colonna|music|composit/],
  ['suono', /suon|sonor|fonic|audio|sound|microfon/],
  ['fotografia', /fotografia|operator|camera|luci|elettricist|gaffer|macchinist|color/],
  ['sceneggiatura', /scenegg|soggetto|dialogh/],
  ['montaggio', /montag|montator|montatric|effetti visivi|vfx|grafic/],
  ['trucco', /trucc|make ?-?up|parrucc|acconciat/],
  ['costumi', /costum|\bsart/],
  ['scenografia', /scenogra|arredat|attrezzist/],
  ['acting-coach', /coach/],
  ['cast', /cast\b|casting|attor|attric|interpret/],
  ['produttore', /produ[tzc]/],
];

// I disegni di un'opera, uno per ogni genere riconosciuto; gli occhi curiosi
// ("standard") se non se ne riconosce nessuno
function disegniGenere(opera) {
  const generi = semplice((opera.generi || []).join(', '));
  const trovati = DISEGNI_GENERI.filter(([, parole]) => parole.test(generi)).map(([nome]) => 'generi/' + nome);
  return trovati.length ? trovati : ['generi/standard'];
}

function disegnoMestiere(ruolo) {
  const trovato = DISEGNI_MESTIERI.find(([, parole]) => parole.test(semplice(ruolo)));
  return trovato ? 'mestieri/' + trovato[0] : 'generi/standard';
}

/* ---- Leggere un disegno ----
   Il disegno va nella pagina, non in un <img>: così si può fermare,
   rallentare e far partire ognuno per conto suo (due <img> dello stesso file
   si muovono all'unisono). Ma ogni file usa gli stessi nomi (.g1, #gc1): le
   regole prendono il nome del disegno e stanno una volta sola nella pagina,
   gli id un numero per ogni copia. */
const disegniLetti = new Map(); // percorso → promessa dell'SVG
let copieOcchietti = 0;

function leggiDisegno(percorso) {
  if (!disegniLetti.has(percorso)) {
    const nome = 'oc-' + percorso.replace('/', '-');
    const lettura = fetch(`assets/img/occhietti/${percorso}.svg`).then(async (risposta) => {
      if (!risposta.ok) throw new Error('Disegno non trovato: ' + percorso);
      const testo = await risposta.text();
      const [blocco, regole] = testo.match(/<style>([\s\S]*?)<\/style>/) || ['', ''];
      const foglio = document.createElement('style');
      foglio.textContent = regole
        .replace(/@media[\s\S]*$/, '') // "riduci movimento": ci pensa base.css, per tutta la pagina
        .replace(/\.(\w+)\{animation:(\w+)/g, `.${nome}-$1{animation:${nome}-$2`)
        .replace(/@keyframes (\w+)/g, `@keyframes ${nome}-$1`);
      document.head.append(foglio);
      return testo.replace(blocco, '').replace(/class="(\w+)"/g, `class="${nome}-$1"`);
    });
    lettura.catch(() => disegniLetti.delete(percorso)); // la prossima volta si riprova
    disegniLetti.set(percorso, lettura);
  }
  return disegniLetti.get(percorso);
}

// Un occhietto pronto da mettere nella pagina. inquadratura: il viewBox, se
// serve diverso da quello del file (in tutti il disco sta nell'origine)
async function occhietto(percorso, inquadratura = null) {
  const svg = await leggiDisegno(percorso);
  const copia = 'oc' + (++copieOcchietti);
  const el = document.createElement('span');
  el.className = 'occhietto';
  el.dataset.disegno = percorso;
  el.innerHTML = svg.replace(/(id="|url\(#)(\w+)/g, `$1${copia}-$2`);
  if (inquadratura) el.firstElementChild.setAttribute('viewBox', inquadratura);
  return el;
}

// I movimenti del disegno (non quelli con cui entra ed esce)
function motiOcchietto(el) {
  return el.getAnimations ? el.getAnimations({ subtree: true }).filter((a) => a.animationName) : [];
}

const caso = (da, a) => da + Math.random() * (a - da);
const mescola = (elenco) => elenco.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/* ---- La platea: gli occhi nella colonna di sinistra, sotto il testo ----
   Aperto un corto in galleria, due o tre occhi del suo genere spuntano uno
   alla volta nel nero sotto la frase della Cortoteca, mai vicino ai
   fotogrammi (scelta dell'utente, 24 dicembre 2026), ogni volta in posti e
   misure diversi. Escono solo nella parte di colonna che si vede, all'altezza
   del corto. Con più generi se li dividono. Sotto i 1024 px la colonna non
   c'è, e non escono. */
const PLATEA = {
  quanti: [2, 3],
  raggio: [19, 34],     // del disco
  aria: 10,             // dai bordi e fra un occhio e l'altro
  alta: 380,            // px di colonna, al massimo, attorno all'altezza del corto
  prima: 450,           // ms prima del primo
  dopo: [750, 1250],    // fra uno e l'altro
};

function platea(colonna) {
  const strato = document.createElement('div');
  strato.className = 'platea';
  strato.setAttribute('aria-hidden', 'true');
  colonna.append(strato);
  const largo = window.matchMedia('(min-width: 1024px)');
  let turno = 0; // cambia a ogni chiamata: chi stava ancora arrivando si ferma

  const svuota = () => {
    turno++;
    [...strato.children].forEach((el) => {
      if (FERMO) { el.remove(); return; }
      el.animate([{ scale: getComputedStyle(el).scale }, { scale: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
      setTimeout(() => el.remove(), 180); // un timer: in una scheda in secondo piano l'animazione resta ferma
    });
  };

  // Il nero che si vede sotto il testo, in px dal fondo del testo; quota è
  // l'altezza del corto nello schermo
  const nero = (quota) => {
    const testo = colonna.getBoundingClientRect();
    const barra = document.querySelector('.nav').offsetHeight;
    let y0 = Math.max(testo.bottom + 14, barra);
    let y1 = Math.min(colonna.parentElement.getBoundingClientRect().bottom, innerHeight);
    if (y1 - y0 > PLATEA.alta) {
      y0 = Math.min(Math.max(quota - PLATEA.alta / 2, y0), y1 - PLATEA.alta);
      y1 = y0 + PLATEA.alta;
    }
    return { larga: testo.width, y0: y0 - testo.bottom, y1: y1 - testo.bottom };
  };

  // Per ogni occhio si provano dei punti a caso e si tiene il più lontano
  // da quelli già sistemati; se non ci sta, si rimpicciolisce
  const scegliPosti = ({ larga, y0, y1 }) => {
    const quanti = Math.round(caso(...PLATEA.quanti));
    const presi = [];
    for (let i = 0; i < quanti; i++) {
      let scelto = null;
      for (let r = caso(...PLATEA.raggio); !scelto && r >= PLATEA.raggio[0] * 0.8; r *= 0.88) {
        const margine = r + PLATEA.aria;
        if (y1 - y0 < margine * 2) continue;
        for (let prova = 0; prova < 12; prova++) {
          const x = caso(margine, larga - margine);
          const y = caso(y0 + margine, y1 - margine);
          const vicino = Math.min(1e6, ...presi.map((p) => Math.hypot(x - p.x, y - p.y) - p.r - r));
          if (vicino >= PLATEA.aria && (!scelto || vicino > scelto.vicino)) scelto = { x, y, r, vicino };
        }
      }
      if (scelto) presi.push(scelto);
    }
    return presi;
  };

  const chiama = async (disegni, quota) => {
    svuota();
    if (!largo.matches) return;
    const mio = turno;
    const posti = scegliPosti(nero(quota));
    const mazzo = mescola(disegni);
    for (let i = 0; i < posti.length; i++) {
      if (!FERMO) await new Promise((r) => setTimeout(r, i ? caso(...PLATEA.dopo) : PLATEA.prima));
      if (mio !== turno) return;
      const el = await occhietto(mazzo[i % mazzo.length]).catch(() => null);
      if (mio !== turno || !el) return;
      const { x, y, r } = posti[i];
      el.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${(r * 2).toFixed(1)}px;rotate:${caso(-9, 9).toFixed(1)}deg`;
      strato.append(el);
      if (FERMO) continue;
      el.animate([{ scale: 0 }, { scale: 1 }], { duration: 520, easing: 'cubic-bezier(0.3, 1.35, 0.5, 1)' });
      // ognuno parte da un punto diverso del suo gesto
      const inizio = caso(0, 6000);
      motiOcchietto(el).forEach((a) => { a.playbackRate = PASSO_OCCHIETTI; a.currentTime = inizio; });
    }
  };

  return { chiama, svuota };
}

/* ---- I mestieri, in Cast e Crediti ----
   Un occhio solo per sezione: fa il mestiere della voce su cui ci si trova.
   Di suo sta fermo; si muove col puntatore su una voce, o con un tocco, e
   finisce sempre il gesto prima di fermarsi. Da 1024 px sta a sinistra,
   accanto al titolo; più stretto è piccolo, seduto sul filo della voce, e
   toccando un'altra voce salta lì. Le voci portano il disegno in
   data-disegno (corto.js). */
const INQUADRATURA_MESTIERI = '-380 -390 880 810'; // anche per gli occhi curiosi, che ne hanno un'altra

function accendiMestieri(sezione) {
  const voci = [...sezione.querySelectorAll('.crediti > [data-disegno]')];
  if (!voci.length) return;
  const lato = sezione.querySelector('.coda__lato');
  const largo = window.matchMedia('(min-width: 1024px)');
  const occhio = document.createElement('span');
  occhio.className = 'mestiere';
  occhio.setAttribute('aria-hidden', 'true');
  let voce = voci[0];
  let disegno = null;
  let turno = 0;

  // Dove sta: a sinistra col titolo, o sulla voce (nel ruolo, che è il primo
  // a leggersi; nel nome se il personaggio non c'è)
  const siedi = () => (largo.matches ? lato : voce.querySelector('dt:not(.sr-only)') || voce.querySelector('dd')).append(occhio);
  largo.addEventListener('change', function cambia() {
    if (occhio.isConnected) siedi();
    else largo.removeEventListener('change', cambia); // la sala è stata chiusa
  });

  const giro = (moti) => Math.max(1, ...moti.map((a) => Number(a.effect.getTiming().duration) || 0));
  const gira = () => {
    clearTimeout(disegno.sosta);
    motiOcchietto(disegno).forEach((a) => a.play());
  };
  // Finisce il gesto (il giro del movimento più lungo) e si ferma
  const riposa = () => {
    const moti = disegno ? motiOcchietto(disegno) : [];
    if (!moti.length || moti[0].playState !== 'running') return;
    const durata = giro(moti);
    const ora = Number(moti[0].currentTime) || 0;
    const fine = Math.ceil((ora + 1) / durata) * durata;
    clearTimeout(disegno.sosta);
    disegno.sosta = setTimeout(() => moti.forEach((a) => { a.pause(); a.currentTime = fine; }), (fine - ora) / PASSO_OCCHIETTI);
  };

  const mostra = async (nuova, muovi) => {
    const mio = ++turno;
    const percorso = nuova.dataset.disegno;
    const nuovo = disegno?.dataset.disegno === percorso ? disegno : await occhietto(percorso, INQUADRATURA_MESTIERI).catch(() => null);
    if (mio !== turno || !nuovo) return;
    const salta = !largo.matches && nuova !== voce && occhio.isConnected && !FERMO;
    if (salta) {
      occhio.animate([{ scale: 1 }, { scale: 0 }], { duration: 130, easing: 'ease-in' });
      await new Promise((r) => setTimeout(r, 130));
      if (mio !== turno) return;
    }
    voce = nuova;
    if (!occhio.isConnected || !largo.matches) siedi();
    if (nuovo !== disegno) {
      // il disegno nuovo sta sotto e quello di prima svanisce: il disco è lo
      // stesso, e sembra che cambi solo il mestiere
      const prima = [...occhio.children];
      disegno = nuovo;
      occhio.prepend(nuovo);
      motiOcchietto(nuovo).forEach((a) => { a.pause(); a.currentTime = 0; a.playbackRate = PASSO_OCCHIETTI; });
      prima.forEach((el) => {
        clearTimeout(el.sosta);
        if (FERMO || salta) { el.remove(); return; }
        el.animate([{ opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' });
        setTimeout(() => el.remove(), 250);
      });
    }
    if (salta) occhio.animate([{ scale: 0 }, { scale: 1 }], { duration: 380, easing: 'cubic-bezier(0.3, 1.45, 0.5, 1)' });
    if (muovi && !FERMO) gira();
  };

  const accendi = (v) => {
    voci.forEach((x) => x.classList.toggle('is-qui', x === v));
    return mostra(v, true);
  };
  voci.forEach((v) => {
    v.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && largo.matches) accendi(v); });
    v.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || !largo.matches) return;
      v.classList.remove('is-qui');
      riposa();
    });
    // col dito, o con un clic dove l'occhio sta sulle voci: un gesto solo
    v.addEventListener('click', async () => {
      if (largo.matches && PUNTATORE) return;
      await accendi(v);
      if (voce === v) riposa();
    });
  });

  mostra(voce, false);
  // gli altri disegni della sezione, pochi KB in tutto, pronti al primo passaggio
  [...new Set(voci.map((v) => v.dataset.disegno))].forEach((d) => leggiDisegno(d).catch(() => {}));
}
