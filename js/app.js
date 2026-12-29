/* Router: #page or #page-argument */
{
  const NAV = [['careers', 'Players'], ['seasons', 'Seasons'], ['matches', 'Matches'], ['records', 'Records'], ['versus', 'Head to head'], ['simulate', 'IPL 2027'], ['myxi', 'My side'], ['quiz', 'Quiz'], ['search', 'Search']]; let cur = null, tok = 0;
  const parse = () => { const h = location.hash.slice(1) || 'home'; const m = h.match(/^(team|player|season|career|card|versus|ground|myxi|compare|club|race)-(.+)$/); if (m) return [m[1], m[2]]; return [Pages[h] ? h : 'home', null]; };
  async function go() {
    const [name, arg] = parse(), P = Pages[name], my = ++tok, main = $('#main'); if (cur && cur.leave) cur.leave(); cur = P;
    $$('#nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + ({ season: 'seasons', card: 'matches', race: 'seasons', phases: 'records', milestones: 'records', club: 'seasons', player: 'careers', players: 'careers', career: 'careers', ground: 'venues', compare: 'careers', live: 'simulate', match: 'simulate' }[name] || name))); $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false');
    const slow = setTimeout(() => { if (my === tok) main.innerHTML = '<p class="wrap loading">Loading the data\u2026</p>'; }, 250);
    try { await need(...((typeof P.data === 'function' ? P.data(arg) : P.data) || [])); } catch (e) { clearTimeout(slow); main.innerHTML = `<section class="wrap head"><h1>The data did not load</h1><p>${location.protocol === 'file:' ? 'Browsers block data files on pages opened straight from disk. Run a local server instead: <code>npx serve</code> in the project folder, or Live Server in VS Code.' : 'Check your connection and reload the page.'}</p></section>`; return; }
    clearTimeout(slow); if (my !== tok) return; const box = document.createElement('div'); box.className = 'page p-' + name; box.innerHTML = P.html ? P.html(arg) : ''; main.replaceChildren(box); if (P.init) P.init(box, arg);
    const t = typeof P.title === 'function' ? P.title(arg) : P.title; document.title = t ? `${t} \u00b7 ${SITE.name}` : `${SITE.name}: ${SITE.tag}`; scrollTo(0, 0);
  }
  $('#nav').innerHTML = NAV.map(([h, l]) => `<a href="#${h}">${l}</a>`).join(''); $('#menu').addEventListener('click', () => { const o = $('#nav').classList.toggle('open'); $('#menu').setAttribute('aria-expanded', o); });
  const th = store.get('theme', ''); if (th) document.documentElement.dataset.theme = th;
  $('#theme').addEventListener('click', () => { const d = document.documentElement, dark = getComputedStyle(d).colorScheme === 'dark' || (getComputedStyle(d).colorScheme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches); d.dataset.theme = dark ? 'light' : 'dark'; store.set('theme', d.dataset.theme); });
  const s = new URLSearchParams(location.search).get('s'); if (s) { const x = decode(s); if (x) Sim.sc = clean(x); }
  addEventListener('hashchange', go); go();
}
