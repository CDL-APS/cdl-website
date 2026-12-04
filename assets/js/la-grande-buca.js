/* ==========================================================================
   LA GRANDE BUCA (la-grande-buca.html) — l'attesa della prima still e il
   lettore del corto. Finché non
   lo si tocca c'è la copertina (un fotogramma) col tasto tondo: YouTube non
   si carica. Al clic (o con Invio e spazio, è un <button>) al posto della
   copertina entra il video, che parte da solo. L'indirizzo sta nell'HTML
   (data-youtube) e nel database (video_url), per Produzioni.
   ========================================================================== */

// La prima still prima del lettering: finché non è caricata (al massimo
// 1,5 secondi) il lettering resta fermo prima del primo tratto e la still
// è nascosta; poi la still entra e il lettering le si scrive sopra
(function primaStill() {
  const scorre = document.querySelector('.lgb-scorre');
  const foto = scorre?.querySelector('.lgb-still img');
  if (!foto || (foto.complete && foto.naturalWidth)) return;
  scorre.classList.add('lgb-attesa');
  const via = () => scorre.classList.remove('lgb-attesa');
  foto.addEventListener('load', via, { once: true });
  foto.addEventListener('error', via, { once: true });
  setTimeout(via, 1500);
}());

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
