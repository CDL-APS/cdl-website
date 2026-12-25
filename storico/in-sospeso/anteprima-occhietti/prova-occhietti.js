/* PROVA: tre modi di mettere gli occhietti in Cast e Crediti (?occhi=a|b|c) */
const PROVA = new URLSearchParams(location.search).get('occhi') || 'a';
// Il ruolo scritto → il disegno. I ruoli liberi si riconoscono dalle parole
const DISEGNI = [
  [/aiuto\s*regi|edizione|assistente (alla )?regi/i, 'aiuto_regia'], [/regi[ast]/i, 'regia'],
  [/assistente.*produzione|runner/i, 'assistente_produzione'], [/produtt|produzione/i, 'produttore'],
  [/scenegg|soggetto/i, 'sceneggiatura'], [/fotografia|operat/i, 'fotografia'], [/mix/i, 'mix_audio'],
  [/colonna|music/i, 'colonna_sonora'], [/suono|fonic|audio/i, 'suono'], [/montagg/i, 'montaggio'],
  [/trucc|make/i, 'trucco'], [/costum/i, 'costumi'], [/scenograf/i, 'scenografia'],
  [/coach/i, 'acting_coach'], [/backstage|foto di scena/i, 'backstage'],
];
const disegno = (ruolo) => (DISEGNI.find(([r]) => r.test(ruolo)) || [])[1] || null;
const occhietto = (nome, classe = '') => `<img class="occhietto ${classe}" src="/assets/img/occhietti/${nome}.svg" alt="" width="840" height="760">`;

const mostraCortoVero = mostraCorto;
mostraCorto = function (o, radice) {
  mostraCortoVero(o, radice);
  document.body.classList.add('prova-' + PROVA);
  const crediti = document.getElementById('crediti');
  const cast = document.getElementById('cast');
  if (pieno(o.regista)) crediti.insertAdjacentHTML('afterbegin', `<div><dt>Regia</dt>${o.regista.split(/\s*,\s*/).map((n) => `<dd>${esc(n)}</dd>`).join('')}</div>`);
  const voci = [...crediti.children];
  if (PROVA === 'a' || PROVA === 'b') {
    voci.forEach((v) => { const d = disegno(v.querySelector('dt').textContent); v.insertAdjacentHTML('afterbegin', d ? occhietto(d) : '<span class="occhietto occhietto--vuoto"></span>'); });
  }
  if (PROVA === 'a') [...cast.children].forEach((v) => v.insertAdjacentHTML('afterbegin', occhietto('cast')));
  if (PROVA === 'b') document.getElementById('titolo-cast').insertAdjacentHTML('beforeend', occhietto('cast'));
  if (PROVA === 'c') unoSolo(voci, cast);
  if (PROVA === 'b' && !FERMO.matches) {
    const guarda = new IntersectionObserver((e) => e.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('is-salito'); guarda.unobserve(x.target); } }), { threshold: 0.4 });
    voci.forEach((v, i) => { v.style.setProperty('--i', i % 4); guarda.observe(v); });
  }
};
/* C: un occhio grande, fermo a sinistra, che cambia mestiere */
function unoSolo(voci, cast) {
  const blocco = document.getElementById('blocco-crediti');
  const riquadro = (sezione, nome) => {
    const w = sezione.querySelector('.wrap');
    const lato = document.createElement('div'); lato.className = 'lato';
    lato.append(w.querySelector('h2'));
    lato.insertAdjacentHTML('beforeend', `<div class="unico">${occhietto(nome)}</div>`);
    w.prepend(lato); w.classList.add('affianco');
    return lato.querySelector('.unico');
  };
  riquadro(document.getElementById('blocco-cast'), 'cast');
  const unico = riquadro(blocco, 'regia');
  const nomi = [...new Set(voci.map((v) => disegno(v.querySelector('dt').textContent)).filter(Boolean))];
  unico.innerHTML = nomi.map((n) => occhietto(n).replace('<img', `<img data-n="${n}"`)).join('');
  let ora = null;
  const accendi = (v) => {
    if (ora === v) return; ora = v;
    voci.forEach((x) => x.classList.toggle('is-qui', x === v));
    const d = disegno(v.querySelector('dt').textContent);
    if (d) unico.querySelectorAll('img').forEach((i) => i.classList.toggle('is-qui', i.dataset.n === d));
  };
  accendi(voci[0]);
  voci.forEach((v) => v.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') accendi(v); }));
  if (!matchMedia('(hover: hover)').matches || innerWidth < 1024) {
    addEventListener('scroll', () => { const y = innerHeight * 0.42; const q = voci.map((v) => [Math.abs(v.getBoundingClientRect().top - y), v]).sort((a, b) => a[0] - b[0])[0]; accendi(q[1]); }, { passive: true });
  }
}
/* I tasti per passare da una proposta all'altra */
addEventListener('DOMContentLoaded', () => {
  const film = new URLSearchParams(location.search).get('film') || 'lagrandebuca';
  const giro = [['due-stupidi', 'Due Stupidi'], ['lagrandebuca', 'La Grande Buca'], ['interzona', 'Interzona'], ['versomare', 'Verso Mare']];
  document.body.insertAdjacentHTML('beforeend', `<nav class="prova-barra">${['a', 'b', 'c'].map((x) => `<a href="/opera?film=${film}&occhi=${x}" ${x === PROVA ? 'aria-current="true"' : ''}>${x.toUpperCase()}</a>`).join('')}<i></i>${giro.map(([c, t]) => `<a href="/opera?film=${c}&occhi=${PROVA}" ${c === film ? 'aria-current="true"' : ''}>${t}</a>`).join('')}</nav>`);
});
