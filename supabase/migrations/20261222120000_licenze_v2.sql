-- ==========================================================================
-- TESTI DELLA CORTOTECA, VERSIONE 2 — la licenza per lo streaming e
-- l'autorizzazione per la sola scheda. Generata da
-- supabase/licenze/cortoteca-v2.txt e cortoteca-scheda-v2.txt: file e database
-- devono restare uguali. Le versioni 1 restano, ma nessuno le ha mai firmate.
--
-- Che cosa cambia: si entra nell'area socio con la password (art. 10); i casi
-- in cui CDL nasconde un'opera sono scritti qui, senza rimandare a un
-- regolamento non ancora adottato (art. 7). Solo per lo streaming: i video non
-- in elenco (art. 1), il video su un canale che non è di CDL (art. 6 e 8 g) e
-- i festival che chiedono un'opera mai diffusa online (art. 8 e).
-- ==========================================================================

insert into public.testi_licenza (versione, tipo, testo, sha256)
select v.versione, v.tipo, v.testo, encode(sha256(convert_to(v.testo, 'UTF8')), 'hex')
from (values
('2', 'streaming', $licenza$LICENZA PER LA PUBBLICAZIONE IN CORTOTECA
Versione 2

Questa licenza è un accordo fra chi la accetta (il «Concedente») e CDL APS, associazione di promozione sociale con sede in Viale Laurana 13, 47921 Rimini, codice fiscale 91200080405 («CDL»). Riguarda il cortometraggio descritto nella proposta a cui l'accettazione è unita (l'«Opera»).

1. Che cosa autorizza
Il Concedente autorizza CDL a pubblicare l'Opera nella Cortoteca, la sezione del sito cdlaps.com dedicata ai cortometraggi dei soci. In concreto CDL può:
a) mettere l'Opera a disposizione del pubblico, in modo che chiunque possa vederla in streaming quando vuole, mostrando nel sito il video caricato su YouTube o su Vimeo dal Concedente, o da altri con il suo accordo;
b) se il Concedente lo chiede, caricare il file dell'Opera sul canale YouTube o Vimeo di CDL, come video non in elenco, e mostrarlo nel sito allo stesso modo;
c) riprodurre l'Opera nella sola misura tecnicamente necessaria ai punti a) e b);
d) pubblicare nella scheda dell'Opera il titolo, i testi, i crediti e il fotogramma forniti dal Concedente.
Il video può essere pubblico oppure non in elenco, cioè raggiungibile solo da chi ne ha il collegamento. Se non è in elenco, il Concedente sa e accetta che, con la pubblicazione in Cortoteca, chiunque visiti il sito può vederlo e può risalire al suo collegamento su YouTube o su Vimeo, aprirlo lì e condividerlo. CDL non chiede di renderlo pubblico e non controlla l'uso che altri fanno del collegamento fuori dal sito.

2. Che cosa non autorizza
Ogni diritto non elencato all'articolo 1 resta al Concedente. CDL non può far scaricare l'Opera, proiettarla in pubblico, iscriverla a festival, cederla o concederla a terzi, né usarla a fini commerciali. Per ogni altro uso serve un accordo scritto a parte.

3. Uso promozionale
Solo se il Concedente lo autorizza con la casella dedicata, CDL può usare il fotogramma ed estratti dell'Opera non più lunghi di 30 secondi sui propri canali social e nei propri materiali, per far conoscere l'Opera e la Cortoteca, indicando sempre il titolo e la regia. Il Concedente può ritirare questa autorizzazione in ogni momento, anche lasciando l'Opera in Cortoteca.

4. Caratteri della licenza
La licenza è:
a) non esclusiva: il Concedente resta libero di usare l'Opera e di concederla ad altri;
b) gratuita: nessuna delle parti deve un compenso all'altra. Il Concedente dichiara di scegliere liberamente la gratuità, per far conoscere la propria Opera;
c) valida in tutto il mondo, perché il sito è raggiungibile ovunque;
d) a tempo indeterminato, fino alla revoca.

5. Integrità e crediti
CDL pubblica l'Opera senza tagli, aggiunte o modifiche e indica titolo, regia e crediti come forniti dal Concedente. Corregge gli errori su semplice segnalazione.

6. Revoca
Il Concedente può revocare la licenza in ogni momento e senza dare motivazioni, dalla propria area socio o scrivendo a ciao@cdlaps.com. CDL toglie l'Opera dalla Cortoteca entro 15 giorni dalla revoca; nello stesso termine elimina il video dal proprio canale, se lo aveva caricato a norma dell'articolo 1, lettera b). Il video che sta su un altro canale non dipende da CDL: toglierlo o cambiarne la visibilità spetta a chi gestisce quel canale. Rimuovere il video o renderlo privato ne interrompe la visione in Cortoteca, ma non revoca la licenza.

7. Pubblicazione e rimozione
CDL non è obbligata a pubblicare l'Opera. Può nasconderla o toglierla quando riceve una contestazione, quando il Concedente non rinnova la quota associativa, quando il video non è più disponibile o non si può più mostrare nel sito, o quando l'Opera risulta contraria alla legge o allo statuto di CDL. In ogni caso ne informa il Concedente.

8. Dichiarazioni del Concedente
Il Concedente dichiara che:
a) ha organizzato la produzione dell'Opera, oppure agisce con il consenso scritto di chi l'ha prodotta e di ogni altro coproduttore;
b) gli autori del soggetto, della sceneggiatura, della regia e delle musiche sono d'accordo con la pubblicazione dell'Opera in streaming;
c) per le musiche presenti nell'Opera dispone delle autorizzazioni necessarie alla diffusione online, e ha indicato nel questionario se gli autori sono iscritti a una società di gestione dei diritti (per esempio SIAE o Soundreef);
d) gli interpreti e le persone riconoscibili nell'Opera hanno acconsentito per iscritto alla sua diffusione online; per i minori hanno acconsentito i genitori o chi ne fa le veci;
e) l'Opera non viola diritti di altri né norme di legge, e non è vincolata da accordi che ne vietano la pubblicazione in Cortoteca, compresi quelli con distributori o con festival che chiedono un'opera mai diffusa online;
f) le risposte date nel questionario sui diritti sono vere. Il questionario fa parte di questa licenza;
g) se il video sta sul canale di un'altra persona o società, chi gestisce il canale è d'accordo che sia mostrato in Cortoteca.

9. Contestazioni
Se un terzo contesta la pubblicazione dell'Opera, CDL ne informa il Concedente e può nascondere l'Opera finché la questione non è chiarita. Se una dichiarazione dell'articolo 8 risulta non vera, il Concedente tiene CDL indenne dalle richieste dei terzi che ne derivano.

10. Come si accetta e come si prova
Il Concedente accetta la licenza online, dopo essere entrato nella propria area socio, a cui accede con la propria email e una password scelta da lui, scrivendo il proprio nome e cognome e spuntando le caselle di accettazione. CDL registra il testo accettato e la sua versione, le risposte al questionario, la data e l'ora, l'indirizzo IP e il tipo di browser. La registrazione non può essere modificata. Il Concedente può rileggere e scaricare in ogni momento, dalla propria area socio, il testo accettato e la ricevuta dell'accettazione.

11. Dati personali
CDL tratta i dati del Concedente e delle persone indicate nei crediti secondo l'informativa pubblicata nella pagina di proposta.

12. Legge applicabile e versioni
La licenza è regolata dalla legge italiana. Per le controversie vale il giudice indicato dalla legge. Se CDL adotta una nuova versione di questo testo, l'Opera resta regolata dalla versione accettata, finché il Concedente non ne accetta un'altra.$licenza$),
('scheda-2', 'scheda', $licenza$AUTORIZZAZIONE ALLA PUBBLICAZIONE DELLA SCHEDA IN CORTOTECA
Versione scheda-2

Questa autorizzazione è un accordo fra chi la accetta (il «Concedente») e CDL APS, associazione di promozione sociale con sede in Viale Laurana 13, 47921 Rimini, codice fiscale 91200080405 («CDL»). Riguarda il cortometraggio descritto nella proposta a cui l'accettazione è unita (l'«Opera»). Vale quando l'Opera non si può guardare in Cortoteca: per renderla visibile in streaming il Concedente accetta a parte la Licenza per la pubblicazione in Cortoteca.

1. Che cosa autorizza
Il Concedente autorizza CDL a pubblicare nella Cortoteca, la sezione del sito cdlaps.com dedicata ai cortometraggi dei soci, una scheda dell'Opera con:
a) il titolo, anche nella grafica o nel carattere tipografico forniti dal Concedente;
b) la sinossi, la tagline e le note di regia;
c) i crediti di troupe e cast;
d) il fotogramma.
CDL non pubblica e non diffonde l'Opera.

2. Che cosa non autorizza
Ogni diritto non elencato all'articolo 1 resta al Concedente. CDL non può usare i materiali della scheda fuori dalla Cortoteca, cederli a terzi né usarli a fini commerciali, salvo quanto previsto all'articolo 3. Per ogni altro uso serve un accordo scritto a parte.

3. Uso promozionale
Solo se il Concedente lo autorizza con la casella dedicata, CDL può usare il fotogramma e il titolo sui propri canali social e nei propri materiali, per far conoscere l'Opera e la Cortoteca, indicando sempre il titolo e la regia. Il Concedente può ritirare questa autorizzazione in ogni momento, anche lasciando la scheda in Cortoteca.

4. Caratteri dell'autorizzazione
L'autorizzazione è:
a) non esclusiva: il Concedente resta libero di usare i materiali e di concederli ad altri;
b) gratuita: nessuna delle parti deve un compenso all'altra. Il Concedente dichiara di scegliere liberamente la gratuità, per far conoscere la propria Opera;
c) valida in tutto il mondo, perché il sito è raggiungibile ovunque;
d) a tempo indeterminato, fino alla revoca.

5. Integrità e crediti
CDL pubblica i materiali come forniti dal Concedente. Può solo ridimensionarli, ritagliarli o convertirli nel formato necessario alla corretta visualizzazione nel sito, senza alterarne il contenuto. Indica titolo, regia e crediti come forniti dal Concedente e corregge gli errori su semplice segnalazione.

6. Revoca
Il Concedente può revocare l'autorizzazione in ogni momento e senza dare motivazioni, dalla propria area socio o scrivendo a ciao@cdlaps.com. CDL toglie la scheda dalla Cortoteca entro 15 giorni dalla revoca.

7. Pubblicazione e rimozione
CDL non è obbligata a pubblicare la scheda. Può nasconderla o toglierla quando riceve una contestazione, quando il Concedente non rinnova la quota associativa, o quando la scheda risulta contraria alla legge o allo statuto di CDL. In ogni caso ne informa il Concedente.

8. Dichiarazioni del Concedente
Il Concedente dichiara che:
a) ha organizzato la produzione dell'Opera, oppure agisce con il consenso scritto di chi l'ha prodotta e di ogni altro coproduttore;
b) gli autori dei testi, del fotogramma e della grafica del titolo sono d'accordo con la loro pubblicazione nella scheda;
c) se fornisce il file di un carattere tipografico, la sua licenza ne consente l'uso su un sito web;
d) le persone riconoscibili nel fotogramma hanno acconsentito alla sua pubblicazione; per i minori hanno acconsentito i genitori o chi ne fa le veci;
e) i materiali non violano diritti di altri né norme di legge, e nessun accordo ne vieta la pubblicazione in Cortoteca;
f) le risposte date nel questionario sono vere. Il questionario fa parte di questa autorizzazione.

9. Contestazioni
Se un terzo contesta la pubblicazione della scheda, CDL ne informa il Concedente e può nasconderla finché la questione non è chiarita. Se una dichiarazione dell'articolo 8 risulta non vera, il Concedente tiene CDL indenne dalle richieste dei terzi che ne derivano.

10. Come si accetta e come si prova
Il Concedente accetta l'autorizzazione online, dopo essere entrato nella propria area socio, a cui accede con la propria email e una password scelta da lui, scrivendo il proprio nome e cognome e spuntando le caselle di accettazione. CDL registra il testo accettato e la sua versione, le risposte al questionario, la data e l'ora, l'indirizzo IP e il tipo di browser. La registrazione non può essere modificata. Il Concedente può rileggere e scaricare in ogni momento, dalla propria area socio, il testo accettato e la ricevuta dell'accettazione.

11. Dati personali
CDL tratta i dati del Concedente e delle persone indicate nei crediti secondo l'informativa pubblicata nella pagina di proposta.

12. Legge applicabile e versioni
L'autorizzazione è regolata dalla legge italiana. Per le controversie vale il giudice indicato dalla legge. Se CDL adotta una nuova versione di questo testo, la scheda resta regolata dalla versione accettata, finché il Concedente non ne accetta un'altra. Se il Concedente accetta anche la Licenza per la pubblicazione in Cortoteca per la stessa Opera, da quel momento la scheda è regolata anche da quella.$licenza$)
) as v (versione, tipo, testo);
