/* ==========================================================================
   EVENTO (evento.html) — la pagina di un evento composta dal database,
   aperta da sola. Risponde a /eventi/<codice> (netlify.toml, che con una
   edge function ci scrive anche titolo e anteprima per i link condivisi:
   netlify/edge-functions/evento.js); il vecchio evento.html?e=<codice>
   diventa quell'indirizzo. La disegna con modello-evento.js. Un evento
   che non usa il modello porta alla sua pagina scritta a mano; senza
   codice, o con un codice che non c'è, "Evento non trovato". Si appoggia a
   dati.js, comune.js e modello-evento.js.
   ========================================================================== */

/* L'anteprima della gestione (evento.html?anteprima): i dati del modulo,
   anche non salvati, lasciati nella memoria del browser */
function eventoInAnteprima() {
  try {
    const evento = JSON.parse(localStorage.getItem('cdl-anteprima-evento') || 'null');
    return evento && typeof evento === 'object' && evento.titolo ? evento : null;
  } catch {
    return null;
  }
}

// Il codice dell'evento: dall'indirizzo (/eventi/short-talks-1) o, come
// fino al 7 dicembre 2026, dalla query string (evento.html?e=short-talks-1)
function codiceEvento(parametri) {
  const m = /^\/eventi\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(location.pathname);
  return m ? m[1] : parametri.get('e') || '';
}

async function apriPaginaEvento() {
  const parametri = new URLSearchParams(location.search);
  const anteprima = parametri.has('anteprima');
  const codice = codiceEvento(parametri);
  let evento = anteprima ? eventoInAnteprima() : null;
  if (!anteprima && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(codice)) {
    try {
      const eventi = await leggi('eventi', `select=${COLONNE_EVENTI}&pubblicato=eq.true&codice=eq.${codice}`);
      evento = eventi.find((e) => e.codice === codice) || null;
    } catch (errore) {
      console.error(errore);
    }
  }
  if (!anteprima && evento && !conModello(evento)) {
    if (paginaEvento(evento)) { location.replace(paginaEvento(evento)); return; }
    // col modello in pausa un evento senza pagina scritta a mano non si compone
    if (!MODELLO_EVENTI) evento = null;
  }
  const main = document.querySelector('main');
  if (!evento) { document.getElementById('evento-avviso').hidden = false; return; }
  // da evento.html?e=… all'indirizzo dell'evento, senza ricaricare
  if (!anteprima && parametri.has('e')) {
    parametri.delete('e');
    const resto = parametri.toString();
    history.replaceState(null, '', `/${paginaEvento(evento)}${resto ? '?' + resto : ''}`);
  }

  const pagina = await componiEvento(evento);
  document.title = (anteprima ? 'Anteprima: ' : '') + pagina.titolo;
  // la descrizione per i motori di ricerca: quella scritta o l'inizio della presentazione
  const descrizione = evento.descrizione || (evento.presentazione || '').split(/\n\s*\n/)[0].replace(/\*\*|\[([^\]]*)\]\([^)]*\)/g, '$1').trim();
  if (descrizione) document.querySelector('meta[name="description"]').content = descrizione;
  main.innerHTML = pagina.html;
  vestiEvento(document.body, main, pagina);
  preparaGiostre(main);
  if (anteprima) {
    main.insertAdjacentHTML('afterbegin', '<p class="avviso-anteprima" role="status">Anteprima dalla gestione: la pagina come sarà dopo il salvataggio. Si aggiorna premendo di nuovo Anteprima.</p>');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  apriPaginaEvento().catch((errore) => {
    console.error(errore);
    const avviso = document.getElementById('evento-avviso');
    if (avviso) avviso.hidden = false;
  });
});
