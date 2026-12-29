/* The simulation pages: season what-ifs, single match, live match, all-time match-ups */
const Pages = {};
const P27 = {}; // player id -> [record, team], for the 2027 squads
const indexPlayers = () => { if (!P27._) { for (const t of NOW) for (const p of DB.model.teams[t]) P27[p.id] = [p, t]; Object.defineProperty(P27, '_', { value: 1, enumerable: false }); } return P27; };
const pid = n => Object.keys(indexPlayers()).find(i => P27[i][0].n === n);

/* ---------- ready-made scenarios ---------- */
const dcXI = l => ({ xi: { DC: l.split('|').map(pid) } });
const SCENARIOS = [
  { k: 'best', n: 'Every team picks the model\u2019s best twelve', d: 'Line-ups found by trying the bench, not the ones the press expects', make: () => ({ xi: JSON.parse(JSON.stringify(DB.best)) }) },
  { k: 'walter', n: 'Walter opens with Rahul for Delhi', d: 'Pant at three, Unadkat in, Shaw and Stubbs out', make: () => dcXI('KL Rahul|Paul Walter|Rishabh Pant|David Miller|Sameer Rizvi|Ashutosh Sharma|Axar Patel|Vipraj Nigam|Jaydev Unadkat|Sonny Baker|Lungi Ngidi|Mukesh Kumar') },
  { k: 'bumrah', n: 'Bumrah misses the season', d: 'Mumbai without their best bowler', make: () => ({ out: { [pid('Jasprit Bumrah')]: 1 } }) },
  { k: 'hardik', n: 'Hardik is fully fit', d: 'By default he has a 35% chance of missing the season', make: () => ({ fit: { [pid('Hardik Pandya')]: 1 } }) },
  { k: 'trade', n: 'The Hardik\u2013Arshdeep trade never happened', d: 'Hardik back at MI, Arshdeep back at PBKS', make: () => ({ move: { [pid('Hardik Pandya')]: 'MI', [pid('Arshdeep Singh')]: 'PBKS' } }) },
  { k: 'pant', n: 'The Pant\u2013Kuldeep trade never happened', d: 'Pant back at LSG, Kuldeep back at DC', make: () => ({ move: { [pid('Rishabh Pant')]: 'LSG', [pid('Kuldeep Yadav')]: 'DC' } }) },
  { k: 'noimpact', n: 'No Impact Player', d: 'Eleven a side, as before 2023', make: () => ({ noImpact: 1 }) },
  { k: 'slow', n: 'Slow, turning pitches everywhere', d: 'Lower scores and more help for spin', make: () => ({ cond: { pitch: -1.5, spin: 1.5 } }) },
  { k: 'dew', n: 'Heavy dew every night', d: 'The side batting second gets the better of it', make: () => ({ cond: { dew: 0.5 } }) },
  { k: 'neutral', n: 'No home advantage', d: 'As in the UAE in 2020', make: () => ({ neutral: 1 }) },
  { k: 'form', n: 'Kohli and Rohit in peak form', d: 'Both get the hot-form boost all season', make: () => ({ form: { [pid('Virat Kohli')]: 1, [pid('Rohit Sharma')]: 1 } }) },
  { k: 'vs', n: 'Sooryavanshi misses the season', d: 'Rajasthan without the 2026 Orange Cap winner', make: () => ({ out: { [pid('Vaibhav Sooryavanshi')]: 1 } }) },
  { k: 'league', n: 'Top of the table takes the trophy', d: 'No playoffs, as in football leagues', make: () => ({ format: 'league' }) },
  { k: 'uae', n: 'The whole IPL in the UAE', d: 'Dubai, Abu Dhabi and Sharjah, as in 2020', make: () => ({ at: 'UAE' }) },
  { k: 'sa', n: 'The whole IPL in South Africa', d: 'Four grounds used in 2009', make: () => ({ at: 'South Africa' }) },
  { k: 'chepauk', n: 'Every match at Chepauk', d: 'One ground, no home side', make: () => ({ at: 'Chepauk, Chennai' }) },
  { k: 'turner', n: 'Chepauk becomes a rank turner', d: 'Chennai\u2019s home pitch turns far more than usual', make: () => ({ vcond: { 'Chepauk, Chennai': { spin: 3, pitch: -0.5 } } }) },
  { k: 'road', n: 'Wankhede and Chinnaswamy as flat as they get', d: 'About 40 more runs an innings at both', make: () => ({ vcond: { 'Wankhede, Mumbai': { pitch: 2 }, 'Chinnaswamy, Bengaluru': { pitch: 2 } } }) },
  { k: 'hills', n: 'A green top in Dharamsala', d: 'The new ball swings for Punjab\u2019s matches there', make: () => ({ vcond: { Dharamsala: { swing: 3 } } }) },
  { k: 'raipur', n: 'RCB play every home match in Raipur', d: 'No cricket at the Chinnaswamy', make: () => ({ home: { RCB: 'Raipur' } }) },
  { k: 'eden', n: 'Playoffs at Eden Gardens', d: 'The base forecast puts them in Ahmedabad', make: () => ({ finalAt: 'Eden Gardens, Kolkata' }) },
  { k: 'overseas', n: 'No overseas players', d: 'Indian players only, in every squad', make: () => ({ out: Object.fromEntries(Object.keys(P27).filter(i => P27[i][0].os).map(i => [i, 1])) }) },
  { k: 'six', n: 'Top six qualify', d: 'Two more teams reach the playoffs', make: () => ({ format: 'six' }) },
  { k: 'crawl', n: 'Slow turners at every ground', d: 'First innings drop from about 195 to about 145', make: () => ({ cond: { pitch: -2, spin: 3 } }) },
  { k: 'runfest', n: 'Flat pitches at every ground', d: 'First innings average close to 240', make: () => ({ cond: { pitch: 2 } }) },
  { k: 'super', n: 'Bumrah and Sooryavanshi join RCB', d: 'The champions add the two biggest names', make: () => ({ move: { [pid('Jasprit Bumrah')]: 'RCB', [pid('Vaibhav Sooryavanshi')]: 'RCB' } }) },
  { k: 'vsgt', n: 'Sooryavanshi plays for Gujarat', d: 'One of the most valuable single moves we found', make: () => ({ move: { [pid('Vaibhav Sooryavanshi')]: 'GT' } }) },
  { k: 'pooran', n: 'Pooran plays for Rajasthan', d: 'Lucknow lose their captain', make: () => ({ move: { [pid('Nicholas Pooran')]: 'RR' } }) },
  { k: 'narine', n: 'Narine plays for Delhi', d: 'His first IPL season away from Kolkata', make: () => ({ move: { [pid('Sunil Narine')]: 'DC' } }) },
  { k: 'caps', n: 'All ten captains are injured', d: 'Every team loses its leader at once', make: () => ({ out: Object.fromEntries(NOW.map(t => [pid(TEAMS[t].cap), 1])) }) },
  { k: 'five', n: 'Mumbai lose their first five', d: 'Can they still make the playoffs?', make: () => ({ fixed: Object.fromEntries(DB.model.fixtures.map((f, i) => [f, i]).filter(([f]) => f.slice(0, 2).includes('MI')).slice(0, 5).map(([f, i]) => [i, f[0] === 'MI' ? f[1] : f[0]])) }) },
  { k: 'chase', n: 'Every captain chooses to chase', d: 'The toss winner always fields', make: () => ({ toss: 1 }) }
];
const FORMATS = { page: 'Current: top four, two chances for the top two', semis: 'Top four, straight semi-finals', six: 'Top six qualify', top2: 'Final only, top two', league: 'No playoffs, table-topper wins' };
const EXAMPLES = ['Bumrah injured and a turning pitch at Chepauk', 'Trade Kohli to CSK', 'Whole IPL in the UAE, heavy dew', 'MI win their first five matches', 'Flat pitch at Eden Gardens, final in Mumbai'];
const Sim = { text: '', note: null, ground: '', sc: {}, res: null, tok: 0, tab: 'quick', team: 'MI', name: '' };
const clean = sc => { const o = {}; for (const k in sc) { const v = sc[k]; if (v && typeof v === 'object') { const e = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== 0 && x != null && x !== '')); if (Object.keys(e).length) o[k] = e; } else if (v || k === 'toss' && v === 0) o[k] = v; } return o; };
const encode = sc => btoa(unescape(encodeURIComponent(JSON.stringify(sc)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = s => { try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; } };
function describe(sc) {
  const nm = i => esc((indexPlayers()[i] || [{ n: i }])[0].n), L = [];
  const gone = Object.keys(sc.out || {}); if (gone.length > 12) L.push([gone.length + ' players out for the season', ['out']]); else for (const i of gone) L.push([nm(i) + ' out for the season', ['out', i]]); for (const i in sc.fit || {}) L.push([nm(i) + ' fully fit', ['fit', i]]); for (const i in sc.miss || {}) L.push([`${nm(i)} misses about ${sc.miss[i]} ${sc.miss[i] === 1 ? 'match' : 'matches'}`, ['miss', i]]);
  for (const i in sc.form || {}) L.push([nm(i) + (sc.form[i] > 0 ? ' in peak form' : ' out of form'), ['form', i]]); for (const i in sc.move || {}) L.push([nm(i) + ' to ' + sc.move[i], ['move', i]]);
  for (const t in sc.xi || {}) L.push(['Custom ' + t + ' line-up', ['xi', t]]); for (const t in sc.adj || {}) L.push([t + (sc.adj[t] > 0 ? ' stronger' : ' weaker'), ['adj', t]]);
  const c = sc.cond || {}; if (c.pitch) L.push([c.pitch > 0 ? 'Flatter pitches' : 'Slower pitches', ['cond', 'pitch']]); if (c.dew) L.push(['Dew at night', ['cond', 'dew']]); if (c.swing) L.push(['More early swing', ['cond', 'swing']]); if (c.spin) L.push([c.spin > 0 ? 'More spin' : 'Less spin', ['cond', 'spin']]);
  const cw = c => [c.pitch && (c.pitch > 0 ? 'flatter' : 'slower'), c.spin && (c.spin > 0 ? 'more spin' : 'less spin'), c.swing && 'more swing', c.dew && 'dew'].filter(Boolean).join(', '); for (const v in sc.vcond || {}) L.push([esc(`${v.split(',')[0]}: ${cw(sc.vcond[v])}`), ['vcond', v]]);
  if (sc.at) L.push(['Every match: ' + esc(sc.at), ['at']]); for (const t in sc.home || {}) L.push([`${t} at home in ${esc(sc.home[t])}`, ['home', t]]); if (sc.finalAt) L.push(['Playoffs: ' + esc(sc.finalAt), ['finalAt']]);
  if (sc.noImpact) L.push(['No Impact Player', ['noImpact']]); if (sc.neutral) L.push(['No home advantage', ['neutral']]); if (sc.format && sc.format !== 'page') L.push([FORMATS[sc.format].split(',')[0], ['format']]); if (sc.toss != null) L.push([sc.toss ? 'Toss winner always fields' : 'Toss winner always bats', ['toss']]);
  const f = Object.keys(sc.fixed || {}).length; if (f) L.push([f + (f > 1 ? ' results' : ' result') + ' entered', ['fixed']]); return L;
}
const condSliders = (c, pre) => [['pitch', 'Pitch', -2, 2, 0.5, 'Bowler-friendly', 'Flat', v => v ? `about ${Math.abs(v * 20)} runs ${v > 0 ? 'more' : 'fewer'} an innings` : 'as usual for the ground'], ['dew', 'Dew', 0, 0.5, 0.1, 'Dry', 'Heavy', v => v ? 'chasing gets easier, spin loses grip' : 'the usual amount'], ['swing', 'New-ball swing', 0, 3, 1, 'Usual', 'A lot', v => v ? 'fast bowlers gain in the powerplay' : 'as usual'], ['spin', 'Turn', -2, 3, 1, 'Little', 'A lot', v => v ? (v > 0 ? 'spinners gain, pace unchanged' : 'spinners lose their help') : 'as usual']]
  .map(([k, l, a, b, s, lo, hi, f]) => `<label class="slide"><span><b>${l}</b><em data-out="${k}">${f(+(c[k] || 0))}</em></span><input type="range" id="${pre}-${k}" data-cond="${k}" min="${a}" max="${b}" step="${s}" value="${c[k] || 0}"><small><i>${lo}</i><i>${hi}</i></small></label>`).join('');
const gList = one => cur => { const h = [...new Set(NOW.flatMap(t => DB.model.homes[t].map(x => x[0])))], rest = Object.keys(DB.model.ven).filter(v => !h.includes(v)).sort(); return (one ? '' : ['UAE', 'South Africa'].map(v => opt(v, v + ' (several grounds)', cur)).join('')) + h.sort().concat(rest).map(v => opt(v, v, cur)).join(''); };
const noteHtml = () => { const n = Sim.note; if (!n) return '<p class="hint">Name players, teams, grounds, pitches, rules or results. It is read by fixed rules, so keep it plain.</p>'; if (n.empty) return '<p class="hint">Type something first, such as \u201cKohli in peak form\u201d.</p>'; return `${n.ok ? '<p class="okay">Added to the list below and simulated.</p>' : ''}${n.notes.map(x => `<p class="hint">${esc(x)}</p>`).join('')}${n.miss.map(x => `<p class="warn">${esc(x)}</p>`).join('')}`; };
const condText = { pitch: v => v ? `about ${Math.abs(v * 20)} runs ${v > 0 ? 'more' : 'fewer'} an innings` : 'as usual for the ground', dew: v => v ? 'chasing gets easier, spin loses grip' : 'the usual amount', swing: v => v ? 'fast bowlers gain in the powerplay' : 'as usual', spin: v => v ? (v > 0 ? 'spinners gain, pace unchanged' : 'spinners lose their help') : 'as usual' };

Pages.simulate = {
  title: 'Simulate IPL 2027', data: ['model', 'forecast', 'best'],
  html: () => `<section class="wrap head"><h1>Simulate IPL 2027</h1><p class="lead">Change a squad, a pitch or a rule, and the season is played again thousands of times, ball by ball.</p></section>
    <section class="wrap simgrid"><div class="controls" id="ctl"></div><div class="results" id="res" aria-live="polite"></div></section>`,
  init(root) {
    indexPlayers(); this.root = root; this.controls(); this.run();
    root.addEventListener('click', e => this.click(e)); root.addEventListener('input', e => this.input(e)); root.addEventListener('change', e => this.change(e));
    root.addEventListener('submit', e => { e.preventDefault(); this.write($('#s-text').value); }); root.addEventListener('keydown', e => { if (e.target.id === 's-text' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.write(e.target.value); } });
    if (Sim.go) { Sim.go = false; this.write(Sim.text); }
  },
  leave() { Sim.tok++; clearTimeout(this.tm); },
  controls() {
    const s = Sim.sc, D = DB.model, on = describe(s), tabs = { quick: 'Scenarios', squads: 'Squads', cond: 'Conditions', rules: 'Rules', results: 'Results' };
    const body = {
      quick: () => `<h3 class="flush">Ready-made</h3><div class="scen">${SCENARIOS.map(x => `<button data-scen="${x.k}"><b>${x.n}</b><span>${x.d}</span></button>`).join('')}</div>`,
      squads: () => {
        const T = Scenario.squads(D, s), t = Sim.team, S = T[t].slice().sort((a, b) => (a.xi || 99) - (b.xi || 99) || b.val - a.val), os = S.filter(p => p.xi && p.os).length, n = S.filter(p => p.xi).length;
        const row = p => { const st = s.out && s.out[p.id] ? 'out' : s.fit && s.fit[p.id] ? 'fit' : s.form && s.form[p.id] ? (s.form[p.id] > 0 ? 'hot' : 'cold') : ''; return `<li class="${p.xi && !p.gone ? 'in' : ''}${p.gone ? ' gone' : ''}"><button class="pick" data-xi="${p.id}" aria-pressed="${!!p.xi}" aria-label="${p.xi ? 'Drop' : 'Pick'} ${esc(p.n)}">${p.xi && !p.gone ? p.xi : '+'}</button><a href="#player-${p.id}">${esc(p.n)}</a><small>${p.os ? 'Overseas ' : ''}${Scenario.role(p)}</small><select id="st-${p.id}" data-state="${p.id}" aria-label="Status of ${esc(p.n)}">${opt('', 'Usual', st)}${opt('hot', 'Peak form', st)}${opt('cold', 'Out of form', st)}${opt('out', 'Out injured', st)}${p.out > 0.1 || st === 'fit' ? opt('fit', 'Fully fit', st) : ''}${NOW.filter(x => x !== t).map(x => opt('>' + x, 'Trade to ' + x, '')).join('')}</select></li>`; };
        return `<label class="fld">Team<select id="sq-team">${NOW.map(x => opt(x, teamName(x), t)).join('')}</select></label>
          <label class="slide"><span><b>Overall strength</b><em>${s.adj && s.adj[t] ? (s.adj[t] > 0 ? 'about +' : 'about \u2212') + Math.round(Math.abs(s.adj[t]) * 33) + ' points of win chance a match' : 'as rated'}</em></span><input type="range" id="sq-adj" min="-0.45" max="0.45" step="0.15" value="${(s.adj && s.adj[t]) || 0}"><small><i>Weaker</i><i>Stronger</i></small></label>
          <p class="hint">First twelve, in batting order (eleven plus the Impact Player). ${n < 12 ? 'Pick ' + (12 - n) + ' more.' : ''} ${os > 4 ? '<b class="warn">More than four overseas players.</b>' : os + ' of 4 overseas places used.'}</p><ul class="squad">${S.map(row).join('')}</ul>`;
      },
      cond: () => `<label class="fld">These sliders apply to<select id="s-ground">${opt('', 'Every ground', Sim.ground)}${gList(true)(Sim.ground)}</select></label><p class="hint gap">On top of what ${Sim.ground ? 'this ground' : 'each ground'} usually does.</p>${condSliders((Sim.ground ? (s.vcond || {})[Sim.ground] : s.cond) || {}, 's')}<label class="fld">Where league matches are played<select id="s-at">${opt('', 'Usual home grounds', s.at || '')}${gList()(s.at || '')}</select></label><label class="fld gap">Where the playoffs are played<select id="s-final">${opt('', s.at ? 'Same as the league' : 'Ahmedabad (assumed)', s.finalAt || '')}${gList()(s.finalAt || '')}</select></label>${s.at ? '<p class="hint">With one host, no side gets home advantage.</p>' : ''}`,
      rules: () => `<label class="fld">Playoff format<select id="s-format">${Object.entries(FORMATS).map(([k, v]) => opt(k, v, s.format || 'page')).join('')}</select></label>
        <label class="tick"><input type="checkbox" id="s-impact"${s.noImpact ? '' : ' checked'}> Impact Player allowed</label><label class="tick"><input type="checkbox" id="s-home"${s.neutral ? '' : ' checked'}> Home advantage</label><label class="tick"><input type="checkbox" id="s-toss"${s.toss === 1 ? ' checked' : ''}> Toss winner always fields</label>
        <p class="hint">The BCCI had the Impact Player rule under review in October 2026, so it is worth trying both ways.</p>`,
      results: () => `<p class="hint">Lock in results, and only the remaining matches are simulated. Use this through the season as games finish. The match list is provisional until the BCCI publishes the 2027 fixtures.</p><div class="fixset">${D.fixtures.map(([h, a, v], k) => { const f = (s.fixed || {})[k]; return `<div>${[h, a].map(t => `<button data-fix="${k}|${t}" aria-pressed="${f === t}" style="--c:${TEAMS[t].c};--k:${TEAMS[t].k}">${t}</button>`).join('<span>v</span>')}<small>${v.split(',').pop().trim()}</small><button class="nr" data-fix="${k}|NR" aria-pressed="${f === 'NR'}">No result</button></div>`; }).join('')}</div>`
    };
    const saved = store.get('saved', []);
    $('#ctl', this.root).innerHTML = `<div class="tabs" role="tablist">${Object.entries(tabs).map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${k === Sim.tab}">${l}</button>`).join('')}</div>
      <form class="write" id="s-write"><label class="fld" for="s-text">Write your own scenario</label><textarea id="s-text" rows="2" maxlength="600" placeholder="Bumrah injured, turning pitch at Chepauk, final in Kolkata">${esc(Sim.text)}</textarea><div class="chips"><button class="btn small">Simulate it</button><button type="button" data-eg>Show me an example</button></div><div id="s-note" role="status">${noteHtml()}</div></form>
      <div class="changes">${on.length ? on.map(([l, k]) => `<button data-undo="${k.join('|')}" aria-label="Undo: ${l}">${l}<span aria-hidden="true">\u00d7</span></button>`).join('') + '<button class="link" data-reset>Reset all</button>' : '<span class="hint">No changes yet. This is the base forecast.</span>'}</div>
      <div class="pane">${body[Sim.tab]()}</div>
      <div class="saveb"><button data-save${on.length ? '' : ' disabled'}>Save scenario</button>${self.claude ? '' : `<button data-copy${on.length ? '' : ' disabled'}>Copy link</button>`}${saved.length ? `<select id="s-load" aria-label="Open a saved scenario"><option value="">Open saved</option>${saved.map((x, i) => opt(i, x.n, '')).join('')}</select>` : ''}<span id="s-msg" role="status"></span></div>`;
  },
  write(text) {
    Sim.text = text; const caps = Object.fromEntries(NOW.map(t => [t, TEAMS[t].cap])), r = ScenarioText.parse(text, DB.model, caps); Sim.note = { ...r, empty: !text.trim() };
    if (r.ok) this.set(s => { for (const k in r.sc) { const v = r.sc[k]; if (typeof v !== 'object') { s[k] = v; continue; } if (['out', 'fit', 'form', 'miss'].includes(k)) for (const q of ['out', 'fit', 'form', 'miss']) if (s[q]) { s[q] = { ...s[q] }; for (const i in v) delete s[q][i]; } } for (const k in r.sc) if (typeof r.sc[k] === 'object') s[k] = { ...s[k], ...r.sc[k] }; }); else this.controls();
    if (r.miss.length) need('careers').then(() => { // a retired or unsold player deserves a better answer
      const names = Object.values(DB.careers.p).map(v => v[0]), q = r.miss.map(m => { const w = (m.match(/Did not understand \u201c(.+)\u201d/) || [])[1]; if (!w) return m; const t = ScenarioText.plain(w).split(/[^a-z]+/).filter(x => x.length > 3), f = names.filter(n => t.includes(ScenarioText.plain(n).split(' ').pop())); return f.length && f.length < 4 ? `${f.join(' and ')} ${f.length > 1 ? 'are' : 'is'} not in a 2027 squad.` : m; }); if (Sim.note && Sim.text === text) { Sim.note.miss = q; if ($('#s-note')) $('#s-note').innerHTML = noteHtml(); }
    }).catch(() => { });
  },
  set(f) { f(Sim.sc); Sim.sc = clean(Sim.sc); const y = $('.pane', this.root), top = y ? y.scrollTop : 0; this.controls(); if ($('.pane', this.root)) $('.pane', this.root).scrollTop = top; clearTimeout(this.tm); this.tm = setTimeout(() => this.run(), 180); },
  click(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tab) { Sim.tab = d.tab; this.controls(); }
    else if (d.scen) this.set(s => { const x = SCENARIOS.find(q => q.k === d.scen).make(); for (const k in x) s[k] = typeof x[k] === 'object' ? Object.assign({}, s[k], x[k]) : x[k]; });
    else if ('eg' in d) { this.eg = ((this.eg == null ? -1 : this.eg) + 1) % EXAMPLES.length; Sim.sc = {}; this.write(EXAMPLES[this.eg]); }
    else if ('reset' in d) { Sim.text = ''; Sim.note = null; this.set(() => { Sim.sc = {}; }); }
    else if (d.undo) this.set(s => { const [k, i] = d.undo.split('|'); if (i) { s[k] = Object.assign({}, s[k]); delete s[k][i]; } else delete s[k]; });
    else if (d.fix) this.set(s => { const [k, t] = d.fix.split('|'); s.fixed = Object.assign({}, s.fixed); if (s.fixed[k] === t) delete s.fixed[k]; else s.fixed[k] = t; });
    else if (d.xi) this.set(s => { const t = Sim.team, cur = Scenario.squads(DB.model, s)[t].filter(p => p.xi).sort((a, b) => a.xi - b.xi).map(p => p.id); let l = cur.includes(d.xi) ? cur.filter(i => i !== d.xi) : cur.concat(d.xi); if (l.length > 12) { const T = DB.model.teams, v = i => P27[i][0].val; const w = cur.slice().sort((a, b) => v(a) - v(b))[0]; l = l.filter(i => i !== w); } const po = i => { const p = P27[i][0]; return p.xi || p.pos + 0.5; }; if (!cur.includes(d.xi)) { l = l.filter(i => i !== d.xi); let at = l.findIndex(i => po(i) > po(d.xi)); if (at < 0) at = l.length; l.splice(at, 0, d.xi); } s.xi = Object.assign({}, s.xi, { [t]: l }); });
    else if ('save' in d) { const l = store.get('saved', []), n = describe(Sim.sc).slice(0, 2).map(x => x[0]).join(', '); l.unshift({ n, sc: Sim.sc }); store.set('saved', l.slice(0, 20)); this.controls(); $('#s-msg').textContent = 'Saved in this browser'; }
    else if ('copy' in d) { const u = location.origin + location.pathname + '?s=' + encode(Sim.sc) + '#simulate'; navigator.clipboard.writeText(u).then(() => { $('#s-msg').textContent = 'Link copied'; }, () => { $('#s-msg').textContent = 'Copying was blocked here'; }); }
  },
  input(e) { const c = e.target.dataset.cond; if (c) $(`[data-out="${c}"]`, this.root).textContent = condText[c](+e.target.value); },
  change(e) {
    const t = e.target, d = t.dataset;
    if (t.id === 's-ground') { Sim.ground = t.value; this.controls(); } else if (t.id === 's-at') this.set(s => { s.at = t.value; }); else if (t.id === 's-final') this.set(s => { s.finalAt = t.value; });
    else if (d.cond && Sim.ground) this.set(s => { const c = { ...((s.vcond || {})[Sim.ground]), [d.cond]: +t.value }; if (!c[d.cond]) delete c[d.cond]; s.vcond = { ...s.vcond, [Sim.ground]: Object.keys(c).length ? c : 0 }; });
    else if (d.cond) this.set(s => { s.cond = Object.assign({}, s.cond, { [d.cond]: +t.value }); });
    else if (t.id === 'sq-team') { Sim.team = t.value; this.controls(); } else if (t.id === 'sq-adj') this.set(s => { s.adj = Object.assign({}, s.adj, { [Sim.team]: +t.value }); });
    else if (d.state) this.set(s => { const i = d.state, v = t.value; for (const k of ['out', 'fit', 'form', 'miss']) { s[k] = Object.assign({}, s[k]); delete s[k][i]; } if (v === 'out') s.out[i] = 1; else if (v === 'fit') s.fit[i] = 1; else if (v === 'hot') s.form[i] = 1; else if (v === 'cold') s.form[i] = -1; else if (v[0] === '>') { s.move = Object.assign({}, s.move, { [i]: v.slice(1) }); if (P27[i][1] === v.slice(1)) delete s.move[i]; if (s.xi) { s.xi = Object.assign({}, s.xi); delete s.xi[Sim.team]; } } });
    else if (t.id === 's-format') this.set(s => { s.format = t.value === 'page' ? '' : t.value; }); else if (t.id === 's-impact') this.set(s => { s.noImpact = t.checked ? 0 : 1; }); else if (t.id === 's-home') this.set(s => { s.neutral = t.checked ? 0 : 1; }); else if (t.id === 's-toss') this.set(s => { if (t.checked) s.toss = 1; else delete s.toss; });
    else if (t.id === 's-load' && t.value !== '') { const x = store.get('saved', [])[+t.value]; if (x) this.set(() => { Sim.sc = x.sc; }); }
  },
  async run() {
    const tok = ++Sim.tok, alive = () => tok === Sim.tok, base = DB.forecast; if (!Object.keys(Sim.sc).length) { this.show(base, null, 1); return; }
    $('#res').classList.add('busy'); const sc = JSON.parse(JSON.stringify(Sim.sc));
    try { await slices('season', (n, seed) => ({ sc, n, seed }), 2400, 150, alive, (parts, p) => { if (parts.length % 2 === 0 || p >= 1 || parts.length === 1) this.show(E2.summarise(parts), base, p); }); if (alive()) $('#res').classList.remove('busy'); } catch (err) { if (alive()) $('#res').innerHTML = `<p class="warn">The simulation stopped: ${esc(err.message)}</p>`; }
  },
  show(R, base, prog) {
    const L = NOW.slice().sort((a, b) => R.teams[b].pts - R.teams[a].pts), f = Sim.sc.format || 'page', q = { page: 'Playoffs', semis: 'Semi-finals', six: 'Top six', top2: 'Final', league: 'Title' }[f], D = k => t => base ? R.teams[t][k] - base.teams[t][k] : 0, d = (v, k) => !base ? '' : Math.abs(v) < k ? '<small class="flat">\u00b1</small>' : `<small class="${v > 0 ? 'up' : 'dn'}">${sg(v * (k < 0.1 ? 100 : 1), k < 0.1 ? 0 : 1)}</small>`;
    const names = indexPlayers(), top = (i, n) => Object.entries(R.pl).sort((a, b) => b[1][i] - a[1][i]).slice(0, n);
    const mv = base ? NOW.map(t => [t, D('title')(t)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0] : null;
    $('#res').innerHTML = `<div class="reshead"><h2>${base ? (Math.abs(mv[1]) < 0.008 ? 'Hardly anything changes' : `${teamName(mv[0])} ${mv[1] > 0 ? 'gain' : 'lose'} the most: title chance ${pc(base.teams[mv[0]].title)} to ${pc(R.teams[mv[0]].title)}`) : `Predicted table, IPL 2027`}</h2><p class="hint">${R.n.toLocaleString('en-IN')} simulated seasons${prog < 1 ? ', still running' : ''}. ${base ? 'Small figures show the change from the base forecast; \u00b1 means too small to call.' : 'The bar covers 8 in 10 simulations.'}</p>${prog < 1 ? `<div class="prog"><i style="width:${prog * 100}%"></i></div>` : ''}</div>
      <div class="scroll"><table class="pts"><thead><tr><th></th><th class="name">Team</th><th>Points</th><th class="wide">Likely range</th><th>${q}</th>${f === 'league' ? '' : '<th>Title</th>'}<th class="opt">Last</th></tr></thead><tbody>${L.map((t, i) => { const x = R.teams[t]; return `<tr class="${i === (f === 'six' ? 5 : f === 'top2' ? 1 : f === 'league' ? 0 : 3) ? 'cut' : ''}"><td>${i + 1}</td><th class="name">${teamLink(t)}</th><td><b>${x.pts.toFixed(1)}</b>${d(D('pts')(t), 0.15)}</td><td class="wide">${Charts.range(x.pts, x.lo, x.hi, TEAMS[t].c, 4, 24, base ? base.teams[t].pts : null)}</td><td>${pc(x.top4)}${d(D('top4')(t), 0.02)}</td>${f === 'league' ? '' : `<td><b>${pc(x.title)}</b>${d(D('title')(t), 0.012)}</td>`}<td class="opt">${pc(x.last)}</td></tr>`; }).join('')}</tbody></table></div>
      <h3>Where each team could finish</h3>${Charts.heat(L, L.map((_, i) => i + 1), (t, i) => R.teams[t].pos[i], (t, i, v) => `${teamName(t)} finish ${i + 1}${['st', 'nd', 'rd'][i] || 'th'} in ${pc(v, 1)} of simulations`)}
      <div class="two"><div><h3>Most runs</h3>${capTable(top(1, 8), names, 'r')}</div><div><h3>Most wickets</h3>${capTable(top(7, 8), names, 'w')}</div></div>
      ${R.score ? `<p class="hint">Average first innings ${R.score.m.toFixed(0)}; ${pc(R.score.t200)} reach 200. Points that got fourth place: ${Object.entries(R.cut).filter(x => x[1] > 0.08 && f === 'page').map(([k, v]) => `${k} (${pc(v)})`).join(', ') || 'see the table above'}.</p>` : ''}`;
  }
};
const capTable = (l, N, k) => `<table class="mini"><thead><tr><th class="name">Player</th><th>${k === 'r' ? 'Runs' : 'Wickets'}</th><th>${k === 'r' ? 'SR' : 'Econ'}</th><th>Cap</th></tr></thead><tbody>${l.map(([i, x]) => `<tr><th class="name"><span class="pn">${chip(N[i][1])}<a href="#player-${i}">${esc(N[i][0].n)}</a></span></th><td><b>${k === 'r' ? x[1] : x[7].toFixed(0)}</b> <small>${k === 'r' ? x[2] + '\u2013' + x[3] : x[8] + '\u2013' + x[9]}</small></td><td>${k === 'r' ? x[4].toFixed(0) : x[10].toFixed(1)}</td><td>${pc(x[k === 'r' ? 11 : 12])}</td></tr>`).join('')}</tbody></table>`;

/* ---------- one match ---------- */
const VEN = () => Object.keys(DB.venues).sort((a, b) => DB.venues[b].y[1] - DB.venues[a].y[1] || DB.venues[b].all.n - DB.venues[a].all.n);
const homeOf = v => Object.keys(DB.model.homes).find(t => DB.model.homes[t].some(x => x[0] === v));
const Mt = { a: 'MI', b: 'CSK', v: 'Wankhede, Mumbai', bat: '', c: {}, xi: {}, tok: 0 };
const xiOf = t => (Mt.xi[t] || DB.model.teams[t].filter(p => p.xi).sort((a, b) => a.xi - b.xi).map(p => p.id));
Pages.match = {
  title: 'Match predictor', data: ['model', 'venues'],
  html() {
    return `<section class="wrap head"><h1>Match predictor</h1><p class="lead">Pick two teams and a ground. The match is played 6,000 times with the likely line-ups, which you can change.</p></section>
    <section class="wrap matchbar"><label class="fld">Home side<select id="m-a"></select></label><label class="fld">Visitors<select id="m-b"></select></label><label class="fld">Ground<select id="m-v"></select></label><label class="fld">Batting first<select id="m-bat"></select></label></section>
    <section class="wrap" id="m-out" aria-live="polite"></section>
    <section class="wrap"><div class="two"><details class="box" open><summary>Conditions on the day</summary><div id="m-cond">${condSliders(Mt.c, 'm')}</div></details><details class="box"><summary>Change the line-ups</summary><div id="m-xi" class="two tight"></div></details></div></section><section class="wrap" id="m-more"></section>`;
  },
  init(root) {
    this.root = root; indexPlayers(); this.sel(); this.run();
    root.addEventListener('change', e => { const t = e.target, d = t.dataset; if (d.cond) Mt.c[d.cond] = +t.value; else if (t.id === 'm-a') { if (t.value === Mt.b) Mt.b = Mt.a; Mt.a = t.value; Mt.v = DB.model.homes[Mt.a][0][0]; } else if (t.id === 'm-b') { if (t.value === Mt.a) { Mt.a = Mt.b; Mt.v = DB.model.homes[Mt.a][0][0]; } Mt.b = t.value; } else if (t.id === 'm-v') Mt.v = t.value; else if (t.id === 'm-bat') Mt.bat = t.value; else if (d.sw) { const l = xiOf(d.t).slice(); l[+d.sw] = t.value; Mt.xi[d.t] = l; } else return; this.sel(); this.run(); });
    root.addEventListener('input', e => { const c = e.target.dataset.cond; if (c) $(`[data-out="${c}"]`, root).textContent = condText[c](+e.target.value); });
  },
  leave() { Mt.tok++; },
  sel() {
    $('#m-a').innerHTML = NOW.map(t => opt(t, teamName(t), Mt.a)).join(''); $('#m-b').innerHTML = NOW.map(t => opt(t, teamName(t), Mt.b)).join(''); $('#m-v').innerHTML = VEN().map(v => opt(v, v, Mt.v)).join('');
    $('#m-bat').innerHTML = opt('', 'Decided by the toss', Mt.bat) + opt('A', teamName(Mt.a), Mt.bat) + opt('B', teamName(Mt.b), Mt.bat);
    $('#m-xi').innerHTML = [Mt.a, Mt.b].map(t => { const l = xiOf(t); const os = l.filter(i => P27[i][0].os).length; return `<div><h4>${chip(t)} ${os > 4 ? '<b class="warn">over four overseas</b>' : ''}</h4>${l.map((id, k) => `<select id="x-${t}-${k}" data-sw="${k}" data-t="${t}" aria-label="${t} number ${k + 1}">${DB.model.teams[t].filter(p => p.id === id || !l.includes(p.id)).map(p => opt(p.id, p.n + (p.os ? ' (o)' : ''), id)).join('')}</select>`).join('')}</div>`; }).join('');
  },
  async run() {
    const tok = ++Mt.tok, alive = () => tok === Mt.tok, m = JSON.parse(JSON.stringify(Mt)), h = homeOf(m.v), edge = h === m.a ? 0.11 : h === m.b ? -0.11 : 0; $('#m-out').classList.add('busy');
    await slices('match', (n, seed) => ({ A: xiOf(m.a), B: xiOf(m.b), venue: m.v, o: { n, seed, first: m.bat || undefined, cond: m.c, edge } }), 6000, 750, alive, (R, p) => this.show(m, R, p));
  },
  show(m, R, prog) {
    const S = k => R.reduce((s, r) => s + r[k], 0), n = S('n'), pa = S('a') / n, sa = [].concat(...R.map(r => r.sa)).sort((x, y) => x - y), sb = [].concat(...R.map(r => r.sb)).sort((x, y) => x - y), T = [m.a, m.b], s1 = [].concat(...R.map(r => r.s1)).sort((x, y) => x - y);
    const win = pa >= 0.5 ? 0 : 1, p = win ? 1 - pa : pa, word = p < 0.53 ? 'A coin toss' : `${teamName(T[win])} ${p < 0.58 ? 'slight favourites' : p < 0.66 ? 'favourites' : 'strong favourites'}`;
    const side = k => { const ids = R[0][k].ids, g = f => ids.map((_, i) => R.reduce((s, r) => s + r[k][f][i], 0)), M = R.reduce((s, r) => s + r[k].m, 0); return { ids, M, r: g('r'), b: g('b'), w: g('w'), wb: g('wb'), wr: g('wr'), h50: g('h50'), w3: g('w3') }; }, A = side('A'), B = side('B');
    $('#m-out').classList.remove('busy');
    $('#m-out').innerHTML = `<div class="verdict"><h2>${word}</h2><div class="duel" role="img" aria-label="${m.a} ${pc(pa)}, ${m.b} ${pc(1 - pa)}"><div style="flex:${pa};background:${TEAMS[m.a].c};color:${TEAMS[m.a].k}"><b>${pc(pa)}</b><span>${teamName(m.a)}</span></div><div style="flex:${1 - pa};background:${TEAMS[m.b].c};color:${TEAMS[m.b].k}"><b>${100 - Math.round(pa * 100)}%</b><span>${teamName(m.b)}</span></div></div>
      <dl class="facts"><div><dt>Likely first innings</dt><dd>${quant(s1, .5)}<small>${quant(s1, .1)} to ${quant(s1, .9)} in 8 of 10</small></dd></div>${m.bat ? '' : `<div><dt>${m.a} win batting first</dt><dd>${pc(S('fAw') / S('fA'))}<small>${pc(S('fBw') / S('fB'))} when chasing</small></dd></div><div><dt>${m.b} win batting first</dt><dd>${pc(1 - S('fBw') / S('fB'))}<small>${pc(1 - S('fAw') / S('fA'))} when chasing</small></dd></div>`}<div><dt>Reach 200</dt><dd>${pc(sa.filter(x => x >= 200).length / n)}<small>${m.a}; ${m.b} ${pc(sb.filter(x => x >= 200).length / n)}</small></dd></div></dl></div>${prog < 1 ? `<div class="prog"><i style="width:${prog * 100}%"></i></div>` : ''}
      <h3>How many each side scores</h3><div class="legend">${T.map(t => `<span><i style="background:${TEAMS[t].c}"></i>${teamName(t)}</span>`).join('')}</div>${Charts.hist([{ v: sa, c: TEAMS[m.a].c, n: m.a }, { v: sb, c: TEAMS[m.b].c, n: m.b }])}`;
    if (prog < 1) return;
    const names = i => P27[i][0], card = (t, X, O) => `<div><h3>${chip(t)} projected scorecard</h3><table class="mini"><thead><tr><th class="name">Batting</th><th>Runs</th><th>Balls</th><th>50+</th></tr></thead><tbody>${X.ids.map((i, k) => k < 8 ? `<tr><th class="name"><a href="#player-${i}">${esc(names(i).n)}</a></th><td><b>${(X.r[k] / X.M).toFixed(0)}</b></td><td>${(X.b[k] / X.M).toFixed(0)}</td><td>${pc(X.h50[k] / X.M)}</td></tr>` : '').join('')}</tbody></table>
      <table class="mini"><thead><tr><th class="name">Bowling</th><th>Overs</th><th>Wkts</th><th>Econ</th></tr></thead><tbody>${X.ids.map((i, k) => [i, k]).filter(([, k]) => X.wb[k] / X.M / 6 > 0.4).sort((a, b) => X.wb[b[1]] - X.wb[a[1]]).map(([i, k]) => `<tr><th class="name"><a href="#player-${i}">${esc(names(i).n)}</a></th><td>${(X.wb[k] / X.M / 6).toFixed(1)}</td><td><b>${(X.w[k] / X.M).toFixed(1)}</b></td><td>${(X.wr[k] / X.wb[k] * 6).toFixed(1)}</td></tr>`).join('')}</tbody></table></div>`;
    const du = duels(m.v, xiOf(m.a), xiOf(m.b)), v = DB.venues[m.v], z = v.rec || v.all;
    $('#m-more').innerHTML = `<div class="two">${card(m.a, A)}${card(m.b, B)}</div><h3>Match-ups that matter</h3><p class="hint">What the model expects ball by ball in the overs where the two usually meet. These blend each player's record against pace or spin, not just their few past meetings.</p>
      <div class="two"><div><h4>Batter on top</h4>${du.bat.map(duelRow).join('')}</div><div><h4>Bowler on top</h4>${du.bowl.map(duelRow).join('')}</div></div>
      <h3>${esc(m.v)}</h3><p>${v.rec ? 'Since 2023' : `From ${v.y[0]} to ${v.y[1]}`}, first innings average ${z.avg1} here, sides batting first have won ${pc(z.bf)} of ${z.n} matches, and captains chose to field ${pc(z.fld)} of the time. <a href="#venues">Compare grounds</a></p>`;
  }
};
const duelRow = d => `<div class="duelrow"><span><a href="#player-${d.b.id}">${esc(d.b.n)}</a> <small>v</small> <a href="#player-${d.w.id}">${esc(d.w.n)}</a><small>${d.when}, ${STYLE[d.w.s].toLowerCase()}</small></span><b>${d.sr.toFixed(0)}<small>strike rate</small></b><b>${(1 / d.out).toFixed(0)}<small>balls a wicket</small></b></div>`;
function duels(v, A, B) {
  const P = DB.model, L = [], go = (X, Y) => { const bs = X.slice(0, 7).map(i => P27[i][0]), ws = Y.map(i => P27[i][0]).filter(p => Scenario.overs(p) > 1.4 && p.s); for (const w of ws) { const pn = [w.pr[0] + w.pr[1], w.pr[2], w.pr[3] * 1.3]; const ph = pn.indexOf(Math.max(...pn)); for (const b of bs) { if (ph === 0 && b.ord > 4 || ph === 2 && b.ord < 4) continue; L.push(Object.assign({ b, w, when: ['Powerplay', 'Middle overs', 'Death overs'][ph] }, E2.duel(P, b, w, ph, v))); } } }; go(A, B); go(B, A);
  const avg = {}; ['Powerplay', 'Middle overs', 'Death overs'].forEach(k => { const q = L.filter(x => x.when === k); avg[k] = mean(q.map(x => x.val)); }); L.forEach(x => { x.e = x.val - avg[x.when]; }); L.sort((a, b) => b.e - a.e);
  const uniq = l => { const s = {}, o = []; for (const x of l) { if ((s[x.b.id] || 0) + (s[x.w.id] || 0) > 0) continue; s[x.b.id] = s[x.w.id] = 1; o.push(x); if (o.length === 4) break; } return o; }; return { bat: uniq(L), bowl: uniq(L.slice().reverse()) };
}

/* ---------- live match ---------- */
const Lv = { inn: 2, bat: 'RCB', bowl: 'GT', v: 'Narendra Modi, Ahmedabad', runs: 92, wk: 3, ov: 10, ba: 2, target: 188, s: 3, n: 5, sb: 18, nb: 6, used: null, last: '', tok: 0, c: {} };
Pages.live = {
  title: 'Live match', data: ['model', 'venues'],
  html: () => `<section class="wrap head"><h1>Live match</h1><p class="lead">Enter the score at any point and see who is winning. It opens on an invented chase as an example.</p></section><section class="wrap simgrid live"><form class="controls" id="l-ctl"></form><div class="results" id="l-out" aria-live="polite"></div></section>`,
  init(root) { indexPlayers(); this.form(); this.run(); const f = $('#l-ctl'); f.addEventListener('submit', e => e.preventDefault()); f.addEventListener('change', e => { this.read(e.target); this.form(); this.run(); }); },
  leave() { Lv.tok++; },
  read(t) {
    const g = i => $('#' + i), num = (i, a, b) => Math.max(a, Math.min(b, Math.round(+g(i).value || 0))); Lv.inn = +g('l-inn').value; if (t.id === 'l-bat' && t.value === Lv.bowl) Lv.bowl = Lv.bat; if (t.id === 'l-bat') Lv.bat = t.value; if (t.id === 'l-bowl') { if (t.value === Lv.bat) Lv.bat = Lv.bowl; Lv.bowl = t.value; }
    if (t.id === 'l-bat' || t.id === 'l-bowl') { Lv.used = null; Lv.last = ''; Lv.s = Math.min(Lv.wk, 9); Lv.n = Lv.s + 1; Lv.sb = Lv.nb = 0; this.form(); return; }
    Lv.v = g('l-v').value; Lv.runs = num('l-runs', 0, 350); const w = num('l-wk', 0, 9); Lv.ov = num('l-ov', 0, 19); Lv.ba = num('l-ba', 0, 5); if (g('l-target')) Lv.target = num('l-target', 1, 351);
    Lv.s = +g('l-s').value; Lv.n = +g('l-n').value; if (Lv.n === Lv.s) Lv.n = Lv.s ? Lv.s - 1 : 1; if (w !== Lv.wk) { Lv.wk = w; if (Math.max(Lv.s, Lv.n) < w + 1) { Lv.s = w; Lv.n = w + 1; Lv.sb = 0; Lv.nb = 0; } } Lv.sb = t.id === 'l-wk' ? Lv.sb : num('l-sb', 0, 90); Lv.nb = t.id === 'l-wk' ? Lv.nb : num('l-nb', 0, 90); Lv.last = g('l-last').value;
    if (t.dataset.used) { Lv.used = Lv.used || this.spread(); Lv.used[t.dataset.used] = Math.max(0, Math.min(4, +t.value || 0)); } else if (t.id === 'l-ov') Lv.used = null;
  },
  spread() { // overs so far, shared out the way this attack usually bowls
    const l = xiOf(Lv.bowl).map(i => P27[i][0]), pn = E2.plan(l), n = Lv.ov, left = l.map(() => 0); for (let o = 0; o < n; o++) { const f = o < 3 ? 0 : o < 6 ? 1 : o < 15 ? 2 : 3; let b = 0, bs = -1; l.forEach((p, i) => { const upto = [0, 1, 2, 3].slice(0, f + 1).reduce((s, k) => s + pn[i][k] * (k < f ? 1 : (o + 1 - [0, 3, 6, 15][f]) / [3, 3, 9, 5][f]), 0) - left[i]; if (left[i] < 4 && upto > bs) { bs = upto; b = i; } }); left[b]++; } return Object.fromEntries(l.map((p, i) => [p.id, left[i]]));
  },
  form() {
    const X = xiOf(Lv.bat), Y = xiOf(Lv.bowl), u = Lv.used || this.spread(), nm = i => P27[i][0].n, tot = Object.values(u).reduce((a, b) => a + b, 0), nf = (i, l, v, a, b) => `<label class="fld">${l}<input type="number" inputmode="numeric" id="${i}" min="${a}" max="${b}" value="${v}"></label>`;
    $('#l-ctl').innerHTML = `<div class="grid2"><label class="fld">Batting<select id="l-bat">${NOW.map(t => opt(t, teamName(t), Lv.bat)).join('')}</select></label><label class="fld">Bowling<select id="l-bowl">${NOW.map(t => opt(t, teamName(t), Lv.bowl)).join('')}</select></label><label class="fld">Ground<select id="l-v">${VEN().map(v => opt(v, v, Lv.v)).join('')}</select></label><label class="fld">Innings<select id="l-inn">${opt('1', 'First', '' + Lv.inn)}${opt('2', 'Second, chasing', '' + Lv.inn)}</select></label></div>
      <div class="grid4">${nf('l-runs', 'Runs', Lv.runs, 0, 350)}${nf('l-wk', 'Wickets', Lv.wk, 0, 9)}${nf('l-ov', 'Overs', Lv.ov, 0, 19)}${nf('l-ba', 'Balls', Lv.ba, 0, 5)}${Lv.inn === 2 ? nf('l-target', 'Target', Lv.target, 1, 351) : ''}</div>
      <div class="grid2"><label class="fld">On strike<select id="l-s">${X.map((i, k) => opt('' + k, nm(i), '' + Lv.s)).join('')}</select></label>${nf('l-sb', 'Balls faced', Lv.sb, 0, 90)}<label class="fld">Other end<select id="l-n">${X.map((i, k) => opt('' + k, nm(i), '' + Lv.n)).join('')}</select></label>${nf('l-nb', 'Balls faced', Lv.nb, 0, 90)}</div>
      <details class="box"${this.open ? ' open' : ''}><summary>Overs bowled so far</summary><p class="hint">Filled in the way this attack usually bowls. Correct it if you know better.${tot !== Lv.ov ? ` <b class="warn">These add up to ${tot}, not ${Lv.ov}.</b>` : ''}</p><div class="overs">${Y.filter(i => P27[i][0].s).map(i => `<label>${esc(nm(i))}<input type="number" id="u-${i}" data-used="${i}" min="0" max="4" value="${u[i] || 0}"></label>`).join('')}</div><label class="fld">Bowled the last over<select id="l-last">${opt('', 'Not sure', Lv.last)}${Y.map(i => opt(i, nm(i), Lv.last)).join('')}</select></label></details>`;
    const d = $('#l-ctl details'); d.addEventListener('toggle', () => { this.open = d.open; });
  },
  async run() {
    const tok = ++Lv.tok, alive = () => tok === Lv.tok, X = xiOf(Lv.bat), Y = xiOf(Lv.bowl), u = Lv.used || this.spread(), h = homeOf(Lv.v), edge = h === Lv.bat ? 0.11 : h === Lv.bowl ? -0.11 : 0, lb = Lv.ov * 6 + Lv.ba;
    const st = (dr = 0, dw = 0, dl = 0) => { const cr = [Lv.s, Lv.n], gone = X.map((_, i) => i).filter(i => !cr.includes(i)).slice(0, Lv.wk); let s = Lv.s, n = Lv.n, sb = Lv.sb; if (dw) { gone.push(s); s = X.map((_, i) => i).find(i => !gone.includes(i) && i !== n); sb = 0; } return { inn: Lv.inn, runs: Lv.runs + dr, wk: Lv.wk + dw, lb: Math.min(120, lb + dl), target: Lv.target, s: s == null ? n : s, n, sb: dw ? 0 : sb + (dl ? 3 : 0), nb: Lv.nb + (dl ? 3 : 0), out: gone, used: Y.map(i => u[i] || 0), last: Lv.last ? Y.indexOf(Lv.last) : -1 }; };
    if (Lv.inn === 2 && Lv.runs >= Lv.target) { $('#l-out').innerHTML = `<div class="verdict"><h2>${teamName(Lv.bat)} have won</h2></div>`; return; }
    $('#l-out').classList.add('busy'); const o = { edge };
    const job = L => ({ bat: X, bowl: Y, venue: Lv.v, L });
    await slices('live', (n, seed) => ({ ...job(st()), o: { ...o, n, seed } }), 8000, 1000, alive, (R, p) => this.show(R, p));
    if (!alive() || lb >= 114) return; const alt = [['Quiet over, 4 runs', 4, 0], ['Good over, 12 runs', 12, 0], ['Huge over, 20 runs', 20, 0], ['4 runs and a wicket', 4, 1]].filter(a => Lv.wk + a[2] < 10 && !(Lv.inn === 2 && Lv.runs + a[1] >= Lv.target));
    const r = await Promise.all(alt.map(a => Pool.run('live', { ...job(st(a[1], a[2], 6)), o: { ...o, n: 6400, seed: 1000 } }))); if (!alive()) return;
    $('#l-next').innerHTML = `<h3>After the next over</h3>${alt.map((a, i) => `<div class="hrow"><span>${a[0]}</span>${Charts.bar(r[i].p, TEAMS[Lv.bat].c, pc(r[i].p, 1))}<b>${pc(r[i].p)}</b></div>`).join('')}`;
  },
  show(R, prog) {
    const p = mean(R.map(r => r.p)), fin = [].concat(...R.map(r => r.fin)).sort((a, b) => a - b), lb = Lv.ov * 6 + Lv.ba, need = Lv.target - Lv.runs, left = 120 - lb, nx = $('#l-next') ? $('#l-next').innerHTML : ''; $('#l-out').classList.remove('busy');
    $('#l-out').innerHTML = `<div class="verdict"><h2>${p > 0.97 ? teamName(Lv.bat) + ' almost there' : p < 0.03 ? teamName(Lv.bowl) + ' almost there' : p > 0.55 ? teamName(Lv.bat) + ' ahead' : p < 0.45 ? teamName(Lv.bowl) + ' ahead' : 'Nothing in it'}</h2><div class="duel"><div style="flex:${Math.max(.02, p)};background:${TEAMS[Lv.bat].c};color:${TEAMS[Lv.bat].k}"><b>${pc(p)}</b><span>${teamName(Lv.bat)}</span></div><div style="flex:${Math.max(.02, 1 - p)};background:${TEAMS[Lv.bowl].c};color:${TEAMS[Lv.bowl].k}"><b>${p > .995 || p < .005 ? pc(1 - p) : 100 - Math.round(p * 100) + '%'}</b><span>${teamName(Lv.bowl)}</span></div></div>
      <dl class="facts"><div><dt>Score</dt><dd>${Lv.runs}/${Lv.wk}<small>after ${Lv.ov}.${Lv.ba} overs, ${(Lv.runs / Math.max(1, lb) * 6).toFixed(1)} an over</small></dd></div>${Lv.inn === 2 ? `<div><dt>Needed</dt><dd>${need} off ${left}<small>${(need / Math.max(1, left) * 6).toFixed(1)} an over</small></dd></div>` : `<div><dt>Likely total</dt><dd>${quant(fin, .5)}<small>${quant(fin, .1)} to ${quant(fin, .9)} in 8 of 10</small></dd></div><div><dt>Reach 200</dt><dd>${pc(fin.filter(x => x >= 200).length / fin.length)}</dd></div>`}</dl></div>${prog < 1 ? `<div class="prog"><i style="width:${prog * 100}%"></i></div>` : ''}<div id="l-next">${nx}</div><p class="hint">In testing on ${(2813).toLocaleString('en-IN')} real positions from 2020 to 2026, this model's percentages matched how often teams went on to win. <a href="#accuracy">See the test</a></p>`;
  }
};

/* ---------- all-time match-ups ---------- */
const At = { a: 'MI|2013', b: 'CSK|2018', v: 'Wankhede, Mumbai', p: 0, tok: 0 };
const FAMOUS = [['MI|2013', 'CSK|2018'], ['DCH|2009', 'SRH|2016'], ['RR|2008', 'RCB|2016'], ['KKR|2024', 'MI|2020'], ['CSK|2011', 'RCB|2026'], ['GT|2022', 'PBKS|2014']];
Pages.alltime = {
  title: 'All-time match-ups', data: ['model', 'alltime', 'venues', 'seasons'],
  html: () => `<section class="wrap head"><h1>All-time match-ups</h1><p class="lead">Any side from any season against any other. Each player is rated against the standard of his own year, then both teams play under 2026 scoring.</p></section>
    <section class="wrap"><div class="chips">${FAMOUS.map(([a, b]) => `<button data-f="${a},${b}">${a.replace('|', ' ')} v ${b.replace('|', ' ')}</button>`).join('')}</div></section><section class="wrap matchbar" id="a-bar"></section><section class="wrap" id="a-out" aria-live="polite"></section>`,
  init(root) { this.bar(); this.run(); root.addEventListener('click', e => { const f = e.target.closest('[data-f]'); if (f) { [At.a, At.b] = f.dataset.f.split(','); this.bar(); this.run(); } }); root.addEventListener('change', e => { const t = e.target; if (t.id === 'a-v') At.v = t.value; else if (t.id === 'a-p') At.p = +t.value; else { const s = t.id[2], [tm, y] = At[s].split('|'); if (t.id.endsWith('t')) { const ys = Object.keys(DB.alltime).filter(k => k.startsWith(t.value + '|')).map(k => k.split('|')[1]); At[s] = t.value + '|' + (ys.includes(y) ? y : ys[ys.length - 1]); } else At[s] = tm + '|' + t.value; } this.bar(); this.run(); }); },
  leave() { At.tok++; },
  bar() { const K = Object.keys(DB.alltime), ts = [...new Set(K.map(k => k.split('|')[0]))], f = (s, l) => { const [t, y] = At[s].split('|'); return `<div class="fld pair">${l}<div><select id="a-${s}t" aria-label="${l} team">${ts.map(x => opt(x, teamName(x), t)).join('')}</select><select id="a-${s}y" aria-label="${l} season">${K.filter(k => k.startsWith(t + '|')).map(k => k.split('|')[1]).map(x => opt(x, x, y)).join('')}</select></div></div>`; }; $('#a-bar').innerHTML = f('a', 'First side') + f('b', 'Second side') + `<label class="fld">Ground<select id="a-v">${VEN().map(v => opt(v, v, At.v)).join('')}</select></label><label class="fld">Scoring<select id="a-p">${opt('0', 'As in 2026, about 195', '' + At.p)}${opt('-1.5', 'As in the early years, about 165', '' + At.p)}</select></label>`; },
  async run() {
    const tok = ++At.tok, alive = () => tok === At.tok, m = { ...At }; $('#a-out').classList.add('busy'); const pre = k => DB.alltime[k].map(p => ({ ...p, sb: [60, 60, 60, 60, 60], sw: [60, 60, 60, 60, 60] }));
    await slices('match', (n, seed) => ({ A: pre(m.a), B: pre(m.b), venue: m.v, o: { n, seed, cond: { pitch: m.p } } }), 6000, 750, alive, (R, prog) => {
      $('#a-out').classList.remove('busy'); const n = R.reduce((s, r) => s + r.n, 0), p = R.reduce((s, r) => s + r.a, 0) / n, info = k => { const [t, y] = k.split('|'), s = DB.seasons[y], i = s.tb.findIndex(x => x[0] === t); return s.champ === t ? 'Champions' : s.ru === t ? 'Runners-up' : `Finished ${i + 1}${['st', 'nd', 'rd'][i] || 'th'}`; }, side = (k, key) => { const X = R[0][key], g = (f, i) => R.reduce((s, r) => s + r[key][f][i], 0), M = R.reduce((s, r) => s + r[key].m, 0), names = Object.fromEntries(DB.alltime[k].map(q => [q.id, q.n])); return `<div><h3>${chip(k.split('|')[0])} ${k.split('|')[1]} <small>${info(k)}</small></h3><table class="mini"><thead><tr><th class="name">Player</th><th>Runs</th><th>Overs</th><th>Wkts</th></tr></thead><tbody>${X.ids.map((i, j) => `<tr><th class="name">${esc(names[i])}</th><td><b>${(g('r', j) / M).toFixed(0)}</b></td><td>${g('wb', j) / M / 6 > 0.2 ? (g('wb', j) / M / 6).toFixed(1) : ''}</td><td>${g('wb', j) / M / 6 > 0.2 ? (g('w', j) / M).toFixed(1) : ''}</td></tr>`).join('')}</tbody></table></div>`; };
      const [ta, ya] = m.a.split('|'), [tb, yb] = m.b.split('|'), same = ta === tb;
      $('#a-out').innerHTML = `<div class="verdict"><h2>${Math.abs(p - .5) < .02 ? 'Too close to call' : `${teamName(p > .5 ? ta : tb)} ${p > .5 ? ya : yb} would win more often`}</h2><div class="duel"><div style="flex:${p};background:${TEAMS[ta].c};color:${TEAMS[ta].k}"><b>${pc(p)}</b><span>${ta} ${ya}</span></div><div style="flex:${1 - p};background:${same ? 'var(--ink2)' : TEAMS[tb].c};color:${same ? 'var(--bg)' : TEAMS[tb].k}"><b>${100 - Math.round(p * 100)}%</b><span>${tb} ${yb}</span></div></div></div>${prog < 1 ? `<div class="prog"><i style="width:${prog * 100}%"></i></div>` : ''}<div class="two">${side(m.a, 'A')}${side(m.b, 'B')}</div><p class="hint">Each side fields its most-used eleven of that season plus one Impact Player, chosen for bowling when the attack was short. Ratings compare a player with his own year, so this asks who dominated more, not who would win with today's fitness and bats.</p>`;
    });
  }
};
