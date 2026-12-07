// Confronta una pagina evento scritta a mano con quella composta dal
// modello sulle copie di riserva (evento.html?e=<codice>&riserva):
// struttura del <main> riga per riga e schermate a 1440 e 375 px (le
// schermate si confrontano poi a parte, per esempio con Pillow).
// Strumento di verifica, non fa parte del sito. Richiede MODELLO_EVENTI
// acceso in locale.
//
// Uso: NODE_PATH=/tmp/strumenti/node_modules USCITA=/tmp/confronto node storico/strumenti/confronta-evento.js short-talks-2
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const S = (process.env.USCITA || require('os').tmpdir() + '/cdl-confronto') + '/';
fs.mkdirSync(S, { recursive: true });
const codici = process.argv.slice(2);
const struttura = () => {
  const norm = (el) => {
    const cl = [...el.classList].filter((c) => !/^marchio--|^is-|^entrata|^in-vista|^visibile/.test(c)).sort().join('.');
    const testo = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
    const attr = ['href', 'src', 'alt', 'aria-label', 'width', 'height', 'target', 'rel', 'role', 'tabindex'].map((a) => el.hasAttribute(a) ? `${a}=${a === 'src' ? el.getAttribute(a).replace(/^\//, '').replace(/^https?:\/\/[^/]+\//, '') : el.getAttribute(a)}` : '').filter(Boolean).join(' ');
    return `${el.tagName.toLowerCase()}${cl ? '.' + cl : ''}${attr ? ' [' + attr + ']' : ''}${testo ? ' «' + testo + '»' : ''}`;
  };
  const righe = [];
  const giro = (el, d) => { if (['svg', 'path'].includes(el.tagName.toLowerCase())) return; if (el.id === 'titolo-evento' || true) righe.push('  '.repeat(d) + norm(el)); [...el.children].forEach((c) => giro(c, d + 1)); };
  [...document.querySelector('main').children].forEach((c) => giro(c, 0));
  return righe;
};
(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  for (const c of codici) {
    const ris = {};
    for (const [nome, url] of [['mano', `${c}.html`], ['modello', `evento.html?e=${c}&riserva`]]) {
      for (const w of [1440, 375]) {
        const pg = await b.newPage(); await pg.setViewport({ width: w, height: 900 });
        await pg.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        const err = []; pg.on('pageerror', (e) => err.push(e.message));
        await pg.goto('http://localhost:5500/' + url, { waitUntil: 'networkidle0' });
        await pg.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); });
        await new Promise((r) => setTimeout(r, 1200));
        // la striscia riserva si toglie per lo scatto (è fuori dal main)
        await pg.evaluate(() => document.querySelector('.avviso-riserva')?.remove());
        if (w === 1440) ris[nome] = { righe: await pg.evaluate(struttura), titolo: await pg.title(), err, url: pg.url() };
        await pg.screenshot({ path: `${S}${c}-${nome}-${w}.png`, fullPage: true });
        await pg.close();
      }
    }
    const a = ris.mano.righe, m = ris.modello.righe;
    const diff = [];
    for (let i = 0; i < Math.max(a.length, m.length); i++) if (a[i] !== m[i]) diff.push(`  ${i}\n    mano:    ${a[i]}\n    modello: ${m[i]}`);
    console.log(`## ${c}: ${a.length} righe a mano, ${m.length} col modello, ${diff.length} differenze; titoli: «${ris.mano.titolo}» / «${ris.modello.titolo}»; errori: ${[...ris.mano.err, ...ris.modello.err].join(' ') || 'nessuno'}; url modello: ${ris.modello.url}`);
    diff.slice(0, 12).forEach((d) => console.log(d));
  }
  await b.close();
})();
