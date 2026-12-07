/* ==========================================================================
   L'ANTEPRIMA DI UN EVENTO COMPOSTO DAL DATABASE (/eventi/<codice>)

   La pagina è evento.html, uguale per tutti gli eventi: il contenuto lo
   compone il JavaScript nel browser. WhatsApp, Instagram, Facebook e i
   motori di ricerca leggono però l'HTML così com'è arriva: questa funzione,
   che Netlify esegue prima di servire la pagina (netlify.toml), ci scrive
   titolo, descrizione, indirizzo e immagine dell'evento.

   Legge l'evento con la chiave pubblica, come il sito (dati.js): solo gli
   eventi pubblicati, solo le colonne pubbliche. Se il database non risponde
   in tempo la pagina arriva lo stesso, con l'anteprima generica; se
   l'evento non c'è, la pagina dice "Evento non trovato" con lo stato 404.
   ========================================================================== */

const SUPABASE_URL = 'https://rsspmqhhrykbmrkmwqcg.supabase.co';
const SUPABASE_CHIAVE = 'sb_publishable_GL627ST9nccoDrMVDhsxAQ_dUpRdVmh';
const SITO = 'https://cdlaps.com';
const ATTESA = 2500; // ms: oltre, la pagina parte con l'anteprima generica

const esc = (testo) => String(testo ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Il testo dell'anteprima: la descrizione dell'evento, senza le regole del
// modello (**grassetto**, _corsivo_), al massimo 300 caratteri
function descrizione(evento) {
  const testo = (evento.descrizione || evento.riassunto || '').replace(/\*\*|(^|\s)_|_(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim();
  return testo.length > 300 ? testo.slice(0, 297).replace(/\s+\S*$/, '') + '…' : testo;
}

// L'immagine: la copertina (nello spazio immagini o una copia nel sito)
function immagine(evento) {
  const percorso = evento.copertina || evento.miniatura || '';
  if (/^assets\/img\/[a-z0-9/._-]+$/i.test(percorso)) return `${SITO}/${percorso}`;
  if (/^eventi\/[a-z0-9/._-]+$/i.test(percorso)) return `${SUPABASE_URL}/storage/v1/object/public/immagini/${percorso}`;
  return null;
}

// Sostituisce il contenuto di un <meta> (per property o name) già nella pagina
function meta(html, attributo, nome, valore) {
  const tag = new RegExp(`<meta ${attributo}="${nome}" content="[^"]*">`);
  return html.replace(tag, `<meta ${attributo}="${nome}" content="${esc(valore)}">`);
}

export default async (request, context) => {
  const risposta = await context.next();
  const codice = (/^\/eventi\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(new URL(request.url).pathname) || [])[1];
  if (!codice || !risposta.ok || !(risposta.headers.get('content-type') || '').includes('text/html')) return risposta;

  let eventi;
  try {
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/eventi?select=codice,titolo,descrizione,riassunto,copertina,miniatura&pubblicato=eq.true&codice=eq.${codice}`,
      { headers: { apikey: SUPABASE_CHIAVE }, signal: AbortSignal.timeout(ATTESA) },
    );
    if (!r.ok) return risposta;
    eventi = await r.json();
  } catch {
    return risposta;
  }

  const intestazioni = new Headers(risposta.headers);
  intestazioni.delete('content-length');
  // la pagina cambia con l'evento: l'etag di evento.html non vale più
  intestazioni.delete('etag');
  let html = await risposta.text();
  const evento = Array.isArray(eventi) && eventi.find((e) => e.codice === codice);
  if (!evento) return new Response(html, { status: 404, headers: intestazioni });

  const titolo = evento.titolo;
  const testo = descrizione(evento);
  const foto = immagine(evento);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(titolo)} – CDL APS</title>`);
  html = meta(html, 'property', 'og:title', titolo);
  html = meta(html, 'property', 'og:url', `${SITO}/eventi/${codice}`);
  if (testo) {
    html = meta(html, 'name', 'description', testo);
    html = meta(html, 'property', 'og:description', testo);
  }
  if (foto) {
    html = meta(html, 'property', 'og:image', foto);
    html = meta(html, 'property', 'og:image:alt', `${titolo}: la copertina`);
    // le misure dell'immagine generica non valgono per la copertina
    html = html.replace(/\s*<meta property="og:image:(width|height)" content="[^"]*">/g, '');
  }
  return new Response(html, { status: 200, headers: intestazioni });
};
