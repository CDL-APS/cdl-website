/* ==========================================================================
   EVENTI (eventi.html) — in evidenza un evento scelto nell'HTML, poi
   l'ultimo Long Story Short e Short Talks (un'introduzione ciascuno, che
   porta alla loro pagina) e gli altri eventi in schede. Ogni evento con una
   pagina si apre qui sopra, nella sala (sala-evento.js): anche la pagina di
   Short Talks, dove dal 10 dicembre 2026 stanno le sue edizioni. Si appoggia
   a dati.js, comune.js, modello-evento.js e sala-evento.js.
   ========================================================================== */

/* Le parole in grassetto nella descrizione di Long Story Short, che arriva
   dal database come testo semplice */
const GRASSETTI_LSS = ['Long Story Short', 'laboratorio collettivo'];

function conGrassetti(testo, parole) {
  return parole.reduce((html, parola) => html.replace(esc(parola), `<strong>${esc(parola)}</strong>`), esc(testo));
}

async function paginaEventi() {
  // il conto alla rovescia del blocco in evidenza parte subito, senza aspettare i dati
  const evidenza = document.getElementById('evidenza');
  if (evidenza) preparaConti(evidenza);
  preparaScorre(document.querySelector('#blocco-lss .rullino'));
  preparaScorre(document.querySelector('#blocco-short-talks .rullino'));
  // Short Talks: la sua pagina è un file del sito, non serve il database
  preparaEvento(document.getElementById('short-talks'), '.marchio-serie');

  const eventi = await caricaEventi();
  ricordaEventi(eventi);
  const lss = eventi.find((e) => e.serie === 'long-story-short');

  // In evidenza: l'evento scritto nell'HTML (data-evento è il suo codice).
  // L'indirizzo arriva dal database; finché l'evento non c'è resta quello
  // dell'HTML.
  const inEvidenza = evidenza && eventi.find((e) => e.codice === evidenza.dataset.evento);
  if (inEvidenza && paginaEvento(inEvidenza)) evidenza.href = paginaEvento(inEvidenza);

  // Long Story Short, subito sotto: la breve descrizione, fino a due frasi
  if (lss) {
    const frasi = (lss.descrizione || lss.riassunto || '').match(/[^.!?]+[.!?]+/g) || [lss.descrizione || ''];
    document.getElementById('lss-descrizione').innerHTML = conGrassetti(frasi.slice(0, 2).join('').trim(), GRASSETTI_LSS);
    const pagina = paginaEvento(lss);
    if (pagina) document.getElementById('lss').href = pagina;
  }

  // Gli altri: né Long Story Short né quello in evidenza, né le edizioni di
  // una serie con una pagina sua (gli Short Talks, PAGINE_SERIE in dati.js)
  riempiSchede('blocco-altri', eventi.filter((e) => e !== lss && e !== inEvidenza && !PAGINE_SERIE[e.serie]).map(schedaEvento));

  // Ogni evento si apre qui, sopra la pagina: dalla scheda sale il logo
  // dell'evento (o, senza logo, cresce la foto), da In evidenza e da Long
  // Story Short il loro lettering
  preparaEvento(evidenza, '.marchio-serie');
  preparaEvento(document.getElementById('lss'), '.marchio-serie');
  document.querySelectorAll('#blocco-altri a.scheda-g').forEach((link) => preparaEvento(link, '.logo-evento', '.cornice'));
}

document.addEventListener('DOMContentLoaded', () => {
  paginaEventi().catch(console.error);
});
