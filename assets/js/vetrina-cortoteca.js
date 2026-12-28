/* ==========================================================================
   LA SLIDE DELLA CORTOTECA nella vetrina della home. Una slide che porta a
   cortoteca.html, senza un'immagine o un lettering suoi, non è la slide
   comune: è disegnata qui, con gli elementi del post di lancio (25 dicembre
   2026): il lettering con gli occhi vivi (occhi.js), l'occhio che proietta il
   motto, i sedili e le teste in lilla, l'occhietto innamorato (occhietti.js).
   La riga e il tasto stanno sotto il fascio, allineati al motto (scelta
   dell'utente: provati in basso a sinistra come nelle altre slide, scartati).

   Testo e invito compilati in gestione prendono il posto di quelli scritti
   qui. Va caricato dopo occhi.js e occhietti.js e prima di home.js; lo stile
   sta in home.css (.slide-ct).
   ========================================================================== */

const slideCortoteca = (() => {
  const LUCE = 'M278.5 0H431A20 20 0 0 1 451 20V225A20 20 0 0 1 431 245H338A34 34 0 0 0 338 313H431A20 20 0 0 1 451 333V537A20 20 0 0 1 431 557H278.5A278.5 278.5 0 0 1 278.5 0Z';
  const TESTA = '<svg viewBox="-62 -62 124 124" aria-hidden="true"><circle r="62" fill="#b9bbf8"/><circle cy="12" r="62" fill="#26274a"/></svg>';
  // I posti occupati, contati dal sedile al centro
  const TESTE = [-4, -1, 4];
  const INNAMORATO = 2;

  /* La platea: una fila di sedili larga quanto la slide, uno sempre al centro.
     Teste e occhietto stanno dietro lo schienale */
  function platea() {
    const el = document.createElement('div');
    el.className = 'slide-ct__platea';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="slide-ct__teste">${TESTE.map((k) => `<span class="slide-ct__testa" style="--k:${k}">${TESTA}</span>`).join('')}</div><div class="slide-ct__sedili"></div>`;
    occhietto('generi/romantico').then((occhio) => {
      const posto = document.createElement('span');
      posto.className = 'slide-ct__spettatore';
      posto.style.setProperty('--k', INNAMORATO);
      posto.append(occhio);
      el.firstElementChild.append(posto);
      motiOcchietto(occhio).forEach((a) => { a.playbackRate = PASSO_OCCHIETTI; });
    }).catch(() => {}); // senza il disegno resta un posto vuoto
    return el;
  }

  /* La slide, o null se la riga è di quelle comuni */
  return function componi(riga) {
    if (riga.pagina !== 'cortoteca.html' || riga.immagine || riga.lettering) return null;
    const slide = document.createElement('div');
    slide.className = 'vetrina__slide hero slide-ct';
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'slide');
    slide.nome = 'Cortoteca';
    slide.innerHTML = `
      <div class="wrap slide-ct__corpo">
        <h2 class="slide-ct__nome"><span class="sr-only">Cortoteca</span></h2>
        <p class="slide-ct__motto">
          <span class="slide-ct__sopra">I corti indipendenti</span>
          <span class="slide-ct__luce">
            <svg class="slide-ct__occhio" viewBox="-281.5 -281.5 563 563" aria-hidden="true">
              <clipPath id="slide-ct-bulbo"><circle r="144"/></clipPath>
              <circle r="281.5" fill="var(--cortoteca)"/><circle r="142" fill="#fff"/>
              <g clip-path="url(#slide-ct-bulbo)"><rect class="slide-ct__palpebra" x="-150" y="-205" width="300" height="60" fill="var(--cortoteca)"/></g>
            </svg>
            <span class="slide-ct__fascio" aria-hidden="true"></span>
            <svg class="slide-ct__occhio" viewBox="-281.5 -281.5 563 563" aria-hidden="true">
              <circle cx="57" r="74"/><path fill="#fff" transform="translate(74.4 -40) scale(.0431)" d="${LUCE}"/>
            </svg>
            <span class="slide-ct__visti">vanno visti.</span>
          </span>
        </p>
        <div class="slide-ct__piede">
          <p class="slide-ct__riga">${esc(riga.testo || 'In streaming, gratis.')}</p>
          <a class="btn btn--pieno slide-ct__invito" href="cortoteca">${esc(riga.invito || 'Entra in Cortoteca')} ${FRECCIA}</a>
        </div>
      </div>`;
    // il lettering è quello dell'indice della home
    const lettering = document.querySelector('.sezione--cortoteca .lettering').cloneNode(true);
    slide.querySelector('.slide-ct__nome').append(lettering);
    slide.append(platea());
    // gli occhi si accendono quando il lettering è nella pagina
    requestAnimationFrame(() => accendiOcchiVivi(lettering));
    // il fascio si apre quando la slide arriva in vista
    new IntersectionObserver(([voce]) => {
      if (voce.intersectionRatio > 0.55) slide.classList.add('in-scena');
      else if (!voce.isIntersecting) slide.classList.remove('in-scena');
    }, { threshold: [0, 0.6] }).observe(slide);
    return slide;
  };
})();
