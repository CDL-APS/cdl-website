/* ==========================================================================
   GESTIONE — Dashboard: le sue sezioni, che si aprono e si chiudono, la
   vetrina della home (tabella vetrina, vedi
   supabase/migrations/20261121120000_vetrina_home.sql) e le pagine del sito.

   In cima le slide della vetrina, nell'ordine in cui scorrono in home: la
   sala (l'apertura, sempre presente: si sposta ma non si toglie) e i
   contenuti in evidenza. Di ogni contenuto si possono riscrivere titolo,
   riga di testo, invito e colore, cambiare l'immagine (caricata nella
   cartella vetrina/ dello spazio immagini) o spegnerlo per un po'. Un campo
   vuoto prende il valore della pagina a cui la slide porta, che si vede in
   grigio come suggerimento.
   Sotto, le pagine del sito: le pagine fisse
   (PAGINE_SITO in dati.js), ogni evento e ogni corto, con il loro stato,
   il collegamento per aprirli e il tasto per metterli in vetrina (o
   toglierli); un evento con la pagina scritta a mano ha anche "Modifica",
   perché la scheda Short Talks non lo elenca. Ogni modifica si salva subito: la home la vede al
   caricamento successivo.

   Viene dopo gestione.js e gestione-rullino.js e ne usa client, stato,
   caricaFonti (eventi e opere, anche non pubblicati, in rullino.eventi e
   rullino.opere), immagineRullino e tastoIcona; da riservato.js e dati.js
   $, avviso, messaggioErrore, formattaData, ridimensiona, controllaTitolo, BUCKET_IMMAGINI,
   PAGINE_SITO, paginaEvento, esc.
   ========================================================================== */

const CARTELLA_VETRINA = 'vetrina';
const IMMAGINE_SALA = 'assets/img/sfondi/wallpaper-cdl.jpg';

const vetrinaGestione = {
  righe: [],       // la tabella vetrina, in ordine
  occupato: false  // una scrittura in corso: i clic aspettano
};

/* --------------------------------------------------------------------------
   Dati
   -------------------------------------------------------------------------- */
async function caricaSlide() {
  const { data, error } = await client.from('vetrina')
    .select('id, tipo, evento_id, opera_id, pagina, titolo, testo, invito, immagine, lettering, colore, colore_testo, attiva, posizione')
    .order('posizione').order('id');
  if (error) throw error;
  vetrinaGestione.righe = data;
}

function indirizzoCorto(opera) {
  return indirizzoOpera(opera); // dati.js: la pagina scritta a mano, se c'è
}

function dataEstesa(giorno) {
  return giorno ? new Date(giorno + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
}

/* Dove porta una slide: che cos'è, come si chiama, il suo indirizzo, se è
   pubblicata, e i valori che la home ne ricava quando i campi sono vuoti
   (gli stessi di ricavaSlide in home.js) */
function destinazione(riga) {
  if (riga.tipo === 'apertura') {
    return { tipo: 'Apertura', nome: 'La sala vista dall\'alto', href: '/', pubblicata: true, ricavati: { immagine: IMMAGINE_SALA } };
  }
  if (riga.evento_id) {
    const e = rullino.eventi.find((x) => x.id === riga.evento_id);
    if (!e) return { tipo: 'Evento', nome: 'un evento eliminato', href: null, pubblicata: false, ricavati: {} };
    const futuro = inArrivo(e) || e.data_inizio >= new Date().toLocaleDateString('sv');
    return {
      tipo: 'Evento', nome: e.titolo, href: paginaEvento(e), pubblicata: e.pubblicato,
      ricavati: {
        titolo: e.titolo,
        testo: [dataEstesa(e.data_inizio), (e.luogo || '').split(',')[0].trim()].filter(Boolean).join(' · '),
        invito: futuro ? 'Scopri l\'evento' : 'Vai all\'evento',
        immagine: e.copertina || e.miniatura,
        colore: e.colore,
        lettering: letteringEvento(e)
      }
    };
  }
  if (riga.opera_id) {
    const o = rullino.opere.find((x) => x.id === riga.opera_id);
    if (!o) return { tipo: 'Corto', nome: 'un corto eliminato', href: null, pubblicata: false, ricavati: {} };
    return {
      tipo: 'Corto', nome: o.titolo, href: indirizzoCorto(o), pubblicata: o.pubblicata,
      ricavati: {
        titolo: o.titolo,
        testo: [o.regista && 'Regia di ' + o.regista, o.anno].filter(Boolean).join(', '),
        invito: Object.hasOwn(PAGINE_OPERE, o.codice) ? 'Scopri di più' : 'Apri la scheda del corto',
        immagine: o.fotogramma,
        colore: coloreTitoloGrafico(o), // come in home.js
        lettering: o.titolo_png ? urlImmagine(o.titolo_png) : letteringOpera(o)
      }
    };
  }
  const p = PAGINE_SITO.find((x) => x.pagina === riga.pagina) || { nome: riga.pagina };
  return {
    tipo: 'Pagina', nome: p.nome, href: indirizzoPagina(riga.pagina), pubblicata: true,
    ricavati: { titolo: p.nome, invito: 'Apri la pagina', colore: p.colore, fondo: p.fondo, lettering: p.lettering }
  };
}

/* --------------------------------------------------------------------------
   Scrittura: aggiungi, togli, sposta, modifica
   -------------------------------------------------------------------------- */
async function scriviVetrina(azione) {
  if (vetrinaGestione.occupato) return;
  vetrinaGestione.occupato = true;
  try {
    await azione();
  } catch (errore) {
    avviso(messaggioErrore(errore), true);
  } finally {
    try { await caricaSlide(); } catch (errore) { console.error(errore); }
    vetrinaGestione.occupato = false;
    if (stato.scheda === 'dashboard') {
      disegnaSlide();
      disegnaIndice();
    }
  }
}

// Una slide nuova va in fondo: si sposta poi coi tasti
async function aggiungiSlide(collegamento) {
  const posizione = Math.max(0, ...vetrinaGestione.righe.map((r) => r.posizione)) + 1;
  const { error } = await client.from('vetrina').insert({ tipo: 'contenuto', posizione, ...collegamento });
  if (error) throw error;
}

async function togliSlide(id) {
  const { error } = await client.from('vetrina').delete().eq('id', id);
  if (error) throw error;
}

/* Riscrive le posizioni 1, 2, 3… nell'ordine dato (solo quelle cambiate) */
async function salvaOrdineVetrina(righe) {
  const esiti = await Promise.all(righe
    .map((riga, i) => ({ riga, posizione: i + 1 }))
    .filter(({ riga, posizione }) => riga.posizione !== posizione)
    .map(({ riga, posizione }) => client.from('vetrina').update({ posizione }).eq('id', riga.id)));
  const fallito = esiti.find((e) => e.error);
  if (fallito) throw fallito.error;
}

function spostaSlide(i, verso) {
  const j = i + verso;
  const righe = vetrinaGestione.righe.slice();
  if (j < 0 || j >= righe.length) return;
  [righe[i], righe[j]] = [righe[j], righe[i]];
  scriviVetrina(() => salvaOrdineVetrina(righe));
}

function modificaSlide(id, colonne) {
  scriviVetrina(async () => {
    const { error } = await client.from('vetrina').update(colonne).eq('id', id);
    if (error) throw error;
  });
}

// L'immagine di una slide: ridimensionata come tutte, nella cartella vetrina/
function caricaImmagineSlide(id, file) {
  scriviVetrina(async () => {
    const blob = await ridimensiona(file);
    const immagine = `${CARTELLA_VETRINA}/${Date.now()}.jpg`;
    const { error } = await client.storage.from(BUCKET_IMMAGINI).upload(immagine, blob, {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
      upsert: false
    });
    if (error) throw error;
    const { error: errore } = await client.from('vetrina').update({ immagine }).eq('id', id);
    if (errore) throw errore;
    avviso('Immagine caricata.');
  });
}

/* Il lettering di una slide: un PNG senza fondo, caricato com'è (niente
   ridimensionamento, che lo convertirebbe in JPEG e gli toglierebbe la
   trasparenza), nella cartella vetrina/ */
function caricaLetteringSlide(id, file) {
  if (file.type !== 'image/png') {
    avviso('Il lettering dev\'essere un PNG senza fondo.', true);
    return;
  }
  try {
    controllaTitolo(file);
  } catch (errore) {
    avviso(errore.message, true);
    return;
  }
  scriviVetrina(async () => {
    const lettering = `${CARTELLA_VETRINA}/${Date.now()}-lettering.png`;
    const { error } = await client.storage.from(BUCKET_IMMAGINI).upload(lettering, file, {
      contentType: 'image/png',
      cacheControl: '31536000',
      upsert: false
    });
    if (error) throw error;
    const { error: errore } = await client.from('vetrina').update({ lettering }).eq('id', id);
    if (errore) throw errore;
    avviso('Lettering caricato.');
  });
}

/* --------------------------------------------------------------------------
   Le slide della vetrina
   -------------------------------------------------------------------------- */
function campoTesto(etichetta, valore, suggerimento, salva) {
  const campo = document.createElement('label');
  campo.className = 'g-campo';
  campo.innerHTML = `<span>${esc(etichetta)}</span><input type="text">`;
  const input = campo.querySelector('input');
  input.value = valore || '';
  input.placeholder = suggerimento || '';
  input.addEventListener('change', () => salva(input.value.trim() || null));
  return campo;
}

// L'anteprima della slide: l'immagine (o il fondo) e, sopra, il lettering
// (il lettering a maschera nel colore del titolo, come in home, o nei suoi
// colori se il titolo non ha un colore; se il file non c'è non si vede
// niente, come in home dove resta il titolo scritto)
function anteprimaSlide(percorso, fondo, lettering, colore) {
  const cornice = document.createElement('div');
  cornice.className = 'g-scelta__foto g-slide__foto';
  if (fondo) cornice.style.setProperty('background', fondo);
  if (percorso) cornice.append(immagineRullino(percorso));
  if (lettering) {
    const indirizzo = new URL(lettering, location.href).href;
    const prova = new Image();
    prova.onload = () => {
      const colorato = /^#[0-9a-f]{6}$/i.test(colore || '');
      const scritta = document.createElement(colorato ? 'span' : 'img');
      scritta.className = colorato ? 'g-slide__lettering' : 'g-slide__lettering g-slide__lettering--colori';
      scritta.setAttribute('aria-hidden', 'true');
      if (colorato) {
        scritta.style.setProperty('--lettering', `url("${indirizzo}")`);
        scritta.style.setProperty('background-color', colore);
      } else {
        scritta.alt = '';
        scritta.src = indirizzo;
      }
      cornice.append(scritta);
    };
    prova.crossOrigin = 'anonymous';
    prova.src = indirizzo;
  }
  return cornice;
}

function disegnaSlide() {
  const lista = $('vetrina-slide');
  const righe = vetrinaGestione.righe;
  $('conta-vetrina').textContent = `${righe.length} slide`;
  lista.replaceChildren(...righe.map((riga, i) => {
    const dove = destinazione(riga);
    const r = dove.ricavati;
    const voce = document.createElement('li');
    voce.className = 'g-slide' + (riga.attiva ? '' : ' g-slide--spenta');

    const lettering = indirizzoLettering(riga.lettering) || (riga.titolo ? null : r.lettering);
    voce.append(anteprimaSlide(riga.immagine || r.immagine, r.fondo, lettering, riga.colore || r.colore));

    const testa = document.createElement('div');
    testa.className = 'g-slide__testa';
    const stati = [];
    if (!riga.attiva) stati.push('spenta');
    if (!dove.pubblicata) stati.push('non pubblicato: in home non si vede');
    testa.innerHTML = `
      <p class="g-scelta__dati"><strong>${i + 1}</strong> ${esc(dove.tipo)}${stati.length ? ` · <span class="g-slide__stato">${esc(stati.join(' · '))}</span>` : ''}</p>
      <p class="g-slide__nome">${esc(riga.titolo || dove.nome)}</p>
      ${dove.href ? `<a class="g-slide__apri" href="${esc(dove.href)}" target="_blank" rel="noopener">Apri la pagina ↗</a>` : ''}`;
    voce.append(testa);

    // la sala c'è sempre: si sposta, ma non si toglie
    if (riga.tipo !== 'apertura') {
      const campi = document.createElement('div');
      campi.className = 'g-slide__campi';
      campi.append(
        campoTesto('Titolo', riga.titolo, r.titolo, (v) => modificaSlide(riga.id, { titolo: v })),
        campoTesto('Riga di testo', riga.testo, r.testo, (v) => modificaSlide(riga.id, { testo: v })),
        campoTesto('Invito', riga.invito, r.invito, (v) => modificaSlide(riga.id, { invito: v }))
      );

      // I colori: del titolo (e del lettering) e del testo sotto (riga e
      // tasto). Senza la spunta il titolo prende quello della pagina (se non
      // ce l'ha, il lettering resta nei suoi colori) e il testo quello del titolo
      const sceltaColore = (etichetta, colonna, ricavato) => {
        const campo = document.createElement('div');
        campo.className = 'g-campo g-slide__colore';
        campo.innerHTML = `
          <span>${esc(etichetta)}</span>
          <div class="g-slide__colore-riga">
            <label class="g-spunta"><input type="checkbox"> Scegli un colore</label>
            <input type="color" aria-label="${esc(etichetta)}">
          </div>`;
        const spunta = campo.querySelector('[type=checkbox]');
        const tavolozza = campo.querySelector('[type=color]');
        spunta.checked = Boolean(riga[colonna]);
        tavolozza.value = riga[colonna] || (/^#[0-9a-f]{6}$/i.test(ricavato || '') ? ricavato.toLowerCase() : '#f7f7f7');
        tavolozza.disabled = !riga[colonna];
        spunta.addEventListener('change', () => modificaSlide(riga.id, { [colonna]: spunta.checked ? tavolozza.value.toLowerCase() : null }));
        tavolozza.addEventListener('change', () => modificaSlide(riga.id, { [colonna]: tavolozza.value.toLowerCase() }));
        return campo;
      };
      campi.append(
        sceltaColore('Colore del titolo', 'colore', r.colore),
        // il testo, se non ha un colore suo, prende quello del titolo
        sceltaColore('Colore del testo e del tasto', 'colore_testo', riga.colore || r.colore));

      // L'immagine: quella della pagina o una caricata qui
      const immagine = document.createElement('div');
      immagine.className = 'g-campo g-slide__file';
      immagine.innerHTML = `
        <span>Immagine</span>
        <div class="g-immagine-azioni">
          <label class="btn">${riga.immagine ? 'Cambia immagine' : 'Carica un\'altra immagine'}<input type="file" accept="image/*" hidden></label>
          ${riga.immagine ? '<button type="button" class="btn" aria-label="Togli l\'immagine: torna quella della pagina">Togli</button>' : ''}
        </div>`;
      immagine.querySelector('[type=file]').addEventListener('change', (e) => {
        if (e.target.files[0]) caricaImmagineSlide(riga.id, e.target.files[0]);
      });
      immagine.querySelector('button')?.addEventListener('click', () => modificaSlide(riga.id, { immagine: null }));
      campi.append(immagine);

      // Il lettering: se c'è, prende il posto del titolo scritto. Senza uno
      // suo e senza un titolo riscritto, la slide usa quello dell'evento o del corto
      const scritta = document.createElement('div');
      scritta.className = 'g-campo g-slide__file';
      scritta.innerHTML = `
        <span>Lettering <small>(PNG senza fondo)</small></span>
        <div class="g-immagine-azioni">
          <label class="btn">${riga.lettering ? 'Cambia lettering' : 'Carica un lettering'}<input type="file" accept="image/png" hidden></label>
          ${riga.lettering ? '<button type="button" class="btn" aria-label="Togli il lettering">Togli</button>' : ''}
        </div>`;
      scritta.querySelector('[type=file]').addEventListener('change', (e) => {
        if (e.target.files[0]) caricaLetteringSlide(riga.id, e.target.files[0]);
      });
      scritta.querySelector('button')?.addEventListener('click', () => modificaSlide(riga.id, { lettering: null }));
      campi.append(scritta);

      const attiva = document.createElement('label');
      attiva.className = 'g-spunta';
      attiva.innerHTML = '<input type="checkbox"> Mostra in home';
      const casella = attiva.querySelector('input');
      casella.checked = riga.attiva;
      casella.addEventListener('change', () => modificaSlide(riga.id, { attiva: casella.checked }));
      campi.append(attiva);
      voce.append(campi);
    }

    const comandi = document.createElement('div');
    comandi.className = 'g-scelta__comandi';
    comandi.append(
      tastoIcona('↑', 'Sposta prima', () => spostaSlide(i, -1), i === 0),
      tastoIcona('↓', 'Sposta dopo', () => spostaSlide(i, 1), i === righe.length - 1));
    if (riga.tipo !== 'apertura') {
      comandi.append(tastoIcona('✕', 'Togli dalla vetrina', () => {
        if (confirm(`Togliere "${riga.titolo || dove.nome}" dalla vetrina?`)) scriviVetrina(() => togliSlide(riga.id));
      }));
    }
    voce.append(comandi);
    return voce;
  }));
}

/* --------------------------------------------------------------------------
   L'indice delle pagine del sito, ad albero come il sito: le sezioni della
   barra (più la home) e, dentro, le loro pagine. Dentro Eventi ogni evento
   (e le pagine che stanno nella sua, come la cornice narrativa in Long
   Story Short), dentro Produzioni i corti di CDL, dentro Sostieni la
   domanda di ammissione. Gli altri corti stanno nella Cortoteca, oggi in
   pausa: le loro pagine si aprono ancora.
   -------------------------------------------------------------------------- */
/* Il carattere di un evento (colonna carattere degli eventi): quello della
   sua grafica, che la vetrina usa nella sua slide. La pagina dell'evento lo
   dichiara nel suo CSS: qui si dice al resto del sito. */
function sceltaCarattere(evento) {
  const campo = document.createElement('label');
  campo.className = 'g-indice__carattere';
  campo.innerHTML = '<span>Carattere</span><select></select>';
  const menu = campo.querySelector('select');
  menu.innerHTML = ['', ...CARATTERI].map((nome) =>
    `<option value="${esc(nome)}"${(evento.carattere || '') === nome ? ' selected' : ''}>${esc(nome || 'Montserrat (del sito)')}</option>`).join('');
  menu.setAttribute('aria-label', `Carattere di ${evento.titolo}`);
  menu.addEventListener('change', () => scriviVetrina(async () => {
    const { error } = await client.from('eventi').update({ carattere: menu.value || null }).eq('id', evento.id);
    if (error) throw error;
    evento.carattere = menu.value || null;
    avviso(`Carattere di ${evento.titolo}: ${menu.value || 'Montserrat'}.`);
  }));
  return campo;
}

function rigaIndice({ nome, dettaglio, href, collegamento, nota, sezione, evento, figli = [] }) {
  const voce = document.createElement('li');
  voce.className = 'g-indice__voce' + (sezione ? ' g-indice__voce--sezione' : '');
  const riga = document.createElement('div');
  riga.className = 'g-indice__riga';
  const testo = document.createElement('div');
  testo.className = 'g-indice__testo';
  testo.innerHTML = `<span class="g-indice__nome">${esc(nome)}</span>${dettaglio ? `<span class="g-indice__dettaglio">${esc(dettaglio)}</span>` : ''}`;
  riga.append(testo);

  const azioni = document.createElement('div');
  azioni.className = 'g-indice__azioni';
  if (evento) azioni.append(sceltaCarattere(evento));
  if (evento && !eShortTalks(evento)) {
    const cambia = document.createElement('button');
    cambia.type = 'button';
    cambia.className = 'btn';
    cambia.textContent = 'Modifica';
    cambia.setAttribute('aria-label', 'Modifica: ' + nome);
    cambia.addEventListener('click', () => apriEvento(evento.id));
    azioni.append(cambia);
  }
  if (nota) {
    const piccola = document.createElement('span');
    piccola.className = 'g-indice__nota';
    piccola.textContent = nota;
    azioni.append(piccola);
  }
  if (href) {
    const apri = document.createElement('a');
    apri.className = 'btn g-indice__apri';
    apri.href = href;
    apri.target = '_blank';
    apri.rel = 'noopener';
    apri.innerHTML = `Apri <span aria-hidden="true">↗</span><span class="sr-only"> ${esc(nome)} in una nuova scheda</span>`;
    azioni.append(apri);
  }
  if (collegamento) {
    const presente = vetrinaGestione.righe.find((r) =>
      (collegamento.evento_id && r.evento_id === collegamento.evento_id)
      || (collegamento.opera_id && r.opera_id === collegamento.opera_id)
      || (collegamento.pagina && r.pagina === collegamento.pagina));
    const tasto = document.createElement('button');
    tasto.type = 'button';
    tasto.className = 'btn g-indice__vetrina' + (presente ? ' is-in-vetrina' : ' btn--pieno');
    tasto.textContent = presente ? 'Togli dalla vetrina' : 'Metti in vetrina';
    tasto.setAttribute('aria-label', `${tasto.textContent}: ${nome}`);
    tasto.addEventListener('click', () => scriviVetrina(() => (presente ? togliSlide(presente.id) : aggiungiSlide(collegamento))));
    azioni.append(tasto);
  }
  riga.append(azioni);
  voce.append(riga);
  if (figli.length) {
    const lista = document.createElement('ul');
    lista.className = 'g-indice__figli';
    lista.append(...figli.map(rigaIndice));
    voce.append(lista);
  }
  return voce;
}

// Una pagina fissa di PAGINE_SITO, con le pagine che stanno dentro di lei
function nodoPagina(p, sezione = false) {
  return {
    nome: p.nome, dettaglio: indirizzoPagina(p.pagina), href: indirizzoPagina(p.pagina), file: p.pagina, sezione,
    collegamento: { pagina: p.pagina },
    figli: PAGINE_SITO.filter((f) => f.dentro === p.pagina).map((f) => nodoPagina(f))
  };
}

function nodoCorto(o) {
  return {
    nome: o.titolo,
    dettaglio: [o.anno, o.regista, o.pubblicata ? '' : 'non pubblicato'].filter(Boolean).join(' · '),
    href: o.codice ? indirizzoCorto(o) : null,
    collegamento: { opera_id: o.id }
  };
}

function alberoSito() {
  const sezioni = PAGINE_SITO.filter((p) => !p.dentro);
  // le pagine che stanno dentro la pagina di un evento (non in una sezione)
  const dentroEventi = PAGINE_SITO.filter((p) => p.dentro && !sezioni.some((x) => x.pagina === p.dentro));
  const eventi = rullino.eventi.map((e) => {
    const pagina = paginaEvento(e);
    return {
      nome: e.titolo,
      dettaglio: [formattaData(e.data_inizio), e.pubblicato ? '' : 'non pubblicato', pagina || 'senza pagina'].filter(Boolean).join(' · '),
      href: pagina,
      collegamento: { evento_id: e.id },
      evento: e,
      figli: dentroEventi.filter((p) => pagina && indirizzoPagina(p.dentro) === pagina).map((p) => nodoPagina(p))
    };
  });
  // le pagine dentro un evento che non c'è (più) restano sotto Eventi
  const orfane = dentroEventi.filter((p) => !rullino.eventi.some((e) => paginaEvento(e) === indirizzoPagina(p.dentro))).map((p) => nodoPagina(p));
  const produzioni = rullino.opere.filter((o) => o.produzione_cdl || o.collaborazione_cdl);
  const altri = rullino.opere.filter((o) => !o.produzione_cdl && !o.collaborazione_cdl);

  const nodi = sezioni.map((p) => {
    const nodo = nodoPagina(p, true);
    if (p.pagina === 'index.html') {
      delete nodo.collegamento;
      nodo.nota = 'La sala è sempre in vetrina';
    }
    if (p.pagina === 'eventi.html') {
      // le edizioni di una serie con una pagina sua (Short Talks) stanno
      // dentro quella pagina, che viene per prima
      const serieDi = (f) => Object.keys(PAGINE_SERIE).find((k) => PAGINE_SERIE[k].pagina === f.file);
      nodo.figli.forEach((f) => {
        const serie = serieDi(f);
        if (serie) f.figli = [...eventi.filter((n) => n.evento.serie === serie), ...f.figli];
      });
      nodo.figli = [
        ...nodo.figli.filter(serieDi),
        ...eventi.filter((n) => !PAGINE_SERIE[n.evento.serie]),
        ...orfane,
        ...nodo.figli.filter((f) => !serieDi(f)),
      ];
    }
    if (p.pagina === 'produzioni.html') nodo.figli = [...produzioni.map(nodoCorto), ...nodo.figli];
    if (p.pagina === 'cortoteca.html') nodo.figli = [...altri.map(nodoCorto), ...nodo.figli];
    return nodo;
  });
  // Cortoteca in pausa: i suoi corti restano raggiungibili dalla loro pagina
  if (!CORTOTECA_ATTIVA && altri.length) {
    const dopo = nodi.findIndex((n) => n.file === 'produzioni.html') + 1;
    nodi.splice(dopo, 0, {
      nome: 'Cortoteca', dettaglio: 'in pausa: la sezione non si apre, le pagine dei corti sì', sezione: true,
      figli: altri.map(nodoCorto)
    });
  }
  return nodi;
}

function disegnaIndice() {
  const lista = document.createElement('ul');
  lista.className = 'g-indice__lista';
  lista.append(...alberoSito().map(rigaIndice));
  $('indice-pagine').replaceChildren(lista);
}

/* --------------------------------------------------------------------------
   Le sezioni della Dashboard: il browser ricorda quali sono aperte; l'indice
   in cima porta a una sezione e, se è chiusa, la apre
   -------------------------------------------------------------------------- */
const MEMORIA_SEZIONI = 'cdl-gestione-sezioni';
const sezioni = [...document.querySelectorAll('.g-sezione')];

(function preparaSezioni() {
  document.querySelectorAll('#dashboard [data-cortoteca]').forEach((el) => { el.hidden = !CORTOTECA_ATTIVA; });
  try {
    const aperte = JSON.parse(localStorage.getItem(MEMORIA_SEZIONI));
    if (Array.isArray(aperte)) sezioni.forEach((s) => { s.open = aperte.includes(s.id); });
  } catch (errore) { /* memoria illeggibile: restano quelle dell'HTML */ }
  sezioni.forEach((s) => s.addEventListener('toggle', () => {
    try {
      localStorage.setItem(MEMORIA_SEZIONI, JSON.stringify(sezioni.filter((x) => x.open).map((x) => x.id)));
    } catch (errore) { /* senza memoria si riparte da quelle dell'HTML */ }
  }));
}());

function apriSezione(id) {
  const sezione = $(id);
  sezione.open = true;
  sezione.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  sezione.querySelector('summary').focus({ preventScroll: true });
}

$('indice-dashboard').addEventListener('click', (e) => {
  const b = e.target.closest('[data-salto]');
  if (b) apriSezione(b.dataset.salto);
});

/* --------------------------------------------------------------------------
   Vetrina e pagine del sito
   -------------------------------------------------------------------------- */
async function mostraIndice() {
  $('vetrina-slide').innerHTML = '<li class="g-vuoto">Caricamento…</li>';
  $('indice-pagine').innerHTML = '';
  try {
    await Promise.all([caricaSlide(), caricaFonti()]);
  } catch (errore) {
    $('vetrina-slide').innerHTML = `<li class="g-vuoto">${esc(messaggioErrore(errore))}</li>`;
    return;
  }
  if (stato.scheda !== 'dashboard') return;
  disegnaSlide();
  disegnaIndice();
}
