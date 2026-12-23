/* ==========================================================================
   OCCHI DELLA CORTOTECA. In cortoteca.html: gli occhi del lettering, quelli
   nel posto vuoto della galleria e quelli dietro il piede. In home: gli occhi
   del lettering nell'indice e quelli ai bordi, chiusi finché non si passa
   sulla Cortoteca. Hanno umori che dipendono dall'ora e dai gesti di chi
   guarda. Va caricato dopo comune.js (FERMO, PUNTATORE) e prima di
   cortoteca.js o home.js. Quelli della 404 sono un'altra cosa: .occhio, in
   comune.js.

   Disegni, tempi e reazioni vengono da "Cortoteca_per_il_sito"
   (cortoteca-occhi.js, versione 9, dicembre 2026), riscritti per gruppi di
   due o tre occhi.

   La giornata, secondo l'orologio di chi guarda (FASCE):
     7-9 e 23-2   infastiditi
     9-23         curiosi, ogni tanto innamorati o sorpresi
     2-7          dormono, con le Z
   Le reazioni, dalla più forte: il tocco su un occhio, il sonno, le
   reazioni a tempo (rabbia, cuori, sorpresa), l'umore scelto con un clic su
   un punto vuoto della pagina, lo stato dell'ora.

   Per le prove: ?ora=8, ?ora=15, ?ora=23, ?ora=3 nell'indirizzo.

   Gli occhi sono di due tipi: "lettera" (la O del lettering, col bulbo
   dentro il disco arancio) e "bulbo" (solo il bulbo bianco; la palpebra è
   un disco arancio che lo copre, e da chiuso resta la feritoia).
   ========================================================================== */

const accendiOcchiVivi = (() => {
  const FASCE = { infastidito: [[7, 9], [23, 2]], notte: [[2, 7]] };
  const PISOLINO = 90000; // senza un gesto per tanto, si appisolano

  const BULBO = 142; // raggio del bulbo: tutte le misure sono in queste unità
  const DISCO = 281.5;
  const FERITOIA = 68;
  const PUPILLA = 74;
  const C = 'M278.5 0H431A20 20 0 0 1 451 20V225A20 20 0 0 1 431 245H338A34 34 0 0 0 338 313H431A20 20 0 0 1 451 333V537A20 20 0 0 1 431 557H278.5A278.5 278.5 0 0 1 278.5 0Z';
  const CUORE = 'M0 76L-68 8A48.1 48.1 0 0 1 0 -60A48.1 48.1 0 0 1 68 8Z';
  const VENA = [0, 90, 180, 270].map((g) => `<path transform="rotate(${g})" d="M15 64C17 32 32 17 64 15"/>`).join('');
  const ZETA = 'M20 0H300A20 20 0 0 1 320 20V118A24 24 0 0 1 313 135L171 282H300A20 20 0 0 1 320 302V400A20 20 0 0 1 300 420H20A20 20 0 0 1 0 400V302A24 24 0 0 1 7 285L149 138H20A20 20 0 0 1 0 118V20A20 20 0 0 1 20 0Z';
  // Quanto sono grandi, e quanto lontane, la vena e le Z attorno all'occhio
  const TIPI = {
    lettera: { attorno: 1, vena: 1.9, zeta: 0.6 },
    bulbo: { attorno: 0.52, vena: 1.05, zeta: 0.5 },
  };

  const finta = new URLSearchParams(location.search).get('ora');
  const adesso = () => performance.now();
  const gruppi = new Set();
  const accesi = new WeakMap(); // contenitore → gruppo
  const puntatore = { x: 0, y: 0, t: -1e9, scatto: -1e9, scia: 0 };
  let svegli = adesso(); // l'ultimo gesto
  let umore = null;      // scelto con un clic, vale per tutti
  let ultimo = 'curioso';
  let serie = 0;
  let giro = 0;
  let prima = 0;

  function fascia() {
    const h = finta === null ? new Date().getHours() : Number(finta);
    const dentro = (ore) => ore.some(([da, a]) => (da < a ? h >= da && h < a : h >= da || h < a));
    if (dentro(FASCE.notte)) return 'notte';
    return dentro(FASCE.infastidito) ? 'infastidito' : 'giorno';
  }
  const dormono = () => fascia() === 'notte' || adesso() - svegli > PISOLINO;
  const riprova = (ms) => setTimeout(vai, ms + 20); // allo scadere di una reazione

  /* ---- Il disegno di un occhio ---- */
  function disegna(tipo, conZeta) {
    const id = 'occhio-vivo-' + (++serie);
    const t = TIPI[tipo];
    const zeta = [[0, 0, 0.3], [105, -120, 0.44], [255, -290, 0.62]].map(([x, y, s], i) =>
      `<g transform="translate(${x} ${y}) scale(${s})"><path style="animation-delay:${i * 0.45}s" d="${ZETA}"/></g>`).join('');
    return `
      <clipPath id="${id}-a"><rect class="ov-forma"/></clipPath>
      <clipPath id="${id}-b"><rect class="ov-sotto" x="-500" y="-400" width="1000" height="1000"/></clipPath>
      <circle class="ov-disco" r="${DISCO}"/>
      <rect class="ov-forma ov-feritoia"/>
      <g class="ov-dentro" clip-path="url(#${id}-a)"><g clip-path="url(#${id}-b)">
        <rect x="-190" y="-190" width="380" height="380" fill="#fff"/>
        <g class="ov-pupilla"><circle r="${PUPILLA}"/><path fill="#fff" transform="translate(17.4 -40) scale(.0431)" d="${C}"/></g>
        <g class="ov-cuore"><path d="${CUORE}"/><path fill="#fff" transform="translate(30 -44) scale(.0431)" d="${C}"/></g>
      </g></g>
      <g class="ov-vena" opacity="0"><g stroke="#000" stroke-width="46">${VENA}</g><g class="ov-vena__rosso" stroke-width="27">${VENA}</g></g>
      ${conZeta ? `<g class="ov-zeta" transform="translate(${190 * t.attorno} ${-235 * t.attorno}) scale(${t.zeta})">${zeta}</g>` : ''}
      ${tipo === 'lettera' ? '<circle class="ov-tocco" r="320" fill="transparent"/>' : ''}`;
  }

  /* ---- Accendere un gruppo: gli occhi che stanno nel contenitore. Le due
     opzioni servono alla home:
       interruttore  l'elemento che li apre quando ha sopra il puntatore o il
                     fuoco; altrimenti restano chiusi. Non si toccano: un clic
                     lì porta alla Cortoteca
       volo          il contenitore di cui questo è la copia, in volo verso la
                     Cortoteca: partono come sono là e prendono la posa che
                     avranno all'arrivo ---- */
  function accendi(contenitore, { interruttore = null, volo = null } = {}) {
    const elementi = [...contenitore.querySelectorAll('.occhio-vivo')];
    if (!elementi.length) return;
    const gruppo = { interruttore, volo, stato: null, singolo: null, altro: null, auto: null, colpi: [], sguardo: null };
    gruppo.occhi = elementi.map((el, i) => {
      const tipo = el.dataset.tipo === 'lettera' ? 'lettera' : 'bulbo';
      const zeta = i === elementi.length - 1;
      el.innerHTML = tipo === 'lettera' ? disegna(tipo, zeta) : `<svg viewBox="-142 -142 284 284">${disegna(tipo, zeta)}</svg>`;
      const uno = (c) => el.querySelector('.ov-' + c);
      const tocco = tipo === 'lettera' ? uno('tocco') : el;
      const occhio = {
        el, tipo, tocco, su: false, chiude: 0, nata: 0, arrabbiato: false,
        verso: i < elementi.length - 1 ? 1 : -1, // da che parte sta il vicino
        forme: el.querySelectorAll('.ov-forma'),
        disco: uno('disco'), feritoia: uno('feritoia'), dentro: uno('dentro'), pupilla: uno('pupilla'),
        cuore: uno('cuore'), sotto: uno('sotto'), vena: uno('vena'), zeta: uno('zeta'),
      };
      if (interruttore || volo) return occhio;
      tocco.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { occhio.su = true; vai(); } });
      tocco.addEventListener('pointerleave', () => { occhio.su = false; vai(); });
      tocco.addEventListener('click', () => tocca(gruppo, i));
      return occhio;
    });
    gruppi.add(gruppo);
    accesi.set(contenitore, gruppo);
    if (interruttore) ['pointerenter', 'pointerleave', 'focusin', 'focusout'].forEach((e) => interruttore.addEventListener(e, vai));
    // Nasce già nell'umore del momento: la galleria si ridisegna a ogni ricerca
    const originali = volo && accesi.get(volo);
    gruppo.occhi.forEach((o, i) => { o.v = originali ? { ...originali.occhi[i].v } : meta(gruppo, o, i, adesso()); scrivi(gruppo, o, adesso()); });
    if (!volo) {
      battiti(gruppo);
      occhiate(gruppo);
    }
    vai();
  }
  const acceso = (gruppo) => {
    if (gruppo.occhi[0].el.isConnected) return true;
    gruppi.delete(gruppo);
    return false;
  };
  const aperto = (gruppo) => !gruppo.interruttore || gruppo.interruttore.matches(':hover, :focus-within');
  const visibile = (gruppo) => aperto(gruppo) && gruppo.occhi[0].el.getBoundingClientRect().width > 0;

  /* ---- Il tocco: occhiolino, poi cuori, poi rabbia ---- */
  function tocca(gruppo, i) {
    const ora = adesso();
    if (dormono()) { // se ne apre uno solo, svegliato male
      gruppo.singolo = { i, nome: 'infastidito', fino: ora + 3000 };
      riprova(3000);
      return vai();
    }
    gruppo.colpi = gruppo.colpi.filter((t) => ora - t < 1600).concat(ora);
    const colpi = gruppo.colpi.length;
    if (colpi === 1) {
      gruppo.singolo = { i, nome: 'chiuso', fino: ora + 420 };
      gruppo.altro = { i: i + gruppo.occhi[i].verso, fino: ora + 1000 };
      riprova(420);
      riprova(1000);
    } else {
      gruppo.singolo = null;
      if (colpi < 4) reagisci(gruppo, 'cuore', 2400);
      else reagisci(gruppo, 'arrabbiato', 1600);
    }
    vai();
  }
  function reagisci(gruppo, nome, ms) {
    gruppo.altro = null;
    gruppo.stato = { nome, fino: adesso() + ms };
    riprova(ms);
    vai();
  }

  /* ---- Da soli: palpebre, occhiate intorno, un umore ogni tanto ---- */
  function battiti(gruppo) {
    if (FERMO) return;
    // le O del lettering battono insieme, gli occhi sparsi ognuno per conto suo
    const insieme = gruppo.occhi[0].tipo === 'lettera' ? [gruppo.occhi] : gruppo.occhi.map((o) => [o]);
    insieme.forEach((occhi) => {
      const batti = () => setTimeout(() => {
        if (!acceso(gruppo)) return;
        if (!document.hidden && !dormono() && !gruppo.stato) {
          occhi.forEach((o) => { o.chiude = adesso() + 120; });
          vai();
          riprova(120);
        }
        batti();
      }, 2400 + Math.random() * 4200);
      batti();
    });
  }
  function occhiate(gruppo) {
    if (FERMO) return;
    setTimeout(() => {
      if (!acceso(gruppo)) return;
      const a = Math.random() * 2 * Math.PI;
      const r = 20 + Math.random() * 34;
      gruppo.sguardo = gruppo.sguardo || Math.random() < 0.5 ? null : [Math.cos(a) * r, Math.sin(a) * r * 0.8];
      vai();
      occhiate(gruppo);
    }, 1800 + Math.random() * 2600);
  }
  // Un gruppo alla volta, mai tutta la pagina insieme
  (function alterna() {
    setTimeout(() => {
      const liberi = [...gruppi].filter((g) => acceso(g) && !g.stato && visibile(g));
      if (!document.hidden && liberi.length && !umore && fascia() === 'giorno' && !dormono()) {
        const gruppo = liberi[Math.floor(Math.random() * liberi.length)];
        gruppo.auto = { nome: Math.random() < 0.5 ? 'cuore' : 'sorpreso', fino: adesso() + 5000 };
        riprova(5000);
        vai();
      }
      alterna();
    }, 18000 + Math.random() * 17000);
  })();

  /* ---- I gesti di chi guarda ---- */
  function gesto() {
    const appisolati = dormono();
    svegli = adesso();
    if (appisolati && fascia() === 'giorno') gruppi.forEach((g) => reagisci(g, 'sorpreso', 700));
    vai();
  }
  function punta(x, y) { puntatore.x = x; puntatore.y = y; puntatore.t = adesso(); }
  const mosso = (e) => {
    const ora = adesso();
    const dt = ora - puntatore.t;
    const veloce = dt > 0 && dt < 80 && Math.hypot(e.clientX - puntatore.x, e.clientY - puntatore.y) / dt > 5;
    puntatore.scia = veloce && e.type === 'pointermove' ? puntatore.scia + 1 : 0;
    punta(e.clientX, e.clientY);
    gesto();
    if (puntatore.scia > 3 && ora - puntatore.scatto > 7000 && fascia() === 'giorno') {
      puntatore.scatto = ora;
      gruppi.forEach((g) => { if (!g.stato) reagisci(g, 'sorpreso', 900); });
    }
  };
  addEventListener('pointermove', mosso, { passive: true });
  addEventListener('pointerdown', mosso, { passive: true });
  addEventListener('keydown', gesto);
  document.addEventListener('focusin', (e) => {
    const r = e.target.getBoundingClientRect();
    punta(r.left + r.width / 2, r.top + r.height / 2);
    vai();
  });
  addEventListener('scroll', () => {
    // senza puntatore seguono lo scorrimento, verso il centro dello schermo:
    // più in basso, le pupille di quelli del piede ci finirebbero dietro
    if (!PUNTATORE) punta(innerWidth * (0.5 + 0.45 * Math.sin(scrollY / 160)), innerHeight / 2);
    gesto();
  }, { passive: true });

  // Un clic su un punto vuoto, di giorno: un umore a caso per tutti, mai lo
  // stesso due volte di fila
  const COMANDI = 'a, button, input, select, textarea, label, summary, video, iframe, .occhio-vivo, .sala-corto';
  let giu = null;
  addEventListener('pointerdown', (e) => {
    giu = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
  }, { passive: true });
  addEventListener('pointercancel', () => { giu = null; });
  addEventListener('pointerup', (e) => {
    const g = giu;
    giu = null;
    if (!g || e.timeStamp - g.t > 600 || Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) return;
    if (fascia() !== 'giorno' || (e.target.closest && e.target.closest(COMANDI))) return;
    const altri = ['curioso', 'cuore', 'sorpreso'].filter((u) => u !== ultimo);
    ultimo = altri[Math.floor(Math.random() * altri.length)];
    umore = ultimo === 'curioso' ? null : ultimo; // curioso è la posa di sempre
    gruppi.forEach((gr) => { gr.stato = gr.altro = gr.singolo = gr.auto = null; });
    vai();
  }, { passive: true });

  /* ---- Dove deve andare un occhio: apertura, palpebra (con angolo),
     raggio del bulbo, pupilla (misura e posto), cuore, vena ---- */
  function meta(gruppo, o, i, ora) {
    const m = { apre: 1, palpebra: 0, bulbo: BULBO, pupilla: 1, x: 17, y: -57, cuore: 0, angolo: 0, vena: 0 };
    if (!aperto(gruppo)) return { ...m, apre: 0 };
    if (gruppo.volo) return dormono() ? { ...m, apre: 0 } : fascia() === 'infastidito' ? { ...m, palpebra: 0.34, x: -50, y: 17 } : m;
    ['stato', 'singolo', 'altro', 'auto'].forEach((k) => { if (gruppo[k] && ora > gruppo[k].fino) gruppo[k] = null; });
    const f = fascia();
    const fondo = f === 'infastidito' ? 'infastidito' : f === 'giorno' ? umore || (gruppo.auto && gruppo.auto.nome) : null;
    let nome = fondo;
    if (gruppo.singolo && gruppo.singolo.i === i) nome = gruppo.singolo.nome;
    else if (dormono()) nome = 'dorme';
    else if (gruppo.altro && gruppo.altro.i === i) nome = 'arrabbiato';
    else if (gruppo.stato) nome = gruppo.stato.nome;
    if (nome === 'dorme' || nome === 'chiuso') return { ...m, apre: 0 };

    const cuore = nome === 'cuore';
    const sorpreso = nome === 'sorpreso';
    const noia = nome === 'infastidito';
    const rabbia = nome === 'arrabbiato';
    if (cuore) Object.assign(m, { pupilla: 0, cuore: 1, bulbo: 152 });
    if (sorpreso) Object.assign(m, { x: 0, y: 0, pupilla: 0.6, bulbo: 176 });
    if (noia) Object.assign(m, { palpebra: 0.34, x: -50, y: 17 });
    // la palpebra tagliata in diagonale scende verso il vicino; la vena sta su un occhio solo
    if (rabbia) Object.assign(m, { palpebra: 0.33, angolo: 25 * o.verso, y: 22, vena: gruppo.altro || i === gruppo.occhi.length - 1 ? 1 : 0 });
    // una sorpresa di un attimo guarda dritto; se è l'umore del momento, segue
    if ((sorpreso || noia) && nome !== fondo) return m;

    if (!FERMO) {
      const segue = cuore || sorpreso || noia || rabbia;
      if (puntatore.t > 0 && (segue || ora - puntatore.t < 3500)) {
        const r = o.tocco.getBoundingClientRect();
        const dx = puntatore.x - r.left - r.width / 2;
        const dy = puntatore.y - r.top - r.height / 2;
        const d = Math.hypot(dx, dy) || 1;
        const forza = Math.min(1, d / ((r.width || 1) * 1.1)) * 58;
        m.x = dx / d * forza;
        m.y = dy / d * forza;
      } else if (!segue && gruppo.sguardo) [m.x, m.y] = gruppo.sguardo;
      if (o.su && !segue) m.pupilla = 1.2;
      if (o.chiude > ora && !gruppo.stato && !gruppo.altro) m.apre = 0;
    }
    if (rabbia) { m.x *= 0.8; m.y = Math.max(m.y, 22); }
    if (noia) m.y = Math.max(m.y, 17);
    return m;
  }

  /* ---- Il movimento: un solo giro per tutti, fermo quando nessuno si muove ---- */
  function vai() {
    if (giro) return;
    prima = adesso();
    giro = requestAnimationFrame(passo);
  }
  const VICINO = { x: 0.15, y: 0.15, bulbo: 0.15, angolo: 0.15 };
  const VELOCE = { apre: 26, x: 13, y: 13 };
  function passo() {
    giro = 0;
    const t = adesso();
    const dt = Math.min(0.05, Math.max(0.001, (t - prima) / 1000));
    prima = t;
    let ancora = false;
    gruppi.forEach((gruppo) => {
      if (!acceso(gruppo)) return;
      gruppo.occhi.forEach((o, i) => {
        const m = meta(gruppo, o, i, t);
        for (const k in m) {
          const d = m[k] - o.v[k];
          if (FERMO || Math.abs(d) < (VICINO[k] || 0.004)) o.v[k] = m[k];
          else { o.v[k] += d * (1 - Math.exp(-(VELOCE[k] || 16) * dt)); ancora = true; }
        }
        if (m.vena && !o.arrabbiato) o.nata = t;
        o.arrabbiato = Boolean(m.vena);
        if (!FERMO && (m.cuore || (m.vena && t - o.nata < 360))) ancora = true;
        scrivi(gruppo, o, t);
      });
    });
    if (ancora) giro = requestAnimationFrame(passo);
  }

  function scrivi(gruppo, o, t) {
    const v = o.v;
    const n = (x) => x.toFixed(2);
    const bulbo = o.tipo === 'bulbo';
    const lettera = TIPI[o.tipo];
    // l'apertura va dal cerchio alla feritoia del logo CDL
    const chiusa = bulbo ? { w: v.bulbo, h: FERITOIA / 2 } : { w: v.bulbo * 2, h: FERITOIA };
    const w = chiusa.w + (v.bulbo * 2 - chiusa.w) * v.apre;
    const h = chiusa.h + (v.bulbo * 2 - chiusa.h) * v.apre;
    o.forme.forEach((f) => {
      f.setAttribute('x', n(-w / 2)); f.setAttribute('y', n(-h / 2));
      f.setAttribute('width', n(w)); f.setAttribute('height', n(h)); f.setAttribute('rx', n(h / 2));
    });
    // un filo più piccolo del bianco, che non lasci un bordo arancio
    if (bulbo) o.disco.setAttribute('r', n(v.bulbo - 1.5));
    o.feritoia.style.visibility = v.apre < 0.25 ? 'visible' : 'hidden';
    o.dentro.setAttribute('opacity', n(Math.min(1, v.apre * 4)));
    o.pupilla.setAttribute('transform', `translate(${n(v.x)} ${n(v.y)}) scale(${v.pupilla.toFixed(3)})`);
    const batte = FERMO ? 1 : 1 + 0.09 * Math.max(0, Math.sin(t / 105)) * v.cuore;
    o.cuore.setAttribute('transform', `translate(${n(v.x * 0.56)} ${n(v.y * 0.56)}) scale(${(v.cuore * 1.22 * batte).toFixed(3)})`);
    // la vena compare in alto, verso l'esterno, con un solo rimbalzo
    const p = FERMO ? 0 : Math.min(1, (t - o.nata) / 340) - 1;
    const vena = o.arrabbiato ? 1 + 3.6 * p * p * p + 2.6 * p * p : v.vena;
    o.vena.setAttribute('opacity', n(Math.min(1, v.vena * 2)));
    o.vena.setAttribute('transform', `translate(${n(-205 * o.verso * lettera.attorno)} ${n(-235 * lettera.attorno)}) rotate(${12 * o.verso}) scale(${(vena * lettera.vena).toFixed(3)})`);
    // sotto la palpebra il bianco non c'è
    const taglio = v.palpebra < 0.004 ? -400 : -v.bulbo + 2 * v.bulbo * v.palpebra;
    o.sotto.setAttribute('y', n(taglio));
    o.sotto.setAttribute('transform', `rotate(${n(v.angolo)} 0 ${n(taglio)})`);
    if (o.zeta) o.zeta.classList.toggle('is-visibile', dormono() && !gruppo.singolo && aperto(gruppo));
  }

  setInterval(vai, 5000); // il cambio di fascia e il pisolino
  return accendi;
})();

document.querySelectorAll('.parola--lettering .lettering, .occhi-chiusura--piede').forEach((el) => accendiOcchiVivi(el));
