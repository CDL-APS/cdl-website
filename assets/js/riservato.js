/* ==========================================================================
   RISERVATO — ciò che condividono le due pagine con accesso: gestione.html
   (redattori) e area-socio.html (soci). Va caricato dopo dati.js e prima dello
   script della pagina.

   Usa da dati.js: SUPABASE_URL, SUPABASE_CHIAVE, esc.
   ========================================================================== */

const LATO_MASSIMO_IMMAGINE = 2000; // px, lato lungo
const QUALITA_JPEG = 0.85;

/* Quanto può pesare un file scelto. Le foto si alleggeriscono da sole
   (ridimensiona), quindi il limite è largo: serve a non bloccare il browser.
   I PNG senza fondo (titoli, loghi, lettering) e i caratteri si caricano
   come sono, e chi apre il sito li scarica interi. */
const PESO_MASSIMO_FOTO = 25e6;
const PESO_MASSIMO_TITOLO = 1.5e6;

function pesoLeggibile(byte) {
  return (byte / 1e6).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + ' MB';
}

function controllaFoto(file) {
  if (file.size > PESO_MASSIMO_FOTO) {
    throw new Error(`L'immagine pesa ${pesoLeggibile(file.size)}: il massimo è ${pesoLeggibile(PESO_MASSIMO_FOTO)}.`);
  }
}

function controllaTitolo(file) {
  if (file.size <= PESO_MASSIMO_TITOLO) return;
  const rimedio = /png/i.test(file.type || file.name || '')
    ? 'Esporta il PNG più piccolo: basta una larghezza di 2000 px.'
    : 'Se è un carattere, prova con il formato WOFF2, che pesa meno.';
  throw new Error(`Il file pesa ${pesoLeggibile(file.size)}: il massimo è ${pesoLeggibile(PESO_MASSIMO_TITOLO)}. ${rimedio}`);
}

const $ = (id) => document.getElementById(id);

/* Client di Supabase. Le due pagine tengono sessioni separate nel browser
   (chiaveSessione diversa): aprire un collegamento da socio non chiude la
   sessione di gestione, e viceversa. */
function creaClient(chiaveSessione) {
  const opzioni = chiaveSessione ? { auth: { storageKey: chiaveSessione } } : {};
  return supabase.createClient(SUPABASE_URL, SUPABASE_CHIAVE, opzioni);
}

/* --------------------------------------------------------------------------
   Viste e messaggi
   -------------------------------------------------------------------------- */
function mostraVista(nome) {
  document.querySelectorAll('[data-vista]').forEach((v) => {
    v.hidden = v.dataset.vista !== nome;
  });
  window.scrollTo(0, 0);
}

/* Il messaggio in cima alla pagina. Con un collegamento ({ testo, indirizzo })
   mostra anche il suo tasto e resta finché non si passa ad altro. */
let timerAvviso;
function avviso(testo, errore = false, collegamento = null) {
  const el = $('avviso');
  el.textContent = testo;
  if (collegamento) {
    const tasto = document.createElement('a');
    tasto.className = 'btn';
    tasto.href = collegamento.indirizzo;
    tasto.textContent = collegamento.testo;
    el.append(tasto);
  }
  el.classList.toggle('g-avviso--tasto', Boolean(collegamento));
  el.classList.toggle('g-avviso--errore', errore);
  el.hidden = false;
  clearTimeout(timerAvviso);
  if (!errore && !collegamento) timerAvviso = setTimeout(() => { el.hidden = true; }, 5000);
}

function nascondiAvviso() {
  $('avviso').hidden = true;
}

/* Errori del database tradotti in qualcosa di comprensibile. Le funzioni
   della Cortoteca sollevano già messaggi in italiano: quelli passano così. */
function messaggioErrore(errore) {
  if (!errore) return 'Errore sconosciuto';
  const testo = errore.message || String(errore);
  if (errore.code === '23505') return 'Esiste già un elemento con questo codice: scegline un altro.';
  if (errore.code === '23514') return 'Un campo non è valido: controlla codice, anno e date.';
  if (errore.code === '42501') {
    return /permission denied|row-level security/i.test(testo)
      ? 'Non hai i permessi per questa modifica.'
      : testo;
  }
  if (/fetch|network/i.test(testo)) return 'Connessione non riuscita: riprova.';
  return testo;
}

/* --------------------------------------------------------------------------
   Date e codici
   -------------------------------------------------------------------------- */
function formattaData(iso) {
  if (!iso) return '';
  const data = iso.length <= 10 ? new Date(iso + 'T12:00:00') : new Date(iso);
  return data.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formattaDataOra(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('it-IT', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

/* Codice per l'indirizzo, dal titolo: "Quarto Livello" → "quarto-livello" */
function codiceDaTitolo(titolo) {
  return titolo
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* --------------------------------------------------------------------------
   Immagini
   -------------------------------------------------------------------------- */

/* Ridimensiona a LATO_MASSIMO_IMMAGINE e converte in JPEG: le foto da
   telefono superano facilmente il limite di 5 MB degli spazi di Supabase */
async function ridimensiona(file) {
  controllaFoto(file);
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`Non riesco a leggere ${file.name ? `"${file.name}"` : "l'immagine"}: usa un file JPEG o PNG.`);
  }
  const scala = Math.min(1, LATO_MASSIMO_IMMAGINE / Math.max(bitmap.width, bitmap.height));
  const tela = document.createElement('canvas');
  tela.width = Math.round(bitmap.width * scala);
  tela.height = Math.round(bitmap.height * scala);
  const ctx = tela.getContext('2d');
  ctx.fillStyle = '#fff'; // le parti trasparenti dei PNG diventano bianche
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.drawImage(bitmap, 0, 0, tela.width, tela.height);
  return new Promise((ok, ko) => {
    tela.toBlob((b) => (b ? ok(b) : ko(new Error('Conversione immagine non riuscita'))), 'image/jpeg', QUALITA_JPEG);
  });
}

/* --------------------------------------------------------------------------
   Licenza e questionario: le stesse etichette servono al socio che risponde
   e al redattore che rilegge
   -------------------------------------------------------------------------- */
const VESTI = {
  produttore: "Ho prodotto io l'opera, da solo",
  coproduttore: "L'ho prodotta con altri, che sono d'accordo per iscritto",
  autorizzato: "Non l'ho prodotta io: ho l'autorizzazione scritta di chi l'ha prodotta"
};

const MUSICHE = {
  nessuna: 'Nessuna musica',
  originale_non_iscritti: 'Originale, di autori non iscritti a società di gestione',
  originale_iscritti: 'Originale, di autori iscritti a SIAE, Soundreef o simili',
  preesistente: "Brani già pubblicati, con licenza che copre l'online",
  libreria: 'Libreria musicale con licenza'
};

const PERSONE_FOTOGRAMMA = {
  nessuna: 'Nessuna persona riconoscibile',
  consenso: 'Persone riconoscibili, che hanno acconsentito',
  minori_consenso: 'Anche minori, con il consenso dei genitori'
};

/* I due tipi di autorizzazione: la licenza completa per lo streaming, o
   quella breve per la sola scheda (titolo, testi, crediti, fotogramma e, se
   c'è, il trailer) */
const TIPI_LICENZA = {
  streaming: { nome: 'la licenza', titolo: 'Licenza', breve: 'licenza per lo streaming' },
  scheda: { nome: "l'autorizzazione", titolo: 'Autorizzazione per la scheda', breve: 'autorizzazione per la sola scheda' }
};

/* Risposte del questionario come righe di testo. Le domande cambiano con il
   tipo: si mostrano quelle a cui il socio ha risposto. */
function descriviRisposte(r) {
  if (!r) return [];
  const righe = [['Veste', VESTI[r.veste] || r.veste]];
  if (r.musica) {
    righe.push(['Musica', r.musica.map((m) => MUSICHE[m] || m).join('; ')]);
    if (r.musica_note) righe.push(['Titoli e autori', r.musica_note]);
  }
  if ('interpreti_consenso' in r) {
    righe.push(['Interpreti e persone riprese', r.interpreti_consenso ? 'Hanno acconsentito per iscritto alla diffusione online' : 'Consenso non dichiarato']);
  }
  if (r.minori) righe.push(['Minori', r.minori === 'si_con_consenso' ? 'Sì, con il consenso scritto dei genitori' : 'No']);
  if (r.persone_fotogramma) righe.push(['Persone riconoscibili', PERSONE_FOTOGRAMMA[r.persone_fotogramma] || r.persone_fotogramma]);
  if (r.derivata) righe.push(['Tratta o ispirata da un\'opera altrui', r.derivata.si ? `Sì — ${r.derivata.dettagli || 'senza dettagli'}` : 'No']);
  if (r.vincoli) righe.push(['Accordi in corso', r.vincoli.si ? `Sì — ${r.vincoli.dettagli || 'senza dettagli'}` : 'No']);
  if ('font_web' in r) righe.push(['Carattere del titolo', r.font_web ? 'La sua licenza consente l\'uso sul web' : 'Non dichiarato']);
  if (r.contenuti_sensibili) righe.push(['Contenuti da segnalare', r.contenuti_sensibili]);
  return righe;
}

/* Punti del questionario su cui il redattore deve fermarsi */
function attenzioniRisposte(r) {
  if (!r) return [];
  const punti = [];
  if (r.veste && r.veste !== 'produttore') punti.push('Non è l\'unico produttore: in caso di dubbio chiedi copia del consenso.');
  if ((r.musica || []).some((m) => m === 'originale_iscritti' || m === 'preesistente')) {
    punti.push('Musica di autori iscritti o già pubblicata: il video deve restare su YouTube o Vimeo.');
  }
  if (r.minori === 'si_con_consenso') punti.push('Ci sono minori.');
  if (r.persone_fotogramma === 'minori_consenso') punti.push('Nel fotogramma ci sono minori.');
  if (r.derivata?.si) punti.push('Opera tratta o ispirata da un\'opera altrui.');
  if (r.vincoli?.si) punti.push('Ci sono accordi in corso su quest\'opera.');
  return punti;
}

/* --------------------------------------------------------------------------
   Che cosa cambia in una scheda corretta: lo stesso confronto serve al
   socio, mentre compila, e al redattore, quando la rilegge. "base" è la
   scheda di partenza (proposte.base), "dati" quella corretta.
   -------------------------------------------------------------------------- */
const VOCI_SCHEDA = {
  titolo: 'Titolo', anno: 'Anno', durata: 'Durata', regista: 'Regia', generi: 'Generi',
  produzione: 'Casa di produzione', tagline: 'Tagline', sinossi: 'Sinossi', note_regia: 'Note di regia',
  fotografia: 'Fotografia', sceneggiatura: 'Sceneggiatura', montaggio: 'Montaggio', produttore: 'Produttore',
  colonna_sonora: 'Colonna sonora', scenografia: 'Scenografia', suono: 'Suono', costumi: 'Costumi',
  altri_ruoli: 'Altri ruoli', interpreti: 'Cast',
  modalita: 'Visione in Cortoteca', video_url: 'Collegamento al video', file_url: 'File del video', trailer_url: 'Trailer',
  fotogramma: 'Fotogramma', titolo_grafico: 'Titolo grafico', letterboxd_url: 'Letterboxd', imdb_url: 'IMDb'
};

/* Una voce come testo, da confrontare e da mostrare. Per le immagini è il
   percorso del file: si confronta, non si mostra. */
function valoreScheda(campo, dati) {
  if (campo === 'titolo_grafico') return dati.titolo_png || dati.titolo_font || '';
  const valore = dati[campo];
  if (campo === 'interpreti') return (valore || []).map((i) => i.nome + (i.ruolo ? ` (${i.ruolo})` : '')).join('\n');
  if (campo === 'altri_ruoli') return (valore || []).map((r) => `${r.ruolo}: ${r.nome}`).join('\n');
  if (campo === 'generi') return (valore || []).join(', ');
  if (campo === 'modalita') return { streaming: 'In streaming', scheda: 'Solo la scheda' }[valore] || '';
  return String(valore ?? '').replace(/\r\n?/g, '\n').trim();
}

/* [{ campo, nome, prima, dopo }] delle sole voci cambiate */
function differenze(base, dati) {
  if (!base) return [];
  return Object.entries(VOCI_SCHEDA)
    .map(([campo, nome]) => ({ campo, nome, prima: valoreScheda(campo, base), dopo: valoreScheda(campo, dati) }))
    .filter((v) => v.prima !== v.dopo)
    .map((v) => (['fotogramma', 'titolo_grafico'].includes(v.campo)
      ? { ...v, prima: v.prima ? 'quello di prima' : '', dopo: v.dopo ? 'un file nuovo' : '' }
      : v));
}

/* Prima e dopo, per gli elenchi delle modifiche */
function primaEDopo(v) {
  return `<span class="r-prima"><b>Prima</b> ${esc(v.prima || 'vuoto')}</span><span class="r-dopo"><b>Dopo</b> ${esc(v.dopo || 'vuoto')}</span>`;
}

/* --------------------------------------------------------------------------
   Modifiche del direttivo al corto di un socio (tabella modifiche_direttivo,
   20261224234000_ok_del_socio.sql): gli stessi nomi e lo stesso "prima e dopo"
   per chi le propone, in gestione, e per chi risponde, nell'area socio. "dati" e
   "prima" hanno le stesse voci, coi nomi delle colonne.
   -------------------------------------------------------------------------- */
const VOCI_MODIFICA = { ...VOCI_SCHEDA, video_url: 'Video', trucco: 'Trucco' };

function vociModifica(dati) {
  return Object.keys(VOCI_MODIFICA).filter((campo) => (campo === 'titolo_grafico'
    ? 'titolo_png' in dati || 'titolo_font' in dati : campo in dati));
}

function nomiModifica(dati) {
  return vociModifica(dati).map((campo) => VOCI_MODIFICA[campo]).join(', ');
}

/* Una voce com'è da una parte: testo, immagine (un percorso dello spazio
   immagini, o un file appena scelto) o il collegamento a un video */
function versioneVoce(etichetta, campo, scheda) {
  const riga = document.createElement('span');
  riga.className = etichetta === 'Prima' ? 'r-prima' : 'r-dopo';
  const nome = document.createElement('b');
  nome.textContent = etichetta;
  riga.append(nome);
  const immagine = campo === 'fotogramma' ? scheda.fotogramma : campo === 'titolo_grafico' ? scheda.titolo_png : null;
  if (immagine) {
    const img = document.createElement('img');
    img.className = campo === 'fotogramma' ? 'r-foto' : 'r-titolo';
    img.alt = `${VOCI_MODIFICA[campo]}, ${etichetta.toLowerCase()}`;
    if (immagine instanceof Blob) img.src = URL.createObjectURL(immagine);
    else {
      const locale = urlImmagineLocale(immagine);
      img.onerror = () => { img.onerror = null; if (locale) img.src = locale; };
      img.src = urlImmagine(immagine);
    }
    riga.append(img);
    return riga;
  }
  if (campo === 'titolo_grafico' && scheda.titolo_font) {
    riga.append('un carattere tipografico');
    return riga;
  }
  const testo = valoreScheda(campo, scheda);
  const indirizzo = /_url$/.test(campo) && indirizzoSicuro(testo);
  if (indirizzo) {
    const a = document.createElement('a');
    a.href = indirizzo;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = testo;
    riga.append(a);
  } else riga.append(testo || 'vuoto');
  return riga;
}

/* Le righe di un <ul class="r-voci"> */
function elencoVoci(prima, dati) {
  return vociModifica(dati).map((campo) => {
    const li = document.createElement('li');
    const nome = document.createElement('b');
    nome.textContent = VOCI_MODIFICA[campo];
    li.append(nome, versioneVoce('Prima', campo, prima), versioneVoce('Dopo', campo, dati));
    return li;
  });
}

/* La modifica di un corto pubblicato chiede una firma solo se cambia il
   video, se dalla sola scheda si passa allo streaming o se il trailer è
   nuovo. La regola che conta è nel database (privato.serve_firma): qui la
   stessa, per il modulo. */
function serveFirma(base, dati) {
  const video = (dati.video_url || '').trim();
  const trailer = (dati.trailer_url || '').trim();
  if (dati.modalita === 'scheda') return Boolean(trailer && trailer !== (base?.trailer_url || '').trim());
  return dati.modalita === 'streaming' && (
    base?.modalita !== 'streaming'
    || Boolean((dati.file_url || '').trim())
    || Boolean(video && video !== (base?.video_url || '').trim())
  );
}

/* Perché una licenza non è più attiva (licenze.motivo_chiusura) */
function chiusuraLicenza(licenza) {
  return {
    sostituita: 'Sostituita da una nuova accettazione',
    rifiutata: 'Chiusa con la proposta non accolta',
    ritirata: 'Chiusa col ritiro della proposta',
    ripresa: 'Chiusa per modificare la proposta'
  }[licenza.motivo_chiusura] || 'Revocata';
}

/* Testo della ricevuta che il socio scarica e il redattore può rileggere */
function testoRicevuta(licenza, testoLicenza) {
  const tipo = TIPI_LICENZA[licenza.tipo] || TIPI_LICENZA.streaming;
  const risposte = descriviRisposte(licenza.risposte).map(([k, v]) => `  ${k}: ${v}`).join('\n');
  return [
    'RICEVUTA DI ACCETTAZIONE — Cortoteca di CDL APS',
    '',
    `Registrazione n. ${licenza.id}`,
    `Tipo: ${tipo.breve}`,
    `Opera: ${licenza.titolo_opera}`,
    `Concedente: ${licenza.nome_dichiarato} (${licenza.email})` +
      (licenza.numero_tessera ? `, tessera n. ${licenza.numero_tessera} del ${licenza.anno_tessera}` : ''),
    `Accettata il: ${formattaDataOra(licenza.accettata_il)}`,
    `Testo accettato: versione ${licenza.versione_testo}`,
    `Impronta SHA-256 del testo: ${licenza.sha256_testo}`,
    licenza.trailer_url ? `Trailer: ${licenza.trailer_url}` : null,
    `Uso promozionale (art. 3): ${licenza.uso_promozionale ? 'autorizzato' : 'non autorizzato'}`,
    licenza.revocata_il ? `${chiusuraLicenza(licenza).toUpperCase()} il: ${formattaDataOra(licenza.revocata_il)}` : null,
    '',
    'Risposte al questionario sui diritti:',
    risposte,
    '',
    '------------------------------------------------------------',
    '',
    testoLicenza || '(testo non disponibile)',
    ''
  ].filter((riga) => riga !== null).join('\n');
}

function scaricaTesto(nomeFile, testo) {
  const indirizzo = URL.createObjectURL(new Blob([testo], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = indirizzo;
  a.download = nomeFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(indirizzo), 1000);
}

/* --------------------------------------------------------------------------
   Righe ripetibili (cast, altri ruoli della troupe): si aggiungono, si
   spostano e si tolgono. Ogni elenco ha il suo <ol> e il suo <template>
   nella pagina, con un campo [data-nome] e uno [data-ruolo].
   -------------------------------------------------------------------------- */
function aggiungiRiga(modello, contenitore, valori = {}, alCambio = () => {}) {
  const riga = $(modello).content.firstElementChild.cloneNode(true);
  riga.querySelector('[data-nome]').value = valori.nome || '';
  riga.querySelector('[data-ruolo]').value = valori.ruolo || '';
  riga.querySelector('[data-su]').onclick = () => {
    if (riga.previousElementSibling) riga.parentNode.insertBefore(riga, riga.previousElementSibling);
    alCambio();
  };
  riga.querySelector('[data-giu]').onclick = () => {
    if (riga.nextElementSibling) riga.parentNode.insertBefore(riga.nextElementSibling, riga);
    alCambio();
  };
  riga.querySelector('[data-togli]').onclick = () => {
    riga.remove();
    alCambio();
  };
  $(contenitore).appendChild(riga);
  return riga;
}

function leggiRighe(contenitore) {
  return [...$(contenitore).children].map((riga) => ({
    nome: riga.querySelector('[data-nome]').value.trim(),
    ruolo: riga.querySelector('[data-ruolo]').value.trim() || null
  }));
}

/* Cast: <ol id="interpreti"> e <template id="modello-interprete"> */
function aggiungiInterprete(interprete = {}, alCambio) {
  return aggiungiRiga('modello-interprete', 'interpreti', interprete, alCambio);
}

function leggiInterpreti() {
  return leggiRighe('interpreti').filter((i) => i.nome);
}

/* Altri ruoli: <ol id="altri-ruoli"> e <template id="modello-ruolo">.
   Si tengono solo le righe con ruolo e nome. */
function aggiungiRuolo(voce = {}, alCambio) {
  return aggiungiRiga('modello-ruolo', 'altri-ruoli', voce, alCambio);
}

function leggiRuoli() {
  return leggiRighe('altri-ruoli').filter((r) => r.nome && r.ruolo);
}

/* --------------------------------------------------------------------------
   File del titolo: un PNG o un carattere tipografico, caricati come sono
   -------------------------------------------------------------------------- */
const TIPI_FONT = { ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' };

/* { tipo: 'png' | 'font', estensione, mime } oppure un errore leggibile */
function riconosciFileTitolo(file) {
  const estensione = (file.name.split('.').pop() || '').toLowerCase();
  const png = estensione === 'png' || file.type === 'image/png';
  if (!png && !TIPI_FONT[estensione]) throw new Error('Serve un PNG oppure un carattere TTF, OTF, WOFF o WOFF2.');
  controllaTitolo(file);
  return png
    ? { tipo: 'png', estensione: 'png', mime: 'image/png' }
    : { tipo: 'font', estensione, mime: TIPI_FONT[estensione] };
}

/* Estensione di un percorso salvato, per ricaricare il file con il tipo giusto */
function mimeDaPercorso(percorso) {
  const estensione = (percorso.split('.').pop() || '').toLowerCase();
  return estensione === 'png' ? 'image/png' : TIPI_FONT[estensione] || 'application/octet-stream';
}
