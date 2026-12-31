/* ==========================================================================
   GESTIONE — pagina riservata ai redattori.

   Accesso con email e password (account creati dalla dashboard di Supabase)
   e, per chi l'ha attivato, il codice di un'app di autenticazione. Poi:
   - Dashboard: ciò che richiede una decisione (quota non rinnovata, opere
     senza licenza, foglio non aggiornato), qualche numero, le ultime attività;
   - Proposte: i corti mandati dai soci, da rivedere e pubblicare;
   - Opere ed Eventi: elenco e modifica;
   - Rullino: le foto che scorrono in home (in gestione-rullino.js, caricato
     dopo questo file);
   - Soci: la tabella dei soci dal foglio, con la quota e i collegamenti personali.

   Tutte le scritture passano dal client di Supabase con la sessione di chi ha
   fatto l'accesso: le regole del database (RLS) lasciano scrivere solo i
   redattori, qualunque cosa faccia questa pagina.

   Usa da dati.js: BUCKET_IMMAGINI, urlImmagine, urlImmagineLocale, esc,
   indirizzoSicuro.
   Usa da riservato.js: creaClient, $, mostraVista, avviso, nascondiAvviso,
   messaggioErrore, formattaData, formattaDataOra, codiceDaTitolo,
   ridimensiona, controllaFoto, PESO_MASSIMO_TITOLO, pesoLeggibile,
   aggiungiInterprete, leggiInterpreti, aggiungiRuolo,
   leggiRuoli, riconosciFileTitolo, mimeDaPercorso, descriviRisposte,
   attenzioniRisposte, testoRicevuta, scaricaTesto, TIPI_LICENZA.
   ========================================================================== */

const client = creaClient();

const SPAZIO_PROPOSTE = 'proposte';

const stato = {
  scheda: null,      // scheda mostrata: dashboard, opere, proposte, eventi (Short Talks) o soci
  sottoscheda: 'opere', // l'ultima sottoscheda della Cortoteca: opere o proposte
  modificato: false, // modifiche non salvate nel modulo aperto
  immagini: {},      // file scelti e non ancora caricati, per nome del campo
  titolo: null,      // titolo grafico scelto e non ancora caricato: { file, tipo }
  avvisi: null,      // risposta di avvisi()
  proposte: [],      // righe di proposte_da_rivedere()
  proposta: null,    // proposta aperta in revisione
  soci: null,        // righe di elenco_soci(), lette una volta per sessione
  vistaSoci: { filtro: 'tutti', cerca: '', ordina: 'nome', verso: 1 }, // come si guarda la tabella dei soci
  titolare: '',      // email del socio a cui era attribuita l'opera aperta
  operaAperta: null, // l'opera com'è online, quando si apre il suo modulo
  partenza: null,    // i contenuti del modulo appena aperto (fotografaModulo)
  storia: [],        // modifiche del direttivo al corto aperto
  streamingFirmato: false, // il socio ha già autorizzato lo streaming
  fattoreInAttesa: null
};

const segnaModificato = () => { stato.modificato = true; };

/* --------------------------------------------------------------------------
   Accesso
   -------------------------------------------------------------------------- */
async function aggiornaSessione(sessione) {
  $('utente').hidden = !sessione;
  $('schede').hidden = true;
  if (!sessione) {
    mostraVista('accesso');
    return;
  }
  $('utente-email').textContent = sessione.user.email;
  mostraVista('caricamento');

  // Chi ha attivato il codice di verifica deve inserirlo: con la sola
  // password il database non lo considera redattore
  const { data: livello } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (livello && livello.nextLevel === 'aal2' && livello.currentLevel !== 'aal2') {
    $('modulo-codice').reset();
    mostraVista('codice');
    $('modulo-codice').codice.focus();
    return;
  }

  const { data: redattore, error } = await client.rpc('sono_redattore');
  if (error || !redattore) {
    // Il codice di verifica è obbligatorio: un redattore entrato con la sola
    // password lo attiva subito, poi entra
    const { data: senzaCodice } = await client.rpc('redattore_senza_codice');
    if (senzaCodice) mostraSicurezza(true);
    else mostraVista('negato');
    return;
  }
  $('schede').hidden = false;
  mostraElenco();
}

$('modulo-accesso').addEventListener('submit', async (e) => {
  e.preventDefault();
  const modulo = e.currentTarget;
  const pulsante = modulo.querySelector('[type=submit]');
  pulsante.disabled = true;
  nascondiAvviso();

  const { data, error } = await client.auth.signInWithPassword({
    email: modulo.email.value.trim(),
    password: modulo.password.value
  });
  pulsante.disabled = false;

  if (error) {
    avviso('Email o password non corretti.', true);
    return;
  }
  modulo.password.value = '';
  aggiornaSessione(data.session);
});

$('modulo-codice').addEventListener('submit', async (e) => {
  e.preventDefault();
  const modulo = e.currentTarget;
  nascondiAvviso();

  const { data: fattori } = await client.auth.mfa.listFactors();
  const fattore = fattori?.totp?.[0];
  if (!fattore) {
    avviso('Nessun codice attivo per questo account.', true);
    return;
  }
  const { error } = await client.auth.mfa.challengeAndVerify({
    factorId: fattore.id,
    code: modulo.codice.value.trim()
  });
  if (error) {
    avviso('Codice non valido: riprova con quello che l\'app mostra adesso.', true);
    modulo.codice.select();
    return;
  }
  const { data } = await client.auth.getSession();
  aggiornaSessione(data.session);
});

$('esci').addEventListener('click', async () => {
  if (stato.modificato && !confirm('Ci sono modifiche non salvate. Uscire lo stesso?')) return;
  stato.modificato = false;
  await client.auth.signOut({ scope: 'local' });
  aggiornaSessione(null);
});

/* --------------------------------------------------------------------------
   Sicurezza: codice di verifica (TOTP)
   -------------------------------------------------------------------------- */
/* Il codice è obbligatorio per i redattori (privato.e_redattore vuole una
   sessione aal2): non si disattiva da qui. Al primo accesso (obbligo) la
   vista si apre da sola e "Torna alla gestione" non c'è: la gestione si apre
   appena il codice è attivo. Chi cambia o perde il telefono va sbloccato in
   Supabase (Authentication → utente → fattori), poi lo riattiva. */
async function mostraSicurezza(obbligo = false) {
  nascondiAvviso();
  mostraVista('sicurezza');
  $('sicurezza-attiva').hidden = true;
  $('sicurezza-avvia').hidden = true;
  $('sicurezza-chiudi').hidden = obbligo;
  $('sicurezza-stato').textContent = 'Controllo…';

  const { data, error } = await client.auth.mfa.listFactors();
  if (error) {
    $('sicurezza-stato').textContent = messaggioErrore(error);
    return;
  }
  const attivo = (data.totp || []).find((f) => f.status === 'verified');
  if (attivo) {
    $('sicurezza-stato').textContent =
      'Il codice di verifica è attivo: per entrare servono la password e il codice dell\'app. Se cambi o perdi il telefono, chiedi a chi amministra il progetto Supabase di toglierlo: al prossimo accesso lo riattivi.';
  } else {
    $('sicurezza-stato').textContent =
      'Per entrare nella gestione serve il codice di verifica: attivalo adesso. Da qui in poi per entrare serviranno la password e il numero che un\'app sul tuo telefono genera ogni trenta secondi.';
    $('sicurezza-avvia').hidden = false;
  }
}

$('apri-sicurezza').addEventListener('click', () => {
  if (stato.modificato && !confirm('Ci sono modifiche non salvate. Uscire lo stesso?')) return;
  stato.modificato = false;
  mostraSicurezza();
});

$('sicurezza-chiudi').addEventListener('click', async () => {
  const { data } = await client.auth.getSession();
  aggiornaSessione(data.session);
});

$('sicurezza-avvia').addEventListener('click', async () => {
  nascondiAvviso();
  // Tentativi lasciati a metà: si tolgono, altrimenti Supabase rifiuta il nuovo
  const { data: fattori } = await client.auth.mfa.listFactors();
  for (const f of (fattori?.all || []).filter((x) => x.status === 'unverified')) {
    await client.auth.mfa.unenroll({ factorId: f.id });
  }

  const { data, error } = await client.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: 'Gestione CDL ' + new Date().toISOString().slice(0, 16)
  });
  if (error) {
    avviso(messaggioErrore(error), true);
    return;
  }
  stato.fattoreInAttesa = data.id;
  $('sicurezza-qr').src = data.totp.qr_code;
  $('sicurezza-chiave').textContent = data.totp.secret;
  $('modulo-attiva').reset();
  $('sicurezza-avvia').hidden = true;
  $('sicurezza-attiva').hidden = false;
});

$('modulo-attiva').addEventListener('submit', async (e) => {
  e.preventDefault();
  nascondiAvviso();
  const { error } = await client.auth.mfa.challengeAndVerify({
    factorId: stato.fattoreInAttesa,
    code: e.currentTarget.codice.value.trim()
  });
  if (error) {
    avviso('Codice non valido: riprova con quello che l\'app mostra adesso.', true);
    return;
  }
  stato.fattoreInAttesa = null;
  // la sessione è passata ad aal2: si entra
  const { data } = await client.auth.getSession();
  await aggiornaSessione(data.session);
  avviso('Codice di verifica attivato.');
});

/* --------------------------------------------------------------------------
   Da sistemare: solo ciò che chiede un'azione. Le informazioni stanno
   altrove: i ritiri e le revoche fra le ultime attività, i soci senza email
   fra i filtri della scheda Soci (non tutti vogliono proporre un corto).
   -------------------------------------------------------------------------- */
async function caricaAvvisi() {
  const { data, error } = await client.rpc('avvisi');
  if (error) {
    console.error(error);
    return null;
  }
  stato.avvisi = data;

  const attesa = data.proposte_in_attesa.length;
  segnaConto('[data-conta-proposte]', attesa);

  const voci = [];
  const voce = (testo, azione, etichetta, id) => {
    voci.push(`<li><span>${esc(testo)}</span>${
      azione ? `<button type="button" class="btn" data-avviso="${azione}" data-id="${id ?? ''}">${esc(etichetta)}</button>` : ''
    }</li>`);
  };

  const sync = data.sincronizzazione || {};
  if (!sync.quando) {
    voce('Il foglio dei soci non è ancora collegato: senza, il sito non sa chi è in regola con la quota.', 'soci', 'Vai a Soci');
  } else if (sync.vecchia) {
    voce(`Il foglio dei soci non si aggiorna dal ${formattaDataOra(sync.quando)}.`, 'soci', 'Vai a Soci');
  }
  // Una scheda del foglio che lo script non riesce a leggere: i suoi soci qui
  // restano com'erano finché non è corretta
  (sync.errori || []).forEach((e) => {
    voce(`La scheda TESSERATI ${e.anno} del foglio soci non si sincronizza dal ${formattaDataOra(e.quando)}. ${e.messaggio}`, 'soci', 'Vai a Soci');
  });
  data.non_in_regola.forEach((o) => {
    voce(`«${o.titolo}» è online, ma ${o.socio} non ha rinnovato la quota.`, 'nascondi', 'Nascondi', o.opera_id);
  });
  data.da_ripubblicare.forEach((o) => {
    voce(`«${o.titolo}» era nascosta per la quota: ${o.socio} ha rinnovato.`, 'ripubblica', 'Ripubblica', o.opera_id);
  });
  data.senza_licenza.forEach((o) => {
    let testo;
    if (o.solo_scheda) {
      testo = `«${o.titolo}» ha il video, ma ${o.socio || 'il socio'} ha autorizzato solo la scheda: togli il video, o chiedigli di confermare la licenza per lo streaming dalla sua pagina.`;
    } else if (o.socio) {
      testo = `«${o.titolo}» è online senza ${o.serve === 'scheda' ? 'autorizzazione' : 'licenza'}: manda a ${o.socio} il suo collegamento perché la confermi.`;
    } else {
      testo = `«${o.titolo}» è online senza licenza: indica a quale socio appartiene.`;
    }
    voce(testo, 'apri', 'Apri', o.opera_id);
  });

  (data.modifiche_non_accettate || []).forEach((x) => {
    voce(`${x.socio} non ha accettato la modifica a «${x.titolo}»${x.risposta ? `: «${x.risposta}»` : '.'}`, 'non-accettata', 'Apri', x.id);
  });

  const leggere = await leggereMancanti().catch((errore) => { console.error(errore); return []; });
  if (leggere.length) {
    voce(`${leggere.length === 1 ? 'Un\'immagine è' : leggere.length + ' immagini sono'} senza versione leggera: il sito mostra gli originali e consuma più traffico.`, 'leggere', 'Crea');
  }

  $('elenco-avvisi').innerHTML = voci.length
    ? voci.join('')
    : '<li class="g-vuoto">Niente da sistemare.</li>';
  $('avvisi-segno').hidden = !voci.length;
  segnaConto('[data-conta-avvisi]', voci.length);
  return data;
}

// Il numero nel bollino rosso, dovunque compaia (barra, indice, sottoscheda)
function segnaConto(dove, quanti) {
  document.querySelectorAll(dove).forEach((b) => {
    b.textContent = quanti;
    b.hidden = !quanti;
  });
}

$('elenco-avvisi').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-avviso]');
  if (!b) return;
  const id = Number(b.dataset.id);
  const azione = b.dataset.avviso;

  if (azione === 'soci') {
    vaiAScheda('soci');
  } else if (azione === 'leggere') {
    b.disabled = true;
    try {
      await creaLeggereMancanti();
    } catch (errore) {
      avviso(messaggioErrore(errore), true);
    }
    caricaAvvisi();
  } else if (azione === 'apri') {
    apriOpera(id);
  } else if (azione === 'non-accettata') {
    // guardata: esce da qui, e resta nella storia del corto
    const x = stato.avvisi.modifiche_non_accettate.find((m) => m.id === id);
    await client.rpc('modifica_direttivo_letta', { p_id: id });
    await apriOpera(x.opera_id);
    $('storia-corto').open = true;
  } else if (azione === 'nascondi') {
    if (!confirm('Nascondere quest\'opera dalla Cortoteca? Il regolamento chiede di avvisare prima il socio. Scheda e licenza restano conservate: tornerà visibile al rinnovo.')) return;
    const { error } = await client.rpc('nascondi_per_quota', { p_opera_id: id });
    if (error) avviso(messaggioErrore(error), true);
    else avviso('Opera nascosta.');
    mostraElenco();
  } else if (azione === 'ripubblica') {
    const { error } = await client.rpc('ripubblica_opera', { p_opera_id: id });
    if (error) avviso(messaggioErrore(error), true);
    else avviso('Opera di nuovo in Cortoteca.');
    mostraElenco();
  }
});

/* --------------------------------------------------------------------------
   Elenchi
   -------------------------------------------------------------------------- */
/* --------------------------------------------------------------------------
   Navigazione col tasto Indietro del browser. Ogni scheda è un passo della
   cronologia (#opere, #soci…), e così anche un modulo aperto (opera,
   evento, revisione): Indietro torna alla scheda di prima, o dal modulo
   all'elenco, chiedendo conferma se ci sono modifiche non salvate.
   Uscire da un modulo coi suoi tasti (Salva, Annulla…) toglie il suo passo
   dalla cronologia: mostraElenco() torna indietro invece di aggiungerne uno.
   -------------------------------------------------------------------------- */
const MODIFICHE_PERSE = 'Ci sono modifiche non salvate. Uscire lo stesso?';

function vaiAScheda(scheda) {
  if (scheda === 'cortoteca') scheda = stato.sottoscheda;
  stato.scheda = scheda;
  // da un modulo aperto il suo passo diventa quello della nuova scheda
  if (history.state?.modulo) history.replaceState({ scheda }, '', '#' + scheda);
  else history.pushState({ scheda }, '', '#' + scheda);
  mostraElenco();
}

/* All'apertura di un modulo: un passo in più, per poterne uscire con Indietro */
function apriModulo() {
  if (!history.state?.modulo) history.pushState({ scheda: stato.scheda, modulo: true }, '', `#${stato.scheda}/modifica`);
}

window.addEventListener('popstate', (e) => {
  // Chiuso dalla pagina (salvato, approvato): l'esito resta in vista
  const tieniAvviso = stato.tieniAvviso;
  stato.tieniAvviso = false;
  if ($('schede').hidden) return; // senza accesso non c'è niente da navigare
  const inModulo = ['opera', 'evento'].some((v) => !document.querySelector(`[data-vista="${v}"]`).hidden);
  if (inModulo && stato.modificato && !confirm(MODIFICHE_PERSE)) {
    history.pushState({ scheda: stato.scheda, modulo: true }, '', `#${stato.scheda}/modifica`);
    return;
  }
  stato.modificato = false;
  if (!tieniAvviso) nascondiAvviso();
  const scheda = SCHEDE[e.state?.scheda] ? e.state.scheda : SCHEDA_INIZIALE;
  // Avanti verso un modulo già chiuso: si resta sull'elenco
  if (e.state?.modulo) history.replaceState({ scheda }, '', '#' + scheda);
  stato.scheda = scheda;
  mostraElenco();
});

/* Le schede stanno nella barra e restano cliccabili anche da un modulo
   aperto: in quel caso si chiede prima di perdere le modifiche */
document.querySelectorAll('.g-scheda, .g-sottoscheda').forEach((b) => {
  b.addEventListener('click', () => {
    if (stato.modificato && !confirm(MODIFICHE_PERSE)) return;
    stato.modificato = false;
    nascondiAvviso();
    vaiAScheda(b.dataset.scheda || b.dataset.sottoscheda);
  });
});

/* Schede ferme "in sviluppo": si vedono nella barra con l'etichetta, ma al
   posto dell'elenco c'è un avviso e i moduli non si aprono. Eventi è stata
   ferma dal 13 novembre al 7 dicembre 2026 (ora ci si creano gli Short
   Talks: storico/2026-12-07-piano-short-talks.md). Proposte e Soci seguono la
   Cortoteca (CORTOTECA_ATTIVA in dati.js): accese dal 21 dicembre 2026. Con
   lei compaiono in Dashboard Da sistemare e Ultime attività. */
const SCHEDE_CORTOTECA = ['proposte', 'soci'];
const SCHEDE_IN_SVILUPPO = new Set(CORTOTECA_ATTIVA ? [] : SCHEDE_CORTOTECA);
// La scheda di partenza
const SCHEDA_INIZIALE = 'dashboard';

// Il testo che sostituisce l'elenco di una scheda ferma
const TESTI_IN_SVILUPPO = {
  proposte: 'Le proposte dei soci torneranno con la Cortoteca, oggi in pausa. Quelle già arrivate restano salvate.',
  soci: 'I collegamenti personali dei soci torneranno con la Cortoteca, oggi in pausa. Il libro soci resta sul foglio Google.'
};

/* Le schede e il loro titolo. Opere e Proposte sono le due sottoschede della
   Cortoteca. "eventi" è Short Talks: qui si fanno solo quelli; gli altri
   eventi (pagine scritte a mano) stanno nelle Pagine del sito, in Dashboard. */
const SCHEDE = {
  dashboard: 'Dashboard',
  opere: 'Cortoteca',
  proposte: 'Cortoteca',
  eventi: 'Short Talks',
  soci: 'Soci'
};
const SOTTOSCHEDE = ['opere', 'proposte'];

// Uno Short Talks: la serie, o la pagina composta dal modulo (OFF #1 non ha
// la serie perché sta fra gli altri eventi)
const eShortTalks = (e) => e.serie === 'short-talks' || conModello(e);

function segnaScheda() {
  const sotto = SOTTOSCHEDE.includes(stato.scheda);
  if (sotto) stato.sottoscheda = stato.scheda;
  document.querySelectorAll('.g-scheda').forEach((b) => {
    const attiva = b.dataset.scheda === (sotto ? 'cortoteca' : stato.scheda);
    b.classList.toggle('is-active', attiva);
    if (attiva) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
    // sul telefono la barra delle schede scorre: quella attiva va in mezzo
    const barra = b.parentElement;
    if (attiva && barra.scrollWidth > barra.clientWidth) {
      const r = b.getBoundingClientRect();
      const rb = barra.getBoundingClientRect();
      barra.scrollBy({ left: r.left + r.width / 2 - (rb.left + rb.width / 2), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  });
  $('sottoschede').hidden = !sotto;
  document.querySelectorAll('.g-sottoscheda').forEach((b) => {
    if (b.dataset.sottoscheda === stato.scheda) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  $('titolo-scheda').textContent = SCHEDE[stato.scheda];
}

$('nuovo').addEventListener('click', () => {
  if (stato.scheda === 'opere') apriOpera(null);
  else apriEvento(null);
});

async function mostraElenco() {
  // Uscendo da un modulo si torna al passo dell'elenco: ci pensa popstate
  if (history.state?.modulo) {
    stato.tieniAvviso = true;
    dimenticaFonti(); // salvato o eliminato qualcosa: la Dashboard rilegge (gestione-rullino.js)
    history.back();
    return;
  }
  mostraVista('elenco');
  const elenco = $('elenco');
  elenco.innerHTML = '<li class="g-vuoto">Caricamento…</li>';

  // Alla prima apertura si parte dalla scheda dell'indirizzo (#opere…),
  // o dalla Dashboard
  if (!stato.scheda) {
    const daIndirizzo = location.hash.slice(1).split('/')[0];
    stato.scheda = SCHEDE[daIndirizzo] ? daIndirizzo : SCHEDA_INIZIALE;
    history.replaceState({ scheda: stato.scheda }, '', '#' + stato.scheda);
  }
  segnaScheda();
  $('nuovo').hidden = !['opere', 'eventi'].includes(stato.scheda) || SCHEDE_IN_SVILUPPO.has(stato.scheda);
  $('nuovo').textContent = stato.scheda === 'eventi' ? 'Nuovo Short Talks' : 'Nuova opera';
  $('testa-riga').hidden = $('nuovo').hidden && $('sottoschede').hidden;
  // Una scheda ferma mostra solo l'avviso, nell'elenco: niente pannelli
  const ferma = SCHEDE_IN_SVILUPPO.has(stato.scheda);
  $('pannello-soci').hidden = ferma || stato.scheda !== 'soci';
  $('bozze-in-corso').hidden = true; // la riempie elencoProposte
  $('dashboard').hidden = stato.scheda !== 'dashboard';
  $('elenco').hidden = stato.scheda === 'dashboard' || !$('pannello-soci').hidden; // i soci hanno la loro tabella

  // Gli avvisi (contatore nella barra, segni negli elenchi) riguardano la
  // Cortoteca: con la Cortoteca in pausa non si chiedono
  if (CORTOTECA_ATTIVA) await caricaAvvisi();

  if (ferma) return mostraInSviluppo();
  if (stato.scheda === 'dashboard') {
    if (CORTOTECA_ATTIVA) mostraCruscotto();
    await mostraIndice();
    return mostraRullino(); // dopo: usa gli eventi e le opere già letti
  }
  if (stato.scheda === 'proposte') return elencoProposte();
  if (stato.scheda === 'soci') return elencoSoci();
  return elencoOpereEventi();
}

function mostraInSviluppo() {
  $('elenco').innerHTML = `
    <li class="g-vuoto g-in-sviluppo">
      <strong>In sviluppo.</strong> ${esc(TESTI_IN_SVILUPPO[stato.scheda] || '')}
    </li>`;
}

/* La puntina di un'opera: il corto in evidenza apre la galleria della
   Cortoteca, grande quanto quattro. Uno solo: metterne uno toglie quello di
   prima (lo fa il database). Le bozze non ce l'hanno. */
const PUNTINA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 3h7"/><path d="M9.5 3v6.4L6 13.2V16h12v-2.8l-3.5-3.8V3"/><path d="M12 16v5.5"/></svg>';

function segnaPuntina(tasto, acceso) {
  const nome = acceso ? 'Togli dall\'evidenza in Cortoteca' : 'Metti in evidenza in Cortoteca';
  tasto.setAttribute('aria-pressed', String(acceso));
  tasto.setAttribute('aria-label', `${nome}: ${tasto.dataset.titolo}`);
  tasto.title = nome;
}

async function cambiaEvidenza(tasto) {
  const acceso = tasto.getAttribute('aria-pressed') !== 'true';
  tasto.disabled = true;
  const { data, error } = await client.from('opere')
    .update({ in_evidenza: acceso }).eq('id', Number(tasto.dataset.evidenza)).select('id');
  tasto.disabled = false;
  if (error || !data?.length) { avviso(error ? messaggioErrore(error) : 'Non salvato: ricarica la pagina e riprova.', true); return; }
  document.querySelectorAll('.g-puntina').forEach((t) => segnaPuntina(t, acceso && t === tasto));
}

async function elencoOpereEventi() {
  const elenco = $('elenco');
  const scheda = stato.scheda;

  const richiesta = scheda === 'opere'
    ? client.from('opere')
        .select('id, titolo, anno, regista, produzione_cdl, collaborazione_cdl, pubblicata, in_evidenza')
        .order('anno', { ascending: false })
        .order('id', { ascending: false })
    : client.from('eventi')
        .select('id, titolo, data_inizio, luogo, pubblicato, in_arrivo, serie, presentazione, blocchi')
        .order('data_inizio', { ascending: false, nullsFirst: true });

  const [{ data: righe, error }, modifiche] = await Promise.all([
    richiesta, scheda === 'opere' && CORTOTECA_ATTIVA ? client.rpc('modifiche_direttivo') : null
  ]);
  if (stato.scheda !== scheda) return;
  if (error) {
    elenco.innerHTML = `<li class="g-vuoto">${esc(messaggioErrore(error))}</li>`;
    return;
  }
  const data = scheda === 'opere' ? righe : righe.filter(eShortTalks);
  if (!data.length) {
    elenco.innerHTML = '<li class="g-vuoto">Ancora niente: usa il pulsante qui sopra.</li>';
    return;
  }

  const senzaLicenza = new Set((stato.avvisi?.senza_licenza || []).map((o) => o.opera_id));
  const inAttesa = new Set((modifiche?.data?.modifiche || []).filter((x) => x.stato === 'in_attesa').map((x) => x.opera_id));

  elenco.innerHTML = data.map((r) => {
    const pubblicato = scheda === 'opere' ? r.pubblicata : r.pubblicato;
    const dati = scheda === 'opere'
      ? `${esc(r.anno)} · ${esc(r.regista)}`
      : [r.data_inizio ? formattaData(r.data_inizio) : 'data da annunciare', r.luogo].filter(Boolean).map(esc).join(' · ');
    const segni = [
      r.produzione_cdl ? '<span class="g-segno">CDL</span>' : '',
      r.collaborazione_cdl ? '<span class="g-segno">Collab.</span>' : '',
      r.in_arrivo ? '<span class="g-segno">In arrivo</span>' : '',
      scheda === 'opere' && senzaLicenza.has(r.id) ? '<span class="g-segno g-segno--allarme">Senza licenza</span>' : '',
      scheda === 'opere' && inAttesa.has(r.id) ? '<span class="g-segno g-segno--modifica">Aspetta il socio</span>' : '',
      pubblicato
        ? `<span class="g-segno g-segno--pubblicata">${scheda === 'opere' ? 'Pubblicata' : 'Pubblicato'}</span>`
        : '<span class="g-segno g-segno--bozza">Bozza</span>'
    ].join('');
    return `
      <li${scheda === 'opere' ? ' class="g-con-puntina"' : ''}>
        <button type="button" class="g-riga" data-id="${r.id}">
          <span class="g-riga-titolo">${esc(r.titolo)}</span>
          <span class="g-riga-dati">${dati}</span>
          <span class="g-segni">${segni}</span>
        </button>
        ${scheda === 'opere' && pubblicato ? `<button type="button" class="g-icona g-puntina" data-evidenza="${r.id}" data-titolo="${esc(r.titolo)}">${PUNTINA}</button>` : ''}
      </li>`;
  }).join('');

  elenco.querySelectorAll('.g-puntina').forEach((tasto) => {
    segnaPuntina(tasto, Boolean(data.find((r) => r.id === Number(tasto.dataset.evidenza))?.in_evidenza));
    tasto.addEventListener('click', () => cambiaEvidenza(tasto));
  });

  elenco.querySelectorAll('.g-riga').forEach((riga) => {
    riga.addEventListener('click', () => {
      const id = Number(riga.dataset.id);
      if (scheda === 'opere') apriOpera(id);
      else apriEvento(id);
    });
  });
}

/* --------------------------------------------------------------------------
   Dashboard: Ultime attività (funzione cruscotto() del database, che dà anche
   dei numeri: la Dashboard non li mostra più dal 28 dicembre 2026)
   -------------------------------------------------------------------------- */
const NOMI_ATTIVITA = {
  proposta: 'Proposta',
  decisione: 'Revisione',
  licenza: 'Licenza',
  revoca: 'Revoca',
  collegamento: 'Collegamento',
  opera: 'Opera',
  evento: 'Evento',
  quota: 'Quota',
  modifica: 'Modifica',
  foglio: 'Foglio soci'
};

function quandoBreve(iso) {
  const data = new Date(iso);
  const oggi = new Date();
  const ieri = new Date(oggi);
  ieri.setDate(oggi.getDate() - 1);
  const ora = data.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  if (data.toDateString() === oggi.toDateString()) return 'oggi, ' + ora;
  if (data.toDateString() === ieri.toDateString()) return 'ieri, ' + ora;
  return data.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: data.getFullYear() === oggi.getFullYear() ? undefined : 'numeric' });
}

async function mostraCruscotto() {
  $('attivita').innerHTML = '<li class="g-vuoto">Caricamento…</li>';
  $('espandi-attivita').hidden = true;
  const { data, error } = await client.rpc('cruscotto', { p_quante: 40 });
  if (stato.scheda !== 'dashboard') return;
  if (error) {
    $('attivita').innerHTML = `<li class="g-vuoto">${esc(messaggioErrore(error))}</li>`;
    return;
  }

  $('attivita').innerHTML = data.attivita.length
    ? data.attivita.map((a) => `
      <li>
        <time datetime="${esc(a.quando)}">${esc(quandoBreve(a.quando))}</time>
        <span class="g-attivita-tipo">${esc(NOMI_ATTIVITA[a.tipo] || a.tipo)}</span>
        <span>${esc(a.testo)}</span>
      </li>`).join('')
    : '<li class="g-vuoto">Ancora niente.</li>';
  troncaAttivita(false);
}

/* Le ultime attività: le prime 10, le altre con "Espandi" */
const ATTIVITA_VISIBILI = 10;

function troncaAttivita(aperte) {
  const voci = [...$('attivita').children];
  voci.forEach((voce, i) => { voce.hidden = !aperte && i >= ATTIVITA_VISIBILI; });
  const tasto = $('espandi-attivita');
  tasto.hidden = voci.length <= ATTIVITA_VISIBILI;
  tasto.setAttribute('aria-expanded', String(aperte));
  tasto.textContent = aperte ? 'Riduci' : `Espandi (altre ${voci.length - ATTIVITA_VISIBILI})`;
}

$('espandi-attivita').addEventListener('click', (e) => {
  troncaAttivita(e.currentTarget.getAttribute('aria-expanded') !== 'true');
});

/* --------------------------------------------------------------------------
   Proposte dei soci
   -------------------------------------------------------------------------- */
const STATI_PROPOSTA = {
  inviata: ['Da rivedere', 'g-segno--pubblicata'],
  da_rivedere: ['Modifiche chieste', 'g-segno--bozza'],
  approvata: ['Pubblicata', ''],
  rifiutata: ['Rifiutata', ''],
  ritirata: ['Ritirata dal socio', '']
};

/* Proposte dei soci e modifiche del direttivo in tre gruppi, secondo chi deve
   muoversi. I primi due ci sono sempre, anche vuoti: lo stato si vede sempre. */
const STATI_MODIFICA = {
  in_attesa: ['Aspetta il socio', 'g-segno--bozza'],
  accettata: ['Accettata', ''],
  non_accettata: ['Non accettata', 'g-segno--allarme'],
  ritirata: ['Ritirata', ''],
  superata: ['Non serve più', ''],
  diretta: ['Senza chiedere', '']
};

async function elencoProposte() {
  const elenco = $('elenco');
  const [proposte, modifiche] = await Promise.all([client.rpc('proposte_da_rivedere'), client.rpc('modifiche_direttivo')]);
  if (stato.scheda !== 'proposte') return;
  const error = proposte.error || modifiche.error;
  if (error) {
    elenco.innerHTML = `<li class="g-vuoto">${esc(messaggioErrore(error))}</li>`;
    return;
  }
  stato.proposte = proposte.data;
  stato.storia = modifiche.data.modifiche;
  mostraBozzeInCorso();

  const quando = (iso) => new Date(iso || 0).getTime();
  const righe = [
    ...proposte.data.map((p) => ({ quando: quando(p.decisa_il || p.inviata_il), gruppo: { inviata: 0, da_rivedere: 1 }[p.stato] ?? 2, riga: () => rigaProposta(p) })),
    ...modifiche.data.modifiche.map((x) => ({ quando: quando(x.chiusa_il || x.aggiornata_il), gruppo: x.stato === 'in_attesa' ? 1 : 2, riga: () => rigaModifica(x, true) }))
  ].sort((a, b) => b.quando - a.quando);

  elenco.replaceChildren(...['Tocca a te', 'Aspettano il socio', 'Concluse'].flatMap((titolo, n) => {
    const sue = righe.filter((r) => r.gruppo === n);
    const testa = document.createElement('li');
    testa.className = 'g-elenco-testa';
    testa.innerHTML = `<h2 class="titoletto">${titolo} <span>${sue.length}</span></h2>`;
    if (sue.length) return [testa, ...sue.map((r) => r.riga())];
    const vuoto = document.createElement('li');
    vuoto.className = 'g-vuoto';
    vuoto.textContent = 'Niente, per ora.';
    return [testa, vuoto];
  }));
}

function rigaProposta(p) {
  const li = document.createElement('li');
  let [etichetta, classe] = STATI_PROPOSTA[p.stato] || [p.stato, ''];
  const modifica = p.tipo === 'modifica';
  if (modifica && p.stato === 'approvata') etichetta = 'Modifica pubblicata';
  // Una correzione si riconosce già dall'elenco, con le voci che cambiano
  const cambi = p.stato === 'inviata' ? differenze(p.base, p.dati) : [];
  const correzione = modifica ? 'Modifica a un corto in Cortoteca' : cambi.length ? 'Rinviata con correzioni' : '';
  // rinviata com'era: la nota di chi aveva chiesto la modifica è rimasta
  const comEra = p.stato === 'inviata' && Boolean(p.nota_revisione);
  const apribile = p.stato === 'inviata' || (p.stato === 'approvata' && p.opera_id);
  const dati = [
    p.socio_nome || p.socio_email,
    p.inviata_il ? 'inviata il ' + formattaData(p.inviata_il) : '',
    cambi.length ? 'cambia: ' + cambi.map((v) => v.nome).join(', ') : ''
  ].filter(Boolean).map(esc).join(' · ');
  const segni =
    (correzione ? `<span class="g-segno g-segno--modifica">${esc(correzione)}</span>` : '') +
    (comEra ? '<span class="g-segno g-segno--modifica">Rinviata senza modifiche</span>' : '') +
    (p.stato === 'inviata' && !p.socio_in_regola ? '<span class="g-segno g-segno--allarme">Quota non in regola</span>' : '') +
    `<span class="g-segno ${classe}">${esc(etichetta)}</span>`;
  const contenuto = `
        <span class="g-riga-titolo">${esc(p.dati.titolo || 'Senza titolo')}</span>
        <span class="g-riga-dati">${dati}${p.nota_revisione ? ' · «' + esc(p.nota_revisione) + '»' : ''}</span>
        <span class="g-segni">${segni}</span>`;
  li.innerHTML = apribile
    ? `<button type="button" class="g-riga">${contenuto}</button>`
    : `<div class="g-riga g-riga--ferma">${contenuto}</div>`;
  if (apribile) {
    li.firstElementChild.addEventListener('click', () => {
      if (p.stato === 'inviata') apriRevisione(p);
      else apriOpera(p.opera_id);
    });
  }
  if (p.stato === 'da_rivedere') {
    li.className = 'g-riga-attesa';
    li.insertAdjacentHTML('beforeend', '<button type="button" class="btn">Ritira la richiesta</button>');
    li.lastElementChild.addEventListener('click', (e) => ritiraRichiesta(p.id, e.currentTarget));
  }
  return li;
}

/* Una modifica del direttivo: la riga si apre su prima e dopo. Fuori dal modulo
   del corto (in Proposte) porta anche a quello */
function rigaModifica(x, conTitolo) {
  const li = document.createElement('li');
  const [etichetta, classe] = STATI_MODIFICA[x.stato];
  const inAttesa = x.stato === 'in_attesa';
  const data = inAttesa ? 'proposta il ' + formattaData(x.aggiornata_il)
    : (x.stato === 'diretta' ? 'il ' : 'proposta il ' + formattaData(x.creata_il) + ', chiusa il ') + formattaData(x.chiusa_il);
  const riga = document.createElement('details');
  riga.className = 'g-modifica';
  riga.innerHTML = `
    <summary class="g-riga">
      <span class="g-riga-titolo">${esc(conTitolo ? x.titolo : nomiModifica(x.dati))}</span>
      <span class="g-riga-dati">${[conTitolo ? x.socio_nome || x.socio_email : x.da, data, conTitolo ? 'cambia: ' + nomiModifica(x.dati) : ''].filter(Boolean).map(esc).join(' · ')}</span>
      <span class="g-segni"><span class="g-segno ${classe}">${esc(etichetta)}</span></span>
    </summary>
    <div class="g-modifica__corpo">
      <ul class="r-voci"></ul>
      ${x.nota ? `<p>Hai scritto al socio:</p><blockquote>${esc(x.nota)}</blockquote>` : ''}
      ${x.risposta ? `<p>Il socio risponde:</p><blockquote>${esc(x.risposta)}</blockquote>` : ''}
      <div class="g-immagine-azioni"></div>
    </div>`;
  // le immagini si caricano solo aprendo la riga
  riga.addEventListener('toggle', () => riga.querySelector('.r-voci').replaceChildren(...elencoVoci(x.prima, x.dati)), { once: true });
  const azioni = riga.querySelector('.g-immagine-azioni');
  if (conTitolo) azioni.append(tastoModifica('Apri il corto', () => apriOpera(x.opera_id)));
  if (inAttesa) azioni.append(...azioniInAttesa(x));
  if (!azioni.children.length) azioni.remove();
  li.append(riga);
  return li;
}

function tastoModifica(testo, fai) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn';
  b.textContent = testo;
  b.addEventListener('click', async () => {
    b.disabled = true;
    await fai();
    b.disabled = false;
  });
  return b;
}

/* Su una proposta che aspetta: ricordarla al socio, ritirarla, o applicarla
   senza il suo ok (mai se serve la sua firma) */
function azioniInAttesa(x) {
  const scrivi = document.createElement('a');
  scrivi.className = 'btn';
  scrivi.textContent = 'Scrivi al socio';
  scrivi.href = postaProposta(x);
  const chiudi = async (funzione, parametri, esito) => {
    const { error } = await client.rpc(funzione, parametri);
    if (error) {
      avviso(messaggioErrore(error), true);
      window.scrollTo(0, 0);
      return;
    }
    avviso(esito);
    mostraElenco();
  };
  const ritira = tastoModifica('Ritira la proposta', () => chiudi('ritira_modifica_direttivo', { p_id: x.id }, `Proposta ritirata: «${x.titolo}» resta com'è.`));
  if (x.firma) return [scrivi, ritira];
  const applica = tastoModifica('Applica senza chiedere', () => {
    if (!confirm(domandaSenzaChiedere(x.dati, x.opera_id))) return null;
    return chiudi('applica_senza_chiedere', { p_opera_id: x.opera_id }, `«${x.titolo}» aggiornata senza chiedere al socio.`);
  });
  return [scrivi, ritira, applica];
}

function postaProposta({ titolo, dati, nota, socio_nome, socio_email }) {
  return indirizzoPosta(socio_email, `«${titolo}»: una modifica da confermare`,
    `Ciao ${(socio_nome || '').split(' ')[0]},\n\nti proponiamo una modifica alla scheda di «${titolo}»: ${nomiModifica(dati)}.\n\n${nota ? nota + '\n\n' : ''}La trovi nell'area socio, con com'è adesso e come diventerebbe: ${location.origin}/area-socio (entri con la tua email e la password). Online non cambia niente finché non accetti.\n`);
}

/* Prima di applicare senza l'ok: che cosa, e se il socio aveva già detto di no */
function domandaSenzaChiedere(dati, operaId) {
  const rifiutata = stato.storia.find((x) => x.stato === 'non_accettata' && x.opera_id === operaId
    && Object.keys(dati).some((c) => c in x.dati && stessaVoce(x.dati[c], dati[c])));
  return `Va online subito e il socio non ne viene informato: ${nomiModifica(dati)}.`
    + (rifiutata ? `\n\nAttenzione: il ${formattaData(rifiutata.chiusa_il)} non aveva accettato questa modifica.` : '')
    + '\n\nContinuare?';
}

/* Il redattore ci ripensa: la proposta torna da approvare com'era, e si apre
   subito. Si chiede conferma solo se il socio aveva iniziato a correggere,
   perché quelle correzioni si perdono. */
async function ritiraRichiesta(id, pulsante) {
  pulsante.disabled = true;
  try {
    const { data: riga, error } = await client.from('proposte').select('dati, dati_inviati').eq('id', id).maybeSingle();
    if (error) throw error;
    const iniziate = differenze(riga?.dati_inviati, riga?.dati || {}).map((v) => v.nome);
    if (iniziate.length && !confirm(`Il socio ha iniziato a correggere (${iniziate.join(', ')}) ma non ha ancora rinviato. Se ritiri la richiesta torna la versione che aveva inviato e queste correzioni si perdono. Continuare?`)) return;

    const ritiro = await client.rpc('ritira_richiesta', { p_id: id });
    if (ritiro.error) throw ritiro.error;
    const { data, error: errore } = await client.rpc('proposte_da_rivedere');
    if (errore) throw errore;
    stato.proposte = data;
    await apriRevisione(data.find((p) => p.id === id));
    avviso('Richiesta ritirata: ora puoi approvare la proposta.');
  } catch (errore) {
    avviso(messaggioErrore(errore), true);
    mostraElenco();
  } finally {
    pulsante.disabled = false;
  }
}

/* Chi ha una bozza aperta in area-socio.html: solo il nome, perché la bozza
   resta del socio finché non la invia (il database non fa leggere ai
   redattori né le bozze né i loro file) */
async function mostraBozzeInCorso() {
  const riga = $('bozze-in-corso');
  const { data, error } = await client.rpc('soci_con_bozze');
  if (stato.scheda !== 'proposte' || error || !data?.length) return;
  const nomi = data.map((r) => r.nome);
  riga.textContent = (nomi.length === 1 ? 'Bozza in corso: ' : 'Bozze in corso: ') + nomi.join(', ');
  riga.hidden = false;
}

/* --------------------------------------------------------------------------
   Soci
   -------------------------------------------------------------------------- */
async function caricaSoci(daCapo = false) {
  if (stato.soci && !daCapo) return stato.soci;
  const { data, error } = await client.rpc('elenco_soci');
  if (error) throw error;
  stato.soci = data;
  return data;
}

/* Il collegamento personale vale una volta sola e per 7 giorni (come in
   public.verifica_invito, 20261113210000_collegamento_monouso.sql): serve a
   scegliere la password, al primo accesso o quando il socio l'ha
   dimenticata. Qui il suo stato, accanto ai dati del socio. */
const GIORNI_COLLEGAMENTO = 7;

function scadenzaCollegamento(creato) {
  return new Date(new Date(creato).getTime() + GIORNI_COLLEGAMENTO * 864e5);
}

/* Il testo della colonna Area socio e un peso per metterla in ordine */
function statoCollegamento(s) {
  if (s.ultimo_accesso) return { testo: 'Entrato ' + dataBreve(s.ultimo_accesso), peso: 3, quando: s.ultimo_accesso };
  if (!s.invito_creato_il) return { testo: '', peso: 0, quando: '' };
  const scade = scadenzaCollegamento(s.invito_creato_il);
  return scade > new Date()
    ? { testo: 'Link valido fino ' + dataBreve(scade, 'al'), peso: 2, quando: s.invito_creato_il }
    : { testo: 'Link scaduto', peso: 1, quando: s.invito_creato_il };
}

/* "il 12 gen", "l'8 mar", con l'anno solo se non è quello in corso; la
   preposizione "al" dà "al 12 gen", "all'8 mar" */
function dataBreve(quando, articolo = 'il') {
  const data = typeof quando === 'string' && quando.length <= 10 ? new Date(quando + 'T12:00:00') : new Date(quando);
  const prima = [8, 11].includes(data.getDate()) ? { il: "l'", al: "all'" }[articolo] : articolo + ' ';
  const giorno = data.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: data.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  return (prima + giorno).replaceAll(' ', '\u00a0'); // la data non si spezza a fine riga
}

/* In regola con la quota. Il database lo decide dall'email
   (privato.email_in_regola): per chi non ce l'ha risponde sempre no, quindi
   qui vale la stessa regola sulla sua riga, coi giorni di tolleranza di
   privato.giorni_tolleranza(). */
const GIORNI_TOLLERANZA = 60;
const inRegola = (s) => s.in_regola
  || (!s.email && s.pagato && new Date() < new Date(s.anno + 1, 0, 1 + GIORNI_TOLLERANZA));

/* I filtri della tabella: una voce per ogni anno di quota che c'è, così
   durante la campagna si vede chi ha già rinnovato. Quelli vuoti non si
   mostrano. */
function filtriSoci() {
  const anni = [...new Set(stato.soci.filter((s) => s.pagato).map((s) => s.anno))].sort((a, b) => b - a);
  return [
    { id: 'tutti', nome: 'Tutti', vale: () => true },
    ...anni.map((anno) => ({ id: 'quota-' + anno, nome: 'Quota ' + anno, vale: (s) => s.pagato && s.anno === anno })),
    { id: 'fuori', nome: 'Non in regola', vale: (s) => !inRegola(s) },
    { id: 'senza-email', nome: 'Senza email', vale: (s) => !s.email }
  ].map((f) => ({ ...f, quanti: stato.soci.filter(f.vale).length }))
    .filter((f) => f.id === 'tutti' || f.quanti);
}

const ORDINE_SOCI = {
  numero: (s) => s.numero,
  nome: (s) => s.nome,
  quota: (s) => `${s.anno} ${s.pagato ? 1 : 0} ${s.data_pagamento || ''}`,
  area: (s) => { const c = statoCollegamento(s); return `${c.peso} ${c.quando}`; }
};

const CATENA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';

function rigaSocio(s) {
  // Un'email lunga va a capo dopo la chiocciola, non a metà parola
  const email = (e) => esc(e).replace('@', '@<wbr>');
  const collegamento = statoCollegamento(s).testo;
  let quota;
  if (!inRegola(s)) quota = `<span class="g-segno g-segno--allarme">Non in regola</span> <span>${s.anno}${s.pagato ? '' : ' non pagata'}</span>`;
  else if (!s.pagato) quota = `<b>${s.anno}</b> <span>da pagare</span>`;
  else quota = `<b>${s.anno}</b> <span>pagata${s.data_pagamento ? ' ' + dataBreve(s.data_pagamento) : ''}</span>`;
  return `
    <tr>
      <td class="g-soci__n">${esc(s.numero)}</td>
      <td class="g-soci__nome">${esc(s.nome)}</td>
      <td class="g-soci__email">${s.email ? email(s.email) : '<span class="g-soci__manca">senza email</span>'}${s.email_precedente ? `<small>prima ${email(s.email_precedente)}</small>` : ''}</td>
      <td class="g-soci__quota">${quota}${collegamento ? ` <span class="g-soci__tel">· ${collegamento.toLowerCase()}</span>` : ''}</td>
      <td class="g-soci__area">${collegamento || '–'}</td>
      <td class="g-soci__azione"><button type="button" class="btn" data-invito="${stato.soci.indexOf(s)}" aria-label="Copia link di ${esc(s.nome)}"${s.email ? '' : ' disabled'}>${CATENA}<span>Copia link</span></button></td>
    </tr>`;
}

/* Le righe secondo ricerca, filtro e ordine scelti */
function mostraSoci() {
  const vista = stato.vistaSoci;
  const semplice = (t) => String(t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const cercato = semplice(vista.cerca.trim());
  const chiave = ORDINE_SOCI[vista.ordina];
  const confronta = (a, b) => a.localeCompare(b, 'it', { numeric: true });
  const righe = stato.soci
    .filter(filtriSoci().find((f) => f.id === vista.filtro).vale)
    .filter((s) => !cercato || [s.nome, s.email, s.email_precedente, s.numero].some((t) => semplice(t).includes(cercato)))
    .sort((a, b) => confronta(chiave(a), chiave(b)) * vista.verso || confronta(a.nome, b.nome));
  $('righe-soci').innerHTML = righe.map(rigaSocio).join('');
  $('tabella-soci').hidden = !righe.length;
  $('soci-niente').hidden = !!righe.length;
  $('soci-niente').textContent = stato.soci.length ? 'Nessun socio trovato.' : 'Nessun socio: collega il foglio e sincronizza.';
  $('filtri-soci').querySelectorAll('[data-filtro]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filtro === vista.filtro));
  $('tabella-soci').querySelectorAll('[data-ordina]').forEach((b) => {
    if (b.dataset.ordina === vista.ordina) b.parentElement.setAttribute('aria-sort', vista.verso > 0 ? 'ascending' : 'descending');
    else b.parentElement.removeAttribute('aria-sort');
  });
}

async function elencoSoci() {
  const sync = stato.avvisi?.sincronizzazione || {};
  $('stato-sync').textContent = sync.quando ? 'Dal foglio: ' + quandoBreve(sync.quando) : 'Il foglio dei soci non è ancora collegato.';
  $('collega-foglio').open = !sync.quando;
  if (!stato.soci) {
    $('soci-niente').hidden = false;
    $('soci-niente').textContent = 'Caricamento…';
  }

  try {
    await caricaSoci(true);
  } catch (errore) {
    $('tabella-soci').hidden = true;
    $('soci-niente').hidden = false;
    $('soci-niente').textContent = messaggioErrore(errore);
    return;
  }
  if (stato.scheda !== 'soci') return;

  const filtri = filtriSoci();
  if (!filtri.some((f) => f.id === stato.vistaSoci.filtro)) stato.vistaSoci.filtro = 'tutti';
  $('filtri-soci').innerHTML = stato.soci.length
    ? filtri.map((f) => `<button type="button" class="btn" data-filtro="${f.id}">${f.nome} <b>${f.quanti}</b></button>`).join('')
    : '';
  mostraSoci();
}

$('cerca-soci').addEventListener('input', (e) => {
  if (!stato.soci) return;
  stato.vistaSoci.cerca = e.target.value;
  mostraSoci();
});

$('filtri-soci').addEventListener('click', (e) => {
  const b = e.target.closest('[data-filtro]');
  if (!b) return;
  stato.vistaSoci.filtro = b.dataset.filtro;
  mostraSoci();
});

$('tabella-soci').addEventListener('click', (e) => {
  const b = e.target.closest('[data-ordina]');
  if (!b) return;
  const vista = stato.vistaSoci;
  if (vista.ordina === b.dataset.ordina) vista.verso *= -1;
  else { vista.ordina = b.dataset.ordina; vista.verso = 1; }
  mostraSoci();
});

/* Crea il collegamento personale di un socio e lo copia, già dentro un
   messaggio pronto da incollare. Il collegamento si vede una volta sola. */
$('righe-soci').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-invito]');
  if (!b) return;
  const socio = stato.soci[Number(b.dataset.invito)];
  const ancoraValido = socio.invito_creato_il && !socio.ultimo_accesso
    && scadenzaCollegamento(socio.invito_creato_il) > new Date();
  if (ancoraValido &&
      !confirm(`${socio.nome} ha già un collegamento da usare, creato il ${formattaData(socio.invito_creato_il)}. Crearne uno nuovo annulla il precedente. Continuare?`)) {
    return;
  }
  if (socio.ultimo_accesso &&
      !confirm(`${socio.nome} ha già aperto il suo collegamento. Un collegamento nuovo serve se non ha finito di scegliere la password o se l'ha dimenticata: gliene farà scegliere un'altra. Continuare?`)) {
    return;
  }

  // Stesso nome, email nuova: il collegamento può portarsi dietro l'account di
  // prima. Lo decide chi conosce il socio, perché il nome non basta a dirlo
  let sposta = false;
  if (socio.email_precedente) {
    sposta = confirm(`${socio.nome} prima usava ${socio.email_precedente}, e lì ci sono ancora il suo accesso o i suoi corti.\n\nPrima di confermare sentilo, al telefono o al vecchio indirizzo: il nome da solo non basta.\n\nOK: è la stessa persona. Con questo collegamento proposte, licenze e corti passano a ${socio.email}, e il vecchio indirizzo non entra più.\n\nAnnulla: è un'altra persona, o non lo so.`);
    if (!sposta && !confirm(`Allora ${socio.email} avrà un accesso nuovo e vuoto, e i corti di ${socio.email_precedente} resteranno dove sono. Creo il collegamento così?`)) return;
  }

  const { data: segreto, error } = await client.rpc('crea_invito', { p_email: socio.email, p_sposta: sposta });
  if (error) {
    avviso(messaggioErrore(error), true);
    return;
  }
  const indirizzo = `${location.origin}/area-socio#invito=${segreto}`;
  const messaggio =
    `Ciao ${socio.nome.split(' ')[0]}! Questo è il tuo collegamento personale per l'area socio di CDL, da cui proponi i tuoi corti alla Cortoteca:\n` +
    `${indirizzo}\n` +
    `Aprilo entro ${GIORNI_COLLEGAMENTO} giorni: vale una volta sola e ti fa scegliere una password. ` +
    `Poi entri da ${location.origin}/area-socio con la tua email e la password. ` +
    'Non girarlo ad altri: è solo tuo.';
  try {
    await navigator.clipboard.writeText(messaggio);
    avviso(`Messaggio copiato: incollalo in una chat con ${socio.nome}.`);
  } catch {
    prompt('Copia il collegamento e mandalo al socio:', indirizzo);
  }
  // La tabella si riscrive: il fuoco torna sul tasto dello stesso socio
  await elencoSoci();
  const posto = stato.soci.findIndex((s) => s.anno === socio.anno && s.numero === socio.numero);
  $('righe-soci').querySelector(`[data-invito="${posto}"]`)?.focus({ preventScroll: true });
});

$('modulo-chiave').addEventListener('submit', async (e) => {
  e.preventDefault();
  const modulo = e.currentTarget;
  const { error } = await client.rpc('imposta_chiave_sync', { p_impronta: modulo.impronta.value.trim() });
  if (error) {
    avviso(messaggioErrore(error), true);
    return;
  }
  modulo.reset();
  avviso('Foglio collegato. Ora nel foglio scegli Cortoteca → Sincronizza soci ora.');
});

/* --------------------------------------------------------------------------
   Campi dei moduli
   -------------------------------------------------------------------------- */

/* Riempie un modulo dai dati di una riga */
function compilaModulo(modulo, riga) {
  [...modulo.elements].forEach((el) => {
    if (!el.name || el.type === 'file') return;
    const valore = riga[el.name];
    if (el.type === 'checkbox') el.checked = Boolean(valore);
    else if (Array.isArray(valore)) el.value = valore.join(', ');
    else el.value = valore ?? '';
  });
}

/* Legge un modulo in un oggetto pronto per il database: testi vuoti come
   null, numeri come numeri, generi come elenco */
function leggiModulo(modulo) {
  const dati = {};
  [...modulo.elements].forEach((el) => {
    if (!el.name || el.type === 'file') return;
    if (el.type === 'checkbox') dati[el.name] = el.checked;
    else if (el.name === 'generi') {
      dati.generi = el.value.split(',').map((g) => g.trim().toLowerCase()).filter(Boolean);
    } else if (el.name === 'colore') {
      dati.colore = el.value.trim() === '' ? null : el.value.trim().toLowerCase();
    } else if (el.type === 'number') dati[el.name] = el.value === '' ? null : Number(el.value);
    else dati[el.name] = el.value.trim() === '' ? null : el.value.trim();
  });
  return dati;
}

/* Il codice si genera dal titolo finché l'elemento è nuovo e nessuno l'ha
   scritto a mano; dopo il primo salvataggio resta bloccato */
function preparaCodice(modulo, nuovo) {
  const titolo = modulo.titolo;
  const codice = modulo.codice;
  codice.readOnly = !nuovo;
  codice.dataset.manuale = '';
  titolo.oninput = () => {
    if (nuovo && !codice.dataset.manuale) codice.value = codiceDaTitolo(titolo.value);
  };
  codice.oninput = () => { codice.dataset.manuale = '1'; };
}

/* --------------------------------------------------------------------------
   Immagini: anteprima, ridimensionamento, caricamento
   -------------------------------------------------------------------------- */

/* `iniziali` sono immagini già pronte da caricare al salvataggio: serve alla
   revisione, dove il fotogramma arriva dallo spazio privato delle proposte */
function preparaImmagini(modulo, iniziali = {}) {
  stato.immagini = iniziali;
  modulo.querySelectorAll('.g-immagine').forEach((box) => {
    const campo = box.dataset.campo;
    const nascosto = box.querySelector(`input[name="${campo}"]`);
    const anteprima = box.querySelector('.g-anteprima');
    const file = box.querySelector('input[type=file]');
    const togli = box.querySelector('.g-togli');

    const aggiorna = () => {
      const scelto = stato.immagini[campo];
      if (scelto) {
        anteprima.src = URL.createObjectURL(scelto);
      } else if (nascosto.value) {
        const locale = urlImmagineLocale(nascosto.value);
        anteprima.onerror = () => {
          anteprima.onerror = null;
          if (locale) anteprima.src = locale;
        };
        anteprima.src = urlImmagine(nascosto.value);
      }
      const presente = Boolean(scelto || nascosto.value);
      anteprima.hidden = !presente;
      togli.hidden = !presente;
    };

    file.value = '';
    file.onchange = async () => {
      let scelto = file.files[0];
      if (!scelto) return;
      // un campo con data-pdf (la locandina di un evento) accetta anche un
      // PDF: se ne prende la prima pagina come immagine
      if (box.hasAttribute('data-pdf') && (scelto.type === 'application/pdf' || /\.pdf$/i.test(scelto.name))) {
        try {
          avviso('Leggo il PDF…');
          scelto = await pdfInImmagine(scelto);
          nascondiAvviso();
        } catch (errore) {
          console.error(errore);
          avviso('Non riesco a leggere questo PDF: prova a esportare la locandina in PNG o JPG.', true);
          file.value = '';
          return;
        }
      }
      try {
        controllaFoto(scelto);
      } catch (errore) {
        avviso(errore.message, true);
        file.value = '';
        return;
      }
      stato.immagini[campo] = scelto;
      stato.modificato = true;
      aggiorna();
    };
    togli.onclick = () => {
      delete stato.immagini[campo];
      nascosto.value = '';
      stato.modificato = true;
      aggiorna();
    };
    aggiorna();
  });
}

/* La prima pagina di un PDF come immagine JPEG (al massimo 2000 px), con
   pdf.js (assets/js/vendor/pdfjs-<versione>/, la versione "legacy", che
   funziona anche in Safari), caricato solo qui, quando serve. I caratteri
   del PDF si disegnano come tracciati (disableFontFace) e senza eval: la
   CSP della gestione non lascia caricare caratteri da altrove né eseguire
   codice generato. */
const PDFJS = 'assets/js/vendor/pdfjs-6.5.438/';

async function pdfInImmagine(file) {
  const pdfjs = await import(new URL(PDFJS + 'pdf.min.mjs', document.baseURI).href);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(PDFJS + 'pdf.worker.min.mjs', document.baseURI).href;
  const caricamento = pdfjs.getDocument({ data: await file.arrayBuffer(), disableFontFace: true, isEvalSupported: false });
  try {
    const documento = await caricamento.promise;
    const pagina = await documento.getPage(1);
    const base = pagina.getViewport({ scale: 1 });
    const vista = pagina.getViewport({ scale: Math.min(4, LATO_MASSIMO_IMMAGINE / Math.max(base.width, base.height)) });
    const tela = document.createElement('canvas');
    tela.width = Math.round(vista.width);
    tela.height = Math.round(vista.height);
    const ctx = tela.getContext('2d');
    ctx.fillStyle = '#fff'; // le parti trasparenti del PDF restano bianche, come sulla carta
    ctx.fillRect(0, 0, tela.width, tela.height);
    await pagina.render({ canvasContext: ctx, viewport: vista }).promise;
    const blob = await new Promise((ok, ko) => tela.toBlob((b) => (b ? ok(b) : ko(new Error('Conversione del PDF non riuscita'))), 'image/jpeg', QUALITA_JPEG));
    return new File([blob], file.name.replace(/\.pdf$/i, '') + '.jpg', { type: 'image/jpeg' });
  } finally {
    caricamento.destroy();
  }
}

/* Le versioni leggere (LEGGERE in dati.js): copie ridotte, in WebP, che il
   sito mostra al posto degli originali dove l'immagine è piccola. Dove il
   browser non sa scrivere il WebP (Safari) restano JPEG o PNG, più pesanti.
   Se la copia non viene più leggera dell'originale si salva l'originale. */
async function versioneLeggera(file, lato) {
  const bitmap = await createImageBitmap(file);
  const scala = Math.min(1, lato / Math.max(bitmap.width, bitmap.height));
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.round(bitmap.width * scala));
  tela.height = Math.max(1, Math.round(bitmap.height * scala));
  const ctx = tela.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, tela.width, tela.height);
  bitmap.close();
  const scrivi = (tipo) => new Promise((ok) => { tela.toBlob(ok, tipo, 0.8); });
  let blob = await scrivi('image/webp');
  if (blob?.type !== 'image/webp') blob = await scrivi(file.type === 'image/png' ? 'image/png' : 'image/jpeg');
  return blob && blob.size < file.size ? blob : file;
}

async function salvaLeggere(percorso, file) {
  for (const misura of misureLeggere(percorso)) {
    const { cartella, lato } = LEGGERE[misura];
    const blob = await versioneLeggera(file, lato);
    const { error } = await client.storage.from(BUCKET_IMMAGINI).upload(cartella + percorso, blob, {
      contentType: blob.type,
      cacheControl: '31536000',
      upsert: true
    });
    if (error) throw error;
  }
}

/* Dopo un caricamento: se le copie leggere non riescono il salvataggio va
   avanti (il sito usa l'originale) e la mancanza compare in Da sistemare */
async function provaLeggere(percorso, file) {
  try {
    await salvaLeggere(percorso, file);
  } catch (errore) {
    console.error('Versioni leggere non create:', percorso, errore);
  }
}

/* Le immagini in uso (fotogrammi e titoli dei corti, foto del rullino) a cui
   manca una versione leggera */
async function leggereMancanti() {
  const [opere, foto] = await Promise.all([
    client.from('opere').select('fotogramma, titolo_png'),
    client.from('rullino').select('immagine')
  ]);
  if (opere.error || foto.error) throw opere.error || foto.error;
  const percorsi = [...new Set([
    ...opere.data.flatMap((o) => [o.fotogramma, o.titolo_png]),
    ...foto.data.map((f) => f.immagine)
  ])];
  const servono = percorsi.flatMap((p) => misureLeggere(p).map((m) => ({ percorso: p, file: LEGGERE[m].cartella + p })));
  const cartelle = [...new Set(servono.map((s) => s.file.replace(/\/[^/]+$/, '')))];
  const presenti = new Set();
  await Promise.all(cartelle.map(async (cartella) => {
    const { data, error } = await client.storage.from(BUCKET_IMMAGINI).list(cartella, { limit: 1000 });
    if (error) throw error;
    data.forEach((f) => presenti.add(`${cartella}/${f.name}`));
  }));
  return [...new Set(servono.filter((s) => !presenti.has(s.file)).map((s) => s.percorso))];
}

async function creaLeggereMancanti() {
  const percorsi = await leggereMancanti();
  const falliti = [];
  for (const [i, percorso] of percorsi.entries()) {
    avviso(`Creo le versioni leggere: ${i + 1} di ${percorsi.length}. Non chiudere la pagina.`);
    try {
      const { data, error } = await client.storage.from(BUCKET_IMMAGINI).download(percorso);
      if (error) throw error;
      await salvaLeggere(percorso, data);
    } catch (errore) {
      console.error(percorso, errore);
      falliti.push(percorso);
    }
  }
  if (falliti.length) avviso(`Non riuscite: ${falliti.join(', ')}. Il sito continua a usare gli originali: riprova.`, true);
  else avviso('Versioni leggere create.');
}

/* Carica le immagini scelte e scrive il loro percorso nei dati. Il nome
   contiene un orario, così un'immagine sostituita non viene servita dalla
   cache del browser con il contenuto vecchio. */
async function caricaImmagini(modulo, dati) {
  for (const box of modulo.querySelectorAll('.g-immagine')) {
    const campo = box.dataset.campo;
    const file = stato.immagini[campo];
    if (!file) continue;
    const blob = await ridimensiona(file);
    const percorso = `${box.dataset.cartella}/${dati.codice}-${campo}-${Date.now()}.jpg`;
    const { error } = await client.storage.from(BUCKET_IMMAGINI).upload(percorso, blob, {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
      upsert: false
    });
    if (error) throw error;
    await provaLeggere(percorso, blob);
    dati[campo] = percorso;
    box.querySelector(`input[name="${campo}"]`).value = percorso;
    delete stato.immagini[campo];
  }
}

/* Titolo grafico dell'opera: un PNG o un carattere tipografico, nei campi
   nascosti titolo_png e titolo_font. Si carica com'è, senza conversioni.
   `iniziale` è il file della proposta in revisione, da copiare al
   salvataggio. */
function preparaTitolo(modulo, iniziale = null) {
  stato.titolo = iniziale;
  const png = modulo.titolo_png;
  const font = modulo.titolo_font;
  const anteprima = $('titolo-anteprima');
  const nome = $('titolo-font-nome');

  const aggiorna = () => {
    const scelto = stato.titolo;
    anteprima.hidden = true;
    nome.hidden = true;
    if (scelto?.tipo === 'png') {
      anteprima.src = URL.createObjectURL(scelto.file);
      anteprima.hidden = false;
    } else if (scelto?.tipo === 'font') {
      nome.textContent = 'Carattere: ' + (scelto.nome || 'file del font') + ' (da caricare al salvataggio)';
      nome.hidden = false;
    } else if (png.value) {
      anteprima.src = urlImmagine(png.value);
      anteprima.hidden = false;
    } else if (font.value) {
      nome.textContent = 'Carattere: ' + font.value.split('/').pop();
      nome.hidden = false;
    } else if (titoloLocale(modulo.codice.value)) {
      // il titolo che il sito ha già (TITOLI_GRAFICI): si vede, e ne vengono i colori
      anteprima.src = titoloLocale(modulo.codice.value);
      anteprima.hidden = false;
      nome.textContent = 'Il titolo che il sito ha già: caricando un PNG lo sostituisci.';
      nome.hidden = false;
    }
    $('titolo-togli').hidden = !(scelto || png.value || font.value);
    coloreOpera.chiudi();
    aggiornaColoriTitolo();
  };

  $('titolo-file').value = '';
  $('titolo-file').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const tipo = riconosciFileTitolo(file);
      stato.titolo = { file, tipo: tipo.tipo, estensione: tipo.estensione, mime: tipo.mime, nome: file.name };
      stato.modificato = true;
      aggiorna();
    } catch (errore) {
      avviso(errore.message, true);
    }
  };
  $('titolo-togli').onclick = () => {
    stato.titolo = null;
    png.value = '';
    font.value = '';
    stato.modificato = true;
    aggiorna();
  };
  aggiorna();
}

async function caricaTitolo(modulo, dati) {
  const scelto = stato.titolo;
  if (!scelto) return;
  const percorso = `titoli/${dati.codice}-${scelto.tipo}-${Date.now()}.${scelto.estensione}`;
  const { error } = await client.storage.from(BUCKET_IMMAGINI).upload(percorso, scelto.file, {
    contentType: scelto.mime,
    cacheControl: '31536000',
    upsert: false
  });
  if (error) throw error;
  await provaLeggere(percorso, scelto.file);
  dati.titolo_png = scelto.tipo === 'png' ? percorso : null;
  dati.titolo_font = scelto.tipo === 'font' ? percorso : null;
  modulo.titolo_png.value = dati.titolo_png || '';
  modulo.titolo_font.value = dati.titolo_font || '';
  stato.titolo = null;
}

/* --------------------------------------------------------------------------
   Opera
   -------------------------------------------------------------------------- */
$('aggiungi-interprete').addEventListener('click', () => {
  aggiungiInterprete({}, segnaModificato).querySelector('[data-nome]').focus();
  stato.modificato = true;
});

$('aggiungi-ruolo').addEventListener('click', () => {
  aggiungiRuolo({}, segnaModificato).querySelector('[data-ruolo]').focus();
  stato.modificato = true;
});

/* Colore della pagina del corto: si salva il campo di testo (vuoto vuol
   dire automatico); il selettore lo compila e lo segue */
function allineaColore() {
  const testo = $('modulo-opera').colore.value.trim();
  $('colore-scelta').value = /^#[0-9a-f]{6}$/i.test(testo) ? testo.toLowerCase() : '#b9bbf8';
}
$('colore-scelta').addEventListener('input', (e) => { $('modulo-opera').colore.value = e.target.value; });
$('modulo-opera').colore.addEventListener('input', allineaColore);
$('colore-togli').addEventListener('click', () => {
  $('modulo-opera').colore.value = '';
  allineaColore();
  segnaModificato();
});

const esadecimale = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/* I colori che coprono più superficie in un'immagine (pixel quasi
   trasparenti esclusi), al massimo `quanti`, dal più esteso, con la loro
   superficie. Colori vicini (le sfumature dei bordi) contano come uno; sotto
   l'1% della superficie non si propongono (le scritte di una locandina ci
   stanno sopra). */
function coloriPrincipali(img, quanti = 5) {
  const scala = Math.min(1, 200 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scala));
  const h = Math.max(1, Math.round(img.naturalHeight * scala));
  const tela = document.createElement('canvas');
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const gruppi = new Map();
  let pieni = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    pieni++;
    const chiave = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const g = gruppi.get(chiave) || { n: 0, rgb: [0, 0, 0] };
    g.n++;
    for (let k = 0; k < 3; k++) g.rgb[k] += data[i + k];
    gruppi.set(chiave, g);
  }
  const scelti = [];
  for (const g of [...gruppi.values()].sort((a, b) => b.n - a.n)) {
    const rgb = g.rgb.map((v) => v / g.n);
    const vicino = scelti.find((c) => Math.hypot(...c.rgb.map((v, k) => v - rgb[k])) < 48);
    if (vicino) { vicino.n += g.n; continue; }
    if (scelti.length < quanti) scelti.push({ n: g.n, rgb });
  }
  return scelti.filter((c) => c.n >= pieni * 0.01).sort((a, b) => b.n - a.n).map((c) => esadecimale(c.rgb));
}

// Il colore del punto toccato in un'immagine mostrata con object-fit
function coloreNelPunto(img, evento) {
  const r = img.getBoundingClientRect();
  const st = getComputedStyle(img);
  const bordo = (lato) => parseFloat(st[`padding${lato}`]) + parseFloat(st[`border${lato}Width`]);
  const cw = r.width - bordo('Left') - bordo('Right');
  const ch = r.height - bordo('Top') - bordo('Bottom');
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  let sx = cw / nw;
  let sy = ch / nh;
  if (st.objectFit === 'cover') sx = sy = Math.max(sx, sy);
  else if (st.objectFit === 'contain') sx = sy = Math.min(sx, sy);
  const x = Math.floor((evento.clientX - r.left - bordo('Left') - (cw - nw * sx) / 2) / sx);
  const y = Math.floor((evento.clientY - r.top - bordo('Top') - (ch - nh * sy) / 2) / sy);
  if (x < 0 || y < 0 || x >= nw || y >= nh) return null;
  const tela = document.createElement('canvas');
  tela.width = tela.height = 1;
  const ctx = tela.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, x, y, 1, 1, 0, 0, 1, 1);
  const [cr, cg, cb, ca] = ctx.getImageData(0, 0, 1, 1).data;
  return ca < 128 ? null : esadecimale([cr, cg, cb]);
}

/* La scelta del colore in un modulo (opera ed evento): sotto il campo, un
   tasto per ognuno dei colori principali delle immagini (il titolo grafico
   dell'opera; il logo e la copertina dell'evento), e il contagocce. Dove
   c'è EyeDropper (Chrome, Edge) il contagocce prende un punto qualsiasi
   dello schermo; altrove (Safari, Firefox) un punto di un'immagine del
   modulo (`cliccabili`). Le immagini dallo spazio immagini si leggono su
   una tela perché hanno crossorigin e Supabase manda
   Access-Control-Allow-Origin: *.
   `scegli(hex)` scrive il colore nel modulo. */
function sceltaColore({ modulo, riga, tasto, aiuto, cliccabili, scegli }) {
  let giro = 0;
  const chiudi = () => {
    modulo.classList.remove('is-contagocce');
    tasto.setAttribute('aria-pressed', 'false');
    aiuto.hidden = true;
  };

  // immagini: promesse di <img> (o null), nell'ordine in cui contano
  const proponi = async (immagini) => {
    const questo = ++giro;
    riga.querySelectorAll('.g-colore-proposto').forEach((t) => t.remove());
    riga.hidden = true;
    const colori = [];
    for (const promessa of immagini) {
      try {
        const img = await promessa;
        if (!img) continue;
        await img.decode();
        if (!img.naturalWidth) continue;
        coloriPrincipali(img).forEach((hex) => {
          const rgb = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
          const gia = colori.some((c) => Math.hypot(...[1, 3, 5].map((k, n) => parseInt(c.slice(k, k + 2), 16) - rgb[n])) < 48);
          if (!gia) colori.push(hex);
        });
      } catch (errore) {
        console.error(errore);
      }
    }
    if (questo !== giro || !colori.length) return;
    colori.slice(0, 6).forEach((hex) => {
      const t = document.createElement('button');
      t.type = 'button';
      t.className = 'g-colore-proposto';
      t.style.setProperty('--c', hex);
      t.textContent = hex;
      t.setAttribute('aria-label', 'Usa il colore ' + hex);
      t.addEventListener('click', () => scegli(hex));
      riga.append(t);
    });
    riga.hidden = false;
  };

  tasto.addEventListener('click', async () => {
    if ('EyeDropper' in window) {
      try {
        const { sRGBHex } = await new EyeDropper().open();
        if (/^#[0-9a-f]{6}$/i.test(sRGBHex)) scegli(sRGBHex.toLowerCase());
      } catch {
        // annullato con Esc
      }
      return;
    }
    const attivo = modulo.classList.toggle('is-contagocce');
    tasto.setAttribute('aria-pressed', String(attivo));
    aiuto.hidden = !attivo;
  });

  modulo.addEventListener('click', (e) => {
    if (!modulo.classList.contains('is-contagocce')) return;
    const img = e.target.closest(cliccabili);
    if (!img || img.tagName !== 'IMG') return;
    e.preventDefault();
    try {
      const hex = coloreNelPunto(img, e);
      if (!hex) { avviso('Lì l\'immagine è trasparente: tocca un punto colorato.', true); return; }
      scegli(hex);
      chiudi();
    } catch (errore) {
      console.error(errore);
      avviso('Non riesco a leggere il colore di questa immagine.', true);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modulo.classList.contains('is-contagocce')) chiudi();
  });

  return { chiudi, proponi };
}

// Il colore dell'opera: dal titolo grafico mostrato nel modulo (il PNG
// scelto o caricato, o il file del sito per i corti di TITOLI_GRAFICI)
const coloreOpera = sceltaColore({
  modulo: $('modulo-opera'),
  riga: $('colori-titolo'),
  tasto: $('colore-contagocce'),
  aiuto: $('contagocce-aiuto'),
  cliccabili: '#titolo-anteprima, .g-anteprima',
  scegli: (hex) => {
    $('modulo-opera').colore.value = hex;
    allineaColore();
    segnaModificato();
  },
});

function aggiornaColoriTitolo() {
  const img = $('titolo-anteprima');
  coloreOpera.proponi([img.hidden || !img.getAttribute('src') ? null : img]);
}

/* O il corto o il trailer: quando c'è il video, il campo del trailer sparisce
   e il trailer non si salva (vincolo opere_video_o_trailer) */
function aggiornaTrailer() {
  const modulo = $('modulo-opera');
  const conVideo = modulo.video_url.value.trim() !== '';
  $('campo-trailer').hidden = conVideo;
  modulo.trailer_url.disabled = conVideo;
}
$('modulo-opera').video_url.addEventListener('input', aggiornaTrailer);

/* Riporta il modulo dell'opera al suo aspetto normale (fuori revisione) */
function moduloOperaNormale(modulo) {
  stato.proposta = null;
  modulo.dataset.proposta = '';
  stato.operaAperta = null;
  stato.partenza = null;
  stato.storia = [];
  ['in-attesa', 'da-proporre', 'storia-corto', 'applica-diretto'].forEach((x) => { $(x).hidden = true; });
  modulo.video_url.disabled = false;
  modulo.solo_scheda.disabled = false;
  $('revisione').hidden = true;
  $('revisione-modifiche').hidden = true;
  tuttoIlModulo(modulo);
  $('gruppo-socio').hidden = !CORTOTECA_ATTIVA;
  $('salva-opera').textContent = 'Salva';
  $('chiedi-modifiche').hidden = true;
  $('rifiuta-proposta').hidden = true;
}

/* Menu dei soci a cui attribuire un'opera, con la nota sulla licenza */
async function preparaTitolare(operaId) {
  const menu = $('socio-titolare');
  const nota = $('socio-titolare-nota');
  const notaBase = 'Per le opere dei soci: serve a chiedere la licenza e a controllare la quota. Lascia vuoto per le produzioni CDL.';
  stato.titolare = '';
  menu.innerHTML = '<option value="">Nessuno</option>';
  nota.textContent = notaBase;
  // Con la Cortoteca in pausa il gruppo è nascosto e il titolare non si
  // tocca: menu vuoto e stato vuoto, quindi il salvataggio non chiama
  // assegna_socio e il titolare già nel database resta com'è
  if (!CORTOTECA_ATTIVA) return;

  let soci = [];
  let titolari = [];
  try {
    soci = await caricaSoci();
    const risposta = await client.rpc('opere_titolari');
    if (risposta.error) throw risposta.error;
    titolari = risposta.data;
  } catch (errore) {
    nota.textContent = messaggioErrore(errore);
    return;
  }

  const titolare = operaId ? titolari.find((t) => t.opera_id === operaId) : null;
  const voci = soci.filter((s) => s.email).map((s) => [s.email, `${s.nome} — n. ${s.numero} del ${s.anno}`]);
  if (titolare && !voci.some(([email]) => email === titolare.email)) {
    voci.push([titolare.email, `${titolare.nome || titolare.email} — non più nel foglio`]);
  }
  menu.innerHTML = '<option value="">Nessuno</option>' +
    voci.map(([email, testo]) => `<option value="${esc(email)}">${esc(testo)}</option>`).join('');

  if (titolare) {
    stato.titolare = titolare.email;
    menu.value = titolare.email;
    nota.textContent = titolare.licenza_attiva
      ? 'Licenza registrata.'
      : 'Manca la licenza: manda al socio il suo collegamento (scheda Soci). La confermerà dalla sua pagina, senza rifare la scheda.';
  }
}

async function apriOpera(id) {
  nascondiAvviso();
  apriModulo();
  const modulo = $('modulo-opera');
  let opera = { anno: new Date().getFullYear(), pubblicata: false, colora_titolo: true, generi: [] };
  let interpreti = [];

  if (id) {
    mostraVista('caricamento');
    const { data, error } = await client
      .from('opere')
      .select('*, interpreti(posizione, nome, ruolo)')
      .eq('id', id)
      .single();
    if (error) {
      avviso(messaggioErrore(error), true);
      mostraElenco();
      return;
    }
    opera = data;
    interpreti = [...data.interpreti].sort((a, b) => a.posizione - b.posizione);
  }

  modulo.reset();
  modulo.classList.remove('is-verificato');
  modulo.dataset.id = id || '';
  moduloOperaNormale(modulo);
  compilaModulo(modulo, opera);
  aggiornaTrailer();
  allineaColore();
  preparaCodice(modulo, !id);
  preparaImmagini(modulo);
  preparaTitolo(modulo);

  $('interpreti').innerHTML = '';
  interpreti.forEach((i) => aggiungiInterprete(i, segnaModificato));
  $('altri-ruoli').innerHTML = '';
  (opera.altri_ruoli || []).forEach((r) => aggiungiRuolo(r, segnaModificato));

  $('titolo-modulo-opera').textContent = id ? opera.titolo : 'Nuova opera';
  modulo.querySelector('[data-elimina]').hidden = !id;
  const vedi = $('vedi-opera');
  vedi.hidden = !(id && opera.pubblicata);
  vedi.href = indirizzoOpera({ codice: opera.codice || '' });

  await preparaTitolare(id);
  stato.operaAperta = id ? opera : null;
  await preparaColSocio(id);
  fotografaModulo();
  stato.modificato = false;
  mostraVista('opera');
}

/* Un'opera è o una produzione CDL o una collaborazione, non entrambe (lo
   impone anche il database): spuntarne una toglie l'altra */
['produzione_cdl', 'collaborazione_cdl'].forEach((nome, i, coppia) => {
  const casella = $('modulo-opera')[nome];
  const altra = $('modulo-opera')[coppia[1 - i]];
  casella.addEventListener('change', () => {
    if (casella.checked) altra.checked = false;
  });
});

/* --------------------------------------------------------------------------
   Revisione di una proposta: lo stesso modulo dell'opera, già compilato con
   ciò che ha scritto il socio, più il riquadro con socio, quota e licenza.
   Per la modifica di un corto già in Cortoteca il modulo parte dalla scheda
   com'è adesso, con sopra le voci cambiate dal socio, e mostra solo quelle.
   -------------------------------------------------------------------------- */
async function leggiOperaModificata(proposta, cambi) {
  const { data: opera, error } = await client
    .from('opere')
    .select('*, interpreti(posizione, nome, ruolo)')
    .eq('id', proposta.opera_id)
    .single();
  if (error) throw error;
  opera.interpreti.sort((a, b) => a.posizione - b.posizione);

  // La scheda di adesso nella forma di quella del socio, dove il trucco è
  // uno degli altri ruoli: serve a vedere se qui è cambiata nel frattempo
  const adesso = { ...opera, altri_ruoli: [...(opera.altri_ruoli || [])] };
  if (opera.trucco && !adesso.altri_ruoli.some((r) => /trucco/i.test(r.ruolo))) {
    adesso.altri_ruoli.unshift({ ruolo: 'Trucco', nome: opera.trucco });
  }
  const scontri = cambi.filter((v) => !['modalita', 'file_url'].includes(v.campo)
    && valoreScheda(v.campo, adesso) !== valoreScheda(v.campo, proposta.base)
    && valoreScheda(v.campo, adesso) !== valoreScheda(v.campo, proposta.dati));

  const riga = { ...opera };
  cambi.forEach(({ campo }) => {
    if (campo === 'titolo_grafico') { riga.titolo_png = ''; riga.titolo_font = ''; }
    else if (campo === 'fotogramma') riga.fotogramma = '';
    else if (campo === 'modalita') riga.solo_scheda = proposta.dati.modalita === 'scheda';
    else if (campo !== 'file_url') riga[campo] = proposta.dati[campo];
    if (campo === 'altri_ruoli') riga.trucco = '';
  });
  return { riga, scontri };
}

/* Nella modifica di un corto già in Cortoteca il modulo mostra solo le voci
   cambiate, ognuna con com'era prima. Le altre restano nel modulo, nascoste,
   coi valori di adesso: all'approvazione la scheda si salva intera. */
function campoDellaVoce(modulo, campo) {
  if (campo === 'interpreti') return $('interpreti').closest('.g-gruppo');
  if (campo === 'altri_ruoli') return $('altri-ruoli').closest('.g-gruppo');
  if (campo === 'titolo_grafico') return modulo.querySelector('.g-titolo-grafico');
  // il passaggio allo streaming e un video mandato come file si completano lì
  if (campo === 'modalita' || campo === 'file_url') return modulo.video_url.closest('.g-campo');
  return modulo.elements[campo]?.closest('.g-campo') || null;
}

function tuttoIlModulo(modulo) {
  modulo.querySelectorAll('.is-fuori').forEach((el) => el.classList.remove('is-fuori'));
  modulo.querySelectorAll('.g-prima').forEach((el) => el.remove());
}

function soloVociCambiate(modulo, proposta, cambi) {
  const visibili = new Set(cambi.map((v) => campoDellaVoce(modulo, v.campo)).filter(Boolean));
  modulo.querySelectorAll('.g-gruppo').forEach((gruppo) => {
    const campi = [...gruppo.querySelectorAll('.g-griglia > *')];
    campi.forEach((el) => el.classList.toggle('is-fuori', !visibili.has(el)));
    gruppo.classList.toggle('is-fuori', !visibili.has(gruppo) && !campi.some((el) => visibili.has(el)));
  });
  modulo.pubblicata.closest('.g-spunta').classList.add('is-fuori');

  cambi.forEach((v) => {
    if (['modalita', 'file_url'].includes(v.campo)) return; // stanno nell'elenco in cima
    const nota = document.createElement('div');
    nota.className = 'g-prima';
    nota.innerHTML = `<span class="r-prima"><b>Prima</b> ${esc(v.prima || 'vuoto')}</span>`;
    const file = v.campo === 'fotogramma' ? proposta.base.fotogramma
      : v.campo === 'titolo_grafico' ? proposta.base.titolo_png : null;
    if (file) {
      const img = document.createElement('img');
      img.className = v.campo === 'fotogramma' ? 'g-anteprima' : 'g-anteprima-titolo';
      img.alt = `${v.nome} di prima`;
      const locale = urlImmagineLocale(file);
      img.onerror = () => { img.onerror = null; if (locale) img.src = locale; };
      img.src = urlImmagine(file);
      nota.querySelector('.r-prima').lastChild.remove();
      nota.append(img);
    }
    const posto = campoDellaVoce(modulo, v.campo);
    const elenco = posto?.querySelector(':scope > ol');
    if (elenco) elenco.before(nota);
    else posto?.append(nota);
  });
}

/* Che cosa cambia, in cima alla revisione. Di una modifica solo ciò che non
   ha un campo nel modulo; di una proposta rinviata, che va riletta intera,
   ogni voce col prima e dopo */
function scriviModifiche(proposta, cambi) {
  const modifica = proposta.tipo === 'modifica';
  const quante = cambi.length === 1 ? 'una voce' : `${cambi.length} voci`;
  // rinviata com'era: resta la nota di chi aveva chiesto la modifica
  const comEra = proposta.nota_revisione ? `Il socio l'ha rinviata senza modifiche. Era stato chiesto: «${proposta.nota_revisione}»` : '';
  $('revisione-modifiche').hidden = !proposta.base || !(cambi.length || comEra);
  if (!proposta.base) return;
  $('revisione-modifiche-titolo').textContent = modifica
    ? `Modifica a un corto già in Cortoteca: cambia ${quante}`
    : comEra ? 'Proposta rinviata senza modifiche' : `Proposta rinviata con correzioni: cambia ${quante}`;
  $('revisione-modifiche-nota').textContent = modifica
    ? (comEra ? comEra + ' ' : '') + 'Sotto ci sono solo le voci cambiate, già corrette: puoi ancora ritoccarle. Il resto della scheda resta com\'è, e online non cambia nulla finché non approvi.'
    : comEra ? `Era stato chiesto: «${proposta.nota_revisione}»` : 'Il confronto è con la versione che il socio aveva inviato prima.';
  $('revisione-modifiche-elenco').innerHTML = cambi
    .filter((v) => !modifica || ['modalita', 'file_url'].includes(v.campo))
    .map((v) => `<li><b>${esc(v.nome)}</b>${primaEDopo(v)}</li>`)
    .join('');
}

function indirizzoPosta(email, oggetto, testo) {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(oggetto)}&body=${encodeURIComponent(testo)}`;
}

/* L'esito di una decisione. Il sito non manda mail ai soci: accanto c'è il
   tasto che ne apre una già scritta nel programma di posta. */
function avvisoConPosta(esito, proposta, oggetto, testo) {
  const nome = (proposta.socio_nome || '').split(' ')[0];
  avviso(`${esito} Il socio non riceve mail dal sito: avvisalo tu.`, false, {
    testo: 'Scrivi al socio',
    indirizzo: indirizzoPosta(proposta.socio_email, oggetto, `Ciao ${nome},\n\n${testo}\n`)
  });
}

async function apriRevisione(proposta) {
  nascondiAvviso();
  apriModulo();
  mostraVista('caricamento');
  const modulo = $('modulo-opera');
  const dati = proposta.dati || {};
  const modifica = proposta.tipo === 'modifica';
  const cambi = differenze(proposta.base, dati);
  const cambia = (campo) => !modifica || cambi.some((v) => v.campo === campo);
  // Una modifica può essere stata inviata prima con la firma e poi senza
  const licenza = modifica && proposta.licenza?.revocata_il ? null : proposta.licenza;

  let attuale = null;
  if (modifica) {
    try {
      attuale = await leggiOperaModificata(proposta, cambi);
    } catch (errore) {
      avviso(messaggioErrore(errore), true);
      mostraElenco();
      return;
    }
  }

  // Fotogramma: dallo spazio privato delle proposte. Al salvataggio viene
  // caricato in quello pubblico come qualsiasi immagine scelta a mano.
  const iniziali = {};
  if (dati.fotogramma && cambia('fotogramma')) {
    const { data: blob } = await client.storage.from(SPAZIO_PROPOSTE).download(dati.fotogramma);
    if (blob) iniziali.fotogramma = blob;
  }
  // Titolo grafico: anche lui dallo spazio privato, copiato così com'è
  let titolo = null;
  const percorsoTitolo = cambia('titolo_grafico') ? dati.titolo_png || dati.titolo_font : null;
  if (percorsoTitolo) {
    const { data: blob } = await client.storage.from(SPAZIO_PROPOSTE).download(percorsoTitolo);
    if (blob) {
      const estensione = percorsoTitolo.split('.').pop().toLowerCase();
      titolo = {
        file: blob,
        tipo: dati.titolo_png ? 'png' : 'font',
        estensione,
        mime: mimeDaPercorso(percorsoTitolo),
        nome: dati.titolo_font_nome || percorsoTitolo.split('/').pop()
      };
    }
  }
  const soloScheda = (licenza?.tipo || dati.modalita) === 'scheda';

  modulo.reset();
  modulo.classList.remove('is-verificato');
  modulo.dataset.id = '';
  moduloOperaNormale(modulo);
  stato.proposta = proposta;
  modulo.dataset.proposta = proposta.id;

  compilaModulo(modulo, modifica ? {
    ...attuale.riga,
    video_url: soloScheda ? '' : attuale.riga.video_url
  } : {
    ...dati,
    codice: codiceDaTitolo(dati.titolo || ''),
    fotogramma: '',
    titolo_png: '',
    titolo_font: '',
    video_url: soloScheda ? '' : dati.video_url,
    produzione_cdl: false,
    collaborazione_cdl: false,
    colora_titolo: true,
    solo_scheda: soloScheda,
    pubblicata: true
  });
  aggiornaTrailer();
  allineaColore();
  preparaCodice(modulo, !modifica);
  preparaImmagini(modulo, iniziali);
  preparaTitolo(modulo, titolo);
  // Con la sola scheda autorizzata il video non si può aggiungere; la
  // casella la decide la licenza (approva_proposta), qui si vede soltanto
  modulo.video_url.disabled = soloScheda;
  modulo.solo_scheda.disabled = true;

  $('interpreti').innerHTML = '';
  ((attuale?.riga || dati).interpreti || []).forEach((i) => aggiungiInterprete(i, segnaModificato));
  $('altri-ruoli').innerHTML = '';
  ((attuale?.riga || dati).altri_ruoli || []).forEach((r) => aggiungiRuolo(r, segnaModificato));

  // Riquadro di revisione
  scriviModifiche(proposta, cambi);
  if (modifica) soloVociCambiate(modulo, proposta, cambi);
  const senzaFirma = modifica && !licenza;
  const righe = [
    ['Socio', `${proposta.socio_nome || 'non trovato nel foglio'}${proposta.socio_numero ? `, tessera n. ${proposta.socio_numero} del ${proposta.socio_anno}` : ''} — ${proposta.socio_email}`],
    ['Quota', proposta.socio_in_regola
      ? 'in regola' + (proposta.socio_pagato_il ? `, pagata il ${formattaData(proposta.socio_pagato_il)}` : '')
      : 'NON in regola'],
    ...(modifica ? [] : [['Pubblicazione', soloScheda ? (dati.trailer_url ? 'la scheda e il trailer' : 'solo la scheda, senza video') : 'scheda e streaming']]),
    ...(senzaFirma ? [['Licenza', `vale quella già accettata: il video non cambia. Diritti su ciò che aggiunge confermati il ${formattaDataOra(proposta.conferma_diritti_il)}`]] : [
    [licenza?.tipo === 'scheda' ? 'Autorizzazione' : 'Licenza', licenza && !licenza.revocata_il
      ? `accettata il ${formattaDataOra(licenza.accettata_il)} da ${licenza.nome_dichiarato}, versione ${licenza.versione_testo}, registrazione n. ${licenza.id}`
      : 'mancante'],
    ['Uso promozionale', licenza?.uso_promozionale ? 'autorizzato' : 'non autorizzato']]),
    ...descriviRisposte(licenza?.risposte)
  ];
  $('revisione-dati').innerHTML = righe
    .map(([nome, valore]) => `<div><dt>${esc(nome)}</dt><dd>${esc(valore)}</dd></div>`)
    .join('');

  const attenzioni = senzaFirma ? [] : attenzioniRisposte(licenza?.risposte);
  if (attuale?.scontri.length) attenzioni.unshift(`Dopo che il socio ha aperto la modifica, in gestione è cambiato anche: ${attuale.scontri.map((v) => v.nome).join(', ')}. Qui sotto c'è la versione del socio: controlla prima di approvare.`);
  if (!proposta.socio_in_regola) attenzioni.unshift('Il socio non è in regola con la quota: finché il foglio non dice il contrario, la proposta non si può pubblicare.');
  if (dati.fotogramma && cambia('fotogramma') && !iniziali.fotogramma) attenzioni.push('Non sono riuscito a leggere il fotogramma: caricane uno a mano.');
  if (percorsoTitolo && !titolo) attenzioni.push('Non sono riuscito a leggere il titolo grafico: chiedilo al socio.');
  if (titolo && titolo.file.size > PESO_MASSIMO_TITOLO) attenzioni.push(`Il titolo grafico pesa ${pesoLeggibile(titolo.file.size)}, più del massimo di ${pesoLeggibile(PESO_MASSIMO_TITOLO)}: rallenterebbe la galleria. Chiedi al socio un file più leggero, con "Chiedi modifiche".`);
  if (dati.titolo_font && cambia('titolo_grafico')) attenzioni.push('Il titolo arriva come carattere tipografico: il socio dichiara che la sua licenza ne consente l\'uso sul web.');
  if (soloScheda && !modifica) attenzioni.push(`Il socio ha autorizzato solo la scheda${dati.trailer_url ? ' col trailer' : ''}: niente video del corto. Per lo streaming dovrà accettare la licenza completa.`);
  const elencoAttenzioni = $('revisione-attenzioni');
  elencoAttenzioni.innerHTML = attenzioni.map((a) => `<li>${esc(a)}</li>`).join('');
  const file = indirizzoSicuro(dati.file_url);
  if (!soloScheda && (!dati.video_url || modifica) && file) {
    const li = document.createElement('li');
    li.append((modifica ? 'Il socio manda un video nuovo come file. Scarica' : 'Il socio non ha il video online. Scarica') + ' il file, caricalo sul canale di CDL come non in elenco e incolla qui sotto il collegamento: ');
    const a = document.createElement('a');
    a.href = file;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = 'apri il file';
    li.append(a);
    elencoAttenzioni.append(li);
  }
  elencoAttenzioni.hidden = !elencoAttenzioni.children.length;

  $('revisione-scrivi').href = indirizzoPosta(
    proposta.socio_email,
    `Cortoteca: «${dati.titolo || 'la tua proposta'}»`,
    `Ciao ${(proposta.socio_nome || '').split(' ')[0]},\n\n`
  );
  $('revisione-ricevuta').hidden = !licenza;
  $('revisione').hidden = false;

  $('titolo-modulo-opera').textContent = (modifica ? 'Modifica: ' : 'Proposta: ') + (dati.titolo || 'senza titolo');
  $('vedi-opera').hidden = !attuale?.riga.pubblicata;
  if (attuale) $('vedi-opera').href = indirizzoOpera({ codice: attuale.riga.codice });
  $('gruppo-socio').hidden = true;
  modulo.querySelector('[data-elimina]').hidden = true;
  $('salva-opera').textContent = modifica ? 'Approva la modifica' : 'Approva e pubblica';
  $('chiedi-modifiche').hidden = false;
  $('rifiuta-proposta').hidden = false;
  fotografaModulo();

  stato.modificato = false;
  mostraVista('opera');
}

$('revisione-ricevuta').addEventListener('click', async () => {
  const licenza = stato.proposta?.licenza;
  if (!licenza) return;
  const { data } = await client.from('testi_licenza').select('testo').eq('versione', licenza.versione_testo).single();
  scaricaTesto(`ricevuta-cortoteca-${licenza.id}.txt`, testoRicevuta(licenza, data?.testo));
});

/* Chiede o rifiuta: il messaggio compare nella pagina del socio. Niente
   email automatiche: dopo, l'avviso ha il tasto per scrivergli. */
async function decidi(funzione, domanda, esito, coda = '') {
  const proposta = stato.proposta;
  if (!proposta) return;
  const nota = prompt(domanda);
  if (nota === null) return;
  if (!nota.trim()) {
    avviso('Scrivi un messaggio per il socio.', true);
    return;
  }
  const { error } = await client.rpc(funzione, { p_id: proposta.id, p_nota: nota.trim() });
  if (error) {
    avviso(messaggioErrore(error), true);
    window.scrollTo(0, 0);
    return;
  }
  stato.modificato = false;
  const titolo = proposta.dati.titolo || 'la tua proposta';
  avvisoConPosta(esito, proposta, `Cortoteca: «${titolo}»`,
    `abbiamo guardato «${titolo}».\n\n${nota.trim()}\n\nTrovi tutto nell'area socio: ${location.origin}/area-socio (entri con la tua email e la password).${coda}`);
  mostraElenco();
}

$('chiedi-modifiche').addEventListener('click', () => {
  decidi('chiedi_modifiche', 'Che cosa deve correggere il socio? Il messaggio compare nella sua pagina.', 'Richiesta registrata.',
    ' Se non hai quello che ti chiediamo, da lì puoi anche rinviarla senza modifiche.');
});

$('rifiuta-proposta').addEventListener('click', () => {
  if (stato.proposta?.tipo === 'modifica') {
    decidi('rifiuta_proposta', 'Perché la modifica non viene accolta? Il corto online resta com\'è; il messaggio compare nella pagina del socio.', 'Modifica rifiutata.');
    return;
  }
  decidi('rifiuta_proposta', 'Perché la proposta non viene accolta? Il messaggio compare nella pagina del socio.', 'Proposta rifiutata.');
});

/* --------------------------------------------------------------------------
   Il corto di un socio: i contenuti li approva lui
   (20261224234000_ok_del_socio.sql). Le voci cambiate nel modulo si propongono
   al socio, o si applicano senza chiedere sotto la propria responsabilità, mai
   il video e il trailer; colore, marchio CDL, spazi e "Pubblicata" si salvano
   subito, qualunque cosa risponda. Lo stesso per i ritocchi fatti approvando una
   proposta: va online la versione del socio. Ne sono fuori le produzioni CDL e i
   corti senza un socio.
   -------------------------------------------------------------------------- */
// come privato.campi_col_socio()
const CONTENUTI = [
  'titolo', 'anno', 'durata', 'regista', 'generi', 'produzione', 'tagline', 'sinossi', 'note_regia',
  'fotogramma', 'titolo_png', 'titolo_font', 'video_url', 'trailer_url', 'letterboxd_url', 'imdb_url',
  'sceneggiatura', 'produttore', 'fotografia', 'montaggio', 'colonna_sonora', 'scenografia', 'suono',
  'trucco', 'costumi', 'altri_ruoli', 'interpreti'
];

function leggiContenuti() {
  const modulo = $('modulo-opera');
  const tutti = { ...leggiModulo(modulo), altri_ruoli: leggiRuoli(), interpreti: leggiInterpreti() };
  if (modulo.video_url.disabled) tutti.video_url = null;
  if (tutti.video_url) tutti.trailer_url = null;
  return Object.fromEntries(CONTENUTI.map((c) => [c, tutti[c] ?? null]));
}

/* Spazi e a capo non contano: come privato.stessa_voce() */
function stessaVoce(a, b) {
  const piatta = (v) => (Array.isArray(v) ? (v.length ? JSON.stringify(v) : '') : String(v ?? '').replace(/\s+/g, ' ').trim());
  return piatta(a) === piatta(b);
}

/* Il modulo com'è appena aperto: da qui si vede che cosa cambia */
function fotografaModulo() {
  stato.partenza = { voci: leggiContenuti(), fotogramma: stato.immagini.fotogramma, titolo: stato.titolo };
  $('nota-al-socio').value = '';
  $('da-proporre').dataset.impronta = '';
  aggiornaColSocio();
}

/* { daChiedere, subito }: le voci cambiate, e quelle che si salvano comunque.
   Un file appena scelto è ancora un file: il percorso arriva caricandolo. */
function cambiModulo() {
  const { voci: prima, fotogramma, titolo } = stato.partenza;
  const dopo = leggiContenuti();
  const daChiedere = {};
  const subito = {};
  CONTENUTI.forEach((c) => {
    if (!stessaVoce(prima[c], dopo[c])) daChiedere[c] = dopo[c];
    else if (!Array.isArray(dopo[c]) && (prima[c] ?? '') !== (dopo[c] ?? '')) subito[c] = dopo[c];
  });
  if (stato.immagini.fotogramma !== fotogramma) daChiedere.fotogramma = stato.immagini.fotogramma || dopo.fotogramma;
  if (stato.titolo !== titolo) {
    daChiedere.titolo_png = stato.titolo?.tipo === 'png' ? stato.titolo.file : dopo.titolo_png;
    daChiedere.titolo_font = stato.titolo?.tipo === 'font' ? stato.titolo.nome : dopo.titolo_font;
  }
  // Il video di un corto già autorizzato allo streaming, che il socio aveva
  // mandato come file: metterne il collegamento non cambia ciò che ha firmato
  const giaFirmato = stato.proposta ? Boolean(stato.proposta.dati.file_url) : stato.streamingFirmato && !prima.video_url;
  if (giaFirmato && daChiedere.video_url) {
    subito.video_url = daChiedere.video_url;
    subito.trailer_url = null;
    delete daChiedere.video_url;
    delete daChiedere.trailer_url;
  }
  return { daChiedere, subito };
}

/* Il corto aperto è di un socio, e resta suo dopo questo salvataggio? */
function cortoDiUnSocio() {
  return Boolean(stato.operaAperta && !stato.operaAperta.produzione_cdl && stato.titolare && $('socio-titolare').value);
}

/* Che cosa si sta cambiando, e che cosa fanno i tasti in fondo */
function aggiornaColSocio() {
  const modulo = $('modulo-opera');
  const { proposta } = stato;
  const vale = stato.partenza && (proposta ? !modulo.produzione_cdl.checked : cortoDiUnSocio());
  const daChiedere = vale ? cambiModulo().daChiedere : {};
  const quante = Object.keys(daChiedere).length;
  const firma = Boolean(daChiedere.video_url || daChiedere.trailer_url);
  const approva = proposta?.tipo === 'modifica' ? 'Approva la modifica' : 'Approva e pubblica';

  $('salva-opera').textContent = proposta
    ? (quante ? 'Approva e proponi i ritocchi' : approva)
    : quante ? 'Proponi al socio' : 'Salva';
  $('applica-diretto').hidden = !quante || firma;
  $('applica-diretto').textContent = proposta ? 'Approva coi ritocchi, senza chiedere' : 'Applica senza chiedere';
  $('da-proporre').hidden = !quante;
  if (!quante) return;
  $('da-proporre-titolo').textContent = proposta ? 'I tuoi ritocchi, con l\'ok del socio' : 'Con l\'ok del socio';
  $('da-proporre-firma').hidden = !firma || quante === 1;
  const impronta = JSON.stringify(daChiedere, (k, v) => (v instanceof Blob ? [v.name, v.size, v.lastModified] : v));
  if (impronta === $('da-proporre').dataset.impronta) return;
  $('da-proporre').dataset.impronta = impronta;
  $('da-proporre-voci').replaceChildren(...elencoVoci(
    { ...stato.partenza.voci, fotogramma: stato.partenza.fotogramma || stato.partenza.voci.fotogramma,
      titolo_png: stato.partenza.titolo?.tipo === 'png' ? stato.partenza.titolo.file : stato.partenza.voci.titolo_png }, daChiedere));
}

/* Righe aggiunte, spostate o tolte e file scelti non danno "input": si guarda
   dopo ogni gesto nel modulo */
['input', 'change', 'click'].forEach((gesto) => {
  $('modulo-opera').addEventListener(gesto, () => setTimeout(aggiornaColSocio, 0));
});

/* La proposta che aspetta il socio, in cima al modulo, e la storia del corto */
async function preparaColSocio(id) {
  stato.storia = [];
  stato.streamingFirmato = false;
  $('in-attesa').hidden = true;
  $('storia-corto').hidden = true;
  $('storia-corto').open = false;
  if (!id || !CORTOTECA_ATTIVA) return;
  const { data, error } = await client.rpc('modifiche_direttivo', { p_opera_id: id });
  if (error) {
    avviso(messaggioErrore(error), true);
    return;
  }
  stato.storia = data.modifiche;
  stato.streamingFirmato = data.streaming_firmato;

  const x = stato.storia.find((m) => m.stato === 'in_attesa');
  if (x) {
    const riquadro = $('in-attesa');
    riquadro.innerHTML = `
      <h2 class="titoletto">Aspetta l'ok di ${esc(x.socio_nome || x.socio_email)}</h2>
      <p>Proposta il ${esc(formattaData(x.aggiornata_il))}. Online non cambia niente finché non accetta. Se cambi altro qui sotto, si aggiunge a questa.</p>
      <ul class="r-voci"></ul>
      <div class="g-immagine-azioni"></div>`;
    riquadro.querySelector('.r-voci').append(...elencoVoci(x.prima, x.dati));
    riquadro.querySelector('.g-immagine-azioni').append(...azioniInAttesa(x));
    riquadro.hidden = false;
  }
  const concluse = stato.storia.filter((m) => m.stato !== 'in_attesa');
  $('storia-corto').hidden = !concluse.length;
  $('storia-voci').replaceChildren(...concluse.map((m) => rigaModifica(m, false)));
}

/* Carica i file scelti nel modulo e mette i loro percorsi nelle voci cambiate */
async function caricaFileCambiati(modulo, codice, voci) {
  const percorsi = { codice };
  if (voci.fotogramma instanceof Blob) {
    await caricaImmagini(modulo, percorsi);
    voci.fotogramma = percorsi.fotogramma;
  }
  if (stato.titolo && 'titolo_png' in voci) {
    await caricaTitolo(modulo, percorsi);
    voci.titolo_png = percorsi.titolo_png;
    voci.titolo_font = percorsi.titolo_font;
  }
  return voci;
}

/* I file scelti e i percorsi nei campi nascosti, com'erano: caricando, i primi
   si svuotano e i secondi cambiano. Restituisce la funzione che li rimette */
function ricordaFile(modulo) {
  const immagini = { ...stato.immagini };
  const { titolo } = stato;
  const percorsi = ['fotogramma', 'titolo_png', 'titolo_font'].map((c) => [c, modulo[c].value]);
  return () => {
    stato.immagini = { ...immagini };
    stato.titolo = titolo;
    percorsi.forEach(([c, valore]) => { modulo[c].value = valore; });
  };
}

/* Il modulo di un corto, salvato in uno dei due modi */
$('modulo-opera').addEventListener('submit', (e) => {
  e.preventDefault();
  salvaOpera(false);
});

$('applica-diretto').addEventListener('click', () => {
  if (confirm(domandaSenzaChiedere(cambiModulo().daChiedere, stato.operaAperta?.id))) salvaOpera(true);
});

async function salvaOpera(senzaChiedere) {
  const modulo = $('modulo-opera');
  modulo.classList.add('is-verificato');
  if (!modulo.checkValidity()) {
    // in una modifica l'errore può stare in una voce nascosta: la si mostra
    modulo.querySelectorAll(':invalid').forEach((el) => {
      for (let su = el; su && su !== modulo; su = su.parentElement) su.classList.remove('is-fuori');
    });
    modulo.reportValidity();
    return;
  }

  const pulsante = senzaChiedere ? $('applica-diretto') : $('salva-opera');
  const tasti = [$('salva-opera'), $('applica-diretto')];
  tasti.forEach((b) => { b.disabled = true; });
  pulsante.textContent = 'Salvataggio…';
  try {
    if (stato.proposta) await approva(modulo, senzaChiedere);
    else if (cortoDiUnSocio()) await salvaCortoDelSocio(modulo, senzaChiedere);
    else await salvaDiretto(modulo);
  } catch (errore) {
    console.error(errore);
    avviso(messaggioErrore(errore), true);
    window.scrollTo(0, 0);
  } finally {
    tasti.forEach((b) => { b.disabled = false; });
    aggiornaColSocio();
  }
}

/* Revisione: va online la versione del socio; i ritocchi del redattore gli si
   propongono, o si applicano senza chiedere */
async function approva(modulo, senzaChiedere) {
  const { proposta } = stato;
  // Il socio può riprendere una proposta inviata, correggerla e rinviarla:
  // non si pubblica la versione di prima rimasta aperta qui
  const { data: ora, error: errore } = await client.from('proposte').select('stato, inviata_il').eq('id', proposta.id).maybeSingle();
  if (errore) throw errore;
  if (ora?.stato !== 'inviata' || new Date(ora.inviata_il).getTime() !== new Date(proposta.inviata_il).getTime()) {
    avviso('Nel frattempo il socio ha ripreso questa proposta per modificarla: torna all\'elenco e riaprila quando la rinvia.', true);
    window.scrollTo(0, 0);
    return;
  }

  const dati = { ...leggiModulo(modulo), ...leggiContenuti() };
  const cast = dati.interpreti;
  delete dati.interpreti;
  const ritocchi = dati.produzione_cdl ? {} : cambiModulo().daChiedere;
  const nota = $('nota-al-socio').value.trim();
  const { partenza } = stato;
  const rimettiFile = ricordaFile(modulo);

  // Le voci ritoccate tornano com'erano, file compresi: si approva ciò che ha
  // mandato il socio. Se poi qualcosa va storto, nel modulo restano i ritocchi
  Object.keys(ritocchi).forEach((c) => { if (c !== 'interpreti') dati[c] = partenza.voci[c]; });
  if ('fotogramma' in ritocchi) stato.immagini = partenza.fotogramma ? { fotogramma: partenza.fotogramma } : {};
  if ('titolo_png' in ritocchi) stato.titolo = partenza.titolo;
  let codice;
  try {
    await caricaImmagini(modulo, dati);
    await caricaTitolo(modulo, dati);
    const risposta = await client.rpc(proposta.tipo === 'modifica' ? 'approva_modifica' : 'approva_proposta', {
      p_id: proposta.id,
      p_opera: dati,
      p_interpreti: 'interpreti' in ritocchi ? partenza.voci.interpreti : cast
    });
    if (risposta.error) throw risposta.error;
    codice = risposta.data;
  } finally {
    rimettiFile();
  }

  stato.modificato = false;
  let coda = '';     // nell'avviso
  let perMail = '';  // e nella mail al socio
  if (Object.keys(ritocchi).length) {
    const quali = nomiModifica(ritocchi);
    const { data: opera } = await client.from('opere').select('id').eq('codice', codice).single();
    await caricaFileCambiati(modulo, codice, ritocchi);
    const { error } = await client.rpc(senzaChiedere ? 'applica_senza_chiedere' : 'proponi_al_socio',
      { p_opera_id: opera.id, p_dati: ritocchi, ...(senzaChiedere ? {} : { p_nota: nota || null }) });
    if (error) {
      avviso(`«${dati.titolo}» approvata nella versione del socio, ma i tuoi ritocchi (${quali}) non sono partiti: ${messaggioErrore(error)} Riaprila da Opere.`, true);
      mostraElenco();
      return;
    }
    coda = senzaChiedere ? ` I tuoi ritocchi (${quali}) sono online.` : ` I tuoi ritocchi aspettano il suo ok: ${quali}.`;
    if (!senzaChiedere) perMail = `\n\nTi proponiamo anche qualche ritocco (${quali}): lo trovi nell'area socio, ${location.origin}/area-socio, e online non cambia finché non accetti.${nota ? '\n\n' + nota : ''}`;
  }

  const pagina = `${location.origin}/opera?film=${encodeURIComponent(codice)}`;
  if (proposta.tipo === 'modifica') {
    avvisoConPosta(
      `Modifica a «${dati.titolo}» approvata, ${dati.pubblicata ? 'è online' : 'ma il corto non è pubblicato'}.${coda}`,
      proposta,
      `La modifica a «${dati.titolo}»`,
      `abbiamo approvato la modifica a «${dati.titolo}»:\n${pagina}${perMail}`
    );
  } else if (!dati.pubblicata && !perMail) {
    // approvata come bozza non è ancora in Cortoteca: niente mail da proporre
    avviso(`«${dati.titolo}» approvata come bozza: non è ancora online.${coda}`);
  } else {
    avvisoConPosta(
      `«${dati.titolo}» approvata, ${dati.pubblicata ? 'è online' : 'come bozza'}.${coda}`,
      proposta,
      `«${dati.titolo}» ${dati.pubblicata ? 'è in Cortoteca' : 'è approvata'}`,
      `«${dati.titolo}» ${dati.pubblicata ? `è in Cortoteca:\n${pagina}` : 'è approvata: non è ancora online'}${perMail}\n\nLa ricevuta della licenza resta nell'area socio: ${location.origin}/area-socio (entri con la tua email e la password). Da lì puoi anche ritirare il corto quando vuoi.`
    );
  }
  mostraElenco();
}

/* Il corto di un socio già in Cortoteca */
async function salvaCortoDelSocio(modulo, senzaChiedere) {
  const { id, titolo, codice } = stato.operaAperta;
  const { daChiedere, subito } = cambiModulo();
  const quali = nomiModifica(daChiedere);
  const nota = $('nota-al-socio').value.trim();
  const dati = leggiModulo(modulo);

  // Prima i contenuti: se un dato non è valido ci si ferma qui
  if (quali) {
    await caricaFileCambiati(modulo, codice, daChiedere);
    const { error } = await client.rpc(senzaChiedere ? 'applica_senza_chiedere' : 'proponi_al_socio',
      { p_opera_id: id, p_dati: daChiedere, ...(senzaChiedere ? {} : { p_nota: nota || null }) });
    if (error) throw error;
  }
  const { error } = await client.from('opere').update({
    ...subito,
    colore: dati.colore,
    colora_titolo: dati.colora_titolo,
    produzione_cdl: dati.produzione_cdl,
    collaborazione_cdl: dati.collaborazione_cdl,
    solo_scheda: dati.solo_scheda,
    pubblicata: dati.pubblicata
  }).eq('id', id);
  if (error) throw error;
  const titolare = $('socio-titolare').value;
  if (titolare !== stato.titolare) {
    const cambio = await client.rpc('assegna_socio', { p_opera_id: id, p_email: titolare });
    if (cambio.error) throw cambio.error;
  }

  stato.modificato = false;
  const socio = (stato.soci || []).find((s) => s.email === titolare);
  if (!quali) avviso(`"${titolo}" salvata${dati.pubblicata ? ' e pubblicata' : ' come bozza'}.`);
  else if (senzaChiedere) avviso(`«${titolo}» aggiornata senza chiedere al socio: ${quali}.`);
  else {
    const proposta = { titolo, dati: daChiedere, nota, socio_nome: socio?.nome || '', socio_email: titolare };
    avviso(`Proposta inviata: ${quali}. Online non cambia niente finché il socio non accetta. Non riceve mail dal sito: avvisalo tu.`, false,
      { testo: 'Scrivi al socio', indirizzo: postaProposta(proposta) });
  }
  mostraElenco();
}

/* Un'opera nuova, una produzione CDL o un corto senza socio: tutto subito */
async function salvaDiretto(modulo) {
  const id = modulo.dataset.id ? Number(modulo.dataset.id) : null;
  const titolare = $('socio-titolare').value;
  const cambiaTitolare = CORTOTECA_ATTIVA && titolare !== stato.titolare;
  const assegna = async (operaId) => {
    const { error } = await client.rpc('assegna_socio', { p_opera_id: operaId, p_email: titolare || null });
    if (error) throw error;
  };
  const dati = leggiModulo(modulo);
  dati.altri_ruoli = leggiRuoli();
  if (dati.video_url) dati.trailer_url = null;
  await caricaImmagini(modulo, dati);
  await caricaTitolo(modulo, dati);

  // Tolto il socio, il corto non aspetta più il suo ok: prima questo
  if (id && cambiaTitolare && stato.titolare) await assegna(id);

  let operaId = id;
  if (!id) {
    const { data, error } = await client.from('opere').insert(dati).select('id').single();
    if (error) throw error;
    operaId = data.id;
  }
  // Il cast si riscrive per intero: è più semplice che confrontare righe
  const interpreti = leggiInterpreti().map((i, n) => ({ ...i, opera_id: operaId, posizione: n + 1 }));
  const tolti = await client.from('interpreti').delete().eq('opera_id', operaId);
  if (tolti.error) throw tolti.error;
  if (interpreti.length) {
    const { error } = await client.from('interpreti').insert(interpreti);
    if (error) throw error;
  }
  if (id) {
    const { error } = await client.from('opere').update(dati).eq('id', id);
    if (error) throw error;
  }
  if (cambiaTitolare && !(id && stato.titolare)) await assegna(operaId);

  stato.modificato = false;
  avviso(`"${dati.titolo}" salvata${dati.pubblicata ? ' e pubblicata' : ' come bozza'}.`);
  mostraElenco();
}

/* --------------------------------------------------------------------------
   Evento
   -------------------------------------------------------------------------- */
async function apriEvento(id) {
  if (SCHEDE_IN_SVILUPPO.has('eventi')) return; // scheda ferma: il modulo non si apre
  nascondiAvviso();
  apriModulo();
  const modulo = $('modulo-evento');
  mostraVista('caricamento');

  // un evento nuovo da qui è uno Short Talks (gli altri hanno una pagina scritta a mano)
  // con una serata già pronta da compilare
  let evento = { pubblicato: false, serie: 'short-talks', blocchi: [{ tipo: 'programma', titolo: '', nota: '', gruppi: [{ numerato: true, voci: [{}] }], foto: [] }] };

  // i corti che le voci dei programmi possono collegare alla Cortoteca
  const opere = await client.from('opere').select('id, titolo, anno, pubblicata')
    .order('anno', { ascending: false }).order('titolo');
  if (opere.error) {
    avviso(messaggioErrore(opere.error), true);
    mostraElenco();
    return;
  }

  if (id) {
    const { data, error } = await client
      .from('eventi')
      .select('*')
      .eq('id', id)
      .single();
    if (error) {
      avviso(messaggioErrore(error), true);
      mostraElenco();
      return;
    }
    evento = data;
  }

  modulo.reset();
  modulo.classList.remove('is-verificato');
  modulo.dataset.id = id || '';
  compilaModulo(modulo, evento);
  preparaCodice(modulo, !id);
  preparaImmagini(modulo);
  preparaPaginaEvento(evento, opere.data); // gestione-eventi.js

  allineaInArrivo();
  tipoDiPagina(modulo, !id || conModello(evento) || !evento.pagina);
  $('serie-evento').textContent = { 'short-talks': 'Short Talks', 'long-story-short': 'Long Story Short' }[evento.serie] || 'Altri eventi';
  $('titolo-modulo-evento').textContent = id ? evento.titolo : 'Nuovo Short Talks';
  modulo.querySelector('[data-elimina]').hidden = !id;

  stato.modificato = false;
  mostraVista('evento');
}

/* Che pagina ha l'evento: composta da questo modulo (gli Short Talks:
   presentazione, post, sfondo e blocchi) o scritta a mano (gli altri: il
   nome del file). I campi dell'altro tipo si nascondono e si disattivano,
   così il browser non li controlla; leggiModulo li legge lo stesso, e il
   salvataggio conserva quello che c'è. Compilare presentazione o blocchi di
   un evento scritto a mano ne farebbe una pagina composta. */
function tipoDiPagina(modulo, composta) {
  modulo.querySelectorAll('[data-solo-composta], [data-solo-scritta]').forEach((el) => {
    const visibile = el.hasAttribute('data-solo-composta') ? composta : !composta;
    el.hidden = !visibile;
    el.querySelectorAll('input, textarea, select, button').forEach((c) => { c.disabled = !visibile; });
    if (el.tagName === 'FIELDSET') el.disabled = !visibile;
  });
}

/* Un evento in arrivo può non avere ancora la data (nel database:
   eventi_data_o_in_arrivo) */
function allineaInArrivo() {
  const modulo = $('modulo-evento');
  const arrivo = modulo.in_arrivo.checked;
  modulo.data_inizio.required = !arrivo;
  $('data-obbligatoria').hidden = arrivo;
  $('data-da-annunciare').hidden = !arrivo;
}
$('modulo-evento').in_arrivo.addEventListener('change', allineaInArrivo);

$('modulo-evento').addEventListener('submit', async (e) => {
  e.preventDefault();
  const modulo = e.currentTarget;
  modulo.classList.add('is-verificato');
  if (!modulo.checkValidity()) {
    modulo.reportValidity();
    return;
  }

  const pulsante = modulo.querySelector('[type=submit]');
  pulsante.disabled = true;
  pulsante.textContent = 'Salvataggio…';
  const id = modulo.dataset.id ? Number(modulo.dataset.id) : null;

  try {
    const dati = leggiModulo(modulo);
    await caricaImmagini(modulo, dati); // lo sfondo
    await caricaFileEvento(dati); // logo, foto e blocchi (gestione-eventi.js)

    if (id) {
      const { error } = await client.from('eventi').update(dati).eq('id', id);
      if (error) throw error;
    } else {
      const { data, error } = await client.from('eventi').insert(dati).select('id').single();
      if (error) throw error;
      modulo.dataset.id = data.id;
    }

    stato.modificato = false;
    avviso(`"${dati.titolo}" salvato${dati.pubblicato ? ' e pubblicato' : ' come bozza'}.`);
    mostraElenco();
  } catch (errore) {
    console.error(errore);
    avviso(messaggioErrore(errore), true);
    window.scrollTo(0, 0);
  } finally {
    pulsante.disabled = false;
    pulsante.textContent = 'Salva';
  }
});

/* --------------------------------------------------------------------------
   Annulla ed elimina, comuni ai due moduli
   -------------------------------------------------------------------------- */
document.querySelectorAll('[data-annulla]').forEach((b) => {
  b.addEventListener('click', () => {
    if (stato.modificato && !confirm(MODIFICHE_PERSE)) return;
    stato.modificato = false;
    nascondiAvviso();
    mostraElenco();
  });
});

document.querySelectorAll('[data-elimina]').forEach((b) => {
  b.addEventListener('click', async () => {
    const modulo = b.closest('form');
    const tabella = modulo.id === 'modulo-opera' ? 'opere' : 'eventi';
    const titolo = modulo.titolo.value;
    const domanda = tabella === 'opere'
      ? `Eliminare definitivamente "${titolo}"? Spariscono anche il suo cast e i collegamenti agli eventi. Per toglierla dal sito senza perderla, togli invece la spunta "Pubblicata".`
      : `Eliminare definitivamente "${titolo}"? Per toglierlo dal sito senza perderlo, togli invece la spunta "Pubblicato".`;
    if (!confirm(domanda)) return;

    const { error } = await client.from(tabella).delete().eq('id', Number(modulo.dataset.id));
    if (error) {
      avviso(messaggioErrore(error), true);
      return;
    }
    stato.modificato = false;
    avviso(`"${titolo}" eliminato.`);
    mostraElenco();
  });
});

// Qualsiasi modifica ai campi segna il modulo come da salvare
document.querySelectorAll('.g-modulo').forEach((m) => {
  m.addEventListener('input', segnaModificato);
});

window.addEventListener('beforeunload', (e) => {
  if (stato.modificato) e.preventDefault();
});

/* --------------------------------------------------------------------------
   Avvio: se c'è già una sessione aperta si entra direttamente
   -------------------------------------------------------------------------- */
(async function avvia() {
  // Gli altri script della gestione si caricano dopo questo: con la rete
  // lenta la sessione può rispondere prima che ci siano
  if (document.readyState === 'loading') {
    await new Promise((fatto) => { document.addEventListener('DOMContentLoaded', fatto, { once: true }); });
  }
  const { data } = await client.auth.getSession();
  aggiornaSessione(data.session);
  client.auth.onAuthStateChange((evento) => {
    if (evento === 'SIGNED_OUT') aggiornaSessione(null);
  });
})();
