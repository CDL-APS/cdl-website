/* ==========================================================================
   AREA SOCIO — la pagina dei soci, per proporre un corto alla Cortoteca.

   Si entra con email e password. La password il socio la sceglie con il
   collegamento personale (area-socio.html#invito=…), che un redattore gli
   manda al primo accesso o quando l'ha dimenticata: la Edge Function
   "accesso-socio" lo scambia con una sessione, la pagina chiede subito la
   password e chiude le altre sessioni del socio. Il collegamento vale una
   volta sola e per 7 giorni. Il socio compila la scheda in quattro passi, salvata a ogni modifica, e sceglie
   se il corto si potrà guardare in Cortoteca ("streaming") o se propone la
   sola scheda ("scheda"). Da quella scelta dipendono le domande del
   questionario e il testo da accettare: la licenza completa, oppure
   l'autorizzazione breve per la scheda. Da qui rilegge le ricevute e ritira
   i propri corti.

   Tutti i controlli che contano (quota, proprietà della proposta, licenza)
   li fa il database: vedi supabase/migrations/20261111140100.

   Usa da dati.js: SUPABASE_URL, SUPABASE_CHIAVE, getEmbedUrl, esc.
   Usa da riservato.js: creaClient, $, mostraVista, avviso, messaggioErrore,
   formattaData, formattaDataOra, chiusuraLicenza, ridimensiona, aggiungiInterprete,
   leggiInterpreti, aggiungiRuolo, leggiRuoli, riconosciFileTitolo,
   mimeDaPercorso, descriviRisposte, testoRicevuta, scaricaTesto, TIPI_LICENZA.
   ========================================================================== */

const client = creaClient('cdl-socio');

const FUNZIONE_ACCESSO = SUPABASE_URL + '/functions/v1/accesso-socio';
const SPAZIO_PROPOSTE = 'proposte';
const ATTESA_SALVATAGGIO = 900; // ms dopo l'ultima battuta

// Campi della scheda, con lo stesso nome delle colonne di public.opere
const CAMPI = [
  'titolo', 'anno', 'durata', 'regista', 'generi', 'produzione', 'tagline',
  'sinossi', 'note_regia', 'fotografia', 'sceneggiatura', 'montaggio',
  'produttore', 'colonna_sonora', 'scenografia', 'suono', 'costumi',
  'video_url', 'file_url', 'trailer_url', 'letterboxd_url', 'imdb_url'
];

const stato = {
  utente: null,     // utente di Supabase
  socio: null,      // risposta di stato_socio()
  testi: {},        // testo in vigore per tipo: { streaming, scheda }
  proposte: [],
  licenze: [],
  opere: [],
  proposta: null,   // proposta aperta nel modulo
  opera: null,      // oppure opera già online di cui si accetta la licenza
  passo: 1,
  ricevuta: null    // licenza mostrata nella vista "ricevuta"
};

const modulo = $('modulo-proposta');

/* Una modifica parte da un corto già in Cortoteca (proponi_modifica): online
   resta com'è finché un redattore non l'approva */
function inModifica() {
  return stato.proposta?.tipo === 'modifica';
}

/* I file caricati da qui stanno nello spazio privato, in una cartella col
   codice dell'utente; quelli già online nello spazio immagini */
function filePrivato(percorso) {
  return /^[0-9a-f-]{36}\//.test(percorso || '');
}

/* Toglie i file sostituiti, tranne quelli della scheda di partenza: servono
   a "Ripristina" */
function togliFile(percorsi) {
  // né quelli della scheda di partenza né quelli dell'ultima versione inviata,
  // che si può sempre rinviare com'era
  const servono = [stato.proposta?.base, stato.proposta?.dati_inviati]
    .flatMap((d) => (d ? [d.fotogramma, d.titolo_png, d.titolo_font] : []));
  const daTogliere = percorsi.filter((p) => filePrivato(p) && !servono.includes(p));
  if (daTogliere.length) client.storage.from(SPAZIO_PROPOSTE).remove(daTogliere);
}

/* Mostra un file in un <img>: scaricato dallo spazio privato, o preso da
   quello pubblico (con la copia locale di riserva) */
async function mostraFile(img, percorso, ancoraValido) {
  if (filePrivato(percorso)) {
    const { data, error } = await client.storage.from(SPAZIO_PROPOSTE).download(percorso);
    if (error || !ancoraValido()) return;
    img.onerror = null;
    img.src = URL.createObjectURL(data);
  } else {
    const locale = urlImmagineLocale(percorso);
    img.onerror = () => {
      img.onerror = null;
      if (locale) img.src = locale;
      else img.hidden = true;
    };
    img.src = urlImmagine(percorso);
  }
  img.hidden = false;
}

/* --------------------------------------------------------------------------
   Accesso
   -------------------------------------------------------------------------- */
function senzaAccesso(titolo, testo) {
  $('utente').hidden = true;
  if (titolo) $('senza-accesso-titolo').textContent = titolo;
  if (testo) $('senza-accesso-testo').textContent = testo;
  mostraVista('senza-accesso');
}

/* L'accesso con email e password, con un messaggio facoltativo sopra */
function mostraAccesso(messaggio = '', errore = false) {
  stato.utente = null;
  $('utente').hidden = true;
  $('modulo-accesso').reset();
  mostraVista('accesso');
  if (messaggio) avviso(messaggio, errore);
  else nascondiAvviso();
}

/* Entrati con il collegamento, la password va scelta prima di tutto il
   resto. Il segno resta nel browser finché non è scelta, così chi chiude la
   pagina a metà la ritrova chiesta, invece di entrare senza password. */
const CHIAVE_PASSWORD_DA_SCEGLIERE = 'cdl-socio-scegli-password';
const PASSWORD_MINIMA = 6; // caratteri

function passwordDaScegliere(valore) {
  try {
    if (valore === true) localStorage.setItem(CHIAVE_PASSWORD_DA_SCEGLIERE, '1');
    else if (valore === false) localStorage.removeItem(CHIAVE_PASSWORD_DA_SCEGLIERE);
    return localStorage.getItem(CHIAVE_PASSWORD_DA_SCEGLIERE) === '1';
  } catch (errore) {
    return valore === true;
  }
}

function mostraSceltaPassword() {
  $('utente').hidden = true;
  $('modulo-password').reset();
  $('password-email').value = stato.utente?.email || '';
  mostraVista('password');
}

/* Scambia il collegamento personale con una sessione */
async function entraConInvito(invito) {
  const risposta = await fetch(FUNZIONE_ACCESSO, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_CHIAVE },
    body: JSON.stringify({ invito })
  });
  if (!risposta.ok) return false;
  const { token_hash, tipo } = await risposta.json();
  const { error } = await client.auth.verifyOtp({ token_hash, type: tipo });
  return !error;
}

async function avvia() {
  // Il collegamento sta dopo il cancelletto, così non finisce nei registri
  // dei server; lo si toglie subito anche dalla barra degli indirizzi
  const trovato = location.hash.match(/invito=([0-9a-f]{64})/);
  if (location.hash) history.replaceState(null, '', location.pathname);

  if (trovato) {
    let entrato = false;
    try {
      entrato = await entraConInvito(trovato[1]);
    } catch (errore) {
      console.error(errore);
    }
    if (!entrato) {
      mostraAccesso(
        'Il collegamento non è più valido: vale una volta sola e per 7 giorni. Se hai già scelto la password, entra qui sotto; altrimenti chiedine uno nuovo al direttivo.',
        true
      );
      return;
    }
    passwordDaScegliere(true);
  }

  const { data } = await client.auth.getSession();
  if (!data.session) {
    mostraAccesso();
    return;
  }
  stato.utente = data.session.user;
  if (passwordDaScegliere()) {
    mostraSceltaPassword();
    return;
  }
  await entra();
}

/* Dentro: chi è il socio, i testi da accettare, poi la casa */
async function entra() {
  const [socio, testi] = await Promise.all([
    client.rpc('stato_socio'),
    client.from('testi_licenza').select('*').lte('in_vigore_dal', new Date().toISOString())
      .order('in_vigore_dal', { ascending: false })
  ]);
  if (socio.error || !socio.data?.socio) {
    senzaAccesso(
      'Questo indirizzo non è nel libro soci',
      'La Cortoteca è riservata ai soci di CDL APS. Se sei socio, scrivici: controlliamo l\'indirizzo che abbiamo.'
    );
    return;
  }
  stato.socio = socio.data;
  // Per ogni tipo vale il testo più recente
  stato.testi = {};
  (testi.data || []).forEach((t) => { if (!stato.testi[t.tipo]) stato.testi[t.tipo] = t; });

  $('utente-nome').textContent = stato.socio.nome;
  $('utente').hidden = false;
  mostraCasa();
}

$('modulo-accesso').addEventListener('submit', async (e) => {
  e.preventDefault();
  const modulo = e.currentTarget;
  const tasto = modulo.querySelector('[type=submit]');
  tasto.disabled = true;
  nascondiAvviso();
  const { data, error } = await client.auth.signInWithPassword({
    email: modulo.email.value.trim(),
    password: modulo.password.value
  });
  tasto.disabled = false;
  if (error) {
    avviso('Email o password non corretti. Al primo accesso, o se hai dimenticato la password, serve un collegamento personale: chiedilo al direttivo.', true);
    return;
  }
  passwordDaScegliere(false);
  stato.utente = data.session.user;
  await entra();
});

$('modulo-password').addEventListener('submit', async (e) => {
  e.preventDefault();
  const modulo = e.currentTarget;
  nascondiAvviso();
  const password = modulo.password.value;
  if (password.length < PASSWORD_MINIMA) {
    avviso(`La password deve avere almeno ${PASSWORD_MINIMA} caratteri.`, true);
    return;
  }
  if (password !== modulo.ripeti.value) {
    avviso('Le due password non coincidono: riscrivile.', true);
    modulo.ripeti.select();
    return;
  }
  const tasto = modulo.querySelector('[type=submit]');
  tasto.disabled = true;
  const { error } = await client.auth.updateUser({ password });
  tasto.disabled = false;
  // Uguale a quella di prima: la ricorda, va bene così
  if (error && error.code !== 'same_password') {
    avviso(error.code === 'weak_password'
      ? 'Password troppo debole: allungala o mescola lettere, numeri e simboli.'
      : messaggioErrore(error), true);
    return;
  }
  // Chi aveva aperto l'area con un collegamento o una password vecchia esce
  await client.auth.signOut({ scope: 'others' }).catch(() => {});
  passwordDaScegliere(false);
  await entra();
  avviso('Password salvata: da ora entri con la tua email e questa password.');
});

$('esci').addEventListener('click', async () => {
  await salvaSubito();
  await client.auth.signOut({ scope: 'local' });
  mostraAccesso('Sei uscito.');
});

/* --------------------------------------------------------------------------
   Casa: proposte e corti del socio
   -------------------------------------------------------------------------- */
async function mostraCasa() {
  stato.proposta = null;
  stato.opera = null;
  mostraVista('caricamento');

  const [proposte, licenze, opere, modifiche] = await Promise.all([
    client.from('proposte')
      .select('id, tipo, stato, dati, base, dati_inviati, nota_revisione, opera_id, inviata_il, decisa_il, modificato_il')
      .eq('autore', stato.utente.id)
      .order('modificato_il', { ascending: false }),
    client.from('licenze').select('*').eq('user_id', stato.utente.id).order('accettata_il', { ascending: false }),
    client.rpc('le_mie_opere'),
    client.rpc('modifiche_da_confermare')
  ]);
  const errore = proposte.error || licenze.error || opere.error || modifiche.error;
  if (errore) {
    avviso(messaggioErrore(errore), true);
    return;
  }
  stato.proposte = proposte.data;
  stato.licenze = licenze.data;
  stato.opere = opere.data;

  $('saluto').textContent = 'Ciao, ' + stato.socio.nome.split(' ')[0];

  const nota = $('stato-quota');
  nota.replaceChildren();
  if (stato.socio.in_regola) {
    nota.textContent = `Tessera n. ${stato.socio.numero}, quota ${stato.socio.anno} in regola.`;
  } else {
    nota.append(`La quota ${stato.socio.anno_corrente} non risulta pagata: per proporre un corto serve la tessera rinnovata. `);
    const rinnova = document.createElement('a');
    rinnova.href = 'vantaggi-tesseramento#rinnovo';
    rinnova.textContent = 'Come rinnovare →';
    nota.append(rinnova);
  }
  nota.classList.toggle('p-nota--allarme', !stato.socio.in_regola);
  $('nuova-proposta').disabled = !stato.socio.in_regola;

  scriviModifiche(modifiche.data);
  scriviOpere();
  scriviProposte();
  mostraVista('casa');
}

function licenzaAttiva(filtro) {
  return stato.licenze.find((l) => !l.revocata_il && filtro(l)) || null;
}

function pulsante(testo, azione, id, pieno = false) {
  return `<button type="button" class="btn${pieno ? ' btn--pieno' : ''}" data-azione="${azione}" data-id="${id}">${esc(testo)}</button>`;
}

/* La modifica di un corto pubblicato, sotto la sua riga: quella aperta, o
   l'ultima se non è stata accolta. "libero" dice se se ne può aprire una. */
function statoModifica(operaId) {
  const ultima = stato.proposte.find((p) => p.tipo === 'modifica' && p.opera_id === operaId);
  const aperta = stato.proposte.find((p) => p.tipo === 'modifica' && p.opera_id === operaId
    && ['bozza', 'inviata', 'da_rivedere'].includes(p.stato));
  const m = aperta || (ultima?.stato === 'rifiutata' ? ultima : null);
  if (!m) return { libero: true, html: '' };

  let riga = 'La tua ultima modifica non è stata accolta:';
  let azioni = '';
  if (m.stato === 'bozza') {
    riga = 'Modifica da finire: il direttivo la vede solo quando la invii.';
    azioni = pulsante('Continua la modifica', 'apri', m.id, true) + pulsante('Elimina la modifica', 'elimina', m.id);
  } else if (m.stato === 'inviata') {
    riga = `Modifica inviata il ${formattaData(m.inviata_il)}, in attesa. Online resta la versione attuale.`;
    azioni = pulsante('Correggi la modifica', 'riprendi', m.id) + pulsante('Ritira la modifica', 'ritira', m.id);
  } else if (m.stato === 'da_rivedere') {
    riga = 'Il direttivo chiede di rivedere la modifica:';
    azioni = pulsante('Correggi e rinvia', 'apri', m.id, true) + pulsante('Rinvia senza modifiche', 'rinvia', m.id) + pulsante('Ritira la modifica', 'ritira', m.id);
  }
  return {
    libero: !aperta,
    html: `
        <div class="p-modifica">
          <div class="p-voce-testo">
            <span class="g-riga-dati">${esc(riga)}</span>
            ${m.nota_revisione && m.stato !== 'inviata' ? `<p class="p-richiamo">${esc(m.nota_revisione)}</p>` : ''}
          </div>
          ${azioni ? `<div class="p-voce-azioni">${azioni}</div>` : ''}
        </div>`
  };
}

function tastoVedi(opera) {
  return opera?.pubblicata
    ? `<a class="btn" href="opera?film=${encodeURIComponent(opera.codice)}" target="_blank" rel="noopener">Vedi ↗</a>` : '';
}

function tastoModifica(operaId, modifica) {
  return modifica.libero && stato.socio.in_regola ? pulsante('Proponi una modifica', 'modifica-opera', operaId) : '';
}

/* Le modifiche che il direttivo propone ai suoi corti: una risposta sola per
   ciascuna, col motivo se è un no. Dove cambiano il video o il trailer serve la
   firma, e si passa dal modulo dei diritti. */
function scriviModifiche(modifiche) {
  const aperte = modifiche.filter((x) => x.stato === 'in_attesa');
  const risposte = modifiche.filter((x) => x.stato !== 'in_attesa');
  $('blocco-confermare').hidden = !aperte.length;
  $('da-confermare').replaceChildren(...aperte.map(rigaDaConfermare));
  $('blocco-risposte').hidden = !risposte.length;
  $('elenco-risposte').replaceChildren(...risposte.map((x) => {
    const li = rigaConVoci(x, `${x.stato === 'accettata' ? 'Accettata' : 'Non accettata'} il ${formattaData(x.risposta_il)}`);
    if (x.risposta) li.firstElementChild.insertAdjacentHTML('beforeend', `<p class="p-richiamo">${esc(x.risposta)}</p>`);
    return li;
  }));
}

function rigaConVoci(x, testo) {
  const li = document.createElement('li');
  li.className = 'p-voce p-conferma';
  li.innerHTML = `
    <div class="p-voce-testo">
      <span class="g-riga-titolo">${esc(x.titolo)}</span>
      <span class="g-riga-dati">${esc(testo)}</span>
      <ul class="r-voci"></ul>
    </div>`;
  li.querySelector('.r-voci').append(...elencoVoci(x.prima, x.dati));
  return li;
}

function rigaDaConfermare(x) {
  const li = rigaConVoci(x, `Il ${formattaData(x.proposta_il)} il direttivo ti propone questa modifica. Online non cambia niente finché non accetti.`);
  if (x.nota) li.querySelector('.r-voci').insertAdjacentHTML('beforebegin', `<p class="p-richiamo">${esc(x.nota)}</p>`);
  li.insertAdjacentHTML('beforeend', `
    <div class="p-voce-azioni">
      <button type="button" class="btn btn--pieno" data-si>${x.firma ? 'Continua e firma' : 'Accetta'}</button>
      <button type="button" class="btn" data-no>Non accetto</button>
    </div>
    <form class="p-rifiuto" hidden>
      <label class="g-campo"><span>Perché? (facoltativo)</span><textarea rows="3" maxlength="1000"></textarea></label>
      <div class="p-voce-azioni">
        <button type="submit" class="btn btn--pieno">Invia la risposta</button>
        <button type="button" class="btn" data-annulla>Annulla</button>
      </div>
    </form>`);
  const azioni = li.querySelector('.p-voce-azioni');
  const rifiuto = li.querySelector('form');
  const scegli = (rifiuta) => {
    azioni.hidden = rifiuta;
    rifiuto.hidden = !rifiuta;
    (rifiuta ? rifiuto.querySelector('textarea') : azioni.querySelector('[data-no]')).focus();
  };
  azioni.querySelector('[data-si]').addEventListener('click', (e) => {
    if (x.firma) apriFirmaModifica(x);
    else rispondi(x, true, null, e.currentTarget);
  });
  azioni.querySelector('[data-no]').addEventListener('click', () => scegli(true));
  rifiuto.querySelector('[data-annulla]').addEventListener('click', () => scegli(false));
  rifiuto.addEventListener('submit', (e) => {
    e.preventDefault();
    rispondi(x, false, rifiuto.querySelector('textarea').value.trim(), rifiuto.querySelector('[type=submit]'));
  });
  return li;
}

async function rispondi(x, accetta, motivo, tasto) {
  tasto.disabled = true;
  const { error } = await client.rpc('rispondi_modifica', { p_id: x.id, p_versione: x.versione, p_accetta: accetta, p_motivo: motivo || null });
  await mostraCasa();
  if (error) avviso(messaggioErrore(error), true);
  else avviso(accetta ? `Fatto: la scheda di «${x.titolo}» è aggiornata.` : `Risposta inviata: la scheda di «${x.titolo}» resta com'è.`);
  window.scrollTo(0, 0);
}

/* Corti già online attribuiti al socio e non nati da una sua proposta */
function scriviOpere() {
  const daProposte = new Set(stato.proposte.filter((p) => p.tipo !== 'modifica').map((p) => p.opera_id).filter(Boolean));
  const opere = stato.opere.filter((o) => !daProposte.has(o.opera_id));
  $('blocco-opere').hidden = !opere.length;

  $('elenco-opere').innerHTML = opere.map((o) => {
    // le_mie_opere dà già la licenza adatta all'opera: per lo streaming se
    // ha il video, anche solo per la scheda se non lo ha
    const licenza = o.licenza_id ? stato.licenze.find((l) => l.id === o.licenza_id) : null;
    const documento = TIPI_LICENZA[o.serve] || TIPI_LICENZA.streaming;
    const modifica = licenza ? statoModifica(o.opera_id) : { html: '' };
    const azioni = licenza
      ? tastoVedi(o) + tastoModifica(o.opera_id, modifica) + pulsante('Ricevuta', 'ricevuta', licenza.id) + pulsante('Ritira dalla Cortoteca', 'revoca', licenza.id)
      : pulsante(`Conferma ${documento.nome}`, 'licenza-opera', o.opera_id, true);
    const riga = licenza
      ? `${o.pubblicata ? 'In Cortoteca' : 'Non visibile'} · ${TIPI_LICENZA[licenza.tipo]?.breve || 'licenza'} del ${esc(formattaData(licenza.accettata_il))}`
      : `Manca ${documento.nome}: confermala per tenerlo in Cortoteca.`;
    return `
      <li class="p-voce">
        <div class="p-voce-testo">
          <span class="g-riga-titolo">${esc(o.titolo)}</span>
          <span class="g-riga-dati">${esc(o.anno)} · ${riga}</span>
        </div>
        <div class="p-voce-azioni">${azioni}</div>${modifica.html}
      </li>`;
  }).join('');
}

function scriviProposte() {
  const elenco = $('elenco-proposte');
  // le modifiche ai corti pubblicati stanno sotto la riga del loro corto
  const nuove = stato.proposte.filter((p) => p.tipo !== 'modifica');
  if (!nuove.length) {
    elenco.innerHTML = '<li class="g-vuoto">Ancora nessuna proposta.</li>';
    return;
  }

  elenco.innerHTML = nuove.map((p) => {
    const titolo = p.dati.titolo || 'Senza titolo';
    const opera = stato.opere.find((o) => o.opera_id === p.opera_id);
    // dopo una modifica col video nuovo la licenza che vale è quella
    const licenza = licenzaAttiva((l) => (p.stato === 'approvata' ? l.opera_id === p.opera_id : l.proposta_id === p.id));
    let modifica = { html: '' };
    let riga = '';
    let azioni = '';
    let nota = '';

    const soloScheda = p.dati.modalita === 'scheda' ? ' · solo scheda' : '';
    if (p.stato === 'bozza') {
      // una bozza già inviata una volta è stata ripresa per correggerla
      riga = p.inviata_il
        ? 'In modifica: il direttivo non la vede finché non la rinvii.'
        : `Bozza, salvata il ${formattaData(p.modificato_il)}`;
      azioni = pulsante('Continua', 'apri', p.id, true) + pulsante('Elimina', 'elimina', p.id);
    } else if (p.stato === 'inviata') {
      riga = `Inviata il ${formattaData(p.inviata_il)}${soloScheda}. In attesa di revisione.`;
      azioni = pulsante('Modifica', 'riprendi', p.id) + (licenza ? pulsante('Ricevuta', 'ricevuta', licenza.id) : '') + pulsante('Ritira', 'ritira', p.id);
    } else if (p.stato === 'da_rivedere') {
      riga = 'Il direttivo chiede una modifica:';
      nota = p.nota_revisione;
      azioni = pulsante('Correggi e rinvia', 'apri', p.id, true) + pulsante('Rinvia senza modifiche', 'rinvia', p.id) + pulsante('Ritira', 'ritira', p.id);
    } else if (p.stato === 'approvata') {
      riga = `In Cortoteca dal ${formattaData(p.decisa_il)}${soloScheda}`;
      if (opera && licenza) modifica = statoModifica(p.opera_id);
      azioni =
        tastoVedi(opera) +
        (opera && licenza ? tastoModifica(p.opera_id, modifica) : '') +
        (licenza ? pulsante('Ricevuta', 'ricevuta', licenza.id) + pulsante('Ritira dalla Cortoteca', 'revoca', licenza.id) : '');
    } else if (p.stato === 'rifiutata') {
      riga = 'Non accolta:';
      nota = p.nota_revisione;
    } else {
      riga = `Ritirata il ${formattaData(p.decisa_il)}`;
    }

    return `
      <li class="p-voce">
        <div class="p-voce-testo">
          <span class="g-riga-titolo">${esc(titolo)}</span>
          <span class="g-riga-dati">${esc(riga)}</span>
          ${nota ? `<p class="p-richiamo">${esc(nota)}</p>` : ''}
        </div>
        <div class="p-voce-azioni">${azioni}</div>${modifica.html}
      </li>`;
  }).join('');
}

/* Il socio non ha quello che gli è stato chiesto: torna al direttivo la
   versione già inviata, con la firma che ha già messo. Si chiede conferma
   solo se aveva iniziato a correggere, perché quelle correzioni si perdono. */
async function rinviaSenzaModifiche(proposta) {
  if (!proposta) return;
  const aperta = stato.proposta === proposta;
  const dati = aperta ? leggiDati() : proposta.dati;
  const iniziate = differenze(proposta.dati_inviati, dati).map((v) => v.nome);
  if (iniziate.length && !confirm(`Avevi iniziato a cambiare: ${iniziate.join(', ')}. Se rinvii senza modifiche torna la versione che avevi già inviato e queste correzioni si perdono. Continuare?`)) return;

  // niente salvataggi in ritardo sopra la versione rinviata
  clearTimeout(timerSalvataggio);
  timerSalvataggio = null;
  await salvataggioInCorso;
  const { error } = await client.rpc('rinvia_senza_modifiche', { p_id: proposta.id });
  if (error) {
    avviso(messaggioErrore(error), true);
    window.scrollTo(0, 0);
    return;
  }
  stato.proposta = null;
  await mostraCasa();
  avviso(proposta.tipo === 'modifica'
    ? 'Modifica rinviata com\'era. Il direttivo la guarda di nuovo.'
    : 'Proposta rinviata com\'era. Il direttivo la guarda di nuovo.');
  window.scrollTo(0, 0);
}

$('rinvia-cosi').addEventListener('click', () => rinviaSenzaModifiche(stato.proposta));

/* Pulsanti degli elenchi */
document.querySelector('[data-vista="casa"]').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-azione]');
  if (!b) return;
  const id = Number(b.dataset.id);
  const azione = b.dataset.azione;

  const eModifica = azione !== 'modifica-opera' && stato.proposte.find((p) => p.id === id)?.tipo === 'modifica';

  if (azione === 'apri') {
    apriProposta(stato.proposte.find((p) => p.id === id));
  } else if (azione === 'rinvia') {
    b.disabled = true;
    await rinviaSenzaModifiche(stato.proposte.find((p) => p.id === id));
    b.disabled = false;
  } else if (azione === 'modifica-opera') {
    b.disabled = true;
    const { data, error } = await client.rpc('proponi_modifica', { p_opera_id: id });
    b.disabled = false;
    if (error) avviso(messaggioErrore(error), true);
    // già inviata da un'altra finestra: si riparte dall'elenco aggiornato
    else if (!['bozza', 'da_rivedere'].includes(data.stato)) mostraCasa();
    else apriProposta(data);
  } else if (azione === 'licenza-opera') {
    apriLicenzaOpera(stato.opere.find((o) => o.opera_id === id));
  } else if (azione === 'ricevuta') {
    mostraRicevuta(stato.licenze.find((l) => l.id === id), false);
  } else if (azione === 'elimina') {
    if (!confirm(eModifica ? 'Eliminare questa modifica? Il corto online resta com\'è.' : 'Eliminare questa bozza?')) return;
    const proposta = stato.proposte.find((p) => p.id === id);
    const file = [proposta?.dati.fotogramma, proposta?.dati.titolo_png, proposta?.dati.titolo_font].filter(filePrivato);
    if (file.length) await client.storage.from(SPAZIO_PROPOSTE).remove(file);
    const { error } = await client.from('proposte').delete().eq('id', id);
    if (error) avviso(messaggioErrore(error), true);
    mostraCasa();
  } else if (azione === 'riprendi') {
    if (!confirm(eModifica
      ? 'Correggere la modifica? Torna in bozza e il direttivo non la vede finché non la rinvii.'
      : 'Modificare la proposta? Torna in bozza e il direttivo non la vede finché non la rinvii. Per rinviarla servirà di nuovo la tua firma.')) return;
    const { error } = await client.rpc('riprendi_proposta', { p_id: id });
    if (error) avviso(messaggioErrore(error), true);
    await mostraCasa();
    if (!error) apriProposta(stato.proposte.find((p) => p.id === id));
  } else if (azione === 'ritira') {
    if (!confirm(eModifica ? 'Ritirare la modifica? Il corto online resta com\'è.' : 'Ritirare la proposta? Non verrà pubblicata.')) return;
    const { error } = await client.rpc('ritira_proposta', { p_id: id });
    if (error) avviso(messaggioErrore(error), true);
    else avviso(eModifica ? 'Modifica ritirata.' : 'Proposta ritirata.');
    mostraCasa();
  } else if (azione === 'revoca') {
    if (!confirm('Ritirare il corto dalla Cortoteca? La licenza viene revocata e il corto non sarà più visibile. Per rimetterlo servirà una nuova proposta.')) return;
    const { error } = await client.rpc('revoca_licenza', { p_id: id });
    if (error) avviso(messaggioErrore(error), true);
    else avviso('Corto ritirato dalla Cortoteca.');
    mostraCasa();
  }
});

$('nuova-proposta').addEventListener('click', async () => {
  const { data, error } = await client.from('proposte').insert({ dati: {} }).select().single();
  if (error) {
    avviso(messaggioErrore(error), true);
    return;
  }
  apriProposta(data);
});

/* --------------------------------------------------------------------------
   Modulo: apertura
   -------------------------------------------------------------------------- */
function preparaModulo() {
  modulo.reset();
  $('interpreti').innerHTML = '';
  $('altri-ruoli').innerHTML = '';
  $('nota-revisione').hidden = true;
  $('nota-modifica').hidden = true;
  $('da-firmare').hidden = true;
  $('salvataggio').textContent = '';
  $('anteprima-fotogramma').hidden = true;
  $('file-fotogramma').value = '';
  $('file-titolo').value = '';
  aggiornaEsiti();
  modulo.a_nome.value = stato.socio.nome || '';
}

function apriProposta(proposta) {
  if (!proposta) return;
  nascondiAvviso();
  stato.proposta = proposta;
  stato.opera = null;
  preparaModulo();

  const dati = proposta.dati || {};
  CAMPI.forEach((campo) => {
    const valore = dati[campo];
    modulo[campo].value = Array.isArray(valore) ? valore.join(', ') : valore ?? '';
  });
  (dati.interpreti || []).forEach((i) => aggiungiInterprete(i, programmaSalvataggio));
  // Le bozze di prima avevano il trucco fra i campi fissi: diventa un ruolo
  const ruoli = [...(dati.altri_ruoli || [])];
  if (dati.trucco && !ruoli.some((r) => /trucco/i.test(r.ruolo))) ruoli.unshift({ ruolo: 'Trucco', nome: dati.trucco });
  ruoli.forEach((r) => aggiungiRuolo(r, programmaSalvataggio));
  const modalita = dati.modalita || (dati.video_url || dati.file_url ? 'streaming' : null);
  if (modalita) modulo.querySelector(`[name="modalita"][value="${modalita}"]`).checked = true;
  compilaQuestionario(dati.questionario);
  aggiornaEsiti();
  aggiornaModalita();
  mostraFotogramma(dati.fotogramma);
  mostraTitoloGrafico();

  $('titolo-modulo').textContent = dati.titolo || 'Nuova proposta';
  $('passi').hidden = false;
  $('invia').textContent = 'Invia la proposta';

  if (proposta.stato === 'da_rivedere' && proposta.nota_revisione) {
    $('nota-revisione-testo').textContent = 'Il direttivo chiede: ' + proposta.nota_revisione;
    $('nota-revisione').hidden = false;
  }

  if (proposta.base) {
    $('nota-modifica').textContent = inModifica()
      ? 'Stai proponendo una modifica. Online resta la versione attuale finché il direttivo non la approva. Quello che cambi porta il segno «Modificato».'
      : 'Quello che cambi rispetto alla versione che avevi inviato porta il segno «Modificato».';
    $('nota-modifica').hidden = false;
  }

  mostraPasso(1);
  segnaCambi();
  mostraVista('modulo');
}

/* --------------------------------------------------------------------------
   Modulo: che cosa è cambiato rispetto alla scheda di partenza
   -------------------------------------------------------------------------- */

/* Il riquadro di una voce, e dove va il segno "Modificato" */
function riquadroVoce(campo) {
  if (campo === 'altri_ruoli') return $('altri-ruoli').closest('fieldset');
  if (campo === 'interpreti') return $('interpreti').closest('fieldset');
  if (campo === 'fotogramma') return $('anteprima-fotogramma').closest('.g-campo');
  if (campo === 'titolo_grafico') return $('anteprima-titolo').closest('.g-campo');
  if (campo === 'modalita') return $('d-modalita').closest('.p-domanda');
  return modulo[campo]?.closest('.g-campo') || null;
}

/* Una voce già scritta com'era, su una riga o due */
function accorcia(testo, lunghezza = 160) {
  const riga = testo.replace(/\s*\n\s*/g, ' / ');
  return riga.length > lunghezza ? riga.slice(0, lunghezza).trimEnd() + '…' : riga;
}

/* Le voci cambiate si segnano mentre si compila: accanto al nome del campo,
   con com'era prima, e col numero sul passo in cui stanno */
function segnaCambi() {
  const cambi = stato.proposta?.base ? differenze(stato.proposta.base, leggiDati()) : [];
  modulo.querySelectorAll('.p-cambiato, .p-prima').forEach((el) => el.remove());
  const perPasso = {};

  cambi.forEach((v) => {
    const riquadro = riquadroVoce(v.campo);
    if (!riquadro) return;
    const passo = riquadro.closest('[data-pannello]').dataset.pannello;
    perPasso[passo] = (perPasso[passo] || 0) + 1;

    const segno = document.createElement('span');
    segno.className = 'p-cambiato';
    segno.textContent = 'Modificato';
    riquadro.firstElementChild.append(' ', segno);
    if (['fotogramma', 'titolo_grafico'].includes(v.campo)) return;
    const prima = document.createElement('small');
    prima.className = 'p-prima';
    prima.textContent = v.prima ? 'Prima: ' + accorcia(v.prima) : 'Prima era vuoto';
    riquadro.append(prima);
  });

  $('passi').querySelectorAll('[data-passo]').forEach((b) => {
    b.querySelector('.p-conta')?.remove();
    const quanti = perPasso[b.dataset.passo];
    if (!quanti) return;
    const conta = document.createElement('span');
    conta.className = 'p-conta';
    conta.textContent = quanti;
    conta.setAttribute('aria-label', quanti === 1 ? 'una voce modificata' : quanti + ' voci modificate');
    b.append(' ', conta);
  });

  $('riepilogo-modifiche').hidden = !stato.proposta?.base;
  $('nessuna-modifica').hidden = cambi.length > 0;
  $('elenco-modifiche').innerHTML = cambi.map((v) => `
      <li>
        <div><b class="p-modifiche-nome">${esc(v.nome)}</b>${primaEDopo(v)}</div>
        <button type="button" class="btn" data-ripristina="${v.campo}" aria-label="Ripristina ${esc(v.nome)}">Ripristina</button>
      </li>`).join('');
}

/* Rimette una voce com'era nella scheda di partenza */
$('elenco-modifiche').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-ripristina]');
  const proposta = stato.proposta;
  if (!b || !proposta?.base) return;
  const { base, dati } = proposta;
  const campo = b.dataset.ripristina;

  if (campo === 'fotogramma') {
    const nuovo = dati.fotogramma;
    dati.fotogramma = base.fotogramma || null;
    mostraFotogramma(dati.fotogramma);
    togliFile([nuovo]);
  } else if (campo === 'titolo_grafico') {
    const nuovi = [dati.titolo_png, dati.titolo_font];
    ['titolo_png', 'titolo_font', 'titolo_font_nome'].forEach((k) => { dati[k] = base[k] || null; });
    mostraTitoloGrafico();
    togliFile(nuovi);
  } else if (campo === 'interpreti') {
    $('interpreti').innerHTML = '';
    (base.interpreti || []).forEach((i) => aggiungiInterprete(i, programmaSalvataggio));
  } else if (campo === 'altri_ruoli') {
    $('altri-ruoli').innerHTML = '';
    (base.altri_ruoli || []).forEach((r) => aggiungiRuolo(r, programmaSalvataggio));
  } else if (campo === 'modalita') {
    const scelta = modulo.querySelector(`[name="modalita"][value="${base.modalita}"]`);
    if (scelta) scelta.checked = true;
    aggiornaModalita();
  } else {
    modulo[campo].value = valoreScheda(campo, base);
    aggiornaEsiti();
  }
  await salvaSubito();
  segnaCambi();
  mostraPasso(4);
});

/* Opera già online: si accetta solo la licenza, senza rifare la scheda */
function apriLicenzaOpera(opera) {
  if (!opera) return;
  nascondiAvviso();
  stato.proposta = null;
  stato.opera = opera;
  preparaModulo();
  const documento = TIPI_LICENZA[opera.serve] || TIPI_LICENZA.streaming;
  $('titolo-modulo').textContent = `${documento.titolo} per «${opera.titolo}»`;
  $('passi').hidden = true;
  $('invia').textContent = `Accetta ${documento.nome}`;
  mostraPasso(4);
  mostraVista('modulo');
}

/* Una modifica del direttivo col video o il trailer: si firma il testo giusto,
   con le risposte già date per questo corto da ricontrollare */
function apriFirmaModifica(x) {
  apriLicenzaOpera({ opera_id: x.opera_id, titolo: x.titolo, serve: x.firma, modifica: x });
  $('titolo-modulo').textContent = `La modifica a «${x.titolo}»`;
  $('invia').textContent = 'Accetta la modifica';
  compilaQuestionario(stato.licenze.find((l) => l.opera_id === x.opera_id)?.risposte);
  const voci = document.createElement('ul');
  voci.className = 'r-voci';
  voci.append(...elencoVoci(x.prima, x.dati));
  const testo = document.createElement('p');
  testo.textContent = 'Il direttivo ti propone questa modifica. Controllala, rispondi alle domande e firma: va online subito dopo.';
  $('da-firmare').replaceChildren(testo, voci);
  $('da-firmare').hidden = false;
}

/* Testo della licenza: prima riga titolo, righe "1. …" titoletti, il resto
   paragrafi. Arriva dal database e si scrive come testo, mai come HTML. */
function scriviLicenza(contenitore, testo) {
  contenitore.replaceChildren();
  testo.split('\n').forEach((riga, i) => {
    if (!riga.trim()) return;
    const nodo = document.createElement(i === 0 ? 'h3' : /^\d+\. /.test(riga) ? 'h4' : 'p');
    nodo.textContent = riga;
    contenitore.append(nodo);
  });
}

/* --------------------------------------------------------------------------
   Modulo: passi
   -------------------------------------------------------------------------- */
function mostraPasso(n) {
  stato.passo = n;
  modulo.querySelectorAll('[data-pannello]').forEach((p) => {
    p.hidden = Number(p.dataset.pannello) !== n;
  });
  $('passi').querySelectorAll('[data-passo]').forEach((b) => {
    if (Number(b.dataset.passo) === n) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
  });
  const soloLicenza = Boolean(stato.opera);
  $('indietro').hidden = soloLicenza || n === 1;
  $('avanti').hidden = soloLicenza || n === 4;
  if (n === 4) preparaDiritti();
  $('invia').hidden = n !== 4 || !(tipoDiritti() || senzaFirma());
  window.scrollTo(0, 0);
}

/* --------------------------------------------------------------------------
   Diritti: domande e testo secondo la scelta fra streaming e sola scheda
   -------------------------------------------------------------------------- */
function modalitaScelta() {
  return modulo.querySelector('[name="modalita"]:checked')?.value || null;
}

/* Il tipo di documento da accettare: per un'opera già online lo decide il
   video che ha, per una proposta la scelta del passo 3 */
function tipoDiritti() {
  return stato.opera ? stato.opera.serve : modalitaScelta();
}

/* La modifica di un corto pubblicato che non tocca il video: niente firma */
function senzaFirma() {
  return inModifica() && !serveFirma(stato.proposta.base, leggiDati());
}

function conFont() {
  const font = !stato.opera && stato.proposta?.dati.titolo_font;
  return Boolean(font && !(inModifica() && font === stato.proposta.base.titolo_font));
}

function preparaDiritti() {
  const tipo = tipoDiritti();
  const soloConferma = senzaFirma();
  $('blocco-conferma').hidden = !soloConferma;
  $('diritti-scegli').hidden = Boolean(tipo) || soloConferma;
  // Un corto corretto si autorizza di nuovo: la licenza di prima parlava
  // della versione di prima (invia_proposta la chiude). Le risposte al
  // questionario restano quelle già date
  const rinvio = Boolean(stato.proposta?.inviata_il);
  $('licenza-da-rifare').textContent = inModifica()
    ? (tipo === 'scheda' ? 'Il trailer è nuovo' : 'Cambi il video') + ', quindi serve di nuovo la tua firma: ricontrolla le risposte, che trovi già compilate, controlla il tuo nome e accetta. Finché la modifica non è approvata vale la licenza di prima.'
    : 'Hai corretto la proposta, quindi serve di nuovo la tua firma: ricontrolla le risposte, che trovi già compilate, controlla il tuo nome e accetta. L\'accettazione di prima viene sostituita da questa.';
  $('licenza-da-rifare').hidden = soloConferma || !tipo || !(rinvio || inModifica());
  $('blocco-diritti').hidden = !tipo || soloConferma;
  $('invia').textContent = stato.opera?.modifica ? 'Accetta la modifica' : stato.opera
    ? `Accetta ${(TIPI_LICENZA[tipo] || TIPI_LICENZA.streaming).nome}`
    : inModifica() ? 'Invia la modifica' : rinvio ? 'Rinvia la proposta' : 'Invia la proposta';
  if (!tipo || soloConferma) return;

  modulo.querySelectorAll('[data-per]').forEach((d) => { d.hidden = d.dataset.per !== tipo; });
  $('domanda-font').hidden = !conFont();

  const documento = TIPI_LICENZA[tipo];
  $('diritti-intro').textContent = tipo === 'streaming'
    ? 'Il corto si potrà guardare in Cortoteca: per questo serve la licenza completa, con qualche domanda su musica, interpreti e accordi in corso.'
    : (stato.opera ? 'Bastano' : 'Proponi la sola scheda: bastano') + ' poche domande e un\'autorizzazione breve, che copre titolo, testi, crediti, fotogramma e trailer. Se un giorno vorrai rendere visibile il corto, accetterai la licenza completa.';
  $('titolo-testo').textContent = documento.titolo;
  scriviLicenza($('testo-licenza'), stato.testi[tipo]?.testo || 'Testo non disponibile: ricarica la pagina.');
  modulo.querySelectorAll('[data-versione]').forEach((el) => { el.textContent = stato.testi[tipo]?.versione || ''; });
  modulo.querySelectorAll('[data-nome-testo]').forEach((el) => { el.textContent = documento.nome; });
}

$('diritti-scegli').addEventListener('click', (e) => {
  const b = e.target.closest('[data-vai-passo]');
  if (b) mostraPasso(Number(b.dataset.vaiPasso));
});

/* O il corto o il trailer: i campi del video compaiono solo con lo streaming,
   quello del trailer solo con la sola scheda */
function aggiornaModalita() {
  $('blocco-video').hidden = modalitaScelta() !== 'streaming';
  $('blocco-trailer').hidden = modalitaScelta() !== 'scheda';
}

$('passi').addEventListener('click', (e) => {
  const b = e.target.closest('[data-passo]');
  if (!b) return;
  salvaSubito();
  mostraPasso(Number(b.dataset.passo));
});

$('avanti').addEventListener('click', () => {
  salvaSubito();
  mostraPasso(Math.min(4, stato.passo + 1));
});

$('indietro').addEventListener('click', () => {
  salvaSubito();
  mostraPasso(Math.max(1, stato.passo - 1));
});

$('torna-casa').addEventListener('click', async () => {
  await salvaSubito();
  mostraCasa();
});

/* --------------------------------------------------------------------------
   Modulo: lettura e salvataggio automatico
   -------------------------------------------------------------------------- */
function testoCampo(nome) {
  const valore = modulo[nome].value.trim();
  return valore === '' ? null : valore;
}

/* Le risposte che contano per il tipo scelto. Senza tipo (bozza a metà) si
   conservano tutte, per non perdere nulla se il socio cambia idea. */
function leggiQuestionario(tipo = tipoDiritti()) {
  const scelto = (nome) => modulo.querySelector(`[name="${nome}"]:checked`)?.value || null;
  const tutte = {
    veste: scelto('q_veste'),
    musica: [...modulo.querySelectorAll('[name="q_musica"]:checked')].map((c) => c.value),
    musica_note: testoCampo('q_musica_note'),
    interpreti_consenso: modulo.q_interpreti.checked,
    minori: scelto('q_minori'),
    persone_fotogramma: scelto('q_persone'),
    derivata: { risposta: scelto('q_derivata'), si: scelto('q_derivata') === 'si', dettagli: testoCampo('q_derivata_dettagli') },
    vincoli: { risposta: scelto('q_vincoli'), si: scelto('q_vincoli') === 'si', dettagli: testoCampo('q_vincoli_dettagli') },
    contenuti_sensibili: testoCampo('q_sensibili'),
    font_web: modulo.q_font.checked
  };
  if (!tipo) return tutte;
  const chiavi = tipo === 'streaming'
    ? ['veste', 'musica', 'musica_note', 'interpreti_consenso', 'minori', 'derivata', 'vincoli', 'contenuti_sensibili']
    : ['veste', 'persone_fotogramma', 'vincoli'];
  if (conFont()) chiavi.push('font_web');
  return Object.fromEntries(chiavi.map((k) => [k, tutte[k]]));
}

function compilaQuestionario(q) {
  if (!q) return;
  const scegli = (nome, valore) => {
    const el = valore && modulo.querySelector(`[name="${nome}"][value="${CSS.escape(valore)}"]`);
    if (el) el.checked = true;
  };
  scegli('q_veste', q.veste);
  (q.musica || []).forEach((m) => scegli('q_musica', m));
  modulo.q_musica_note.value = q.musica_note || '';
  modulo.q_interpreti.checked = Boolean(q.interpreti_consenso);
  scegli('q_minori', q.minori);
  scegli('q_persone', q.persone_fotogramma);
  modulo.q_font.checked = Boolean(q.font_web);
  scegli('q_derivata', q.derivata?.risposta);
  modulo.q_derivata_dettagli.value = q.derivata?.dettagli || '';
  scegli('q_vincoli', q.vincoli?.risposta);
  modulo.q_vincoli_dettagli.value = q.vincoli?.dettagli || '';
  modulo.q_sensibili.value = q.contenuti_sensibili || '';
}

/* La scheda così come va salvata nella proposta */
function leggiDati() {
  const precedenti = stato.proposta?.dati || {};
  const dati = {
    fotogramma: precedenti.fotogramma || null,
    titolo_png: precedenti.titolo_png || null,
    titolo_font: precedenti.titolo_font || null,
    titolo_font_nome: precedenti.titolo_font_nome || null,
    modalita: modalitaScelta()
  };
  CAMPI.forEach((campo) => {
    if (campo === 'generi') {
      dati.generi = modulo.generi.value.split(',').map((g) => g.trim().toLowerCase()).filter(Boolean);
    } else if (campo === 'anno' || campo === 'durata') {
      dati[campo] = modulo[campo].value === '' ? null : Math.round(Number(modulo[campo].value)) || null;
    } else {
      dati[campo] = testoCampo(campo);
    }
  });
  // Con la sola scheda il video non si salva, con lo streaming il trailer: i
  // campi restano compilati, se il socio cambia idea li ritrova
  if (dati.modalita === 'scheda') {
    dati.video_url = null;
    dati.file_url = null;
  } else if (dati.modalita === 'streaming') {
    dati.trailer_url = null;
  }
  dati.interpreti = leggiInterpreti();
  dati.altri_ruoli = leggiRuoli();
  dati.questionario = leggiQuestionario(null);
  return dati;
}

let timerSalvataggio = null;
let salvataggioInCorso = Promise.resolve();

function programmaSalvataggio() {
  if (!stato.proposta) return;
  $('salvataggio').textContent = 'Modifiche da salvare…';
  segnaCambi();
  clearTimeout(timerSalvataggio);
  timerSalvataggio = setTimeout(salvaSubito, ATTESA_SALVATAGGIO);
}

/* Salva la scheda aperta. Le chiamate si mettono in fila: l'ultima scrittura
   è sempre quella con i dati più recenti. */
function salvaSubito() {
  clearTimeout(timerSalvataggio);
  timerSalvataggio = null;
  const proposta = stato.proposta;
  if (!proposta || !['bozza', 'da_rivedere'].includes(proposta.stato)) return salvataggioInCorso;

  const dati = leggiDati();
  salvataggioInCorso = salvataggioInCorso.then(async () => {
    $('salvataggio').textContent = 'Salvataggio…';
    const { data: salvate, error } = await client.from('proposte').update({ dati }).eq('id', proposta.id).select('id');
    if (error) {
      $('salvataggio').textContent = 'Non salvato: controlla la connessione';
      return false;
    }
    // Nessuna riga: il direttivo ha ritirato la richiesta mentre la scheda era
    // aperta qui, e la proposta non si può più correggere
    if (!salvate.length) {
      $('salvataggio').textContent = 'Non salvato: il direttivo ha ripreso la proposta. Torna alle tue proposte';
      return false;
    }
    proposta.dati = dati;
    $('salvataggio').textContent = 'Salvato';
    return true;
  });
  return salvataggioInCorso;
}

modulo.addEventListener('input', (e) => {
  // Nome e caselle di accettazione non si conservano nella bozza
  if (e.target.name && e.target.name.startsWith('a_')) return;
  if (e.target.type === 'file') return;
  if (e.target.name === 'titolo') $('titolo-modulo').textContent = e.target.value || 'Nuova proposta';
  if (['video_url', 'trailer_url'].includes(e.target.name)) aggiornaEsiti();
  if (e.target.name === 'modalita') aggiornaModalita();
  programmaSalvataggio();
});

// "Nessuna musica" esclude le altre risposte, e viceversa
modulo.addEventListener('change', (e) => {
  if (e.target.name !== 'q_musica' || !e.target.checked) return;
  modulo.querySelectorAll('[name="q_musica"]').forEach((c) => {
    if (c === e.target) return;
    if (e.target.value === 'nessuna' || c.value === 'nessuna') c.checked = false;
  });
});

$('aggiungi-interprete').addEventListener('click', () => {
  aggiungiInterprete({}, programmaSalvataggio).querySelector('[data-nome]').focus();
});

$('aggiungi-ruolo').addEventListener('click', () => {
  aggiungiRuolo({}, programmaSalvataggio).querySelector('[data-ruolo]').focus();
});

window.addEventListener('beforeunload', (e) => {
  if (timerSalvataggio) {
    salvaSubito();
    e.preventDefault();
  }
});

/* --------------------------------------------------------------------------
   Modulo: video e fotogramma
   -------------------------------------------------------------------------- */
/* Sotto i campi del video e del trailer: se il collegamento è riconosciuto */
const COLLEGAMENTI = [
  ['video_url', $('esito-video'), $('esito-video').textContent,
    'Collegamento riconosciuto: il corto si vedrà direttamente in Cortoteca. Se il video non è in elenco, da lì chiunque potrà vederlo e risalire al suo collegamento.'],
  ['trailer_url', $('esito-trailer'), $('esito-trailer').textContent,
    'Collegamento riconosciuto: il trailer si vedrà nella scheda. Se il video non è in elenco, da lì chiunque potrà vederlo e risalire al suo collegamento.']
];

function aggiornaEsiti() {
  COLLEGAMENTI.forEach(([campo, esito, aiuto, riconosciuto]) => {
    const indirizzo = modulo[campo].value.trim();
    const valido = Boolean(getEmbedUrl(indirizzo));
    esito.classList.toggle('p-ok', valido);
    esito.classList.toggle('p-errore', Boolean(indirizzo) && !valido);
    esito.textContent = !indirizzo ? aiuto
      : valido ? riconosciuto : 'Non riconosco questo collegamento: servono indirizzi di YouTube o di Vimeo.';
  });
}

async function mostraFotogramma(percorso) {
  const img = $('anteprima-fotogramma');
  if (!percorso) {
    img.hidden = true;
    return;
  }
  await mostraFile(img, percorso, () => stato.proposta?.dati.fotogramma === percorso);
}

$('file-fotogramma').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  const proposta = stato.proposta;
  if (!file || !proposta) return;

  $('salvataggio').textContent = 'Carico il fotogramma…';
  try {
    const blob = await ridimensiona(file);
    const percorso = `${stato.utente.id}/${proposta.id}-${Date.now()}.jpg`;
    const { error } = await client.storage.from(SPAZIO_PROPOSTE).upload(percorso, blob, {
      contentType: 'image/jpeg',
      upsert: false
    });
    if (error) throw error;

    const precedente = proposta.dati.fotogramma;
    proposta.dati.fotogramma = percorso;
    $('anteprima-fotogramma').src = URL.createObjectURL(blob);
    $('anteprima-fotogramma').hidden = false;
    await salvaSubito();
    segnaCambi();
    togliFile([precedente]);
  } catch (errore) {
    console.error(errore);
    $('salvataggio').textContent = '';
    avviso(messaggioErrore(errore), true);
  } finally {
    e.target.value = '';
  }
});

/* Titolo grafico: un PNG, mostrato in anteprima, o un carattere tipografico,
   di cui si mostra il nome. Si carica com'è, senza conversioni. */
async function mostraTitoloGrafico() {
  const dati = stato.proposta?.dati || {};
  const img = $('anteprima-titolo');
  img.hidden = true;
  $('nome-font').hidden = !dati.titolo_font;
  $('nome-font').textContent = dati.titolo_font ? 'Carattere caricato: ' + (dati.titolo_font_nome || 'file del font') : '';
  $('togli-titolo').hidden = !(dati.titolo_png || dati.titolo_font);
  if (!dati.titolo_png) return;
  const percorso = dati.titolo_png;
  await mostraFile(img, percorso, () => stato.proposta?.dati.titolo_png === percorso);
}

$('file-titolo').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  const proposta = stato.proposta;
  if (!file || !proposta) return;

  try {
    const tipo = riconosciFileTitolo(file);
    $('salvataggio').textContent = 'Carico il titolo…';
    const percorso = `${stato.utente.id}/${proposta.id}-titolo-${Date.now()}.${tipo.estensione}`;
    const { error } = await client.storage.from(SPAZIO_PROPOSTE).upload(percorso, file, {
      contentType: tipo.mime,
      upsert: false
    });
    if (error) throw error;

    // Un file sostituisce l'altro: o il PNG o il carattere
    const precedenti = [proposta.dati.titolo_png, proposta.dati.titolo_font].filter(Boolean);
    proposta.dati.titolo_png = tipo.tipo === 'png' ? percorso : null;
    proposta.dati.titolo_font = tipo.tipo === 'font' ? percorso : null;
    proposta.dati.titolo_font_nome = tipo.tipo === 'font' ? file.name.slice(0, 200) : null;
    await salvaSubito();
    mostraTitoloGrafico();
    segnaCambi();
    togliFile(precedenti);
  } catch (errore) {
    console.error(errore);
    $('salvataggio').textContent = '';
    avviso(messaggioErrore(errore), true);
  } finally {
    e.target.value = '';
  }
});

$('togli-titolo').addEventListener('click', async () => {
  const proposta = stato.proposta;
  if (!proposta) return;
  const precedenti = [proposta.dati.titolo_png, proposta.dati.titolo_font].filter(Boolean);
  proposta.dati.titolo_png = null;
  proposta.dati.titolo_font = null;
  proposta.dati.titolo_font_nome = null;
  modulo.q_font.checked = false;
  await salvaSubito();
  mostraTitoloGrafico();
  segnaCambi();
  togliFile(precedenti);
});

/* --------------------------------------------------------------------------
   Invio
   -------------------------------------------------------------------------- */

/* Restituisce [passo, messaggio] del primo dato mancante, o null */
function primoProblema(dati) {
  if (stato.proposta) {
    if (!dati.titolo) return [1, 'Manca il titolo.'];
    if (!dati.anno || dati.anno < 1900 || dati.anno > 2100) return [1, 'Indica l\'anno del corto.'];
    // Un corto pubblicato può non avere durata, sinossi o fotogramma: una
    // modifica non è obbligata ad aggiungerli, ma non li toglie
    const serve = (campo) => !inModifica() || Boolean(stato.proposta.base[campo]);
    if ((serve('durata') && !dati.durata) || (dati.durata && (dati.durata < 1 || dati.durata > 600))) return [1, 'Indica la durata del corto, in minuti.'];
    if (!dati.regista) return [1, 'Indica la regia.'];
    if (serve('sinossi') && !dati.sinossi) return [1, 'Scrivi la sinossi.'];
    if (!dati.modalita) return [3, 'Scegli se il corto si potrà guardare in Cortoteca o se proponi la sola scheda.'];
    if (serve('fotogramma') && !dati.fotogramma) return [3, 'Carica un fotogramma del corto.'];
    if (dati.modalita === 'streaming') {
      if (dati.video_url && !getEmbedUrl(dati.video_url)) return [3, 'Il collegamento al video deve essere di YouTube o di Vimeo.'];
      const senzaVideoAncheOra = inModifica() && stato.proposta.base.modalita === 'streaming' && !stato.proposta.base.video_url;
      if (!dati.video_url && !/^https?:\/\//i.test(dati.file_url || '') && !senzaVideoAncheOra) {
        return [3, 'Per lo streaming incolla il collegamento al video, oppure quello da cui scaricare il file.'];
      }
    } else if (dati.trailer_url && !getEmbedUrl(dati.trailer_url)) {
      return [3, 'Il collegamento al trailer deve essere di YouTube o di Vimeo.'];
    }
    if (inModifica() && !differenze(stato.proposta.base, dati).length) return [4, 'Non hai ancora cambiato nulla.'];
    if (senzaFirma()) return modulo.a_conferma.checked ? null : [4, 'Spunta la conferma sui diritti per inviare la modifica.'];
  }

  const tipo = tipoDiritti();
  const q = leggiQuestionario(tipo);
  if (!q.veste) return [4, 'Indica in che veste dai l\'autorizzazione.'];
  if (tipo === 'streaming') {
    if (!q.musica.length) return [4, 'Indica che musica c\'è nel corto.'];
    if (q.musica.some((m) => m !== 'nessuna') && !q.musica_note) return [4, 'Scrivi titoli e autori della musica.'];
    if (!q.interpreti_consenso) return [4, 'Serve il consenso scritto di interpreti e persone riprese.'];
    if (!q.minori) return [4, 'Indica se ci sono minori.'];
    if (!q.derivata.risposta) return [4, 'Indica se il corto è tratto da un\'opera altrui.'];
    if (q.derivata.si && !q.derivata.dettagli) return [4, 'Indica da quale opera è tratto e con quale autorizzazione.'];
  } else if (!q.persone_fotogramma) {
    return [4, 'Indica se nel fotogramma compaiono persone riconoscibili.'];
  }
  if (!q.vincoli.risposta) return [4, 'Indica se ci sono accordi in corso.'];
  if (q.vincoli.si && !q.vincoli.dettagli) return [4, 'Indica quali accordi sono in corso.'];
  if (conFont() && !q.font_web) return [4, 'Conferma che la licenza del carattere ne consente l\'uso sul web, oppure togli il file e carica il titolo in PNG.'];
  if (modulo.a_nome.value.trim().length < 5) return [4, 'Scrivi nome e cognome per esteso.'];
  if (!modulo.a_licenza.checked || !modulo.a_dichiarazioni.checked || !modulo.a_informativa.checked) {
    return [4, 'Per inviare servono le tre accettazioni obbligatorie.'];
  }
  return null;
}

modulo.addEventListener('submit', async (e) => {
  e.preventDefault();
  nascondiAvviso();

  if (stato.passo === 4) preparaDiritti();
  const dati = stato.proposta ? leggiDati() : {};
  const problema = primoProblema(dati);
  if (problema) {
    if (!stato.opera) mostraPasso(problema[0]);
    avviso(problema[1], true);
    return;
  }

  const pulsanteInvio = $('invia');
  const etichetta = pulsanteInvio.textContent;
  pulsanteInvio.disabled = true;
  pulsanteInvio.textContent = 'Invio…';

  try {
    // Modifica senza firma: niente licenza e niente ricevuta
    if (senzaFirma()) {
      if (!(await salvaSubito())) throw new Error('Non riesco a salvare la scheda: controlla la connessione e riprova.');
      const { error } = await client.rpc('invia_modifica', { p_id: stato.proposta.id, p_conferma: true });
      if (error) throw error;
      stato.proposta.stato = 'inviata';
      await mostraCasa();
      avviso('Modifica inviata. Il direttivo la guarda; fino ad allora online resta la versione attuale.');
      window.scrollTo(0, 0);
      return;
    }

    const diritti = {
      p_nome: modulo.a_nome.value.trim(),
      p_risposte: leggiQuestionario(),
      p_consensi: {
        licenza: modulo.a_licenza.checked,
        dichiarazioni: modulo.a_dichiarazioni.checked,
        informativa: modulo.a_informativa.checked,
        promozionale: modulo.a_promozionale.checked
      },
      p_versione: stato.testi[tipoDiritti()]?.versione || null
    };

    let licenzaId;
    if (stato.opera?.modifica) {
      const { id, versione } = stato.opera.modifica;
      const { p_versione: p_testo, ...firma } = diritti;
      const { data, error } = await client.rpc('rispondi_modifica', { p_id: id, p_versione: versione, p_accetta: true, p_testo, ...firma });
      if (error) throw error;
      licenzaId = data;
    } else if (stato.opera) {
      const { data, error } = await client.rpc('accetta_licenza_opera', { p_opera_id: stato.opera.opera_id, ...diritti });
      if (error) throw error;
      licenzaId = data;
    } else {
      if (!(await salvaSubito())) throw new Error('Non riesco a salvare la scheda: controlla la connessione e riprova.');
      const { data, error } = await client.rpc(inModifica() ? 'invia_modifica' : 'invia_proposta', { p_id: stato.proposta.id, ...diritti });
      if (error) throw error;
      licenzaId = data.licenza_id;
      stato.proposta.stato = 'inviata';
    }

    const { data: licenza, error } = await client.from('licenze').select('*').eq('id', licenzaId).single();
    if (error) throw error;
    mostraRicevuta(licenza, true);
  } catch (errore) {
    console.error(errore);
    avviso(messaggioErrore(errore), true);
    window.scrollTo(0, 0);
  } finally {
    pulsanteInvio.disabled = false;
    pulsanteInvio.textContent = etichetta;
  }
});

/* --------------------------------------------------------------------------
   Ricevuta
   -------------------------------------------------------------------------- */
function mostraRicevuta(licenza, appenaInviata) {
  if (!licenza) return;
  stato.ricevuta = licenza;
  const modifica = inModifica();
  stato.proposta = null;

  const documento = TIPI_LICENZA[licenza.tipo] || TIPI_LICENZA.streaming;
  $('ricevuta-titolo').textContent = appenaInviata
    ? (modifica ? 'Modifica inviata' : licenza.proposta_id ? 'Proposta inviata' : documento.titolo + ' accettata')
    : 'Ricevuta';
  $('ricevuta-testo').textContent = appenaInviata && licenza.proposta_id
    ? `Il direttivo la esamina e ti fa sapere. Qui sotto la ricevuta del${licenza.tipo === 'scheda' ? 'l\'autorizzazione' : 'la licenza'} che hai accettato: la ritrovi sempre in questa pagina.`
    : `La registrazione del${licenza.tipo === 'scheda' ? 'l\'autorizzazione' : 'la licenza'} che hai accettato.`;

  const righe = [
    ['Registrazione', 'n. ' + licenza.id],
    ['Tipo', documento.breve],
    ['Opera', licenza.titolo_opera],
    ['Concedente', licenza.nome_dichiarato],
    ['Accettata il', formattaDataOra(licenza.accettata_il)],
    ['Testo', 'versione ' + licenza.versione_testo],
    ...(licenza.trailer_url ? [['Trailer', licenza.trailer_url]] : []),
    ['Uso promozionale', licenza.uso_promozionale ? 'autorizzato' : 'non autorizzato'],
    ...descriviRisposte(licenza.risposte)
  ];
  if (licenza.revocata_il) righe.push([chiusuraLicenza(licenza) + ' il', formattaDataOra(licenza.revocata_il)]);

  $('ricevuta-dati').innerHTML = righe
    .map(([nome, valore]) => `<div><dt>${esc(nome)}</dt><dd>${esc(valore)}</dd></div>`)
    .join('');
  mostraVista('ricevuta');
}

$('scarica-ricevuta').addEventListener('click', async () => {
  const licenza = stato.ricevuta;
  const vigente = Object.values(stato.testi).find((t) => t.versione === licenza.versione_testo);
  let testo = vigente ? vigente.testo : null;
  if (!testo) {
    const { data } = await client.from('testi_licenza').select('testo').eq('versione', licenza.versione_testo).single();
    testo = data?.testo || null;
  }
  scaricaTesto(`ricevuta-cortoteca-${licenza.id}.txt`, testoRicevuta(licenza, testo));
});

$('ricevuta-chiudi').addEventListener('click', mostraCasa);

/* -------------------------------------------------------------------------- */

// Collegamento aperto in una scheda dove la pagina c'è già: cambia solo ciò
// che sta dopo il cancelletto e la pagina non ripartirebbe da sola
window.addEventListener('hashchange', () => {
  if (/invito=[0-9a-f]{64}/.test(location.hash)) location.reload();
});

client.auth.onAuthStateChange((evento) => {
  if (evento === 'SIGNED_OUT' && stato.utente) mostraAccesso('Sei uscito.');
});

avvia();
