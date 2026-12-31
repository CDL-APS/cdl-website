/* ==========================================================================
   COPIA DI SICUREZZA del database e delle immagini del sito, ogni notte, nel
   Drive di ciao@.

   È un progetto a sé: script.google.com → Nuovo progetto, con l'account
   ciao@; si incolla questo file e si lancia "installa". Installa trova la
   cartella "backup database", dovunque sia nel Drive (dopo la si può spostare
   o rinominare: conta il suo id), crea la chiave (che resta qui, nelle proprietà
   dello script), l'avvio di ogni notte, e scrive nel registro l'impronta da
   dare a chi gestisce il database. Come si ripristina: README.md.

   Nella cartella:
   - database/  un file al giorno, database-AAAA-MM-GG.json: gli ultimi 30
     giorni, poi solo quello del primo del mese, per sei mesi;
   - immagini/ e proposte/  i file, copiati una volta sola.

   Se qualcosa non va arriva una mail a chi ha installato lo script.
   ========================================================================== */
const INDIRIZZO = 'https://rsspmqhhrykbmrkmwqcg.supabase.co/functions/v1/copia';
const CARTELLA = 'backup database';
const GIORNI = 30;
const MESI = 6;
const TEMPO_MASSIMO = 4.5 * 60 * 1000; // Google ferma uno script dopo 6 minuti
const FUSO = 'Europe/Rome';

/* ---- Da lanciare a mano ---- */
function installa() {
  const proprieta = PropertiesService.getScriptProperties();
  const trovate = [];
  const cartelle = DriveApp.searchFolders("title contains 'backup' and 'me' in owners and trashed = false");
  while (cartelle.hasNext()) {
    const c = cartelle.next();
    if (c.getName().trim().toLowerCase() === CARTELLA) trovate.push(c);
  }
  if (trovate.length !== 1) {
    throw new Error('Nel Drive ci sono ' + trovate.length + ' cartelle "' + CARTELLA + '": ne serve una sola, di proprietà di questo account.');
  }
  proprieta.setProperty('CARTELLA_ID', trovate[0].getId());

  let chiave = proprieta.getProperty('CHIAVE');
  if (!chiave) {
    chiave = esadecimale(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
      Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Date.now()));
    proprieta.setProperty('CHIAVE', chiave);
  }

  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('copiaNotturna').timeBased().everyDays(1).atHour(3).inTimezone(FUSO).create();

  console.log('Installata. IMPRONTA da comunicare:\n'
    + esadecimale(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, chiave)));
}

/* ---- Ogni notte, o a mano per provarla ---- */
function copiaNotturna() {
  try {
    const esito = copia();
    console.log(esito.testo);
    if (esito.avvisi.length) scrivi('Copia del database: da guardare', esito.avvisi.join('\n') + '\n\n' + esito.testo);
  } catch (errore) {
    scrivi('Copia del database NON riuscita', 'Stanotte la copia di sicurezza del sito non è riuscita.\n\n' + errore.message
      + '\n\nLe copie dei giorni scorsi sono al loro posto.');
    throw errore;
  }
}

function copia() {
  const inizio = Date.now();
  const proprieta = PropertiesService.getScriptProperties();
  const id = proprieta.getProperty('CARTELLA_ID');
  if (!id) throw new Error('Prima lancia "installa".');
  const casa = DriveApp.getFolderById(id);
  const avvisi = [];

  const risposta = UrlFetchApp.fetch(INDIRIZZO, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ chiave: proprieta.getProperty('CHIAVE') }),
    muteHttpExceptions: true
  });
  if (risposta.getResponseCode() !== 200) {
    throw new Error('Il database ha risposto ' + risposta.getResponseCode() + ': ' + risposta.getContentText().slice(0, 300));
  }
  const dati = JSON.parse(risposta.getContentText());
  const file = dati.file;
  delete dati.file;
  if (!dati.tabelle || !dati.tabelle['public.opere'] || !dati.tabelle['public.licenze']) {
    throw new Error('La risposta del database non è completa.');
  }

  // Quante righe rispetto all'ultima volta: se si dimezzano qualcosa è andato perso
  const righe = {};
  Object.keys(dati.tabelle).forEach((t) => { righe[t] = dati.tabelle[t].length; });
  const prima = JSON.parse(proprieta.getProperty('RIGHE') || '{}');
  Object.keys(prima).forEach((t) => {
    if (prima[t] >= 4 && (righe[t] || 0) < prima[t] / 2) {
      avvisi.push('La tabella ' + t + ' è passata da ' + prima[t] + ' a ' + (righe[t] || 0) + ' righe.');
    }
  });

  // Il database
  const cartella = sottocartella(casa, 'database');
  const oggi = Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd');
  const nome = 'database-' + oggi + '.json';
  const nuovo = cartella.createFile(nome, JSON.stringify(dati, null, 1), 'application/json');
  const doppi = cartella.getFilesByName(nome); // rilanciata nello stesso giorno: resta l'ultima
  while (doppi.hasNext()) {
    const f = doppi.next();
    if (f.getId() !== nuovo.getId()) f.setTrashed(true);
  }
  proprieta.setProperty('RIGHE', JSON.stringify(righe));
  sfoltisci(cartella, oggi);

  // I file: solo quelli che mancano
  let copiati = 0;
  let rimasti = 0;
  ['immagini', 'proposte'].forEach((spazio) => {
    const dove = sottocartella(casa, spazio);
    const servono = file.filter((f) => f.spazio === spazio);
    const presenti = {};
    const elenco = dove.getFiles();
    while (elenco.hasNext()) {
      const f = elenco.next();
      presenti[f.getName() + '|' + f.getSize()] = f;
    }
    servono.forEach((f) => {
      const nomeFile = f.nome.replace(/\//g, '__');
      if (presenti[nomeFile + '|' + f.peso]) return;
      if (Date.now() - inizio > TEMPO_MASSIMO) { rimasti++; return; }
      const r = UrlFetchApp.fetch(f.indirizzo, { muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) {
        avvisi.push('Non copiato: ' + spazio + '/' + f.nome + ' (' + r.getResponseCode() + ')');
        return;
      }
      dove.createFile(r.getBlob().setName(nomeFile));
      copiati++;
    });
    // I file di una proposta che il socio ha tolto non si tengono; ma se ne
    // manca più della metà è più facile che si siano persi: non si tocca nulla
    if (spazio === 'proposte') {
      const attesi = {};
      servono.forEach((f) => { attesi[f.nome.replace(/\//g, '__') + '|' + f.peso] = true; });
      const chiavi = Object.keys(presenti);
      const tolti = chiavi.filter((k) => !attesi[k]);
      if (tolti.length && tolti.length <= chiavi.length / 2) tolti.forEach((k) => presenti[k].setTrashed(true));
    }
  });

  const totale = Object.keys(righe).reduce((n, t) => n + righe[t], 0);
  return {
    avvisi: avvisi,
    testo: 'Copia fatta: ' + nome + ', ' + Object.keys(righe).length + ' tabelle, ' + totale + ' righe; file nuovi '
      + copiati + (rimasti ? ', altri ' + rimasti + ' la prossima volta' : '') + '.'
  };
}

/* ---- Aiuti ---- */
// Gli ultimi GIORNI, poi il primo del mese per MESI. Nel cestino, non cancellati
function sfoltisci(cartella, oggi) {
  const giorno = (testo) => Date.UTC(+testo.slice(0, 4), +testo.slice(5, 7) - 1, +testo.slice(8, 10)) / 864e5;
  const elenco = cartella.getFiles();
  while (elenco.hasNext()) {
    const f = elenco.next();
    const m = f.getName().match(/^database-(\d{4}-\d{2}-\d{2})\.json$/);
    if (!m) continue;
    const eta = giorno(oggi) - giorno(m[1]);
    const tieni = eta <= GIORNI || (m[1].slice(8) === '01' && eta <= MESI * 31);
    if (!tieni) f.setTrashed(true);
  }
}

function sottocartella(casa, nome) {
  const trovate = casa.getFoldersByName(nome);
  return trovate.hasNext() ? trovate.next() : casa.createFolder(nome);
}

function scrivi(oggetto, testo) {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), oggetto, testo);
}

function esadecimale(byte) {
  return byte.map((b) => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}
