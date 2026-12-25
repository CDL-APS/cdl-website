/* ==========================================================================
   LA GRANDE BUCA (la-grande-buca.html) — l'attesa della prima still. Il
   corto si guarda in Cortoteca, non qui.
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
