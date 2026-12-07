// Ricava da una pagina evento scritta a mano i dati del modello
// (modello-evento.js): logo, colore, post Instagram, presentazione e serate.
// Strumento di verifica, non fa parte del sito. Usato il 7 dicembre 2026 per
// portare gli Short Talks nei blocchi (storico/2026-12-07-piano-short-talks.md).
//
// Uso (sito servito su http://localhost:5500, puppeteer-core come per
// gestione-finta.js):
//   NODE_PATH=/tmp/strumenti/node_modules node storico/strumenti/estrai-evento.js short-talks-2.html > estratti.json
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const opere = JSON.parse(fs.readFileSync(require('path').resolve(__dirname, '../../data/opere.json')));
const idOpera = Object.fromEntries(opere.map((o) => [o.codice, o.id]));
const pagine = process.argv.slice(2);
(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  const risultato = {};
  for (const p of pagine) {
    const pg = await b.newPage();
    await pg.goto('http://localhost:5500/' + p, { waitUntil: 'networkidle0' });
    risultato[p.replace('.html', '')] = await pg.evaluate((idOpera) => {
      // testo con le regole del modello: **grassetto**, _corsivo_, [testo](indirizzo), @nome
      const sintassi = (el) => [...el.childNodes].map((n) => {
        if (n.nodeType === 3) return n.textContent.replace(/\s+/g, ' ');
        if (n.nodeType !== 1) return '';
        const t = n.tagName;
        if (t === 'STRONG' || t === 'B') return '**' + sintassi(n) + '**';
        if (t === 'EM' || t === 'I') return '_' + sintassi(n) + '_';
        if (t === 'BR') return '\n';
        if (t === 'SVG' || t === 'svg') return '';
        if (t === 'A') {
          const href = n.getAttribute('href');
          const testo = sintassi(n).trim();
          const ig = /^https:\/\/(www\.)?instagram\.com\/([A-Za-z0-9_.]+)\/?$/.exec(href || '');
          if (ig && testo === '@' + ig[2]) return '@' + ig[2];
          return `[${testo}](${href})`;
        }
        return sintassi(n);
      }).join('');
      const pulito = (s) => s.replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/[ \t]{2,}/g, ' ').trim();
      const main = document.querySelector('main');
      const pres = main.querySelector('.hero .presentazione');
      const presentazione = pres ? [...pres.querySelectorAll(':scope > p, :scope > ul')].map((x) => pulito(sintassi(x))).join('\n\n') : null;
      const marchio = main.querySelector('.hero .marchio-serie');
      const m = marchio && /url\("?(?:https?:\/\/[^/]+)?\/?([^")]+)"?\)/.exec(getComputedStyle(marchio).getPropertyValue('--marchio'));
      const logo = m ? m[1] : null;
      const colore = getComputedStyle(document.body).getPropertyValue('--evento').trim().toLowerCase() || null;
      const voce = (li) => {
        const v = li.querySelector(':scope > .programma-voce');
        const titoloEl = v.querySelector('.programma-titolo');
        const out = { titolo: (titoloEl.querySelector('.sr-only') || titoloEl).textContent.trim() };
        const dati = v.querySelector('.programma-dati');
        if (dati) out.riga = pulito(sintassi(dati));
        const href = v.tagName === 'A' ? v.getAttribute('href') : null;
        const film = href && /opera\.html\?film=([a-z0-9-]+)/.exec(href);
        if (film) out.opera_id = idOpera[film[1]];
        if (href && !film) out.ATTENZIONE_link = href;
        const sotto = li.querySelector(':scope > ol, :scope > ul');
        if (sotto) out.voci = [...sotto.children].map(voce);
        return out;
      };
      const gruppo = (lista, contenitore) => {
        const g = {};
        if (contenitore) {
          const t = contenitore.querySelector(':scope > .programma-gruppo-titolo'); if (t) g.titolo = t.textContent.trim();
          const n = contenitore.querySelector(':scope > .programma-gruppo-nota'); if (n) g.nota = pulito(sintassi(n));
        }
        g.numerato = lista.tagName === 'OL';
        g.voci = [...lista.children].map(voce);
        return g;
      };
      const serate = [...main.querySelectorAll('.serata')];
      const blocchi = serate.map((s) => {
        const bl = { tipo: 'programma' };
        const testa = s.querySelector(':scope > .serata__testa');
        if (testa) {
          const t = testa.querySelector('.programma-gruppo-titolo'); if (t) bl.titolo = t.textContent.trim();
          const n = testa.querySelector('.programma-gruppo-nota'); if (n) bl.nota = pulito(sintassi(n));
        }
        const lista = s.querySelector(':scope > .serata__lista');
        bl.gruppi = [...lista.children].map((c) => c.classList.contains('programma-gruppo') ? gruppo(c.querySelector(':scope > ol, :scope > ul'), c) : gruppo(c, null));
        const pista = s.querySelector('.giostra__pista');
        if (pista) {
          bl.descrizione_foto = pista.getAttribute('aria-label');
          const imgs = [...pista.querySelectorAll('img')];
          bl.foto = imgs.map((img, i) => {
            const f = { immagine: img.getAttribute('src').replace(/^\//, '') };
            if (img.getAttribute('width')) f.larghezza = Number(img.getAttribute('width'));
            if (img.getAttribute('height')) f.altezza = Number(img.getAttribute('height'));
            const atteso = `${bl.descrizione_foto}, ${i + 1} di ${imgs.length}`;
            if (img.alt && img.alt !== atteso) f.descrizione = img.alt;
            return f;
          });
        }
        const post = s.querySelector('.giostra__post');
        if (post) bl.instagram = post.getAttribute('href');
        return bl;
      });
      // un post solo per tutta la pagina: sta sull'evento, come Short Talks #1
      const posts = [...new Set(blocchi.map((x) => x.instagram).filter(Boolean))];
      let instagram = null;
      if (posts.length === 1 && blocchi.every((x) => x.instagram === posts[0])) { instagram = posts[0]; blocchi.forEach((x) => delete x.instagram); }
      const altro = [...main.children].filter((c) => !c.matches('.hero, .blocco-pagina')).map((c) => c.tagName + '.' + c.className);
      const sezioni = main.querySelectorAll('.blocco-pagina').length;
      return { logo: logo && logo.replace(/^['"]?\/?|['"]$/g, ''), colore, instagram, presentazione, blocchi, controlli: { sezioni, altro, serate: serate.length } };
    }, idOpera);
    await pg.close();
  }
  console.log(JSON.stringify(risultato, null, 2));
  await b.close();
})();
