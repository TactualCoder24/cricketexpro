/* Things to play with: build a side, compare two players, guess the player */

/* ---------- build your own side ---------- */
const My = { l: [], q: '', opp: 'champs', v: 'Wankhede, Mumbai', tok: 0, res: null };
const Eras = { // every rated player-season, best season first
  all() {
    if (this.c) return this.c; const o = {}; for (const k in DB.alltime) for (const p of DB.alltime[k]) { const v = E2.value(DB.model, eraRec(p)), bowl = Math.min(4, p.pr.reduce((a, b) => a + b, 0)); (o[p.id] = o[p.id] || { id: p.id, n: p.n, s: [] }).s.push({ k, p, bowl, bat: v.b, ball: -(v.w[0] + v.w[1] + v.w[2]) / 3 }); }
    const S = Object.values(o).flatMap(x => x.s), ab = mean(S.filter(s => s.p.pos <= 6).map(s => s.bat)), bs = S.filter(s => s.bowl > 2), aw = mean(bs.map(s => s.ball));
    S.forEach(s => { s.val = 20 * Math.max(-.3, s.bat - ab) * (s.p.pos <= 7 ? 1 : .3) + (s.bowl > 1 ? s.bowl * 6 * (s.ball - aw + .1) : 0); }); Object.values(o).forEach(x => x.s.sort((a, b) => b.val - a.val)); return this.c = o;
  },
  get(id, k) { const x = this.all()[id]; return x && (x.s.find(s => s.k === k) || null); }
};
const eraRec = p => ({ ...p, sb: [60, 60, 60, 60, 60], sw: [60, 60, 60, 60, 60] });
const kText = k => k.replace('|', ' '), keeps = id => Book.rows(id).some(r => r.st), job = (id, s) => keeps(id) ? 'keeper' : s.bowl > 2.4 && s.p.pos >= 7 ? 'bowler' : s.bowl > 1.2 ? 'all-rounder' : 'batter';
Pages.myxi = {
  title: 'Build your own side', data: ['model', 'alltime', 'careers', 'seasons', 'venues'],
  html: () => `<section class="wrap head"><h1>Build your own side</h1><p class="lead">Pick any twelve players from any IPL season, then play them against every champion since 2008.</p></section>
    <section class="wrap simgrid"><div class="controls"><label class="fld">Add a player<input type="search" id="x-q" placeholder="Kohli, Malinga, Gayle" autocomplete="off"></label><div id="x-hits"></div><div id="x-side"></div></div><div class="results" id="x-out" aria-live="polite"></div></section>`,
  init(root, arg) {
    Eras.all(); if (arg) { const l = arg.split('.').map(x => { const [i, t, y] = x.split('~'); return [i, `${t}|${y}`]; }).filter(([i, k]) => Eras.get(i, k)); if (l.length) { My.l = [...new Map(l).entries()].slice(0, 12); My.res = null; } } else if (!My.l.length) My.l = store.get('myxi', []).filter(([i, k]) => Eras.get(i, k));
    this.side(); this.out(); $('#x-q').addEventListener('input', e => { My.q = e.target.value; this.hits(); });
    root.addEventListener('change', e => { const t = e.target; if (t.dataset.yr) { My.l.find(x => x[0] === t.dataset.yr)[1] = t.value; this.changed(); } else if (t.id === 'x-opp') { My.opp = t.value; this.play(); } else if (t.id === 'x-v') { My.v = t.value; this.play(); } });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, i = My.l.findIndex(x => x[0] === (d.up || d.rm));
      if (d.add) { if (My.l.length < 12) { const s = Eras.all()[d.add].s[0]; My.l.push([d.add, s.k]); this.arrange(d.add); My.q = $('#x-q').value = ''; this.hits(); this.changed(); $('#x-q').focus(); } }
      else if (d.rm) { My.l.splice(i, 1); this.changed(); } else if (d.up && i > 0) { [My.l[i - 1], My.l[i]] = [My.l[i], My.l[i - 1]]; this.changed(); }
      else if ('fill' in d) this.fill(); else if ('clear' in d) { My.l = []; this.changed(); } else if ('play' in d) this.play();
      else if ('share' in d) { const u = location.origin + location.pathname + '#myxi-' + My.l.map(([i, k]) => i + '~' + k.replace('|', '~')).join('.'); navigator.clipboard.writeText(u).then(() => { $('#x-msg').textContent = 'Link copied'; }, () => { $('#x-msg').textContent = 'Copying was blocked here'; }); }
    });
  },
  leave() { My.tok++; },
  changed() { My.tok++; My.res = null; store.set('myxi', My.l); this.side(); this.out(); },
  arrange(id) { const pos = ([i, k]) => Eras.get(i, k).p.pos, x = My.l.pop(), at = My.l.findIndex(y => pos(y) > pos(x)); My.l.splice(at < 0 ? My.l.length : at, 0, x); },
  hits() {
    const q = My.q.trim(), A = Eras.all(); if (!q) { $('#x-hits').innerHTML = ''; return; } const L = Object.values(A).map(x => [nameScore(x.n, q), x]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || b[1].s.length - a[1].s.length).slice(0, 6);
    $('#x-hits').innerHTML = L.length ? `<ul class="pickl">${L.map(([, x]) => { const on = My.l.some(y => y[0] === x.id); return `<li><button data-add="${x.id}"${on || My.l.length >= 12 ? ' disabled' : ''}><b>${esc(x.n)}</b><small>${on ? 'Already in' : `${job(x.id, x.s[0])}, best in ${kText(x.s[0].k)}`}</small></button></li>`; }).join('')}</ul>` : '<p class="hint">No rated player by that name. Only players who were regulars in a season can be picked.</p>';
  },
  bowling: () => My.l.map(([i, k]) => Eras.get(i, k).bowl).filter(x => x > 1),
  side() {
    const n = My.l.length, bw = this.bowling(), warn = []; if (n && !My.l.some(([i]) => keeps(i))) warn.push('No wicketkeeper yet.'); if (n >= 7 && bw.length < 5) warn.push(`Only ${bw.length} ${bw.length === 1 ? 'player bowls' : 'players bowl'} regularly. Aim for five or more.`);
    $('#x-side').innerHTML = `<h3>Your side, in batting order <small>${n} of 12</small></h3>${n ? `<ol class="mine">${My.l.map(([i, k], q) => { const x = Eras.all()[i]; return `<li><span><a href="#career-${i}">${esc(x.n)}</a><small>${job(i, Eras.get(i, k))}</small></span><select data-yr="${i}" id="yr-${i}" aria-label="Season for ${esc(x.n)}">${x.s.slice().sort((a, b) => a.k.slice(-4) - b.k.slice(-4)).map(s => opt(s.k, kText(s.k), k)).join('')}</select><button data-up="${i}"${q ? '' : ' disabled'} aria-label="Move ${esc(x.n)} up">\u2191</button><button data-rm="${i}" aria-label="Remove ${esc(x.n)}">\u00d7</button></li>`; }).join('')}</ol>` : '<p class="hint">Eleven players and an Impact Player. Each is as good as he was in the season you choose.</p>'}
      ${warn.map(w => `<p class="warn">${w}</p>`).join('')}<div class="chips gap">${n === 12 ? '<button class="btn small" data-play>Play</button><button data-share>Copy link</button>' : `<button class="btn small" data-fill>${n ? 'Fill the rest for me' : 'Pick a side for me'}</button>`}${n ? '<button data-clear>Clear</button>' : ''}<span id="x-msg" role="status"></span></div>`;
  },
  fill() { // strong players at random, keeping room for a keeper and six bowlers
    const A = Object.values(Eras.all()), kind = x => job(x.id, x.s[0]), top = f => A.filter(f).sort((a, b) => b.s[0].val - a.s[0].val).slice(0, 26), take = f => { const L = top(f).filter(x => !My.l.some(y => y[0] === x.id)); if (!L.length || My.l.length >= 12) return; const x = L[Math.floor(Math.random() * L.length)]; My.l.push([x.id, x.s[0].k]); this.arrange(x.id); };
    if (!My.l.some(([i]) => keeps(i))) take(x => kind(x) === 'keeper'); for (let g = 0; g < 12 && this.bowling().length < 6; g++) take(x => x.s[0].bowl > (this.bowling().length < 4 ? 3 : 1.5) && kind(x) !== 'keeper'); for (let g = 0; g < 14 && My.l.length < 12; g++) take(x => x.s[0].p.pos <= 6 && kind(x) !== 'bowler'); this.changed(); this.play();
  },
  bar() { const K = Object.keys(DB.alltime).sort((a, b) => b.slice(-4) - a.slice(-4) || a.localeCompare(b)); return `<div class="grid2 slim"><label class="fld">Play against<select id="x-opp">${opt('champs', 'Every champion since 2008', My.opp)}${K.map(k => opt(k, kText(k), My.opp)).join('')}</select></label><label class="fld">Ground<select id="x-v">${VEN().map(v => opt(v, v, My.v)).join('')}</select></label></div>`; },
  out() { if (My.res) { this.show(...My.res); return; } $('#x-out').innerHTML = `<h2>${My.l.length === 12 ? 'Ready to play' : 'Pick twelve players'}</h2><p class="measure">${My.l.length === 12 ? 'Press Play to send them out against all 19 champions.' : 'Search for players you like, or let the site pick a side and change it.'} Every player is rated against the standard of his own season, and the matches are played under 2026 scoring. There is no limit on overseas players.</p>`; },
  async play() {
    if (My.l.length !== 12) return; const tok = ++My.tok, alive = () => tok === My.tok, me = My.l.map(([i, k], q) => ({ ...eraRec(Eras.get(i, k).p), ord: q + 1 })), them = k => DB.alltime[k].map(eraRec), opp = My.opp === 'champs' ? Object.keys(DB.seasons).map(y => DB.seasons[y].champ + '|' + y) : [My.opp], n = opp.length > 1 ? 400 : 4000, R = []; let next = 0;
    $('#x-out').innerHTML = `${this.bar()}<p class="loading">Playing\u2026</p>`; await Pool.start();
    try {
      if (opp.length > 1) await Promise.all(Array.from({ length: Pool.lanes }, async () => { while (next < opp.length && alive()) { const i = next++; R[i] = await Pool.run('match', { A: me, B: them(opp[i]), venue: My.v, o: { n, seed: 77 + i } }); } }));
      else await slices('match', (m, seed) => ({ A: me, B: them(opp[0]), venue: My.v, o: { n: m, seed } }), n, 500, alive, parts => { R.length = 0; R.push(...parts); });
    } catch (err) { if (alive()) $('#x-out').innerHTML = `${this.bar()}<p class="warn">The match stopped: ${esc(err.message)}</p>`; return; }
    if (!alive()) return; My.res = [opp, R]; this.show(opp, R);
  },
  show(opp, R) {
    const champs = opp.length > 1, S = (r, k, f, i) => r.reduce((s, x) => s + x[k][f][i], 0), M = R.reduce((s, r) => s + r.A.m, 0), won = r => r.a / r.n, all = R.reduce((s, r) => s + r.a, 0) / R.reduce((s, r) => s + r.n, 0), ids = R[0].A.ids, nm = i => Eras.all()[i].n;
    const card = `<h3>What each player adds</h3><div class="scroll"><table class="mini"><thead><tr><th class="name">Player</th><th>Runs a match</th><th>SR</th><th>Overs</th><th>Wickets</th><th>Econ</th></tr></thead><tbody>${ids.map((i, q) => { const r = S(R, 'A', 'r', q), b = S(R, 'A', 'b', q), wb = S(R, 'A', 'wb', q), ov = wb / M / 6; return `<tr><th class="name">${esc(nm(i))} <small>${kText(My.l.find(x => x[0] === i)[1])}</small></th><td><b>${(r / M).toFixed(1)}</b></td><td>${b / M > .5 ? (r / b * 100).toFixed(0) : ''}</td><td>${ov > .2 ? ov.toFixed(1) : ''}</td><td>${ov > .2 ? `<b>${(S(R, 'A', 'w', q) / M).toFixed(1)}</b>` : ''}</td><td>${ov > .2 ? (S(R, 'A', 'wr', q) / wb * 6).toFixed(1) : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
    const beat = R.filter(r => won(r) > .5).length;
    $('#x-out').innerHTML = `${this.bar()}${champs ? `<div class="verdict"><h2>Your side has the edge over ${beat} of ${opp.length} champions</h2><p>They win ${pc(all)} of all matches, ${R[0].n} against each side.</p></div>${opp.map((k, i) => [k, won(R[i])]).sort((a, b) => a[1] - b[1]).map(([k, p]) => `<div class="hrow"><span>${chip(k.split('|')[0])}${k.split('|')[1]}</span>${Charts.bar(p, p > .5 ? 'var(--up)' : 'var(--ink3)', `Your side wins ${pc(p)} against ${kText(k)}`)}<b>${pc(p)}</b></div>`).join('')}<p class="hint">Hardest first. Results within about 5 points of 50% are too close to call.</p>` : `<div class="verdict"><h2>${Math.abs(all - .5) < .02 ? 'Too close to call' : all > .5 ? 'Your side would win more often' : `${kText(opp[0])} would win more often`}</h2><div class="duel"><div style="flex:${all};background:var(--turf);color:#fff"><b>${pc(all)}</b><span>Your side</span></div><div style="flex:${1 - all};background:${TEAMS[opp[0].split('|')[0]].c};color:${TEAMS[opp[0].split('|')[0]].k}"><b>${100 - Math.round(all * 100)}%</b><span>${teamName(opp[0].split('|')[0])} ${opp[0].split('|')[1]}</span></div></div></div>`}${card}`;
  }
};

/* ---------- compare two players ---------- */
const Cp = { a: 'ba607b88', b: '' };
const byName = q => Object.keys(DB.careers.p).map(i => [nameScore(Book.name(i), q), Book.rows(i).reduce((s, r) => s + r.m, 0), i]).filter(x => x[0]).sort((x, y) => y[0] - x[0] || y[1] - x[1])[0];
const nameList = id => `<datalist id="${id}">${Object.values(DB.careers.p).map(v => `<option value="${esc(v[0])}">`).join('')}</datalist>`;
Pages.compare = {
  title: 'Compare players', data: ['careers', 'matchups', 'model'],
  html(arg) {
    if (arg) { const [a, b] = arg.split('-'); if (DB.careers.p[a]) Cp.a = a; if (DB.careers.p[b]) Cp.b = b; } if (!Cp.b) Cp.b = byName('Rohit Sharma')[2];
    return `<section class="wrap head"><h1>Compare players</h1><p class="lead">Any two players from any season, side by side.</p></section><section class="wrap"><div class="grid2 slim"><label class="fld">First player<input type="search" id="k-a" list="k-l" value="${esc(Book.name(Cp.a))}" autocomplete="off"></label><label class="fld">Second player<input type="search" id="k-b" list="k-l" value="${esc(Book.name(Cp.b))}" autocomplete="off"></label></div>${nameList('k-l')}<div id="k-out" aria-live="polite"></div></section>`;
  },
  init() { ['a', 'b'].forEach(s => $('#k-' + s).addEventListener('input', e => { const x = byName(e.target.value); if (x && x[2] !== Cp[s]) { Cp[s] = x[2]; this.show(); } })); this.show(); },
  show() {
    const I = [Cp.a, Cp.b], L = I.map(i => Book.rows(i)), S = L.map(l => Book.sum(l)), head = i => `<a href="#career-${i}">${esc(Book.name(i))}</a>`; if (I[0] === I[1]) { $('#k-out').innerHTML = '<p>Pick two different players.</p>'; return; }
    const row = (l, k, f, low, ok = () => true) => { if (!S.some(ok)) return ''; const v = S.map(o => ok(o) && o[k] != null ? o[k] : null), best = v[0] == null || v[1] == null || v[0] === v[1] ? -1 : (v[0] > v[1]) !== !!low ? 0 : 1; return `<tr><th class="name">${l}</th>${S.map((o, i) => `<td>${v[i] == null ? '\u2013' : i === best ? `<b class="best">${f ? f(o) : num(v[i])}</b>` : f ? f(o) : num(v[i])}</td>`).join('')}</tr>`; };
    const bat = o => o.inn, bowl = o => o.bb >= 60, D = DB.matchups, ix = I.map(i => D.p.findIndex(p => p[0] === i)), duel = [[0, 1], [1, 0]].map(([a, b]) => { const x = D.m.find(m => m[0] === ix[a] && m[1] === ix[b]); return x ? `<p>${head(I[a])} has faced ${x[2]} ${x[2] === 1 ? 'ball' : 'balls'} from ${head(I[b])}: ${x[3]} ${x[3] === 1 ? 'run' : 'runs'}, out ${x[4] === 0 ? 'never' : x[4] === 1 ? 'once' : x[4] + ' times'}.</p>` : ''; }).join('');
    const chart = (k, l, min) => S.some(o => o[k] >= min) ? `<h2 class="gap2">${l} by season</h2><div class="two">${I.map((i, q) => `<div><h3>${esc(Book.name(i))}</h3>${bars(L[q], k)}</div>`).join('')}</div>` : '';
    $('#k-out').innerHTML = `<div class="scroll"><table class="mini cmp"><thead><tr><th class="name"></th>${I.map((i, q) => `<th>${head(i)}<br><small>${S[q].ts.join(', ')}, ${span(S[q].ys)}</small></th>`).join('')}</tr></thead><tbody>${row('Matches', 'm') + row('Player of the match', 'pom') + row('Runs', 'r', null, 0, bat) + row('Batting average', 'avg', o => fx(o.avg), 0, bat) + row('Strike rate', 'sr', o => fx(o.sr), 0, bat) + row('Highest score', 'hs', hs, 0, bat) + row('Hundreds', 'c', null, 0, bat) + row('Fifties', 'l', null, 0, bat) + row('Sixes', 's', null, 0, bat) + row('Wickets', 'w', null, 0, bowl) + row('Bowling average', 'bavg', o => fx(o.bavg), 1, bowl) + row('Economy', 'ec', o => fx(o.ec, 2), 1, bowl) + row('Catches', 'ct')}</tbody></table></div><p class="hint">Bold green is the better figure. Scoring has risen a lot since 2008, so strike rates and economies from different eras are not like for like.</p>${duel ? `<h2 class="gap2">Against each other</h2>${duel}` : ''}${chart('r', 'Runs', 200)}${chart('w', 'Wickets', 10)}`;
  }
};

/* ---------- guess the player ---------- */
const Qz = { day: true, id: null, g: [], done: 0, n: 0 };
const dayNo = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 29)) / 864e5) + 1; };
Pages.quiz = {
  title: 'Guess the player', data: ['careers', 'model'],
  html: () => `<section class="wrap head"><h1>Guess the player</h1><p class="lead">Six guesses. Each wrong one gives you another clue.</p></section><section class="wrap" id="q-out"></section>`,
  pool() { return this.L || (this.L = Object.keys(DB.careers.p).filter(i => { const o = Book.sum(Book.rows(i)); return o.m >= 70 && (o.r >= 1000 || o.w >= 50); }).sort()); },
  init(root) {
    const L = this.pool(), d = dayNo(); if (!Qz.id || Qz.day && Qz.n !== d) this.daily(L, d);
    root.addEventListener('submit', e => { e.preventDefault(); const q = $('#q-in').value, x = q.trim() && byName(q); if (!x) { $('#q-msg').textContent = 'No player by that name. Try a surname.'; return; } if (Qz.g.includes(x[2])) { $('#q-msg').textContent = `You already tried ${Book.name(x[2])}.`; return; } this.guess(x[2]); });
    root.addEventListener('click', e => { if (e.target.closest('[data-skip]')) this.guess(''); if (e.target.closest('[data-new]')) { let i; do { i = L[Math.floor(Math.random() * L.length)]; } while (i === Qz.id); Object.assign(Qz, { day: false, id: i, g: [], done: 0 }); this.show(); } if (e.target.closest('[data-day]')) { this.daily(L, d); this.show(); } }); this.show();
  },
  daily(L, d) { const s = store.get('quiz', {}), g = s.day === d ? s.g : []; Object.assign(Qz, { day: true, n: d, id: L[((d * 61) % L.length + L.length) % L.length], g }); Qz.done = g.includes(Qz.id) ? 1 : g.length >= 6 ? -1 : 0; },
  guess(i) {
    if (Qz.done) return; Qz.g = [...Qz.g, i]; Qz.done = i === Qz.id ? 1 : Qz.g.length >= 6 ? -1 : 0;
    if (Qz.day) { const s = store.get('quiz', {}), run = Qz.done === 1 ? (s.last === Qz.n - 1 ? (s.run || 0) + 1 : 1) : Qz.done ? 0 : s.run || 0; store.set('quiz', { day: Qz.n, g: Qz.g, run, last: Qz.done === 1 ? Qz.n : s.last }); } this.show(); if (!Qz.done) $('#q-in').focus();
  },
  clues(i) {
    const L = Book.rows(i), o = Book.sum(L), bw = o.w >= 50 && o.w * 20 > o.r, best = L.slice().sort((a, b) => bw ? b.w - a.w : b.r - a.r)[0], init = Book.name(i).split(' ');
    return [`Played ${o.m} IPL matches.`, bw ? `Took ${o.w} wickets at ${fx(o.ec, 2)} an over.` : `Scored ${num(o.r)} runs at a strike rate of ${fx(o.sr)}.`, `First season ${Math.min(...o.ys)}, latest ${Math.max(...o.ys)}.`, bw ? `Best season: ${best.w} wickets in ${best.y}. Best bowling: ${bbi(o)}.` : `Best season: ${best.r} runs in ${best.y}. Highest score: ${hs(o)}.`, `Played for ${o.ts.map(teamName).join(', ')}.`, `Surname starts with ${init[init.length - 1][0]}, and the full name has ${Book.name(i).replace(/[^a-z]/gi, '').length} letters as written here.`];
  },
  hint(g) { if (!g) return 'Skipped'; const a = Book.sum(Book.rows(Qz.id)), b = Book.sum(Book.rows(g)), t = b.ts.filter(x => a.ts.includes(x)), y = Math.min(...a.ys) - Math.min(...b.ys); return `${t.length ? `Shared a team: ${t.join(', ')}` : 'No team in common'}. The answer started ${y === 0 ? 'in the same season' : y > 0 ? 'later' : 'earlier'}.`; },
  show() {
    const C = this.clues(Qz.id), n = Math.min(6, Qz.g.length + 1), s = store.get('quiz', {});
    $('#q-out').innerHTML = `<h2>${Qz.day ? `Daily player ${Qz.n}` : 'Practice'}</h2>${Qz.done ? `<div class="verdict"><h2>${Qz.done > 0 ? `Yes, ${esc(Book.name(Qz.id))}` : `It was ${esc(Book.name(Qz.id))}`}</h2><p>${Qz.done > 0 ? `You got there in ${Qz.g.length} ${Qz.g.length === 1 ? 'guess' : 'guesses'}.` : 'Out of guesses.'}${Qz.day && s.run > 1 ? ` That is ${s.run} days in a row.` : ''} <a href="#career-${Qz.id}">See the full career</a></p></div>` : `<form class="slim" id="q-f"><label class="fld">Your guess, ${6 - Qz.g.length} left<input type="search" id="q-in" list="q-l" autocomplete="off"></label>${nameList('q-l')}<div class="chips gap"><button class="btn small">Guess</button><button type="button" data-skip>Skip for a clue</button></div><p id="q-msg" class="warn" role="status"></p></form>`}
      <div class="two"><div><h3>Clues</h3><ol class="clues">${(Qz.done ? C : C.slice(0, n)).map(c => `<li>${esc(c)}</li>`).join('')}</ol></div><div>${Qz.g.length ? `<h3>Your guesses</h3><ul class="hits">${Qz.g.map(g => `<li><b>${g ? esc(Book.name(g)) : '\u2013'}</b><small>${g === Qz.id ? 'Correct' : this.hint(g)}</small></li>`).join('')}</ul>` : ''}</div></div>
      <div class="chips gap"><button data-new>${Qz.day ? 'Play a practice round' : 'Another one'}</button>${Qz.day ? '' : '<button data-day>Back to the daily player</button>'}</div>${Qz.done && Qz.day ? '<p class="hint gap">A new player appears tomorrow.</p>' : ''}`;
  }
};
