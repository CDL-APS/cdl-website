/* ==========================================================================
   CORTOTECA — sincronizzazione dei soci fra il foglio e il sito.

   Va incollato nel foglio "Gestione APS (fogli)": Estensioni → Apps Script.
   Legge le schede "TESSERATI <anno>" e manda al sito solo sei colonne:
   numero, nome, email, pagato, data di pagamento, data di tesseramento.
   Nient'altro del foglio lascia Google.

   Primo avvio: menu Cortoteca → Collega al sito. Lo script crea una chiave,
   la tiene nelle proprie proprietà e ne mostra l'impronta, da incollare in
   gestione.html (scheda Soci). Da quel momento sincronizza a ogni modifica
   delle schede TESSERATI, ogni dieci minuti se qualcosa è cambiato, e una
   volta per notte. I dieci minuti servono alle righe scritte dalla web app
   delle iscrizioni: ciò che scrive uno script non fa partire onEdit.

   Aggiornando questo file in un foglio già collegato: menu Cortoteca → Rifai
   gli avvii automatici (non "Collega al sito", che cambierebbe la chiave),
   con lo stesso account che l'ha collegato.

   Un errore in una scheda (un numero doppio, una colonna rinominata) ferma
   solo quella: le altre si sincronizzano, i suoi soci sul sito restano
   com'erano. L'errore compare nella Dashboard di gestione e arriva una volta
   per email ai destinatari degli avvisi o, se non ce ne sono, a chi ha
   collegato il foglio.

   Avvisi al direttivo: facoltativi. Menu Cortoteca → Destinatari degli
   avvisi. Parte un'email, dall'account di chi ha collegato il foglio, solo
   quando c'è qualcosa di nuovo da sistemare.
   ========================================================================== */

const SITO_URL = 'https://rsspmqhhrykbmrkmwqcg.supabase.co';
// Chiave pubblica del sito, la stessa di assets/js/dati.js: da sola non
// autorizza nulla. A dare accesso è la chiave creata da "Collega al sito".
const SITO_CHIAVE_PUBBLICA = 'sb_publishable_GL627ST9nccoDrMVDhsxAQ_dUpRdVmh';

const SCHEDA_SOCI = /^TESSERATI (\d{4})$/;

// Intestazioni lette dal foglio. Se una cambia nome, la sincronizzazione si
// ferma con un errore invece di mandare dati sbagliati.
const COLONNE = {
  numero: '#',
  nome: 'Nome cognome',
  email: 'Email',
  pagato: 'Pagato?',
  data_pagamento: 'Data pagamento',
  data_tesseramento: 'Data tesseramento'
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Cortoteca')
    .addItem('Sincronizza soci ora', 'sincronizzaDalMenu')
    .addItem('Destinatari degli avvisi', 'impostaDestinatari')
    .addSeparator()
    .addItem('Rifai gli avvii automatici', 'rifaiAvvii')
    .addItem('Collega al sito', 'collegaAlSito')
    .addToUi();
}

/* --------------------------------------------------------------------------
   Collegamento: crea la chiave e gli avvii automatici
   -------------------------------------------------------------------------- */
function collegaAlSito() {
  const ui = SpreadsheetApp.getUi();
  const proprieta = PropertiesService.getScriptProperties();

  if (proprieta.getProperty('CHIAVE')) {
    const risposta = ui.alert(
      'Il foglio è già collegato',
      'Rifare il collegamento crea una chiave nuova: finché non incolli la nuova impronta in gestione, la sincronizzazione si ferma. Continuare?',
      ui.ButtonSet.YES_NO
    );
    if (risposta !== ui.Button.YES) return;
  }

  const chiave = esadecimale(Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Date.now()
  ));
  proprieta.setProperty('CHIAVE', chiave);
  const impronta = esadecimale(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, chiave));

  creaAvvii();

  ui.alert(
    'Collegamento creato',
    'Copia questa impronta e incollala in gestione.html, scheda Soci, "Collega il foglio":\n\n' +
      impronta +
      '\n\nPoi torna qui e scegli Cortoteca → Sincronizza soci ora.',
    ui.ButtonSet.OK
  );
}

// Si ricreano da capo per non averne di doppi. Ognuno vede e toglie solo i
// propri: li rifà lo stesso account che ha collegato il foglio
function creaAvvii() {
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('alModifica').forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
  ScriptApp.newTrigger('ogniDieciMinuti').timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger('ogniNotte').timeBased().everyDays(1).atHour(4).create();
}

function rifaiAvvii() {
  creaAvvii();
  SpreadsheetApp.getUi().alert('Fatto: il foglio si sincronizza a ogni modifica, ogni dieci minuti se qualcosa è cambiato, e ogni notte.');
}

function impostaDestinatari() {
  const ui = SpreadsheetApp.getUi();
  const proprieta = PropertiesService.getScriptProperties();
  const attuali = proprieta.getProperty('AVVISI_A') || '';
  const risposta = ui.prompt(
    'Destinatari degli avvisi',
    'Indirizzi separati da virgola. Lascia vuoto per non ricevere email.' +
      (attuali ? '\n\nOra: ' + attuali : ''),
    ui.ButtonSet.OK_CANCEL
  );
  if (risposta.getSelectedButton() !== ui.Button.OK) return;
  proprieta.setProperty('AVVISI_A', risposta.getResponseText().trim());
  proprieta.deleteProperty('AVVISI_ULTIMI');
}

/* --------------------------------------------------------------------------
   Avvii
   -------------------------------------------------------------------------- */
function sincronizzaDalMenu() {
  const ui = SpreadsheetApp.getUi();
  try {
    const { esiti, errori } = sincronizzaSoci();
    ui.alert(
      errori.length ? 'Sincronizzazione da sistemare' : 'Soci sincronizzati',
      esiti.map(descriviEsito).concat(errori.map((e) => e.anno + ', NON sincronizzata: ' + e.messaggio)).join('\n\n'),
      ui.ButtonSet.OK
    );
  } catch (errore) {
    ui.alert('Sincronizzazione non riuscita', String(errore.message || errore), ui.ButtonSet.OK);
  }
}

/* A ogni modifica di una scheda TESSERATI. Aspetta venti secondi e parte solo
   se nel frattempo non ci sono state altre modifiche: così una riga compilata
   cella per cella produce una sola sincronizzazione. */
function alModifica(e) {
  if (!e || !e.range || !SCHEDA_SOCI.test(e.range.getSheet().getName())) return;
  const memoria = CacheService.getScriptCache();
  const segno = String(Date.now()) + Math.random();
  memoria.put('ultima_modifica', segno, 120);
  Utilities.sleep(20000);
  if (memoria.get('ultima_modifica') !== segno) return;
  // Un errore qui può essere una riga ancora a metà: se resta, lo segnala
  // il giro dei dieci minuti
  sincronizzaSoci(true);
}

/* Le righe scritte dalla web app delle iscrizioni (numero di tessera,
   pagamento) arrivano sul sito da qui. Manda solo le schede cambiate. */
function ogniDieciMinuti() {
  segnalaErrori(sincronizzaSoci(true), false);
}

function ogniNotte() {
  const esito = sincronizzaSoci();
  segnalaErrori(esito, true);
  mandaAvvisi(esito.esiti);
}

/* --------------------------------------------------------------------------
   Sincronizzazione
   -------------------------------------------------------------------------- */

/* Restituisce { esiti, errori, provate }: una scheda con un errore non ferma le
   altre. Con soloCambiate salta quelle uguali all'ultima volta (l'impronta
   delle righe sta nelle proprietà dello script). */
function sincronizzaSoci(soloCambiate) {
  const proprieta = PropertiesService.getScriptProperties();
  const chiave = proprieta.getProperty('CHIAVE');
  if (!chiave) throw new Error('Il foglio non è collegato: usa Cortoteca → Collega al sito.');

  // Un giro alla volta: due insieme potrebbero scrivere prima il nuovo e poi
  // il vecchio
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    if (soloCambiate) return { esiti: [], errori: [], provate: [] };
    throw new Error('Un\'altra sincronizzazione è in corso: riprova fra un minuto.');
  }
  try {
    const quest = new Date().getFullYear();
    const esito = { esiti: [], errori: [], provate: [] };
    let conRighe = 0;

    SpreadsheetApp.getActive().getSheets().forEach((scheda) => {
      const trovato = scheda.getName().match(SCHEDA_SOCI);
      if (!trovato) return;
      const anno = Number(trovato[1]);
      if (Math.abs(anno - quest) > 1) return;

      esito.provate.push(anno);
      try {
        const righe = leggiScheda(scheda);
        if (!righe.length) return;
        conRighe += 1;
        const impronta = improntaDi(JSON.stringify(righe));
        if (soloCambiate && proprieta.getProperty('IMPRONTA_' + anno) === impronta) return;
        esito.esiti.push(chiama('sincronizza_soci', { p_chiave: chiave, p_anno: anno, p_righe: righe }));
        proprieta.setProperty('IMPRONTA_' + anno, impronta);
      } catch (errore) {
        console.error(anno + ': ' + errore);
        esito.errori.push({ anno: anno, messaggio: String(errore.message || errore) });
      }
    });

    if (!conRighe && !esito.errori.length) throw new Error('Nessuna scheda "TESSERATI <anno>" con righe da sincronizzare.');
    return esito;
  } finally {
    lock.releaseLock();
  }
}

/* Dice alla gestione e, per email, a chi se ne occupa che una scheda non si
   sincronizza. Un errore vale dal secondo giro di fila (nel primo qualcuno
   può star scrivendo) o subito di notte, e la mail parte una volta sola
   finché il messaggio non cambia. */
function segnalaErrori(esito, subito) {
  const proprieta = PropertiesService.getScriptProperties();
  const daScrivere = [];

  esito.provate.forEach((anno) => {
    const nome = 'ERRORE_' + anno;
    const errore = esito.errori.find((e) => e.anno === anno);
    const prima = JSON.parse(proprieta.getProperty(nome) || 'null');
    if (!errore) {
      if (!prima) return;
      proprieta.deleteProperty(nome);
      // Tornata com'era prima dell'errore: l'impronta è uguale e il giro la
      // salta, ma il sito mostra ancora l'errore. La si rimanda al prossimo
      if (!esito.esiti.some((e) => e.anno === anno)) proprieta.deleteProperty('IMPRONTA_' + anno);
      return;
    }
    const stesso = prima && prima.messaggio === errore.messaggio;
    const ora = { messaggio: errore.messaggio, detto: Boolean(stesso && prima.detto) };
    if (!ora.detto && (stesso || subito)) {
      ora.detto = true;
      daScrivere.push(errore);
      try {
        chiama('segnala_errore_sync', {
          p_chiave: proprieta.getProperty('CHIAVE'), p_anno: anno, p_messaggio: errore.messaggio
        });
      } catch (e) {
        console.error('Errore non segnalato al sito: ' + e); // resta la mail
      }
    }
    proprieta.setProperty(nome, JSON.stringify(ora));
  });

  if (!daScrivere.length) return;
  const destinatari = (proprieta.getProperty('AVVISI_A') || '').trim() || Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(
    destinatari,
    'Libro soci: una scheda non si sincronizza col sito',
    daScrivere.map((e) => 'TESSERATI ' + e.anno + ': ' + e.messaggio).join('\n\n') +
      '\n\nFinché non è a posto, sul sito i soci di quella scheda restano com\'erano: chi si iscrive o rinnova adesso non risulta in regola. ' +
      'Corretto il foglio, si riaggiorna da solo in pochi minuti.\n\n' + SpreadsheetApp.getActive().getUrl() + '\n'
  );
}

function leggiScheda(scheda) {
  // Valori come appaiono a video: numeri di tessera con gli zeri, date gg/mm/aaaa
  const valori = scheda.getDataRange().getDisplayValues();
  const intestazioni = valori[0].map((v) => v.trim());

  const posizione = {};
  Object.keys(COLONNE).forEach((campo) => {
    posizione[campo] = intestazioni.indexOf(COLONNE[campo]);
    if (posizione[campo] < 0) {
      throw new Error('Nella scheda "' + scheda.getName() + '" manca la colonna "' + COLONNE[campo] + '".');
    }
  });

  const righe = valori.slice(1)
    .map((riga) => ({
      numero: riga[posizione.numero].trim(),
      nome: riga[posizione.nome].trim(),
      email: riga[posizione.email].trim(),
      pagato: /^s[iì]$/i.test(riga[posizione.pagato].trim()),
      data_pagamento: dataIso(riga[posizione.data_pagamento]),
      data_tesseramento: dataIso(riga[posizione.data_tesseramento])
    }))
    .filter((riga) => riga.numero && riga.nome);

  // Un numero di tessera ripetuto farebbe sparire un socio nel database (la
  // chiave è anno + numero): meglio fermarsi e dirlo (17 novembre 2026)
  const visti = {};
  righe.forEach((riga) => {
    if (visti[riga.numero]) {
      throw new Error('Nella scheda "' + scheda.getName() + '" il numero ' + riga.numero + ' compare due volte ('
        + visti[riga.numero] + ', ' + riga.nome + '): correggilo e risincronizza.');
    }
    visti[riga.numero] = riga.nome;
  });
  return righe;
}

/* "24/12/2025" → "2025-12-24"; qualsiasi altra cosa → vuoto */
function dataIso(testo) {
  const parti = String(testo).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!parti) return '';
  return parti[3] + '-' + parti[2].padStart(2, '0') + '-' + parti[1].padStart(2, '0');
}

function chiama(funzione, corpo) {
  const risposta = UrlFetchApp.fetch(SITO_URL + '/rest/v1/rpc/' + funzione, {
    method: 'post',
    contentType: 'application/json',
    headers: { apikey: SITO_CHIAVE_PUBBLICA },
    payload: JSON.stringify(corpo),
    muteHttpExceptions: true
  });
  const testo = risposta.getContentText();
  if (risposta.getResponseCode() >= 300) {
    let messaggio = testo;
    try { messaggio = JSON.parse(testo).message || testo; } catch (e) { /* risposta non JSON */ }
    throw new Error('Il sito ha risposto ' + risposta.getResponseCode() + ': ' + messaggio);
  }
  return JSON.parse(testo);
}

function descriviEsito(esito) {
  const righe = [esito.anno + ': ' + esito.righe + ' soci aggiornati.'];
  if (esito.rimossi) righe.push(esito.rimossi + ' non più presenti nel foglio.');
  if (esito.senza_email && esito.senza_email.length) {
    righe.push('Senza email (non possono ricevere il collegamento): ' + esito.senza_email.join(', ') + '.');
  }
  return righe.join('\n');
}

/* --------------------------------------------------------------------------
   Avvisi al direttivo: un'email solo quando l'elenco cambia
   -------------------------------------------------------------------------- */
function mandaAvvisi(esiti) {
  const proprieta = PropertiesService.getScriptProperties();
  const destinatari = (proprieta.getProperty('AVVISI_A') || '').trim();
  if (!destinatari) return;

  const avvisi = chiama('avvisi_per_foglio', { p_chiave: proprieta.getProperty('CHIAVE') });
  const sezioni = [];

  const elenco = (titolo, voci, scrivi) => {
    if (voci && voci.length) sezioni.push(titolo + '\n' + voci.map((v) => '  - ' + scrivi(v)).join('\n'));
  };

  elenco('Proposte da rivedere:', avvisi.proposte_in_attesa, (v) => v.titolo || 'senza titolo');
  elenco('Opere online di soci non in regola con la quota:', avvisi.non_in_regola, (v) => v.titolo + ' (' + v.socio + ')');
  elenco('Opere da ripubblicare, il socio ha rinnovato:', avvisi.da_ripubblicare, (v) => v.titolo + ' (' + v.socio + ')');
  elenco('Opere online senza licenza registrata:', avvisi.senza_licenza, (v) => v.titolo + (v.socio ? ' (' + v.socio + ')' : ''));
  elenco('Licenze revocate negli ultimi 30 giorni:', avvisi.revoche_recenti, (v) => v.titolo + ' (' + v.socio + ')');
  (esiti || []).forEach((esito) => {
    elenco('Soci ' + esito.anno + ' senza email nel foglio:', esito.senza_email, (v) => v);
  });

  const testo = sezioni.join('\n\n');
  const firma = esadecimale(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, testo));
  if (!testo || proprieta.getProperty('AVVISI_ULTIMI') === firma) return;

  MailApp.sendEmail(
    destinatari,
    'Cortoteca: cose da sistemare',
    testo + '\n\nSi sistemano da https://cdlaps.com/gestione.html\n'
  );
  proprieta.setProperty('AVVISI_ULTIMI', firma);
}

function improntaDi(testo) {
  return esadecimale(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, testo, Utilities.Charset.UTF_8));
}

function esadecimale(byte) {
  return byte.map((b) => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}
