/* ==========================================================================
   SHORT TALKS (short-talks.html) — la pagina della serie, dal 10 dicembre
   2026: il lettering, il racconto, le foto che scorrono, i numeri e tutte
   le edizioni (gli eventi con serie short-talks, anche quelli creati dalla
   gestione, che compaiono qui da soli). Un'edizione si apre qui sopra,
   nella sala (sala-evento.js), come in Eventi. La stessa pagina si apre
   anche nella sala di Eventi: lì le edizioni le scrive sala-evento.js.
   Si appoggia a dati.js, comune.js, modello-evento.js e sala-evento.js.
   ========================================================================== */

async function paginaShortTalks() {
  preparaScorre(document.querySelector('main .rullino'));
  const eventi = await caricaEventi();
  ricordaEventi(eventi);
  riempiEdizioni(document.querySelector('main'));
  // dalla scheda sale il logo dell'edizione (o, senza logo, cresce la foto)
  document.querySelectorAll('main a.scheda-g').forEach((link) => preparaEvento(link, '.logo-evento', '.cornice'));
}

document.addEventListener('DOMContentLoaded', () => {
  paginaShortTalks().catch(console.error);
});
