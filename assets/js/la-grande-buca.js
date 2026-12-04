/* ==========================================================================
   LA GRANDE BUCA (la-grande-buca.html) — il lettore del corto. Finché non
   lo si tocca c'è la copertina (un fotogramma) col tasto tondo: YouTube non
   si carica. Al clic (o con Invio e spazio, è un <button>) al posto della
   copertina entra il video, che parte da solo. L'indirizzo sta nell'HTML
   (data-youtube) e nel database (video_url), per Produzioni.
   ========================================================================== */

document.querySelectorAll('.lgb-schermo[data-youtube]').forEach((schermo) => {
  schermo.addEventListener('click', () => {
    if (schermo.classList.contains('is-in-onda')) return;
    const video = document.createElement('iframe');
    video.title = 'La Grande Buca';
    video.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    video.allowFullscreen = true;
    video.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(schermo.dataset.youtube)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
    // il pulsante diventa un riquadro: il video riceve i clic e la tastiera
    const riquadro = document.createElement('div');
    riquadro.className = 'lgb-schermo is-in-onda';
    riquadro.append(video);
    schermo.replaceWith(riquadro);
    video.focus();
  }, { once: true });
});
