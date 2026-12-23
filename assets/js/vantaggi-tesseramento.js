/* ==========================================================================
   SOSTIENI (vantaggi-tesseramento.html) — le sezioni a comparsa (#vantaggi,
   #associati, #rinnovo), la domanda di ammissione e il rinnovo.

   Il modulo #domanda va alla web app di Google Apps Script indicata in
   data-indirizzo (codice in google/iscrizioni/). La web app scrive la
   domanda nel libro soci, prepara il PDF e manda le mail a ciao@ e al
   candidato; risponde con il codice della domanda e i dati per pagare.
   Solo con quella risposta la pagina mostra come pagare: nessuno paga
   senza una domanda registrata. Progetto e casi limite in
   storico/2026-11-17-piano-iscrizione-online.md.

   Il modulo #modulo-rinnovo, per chi è già socio, va alla stessa web app
   (tipo "rinnovo"): la risposta è uguale per tutti, il resto arriva per mail.

   Va caricato dopo comune.js (caselleDopoLettura).
   ========================================================================== */

// Tempo massimo per la risposta: la web app si avvia a freddo e prepara un
// PDF, ci mette qualche secondo; se arrivano molte domande insieme aspetta il
// suo turno fino a un minuto (LIMITI.coda in Codice.gs)
const ATTESA_DOMANDA = 120000;
// La chiave della domanda in corso (sessionStorage), insieme ai dati a cui
// vale: se la risposta si perde e il candidato riprova con gli stessi dati,
// la web app riconosce la domanda già registrata; se ha cambiato qualcosa,
// è una domanda nuova, con una chiave nuova
const CHIAVE_DOMANDA = 'cdl-domanda-chiave';
const CHIAVE_RINNOVO = 'cdl-rinnovo-chiave';
// L'esito della domanda, per rimostrare la conferma se si ricarica la pagina
const ESITO_DOMANDA = 'cdl-domanda-esito';

function leggiSessione(nome) {
  try { return sessionStorage.getItem(nome); } catch { return null; }
}
function scriviSessione(nome, valore) {
  try {
    if (valore === null) sessionStorage.removeItem(nome);
    else sessionStorage.setItem(nome, valore);
  } catch { /* senza memoria si va avanti lo stesso */ }
}

function nuovaChiave() {
  if (window.crypto?.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

// Gli anni compiuti alla data di oggi
function anniCompiuti(dataNascita) {
  const [a, m, g] = dataNascita.split('-').map(Number);
  const oggi = new Date();
  let anni = oggi.getFullYear() - a;
  if (oggi.getMonth() + 1 < m || (oggi.getMonth() + 1 === m && oggi.getDate() < g)) anni -= 1;
  return anni;
}

function euro(importo) {
  return Number(importo).toLocaleString('it-IT', { minimumFractionDigits: Number.isInteger(Number(importo)) ? 0 : 2 }) + ' €';
}

/* L'anno a cui vale una domanda di oggi: dal giorno data-campagna-dal (la
   stessa data della proprietà CAMPAGNA_DAL della web app) è già quello dopo */
function annoDellaDomanda(campagnaDal, adesso = new Date()) {
  const oggi = adesso.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); // AAAA-MM-GG
  const anno = Number(oggi.slice(0, 4));
  const aperta = /^\d{4}-\d{2}-\d{2}$/.test(campagnaDal || '')
    && campagnaDal.slice(0, 4) === oggi.slice(0, 4) && oggi >= campagnaDal;
  return aperta ? anno + 1 : anno;
}

/* Il testo della quota in cima è scritto nell'HTML per l'anno di
   data-quota-testo; in un altro anno si riscrive da data-quote. È solo
   un'indicazione: la quota vera la decide la web app */
function scriviQuota(modulo) {
  let quote = {};
  try { quote = JSON.parse(modulo.dataset.quote || '{}'); } catch { return; }
  const anno = annoDellaDomanda(modulo.dataset.campagnaDal);
  document.querySelectorAll('[data-quota-testo]').forEach((testo) => {
    if (String(anno) !== testo.dataset.quotaTesto && quote[anno]) {
      testo.textContent = `per il ${anno} è di ${euro(quote[anno])}`;
    }
  });
}

/* Prima che apra la campagna chi è socio ha già pagato l'anno in corso: il
   rinnovo non si vede (e la web app lo rifiuta, rinnoviAperti) */
function rinnoviAperti(campagnaDal, adesso = new Date()) {
  const oggi = adesso.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  return !(/^\d{4}-\d{2}-\d{2}$/.test(campagnaDal || '')
    && campagnaDal.slice(0, 4) === oggi.slice(0, 4) && oggi < campagnaDal);
}

/* Le sezioni a comparsa si aprono da sole arrivando su #vantaggi, #associati
   o #rinnovo, anche con un link sulla stessa pagina (il clic la apre prima
   che il browser scorra fin lì) */
const COMPARSE = { '#vantaggi': 'vantaggi-apri', '#associati': 'domanda-apri', '#rinnovo': 'rinnovo-apri' };
function apriComparsa(indirizzo) {
  const apri = document.getElementById(COMPARSE[indirizzo] || '');
  if (apri) apri.open = true;
}
function apriDomanda() { apriComparsa('#associati'); }
function preparaComparse() {
  apriComparsa(location.hash);
  window.addEventListener('hashchange', () => apriComparsa(location.hash));
  Object.keys(COMPARSE).forEach((indirizzo) => {
    document.querySelectorAll(`a[href="${indirizzo}"]`).forEach((a) => {
      a.addEventListener('click', () => apriComparsa(indirizzo));
    });
  });
}

/* Controlli oltre a quelli del browser: età, provincia, CAP. Il messaggio
   finisce sul campo, così il browser lo mostra al suo posto */
function controllaCampi(modulo) {
  const nascita = modulo.elements.data_nascita;
  nascita.setCustomValidity('');
  if (nascita.value) {
    const anni = anniCompiuti(nascita.value);
    if (anni < 18) nascita.setCustomValidity('La domanda dal sito è per i maggiorenni: per un minore serve il modulo cartaceo, firmato da un genitore.');
    else if (anni > 120) nascita.setCustomValidity('Controlla la data di nascita.');
  }
  const provincia = modulo.elements.provincia;
  provincia.value = provincia.value.trim().toUpperCase();
  provincia.setCustomValidity(provincia.validity.patternMismatch ? 'La sigla della provincia, due lettere (per esempio RN).' : '');
  const cap = modulo.elements.cap;
  cap.setCustomValidity(cap.validity.patternMismatch ? 'Il CAP ha cinque cifre.' : '');
  return modulo.reportValidity();
}

function datiDomanda(modulo, chiave, tempo) {
  const v = (nome) => (modulo.elements[nome].value || '').trim();
  return {
    chiave,
    tempo_ms: tempo,
    trappola: modulo.elements.trappola.value,
    nome: v('nome'),
    cognome: v('cognome'),
    luogo_nascita: v('luogo_nascita'),
    data_nascita: v('data_nascita'),
    via: v('via'),
    comune: v('comune'),
    provincia: v('provincia'),
    cap: v('cap'),
    email: v('email'),
    cellulare: v('cellulare'),
    pagamento: modulo.elements.pagamento.value,
    chi_paga: v('chi_paga'),
    ammissione: modulo.elements.ammissione.checked,
    maggiorenne: modulo.elements.maggiorenne.checked,
    statuto: modulo.elements.statuto.checked ? modulo.elements.statuto.dataset.versione : '',
    informativa: modulo.elements.informativa.checked ? modulo.elements.informativa.dataset.versione : ''
  };
}

/* La conferma, costruita con elementi e testi (mai HTML dalla risposta) */
function elemento(tag, testo, classe) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (testo !== undefined) el.textContent = testo;
  return el;
}
function riga(...pezzi) {
  const p = document.createElement('p');
  p.append(...pezzi);
  return p;
}
function forte(testo) { return elemento('strong', testo); }

function mostraConferma(esito, modulo, conferma) {
  conferma.replaceChildren();
  conferma.append(elemento('h3', 'Domanda ricevuta', 'domanda__conferma-titolo'));
  conferma.append(riga('Grazie! Ti abbiamo mandato il riepilogo e lo statuto a ', forte(esito.email),
    '. Se non trovi la mail, guarda nello spam o scrivici a ciao@cdlaps.com.'));

  const dati = elemento('dl', undefined, 'domanda__dati');
  const voce = (termine, valore, classe) => {
    dati.append(elemento('dt', termine), elemento('dd', valore, classe));
  };
  if (esito.pagamento === 'bonifico') {
    voce('IBAN', esito.iban);
    voce('Intestato a', esito.beneficiario);
  }
  voce('Quota', euro(esito.importo));
  voce('Causale', esito.causale, 'domanda__causale');
  // In evidenza, col bordo arancio: la causale giusta (e per PayPal "Amici e
  // familiari": con "Beni e servizi" PayPal trattiene una commissione)
  const importante = (...voci) => {
    const box = elemento('div', undefined, 'domanda__importante');
    const elenco = elemento('ul');
    voci.forEach((pezzi) => {
      const li = elemento('li');
      li.append(...pezzi);
      elenco.append(li);
    });
    box.append(riga(forte('⚠️ Importante!')), elenco);
    return box;
  };

  if (esito.pagamento === 'paypal') {
    conferma.append(riga('Ora manca solo la quota, da pagare con PayPal.'));
    conferma.append(importante(
      ['Su PayPal scegli ', forte('“Amici e familiari”'), ', non “Beni e servizi”.'],
      ['Nel messaggio scrivi ', forte('esattamente la causale qui sotto'), ', così riconosciamo il tuo pagamento.']
    ));
    conferma.append(dati);
    if (/^https:\/\/(www\.)?paypal\.me\/[\w.-]+(\/[\w.]+)?$/i.test(esito.paypal || '')) {
      const vai = elemento('a', 'Vai a PayPal ', 'btn btn--pieno domanda__paypal');
      vai.href = esito.paypal;
      vai.rel = 'noopener';
      vai.insertAdjacentHTML('beforeend', ESTERNO);
      conferma.append(vai);
    }
  } else if (esito.pagamento === 'bonifico') {
    conferma.append(riga('Ora manca solo la quota: puoi fare un ', forte('bonifico istantaneo'), ' con questi dati.'));
    conferma.append(importante(
      ['Nella causale del bonifico scrivi ', forte('esattamente quella qui sotto'), ', così riconosciamo il tuo pagamento.']
    ));
    conferma.append(dati);
  } else {
    conferma.append(riga('Per pagare in contanti scrivici a ', forte('ciao@cdlaps.com'),
      ' e ci mettiamo d’accordo: ci vediamo di persona o al prossimo evento.'));
    conferma.append(dati);
  }

  conferma.append(riga('Se qualcosa dovesse andare storto, provvederemo a rimborsarti la quota.'));
  const altra = elemento('button', 'Compila un’altra domanda', 'link domanda__altra');
  altra.type = 'button';
  altra.addEventListener('click', () => {
    scriviSessione(ESITO_DOMANDA, null);
    scriviSessione(CHIAVE_DOMANDA, null);
    modulo.reset();
    conferma.hidden = true;
    modulo.hidden = false;
    modulo.elements.nome.focus();
  });
  conferma.append(altra);

  modulo.hidden = true;
  conferma.hidden = false;
  conferma.focus();
}

/* L'invio alla web app, uguale per domanda e rinnovo. dati(chiave, tempo)
   dà i dati da mandare; riuscito(esito) mostra la conferma */
function preparaInvio(modulo, { indirizzo, memoria, controlla, dati, riuscito, testi }) {
  const errore = modulo.querySelector('.domanda__errore');
  const invia = modulo.querySelector('button[type="submit"]');
  const testoInvia = invia.innerHTML;
  const inizio = Date.now();

  const sbaglio = (testo) => {
    errore.textContent = testo;
    errore.hidden = false;
    errore.scrollIntoView({ block: 'center', behavior: FERMO ? 'auto' : 'smooth' });
  };

  modulo.addEventListener('submit', async (e) => {
    e.preventDefault();
    errore.hidden = true;
    if (invia.disabled) return;
    if (!controlla()) return;

    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(indirizzo || '')) {
      sbaglio(testi.spento);
      return;
    }

    const datiSenzaChiave = JSON.stringify(dati('', 0));
    let chiave = '';
    try {
      const salvata = JSON.parse(leggiSessione(memoria) || 'null');
      if (salvata && salvata.dati === datiSenzaChiave) chiave = salvata.chiave;
    } catch { /* chiave illeggibile: se ne fa una nuova */ }
    if (!chiave) {
      chiave = nuovaChiave();
      scriviSessione(memoria, JSON.stringify({ chiave, dati: datiSenzaChiave }));
    }

    invia.disabled = true;
    invia.classList.add('is-inviato');
    invia.textContent = 'Invio in corso…';
    try {
      // text/plain: la web app di Apps Script non risponde alle richieste
      // preliminari (CORS) che un JSON farebbe partire
      const risposta = await fetch(indirizzo, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(dati(chiave, Date.now() - inizio)),
        signal: AbortSignal.timeout ? AbortSignal.timeout(ATTESA_DOMANDA) : undefined
      });
      const esito = await risposta.json();
      if (!esito || !esito.ok) {
        sbaglio(esito?.messaggio || testi.rifiutata);
        return;
      }
      scriviSessione(memoria, null);
      riuscito(esito);
    } catch (err) {
      // Senza risposta la richiesta può essere arrivata lo stesso: riprovando
      // con gli stessi dati la web app non la registra due volte
      sbaglio(testi.persa);
    } finally {
      invia.disabled = false;
      invia.classList.remove('is-inviato');
      invia.innerHTML = testoInvia;
    }
  });
}

function mostraRinnovo(esito, modulo, conferma) {
  conferma.replaceChildren(
    elemento('h3', 'Controlla la tua mail', 'domanda__conferma-titolo'),
    riga('Ti abbiamo scritto a ', forte(esito.email), ': nella mail trovi come pagare la quota. Se non la vedi entro qualche minuto, guarda nello spam o scrivici a ciao@cdlaps.com.')
  );
  const altro = elemento('button', 'Rinnova un’altra tessera', 'link domanda__altra');
  altro.type = 'button';
  altro.addEventListener('click', () => {
    modulo.reset();
    conferma.hidden = true;
    modulo.hidden = false;
    modulo.elements.nome.focus();
  });
  conferma.append(altro);
  modulo.hidden = true;
  conferma.hidden = false;
  conferma.focus();
}

document.addEventListener('DOMContentLoaded', () => {
  const modulo = document.getElementById('domanda');
  if (modulo && !rinnoviAperti(modulo.dataset.campagnaDal)) {
    document.querySelectorAll('[data-rinnovo]').forEach((el) => { el.hidden = true; });
  }
  preparaComparse();
  if (!modulo) return;
  const conferma = document.getElementById('domanda-conferma');

  caselleDopoLettura(modulo);
  scriviQuota(modulo);

  // Ricaricando la pagina dopo l'invio si rivede la conferma
  const esitoSalvato = leggiSessione(ESITO_DOMANDA);
  if (esitoSalvato) {
    try {
      apriDomanda();
      mostraConferma(JSON.parse(esitoSalvato), modulo, conferma);
    } catch { scriviSessione(ESITO_DOMANDA, null); }
  }

  preparaInvio(modulo, {
    indirizzo: modulo.dataset.indirizzo,
    memoria: CHIAVE_DOMANDA,
    controlla: () => controllaCampi(modulo),
    dati: (chiave, tempo) => datiDomanda(modulo, chiave, tempo),
    riuscito: (esito) => {
      scriviSessione(ESITO_DOMANDA, JSON.stringify(esito));
      mostraConferma(esito, modulo, conferma);
    },
    testi: {
      spento: 'La domanda dal sito non è ancora attiva. Per ora puoi usare il modulo cartaceo o scriverci a ciao@cdlaps.com.',
      rifiutata: 'La domanda non è stata registrata. Riprova tra poco, o scrivici a ciao@cdlaps.com.',
      persa: 'Non abbiamo ricevuto risposta: la domanda potrebbe essere arrivata lo stesso. Controlla la tua mail tra qualche minuto (anche nello spam); se non trovi niente, invia di nuovo senza cambiare i dati: non verrà registrata due volte. Se il problema continua, scrivici a ciao@cdlaps.com.'
    }
  });

  const rinnovo = document.getElementById('modulo-rinnovo');
  if (!rinnovo) return;
  preparaInvio(rinnovo, {
    indirizzo: modulo.dataset.indirizzo,
    memoria: CHIAVE_RINNOVO,
    controlla: () => rinnovo.reportValidity(),
    dati: (chiave, tempo) => ({
      tipo: 'rinnovo',
      chiave,
      tempo_ms: tempo,
      ...Object.fromEntries(['trappola', 'nome', 'cognome', 'email', 'pagamento', 'chi_paga']
        .map((nome) => [nome, (rinnovo.elements[nome].value || '').trim()]))
    }),
    riuscito: (esito) => mostraRinnovo(esito, rinnovo, document.getElementById('rinnovo-conferma')),
    testi: {
      spento: 'Il rinnovo dal sito non è ancora attivo: scrivici a ciao@cdlaps.com.',
      rifiutata: 'Il rinnovo non è stato registrato. Riprova tra poco, o scrivici a ciao@cdlaps.com.',
      persa: 'Non abbiamo ricevuto risposta: il rinnovo potrebbe essere arrivato lo stesso. Controlla la tua mail tra qualche minuto (anche nello spam); se non trovi niente, invia di nuovo senza cambiare i dati. Se il problema continua, scrivici a ciao@cdlaps.com.'
    }
  });
});
