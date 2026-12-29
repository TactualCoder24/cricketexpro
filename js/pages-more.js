/* Match finder, team histories and the match of the day */
const Games = {
  /* every match that had a ball bowled, newest first, with how it was won */
  all() {
    if (this.c) return this.c; return this.c = Object.entries(DB.seasons).flatMap(([y, s]) => s.m.filter(m => m[4]).map(([d, v, a, b, bf, i1, i2, w, tie, dl, po]) => {
      const sec = bf === a ? b : a, g = { k: `${d}_${a}_${b}`, d, y: +y, v, a, b, bf, sec, i1, i2, w, tie, dl, po, runs: (i1 ? i1[0] : 0) + (i2 ? i2[0] : 0), how: '', close: 999, big: -1 };
      if (tie) { g.how = w ? `${w} won in a Super Over` : 'Tied'; g.close = 0; } else if (!w) g.how = 'No result'; else if (dl) g.how = `${w} won (DLS)`;
      else if (w === bf) { const n = i1[0] - i2[0]; g.how = `${w} won by ${n} ${n === 1 ? 'run' : 'runs'}`; g.close = n; g.big = n; } else { const n = 10 - i2[1], left = 120 - i2[2]; g.how = `${w} won by ${n} ${n === 1 ? 'wicket' : 'wickets'}, ${left} ${left === 1 ? 'ball' : 'balls'} left`; g.close = 1 + left * 1.5; g.big = left * 1.5; }
      return g;
    })).sort((x, y) => x.d < y.d ? 1 : -1);
  },
  table: L => `<div class="scroll"><table class="mini"><thead><tr><th class="l">Date</th><th class="l">Batted first</th><th class="l">Batted second</th><th class="l">Result</th><th class="l opt">Ground</th></tr></thead><tbody>${L.map(g => { const s = i => i ? `${i[0]}/${i[1]}` : ''; return `<tr${g.po ? ' class="po"' : ''}><td class="l">${cardLink(g.k, new Date(g.d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))}</td><td class="l">${chip(g.bf)}${s(g.i1)}</td><td class="l">${chip(g.sec)}${s(g.i2)}</td><td class="l">${g.how}</td><td class="l opt"><a href="#ground-${slug(g.v)}">${esc(g.v)}</a></td></tr>`; }).join('')}</tbody></table></div>`,
  /* a match played on this date if there is one, otherwise a close finish; the same for everyone all day */
  today() {
    const t = new Date(), md = `${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`, on = this.all().filter(g => g.w && g.d.slice(5) === md).sort((a, b) => b.po - a.po || a.close - b.close);
    if (on.length) return { g: on[0], on: true, n: on.length }; const L = this.all().filter(g => g.w && g.close <= 4); return { g: L[((dayNo() * 37) % L.length + L.length) % L.length], on: false };
  },
  card() { const { g, on, n } = this.today(), s = i => `${i[0]}/${i[1]}`; return `<section class="wrap"><h2>${on ? 'On this day' : 'Match of the day'}</h2><a class="motd" href="#card-${g.k}"><small>${longDate(g.d)}, ${esc(g.v)}</small><span>${chip(g.bf)}<b>${s(g.i1)}</b></span><span>${chip(g.sec)}<b>${s(g.i2)}</b></span><strong>${g.how}</strong></a><p class="gap">${on && n > 1 ? `${n} IPL matches were played on this date. ` : ''}<a href="#matches">Find any match</a></p></section>`; }
};

/* ---------- match finder ---------- */
const Fm = { t: '', o: '', y: '', v: '', k: 'new' };
const FKINDS = { new: ['Newest first', () => true, (a, b) => a.d < b.d ? 1 : -1], close: ['Closest finishes', g => g.close <= 10, (a, b) => a.close - b.close || (a.d < b.d ? 1 : -1)], super: ['Super Overs', g => g.tie, (a, b) => a.d < b.d ? 1 : -1], runs: ['Most runs in a match', g => g.i1 && g.i2, (a, b) => b.runs - a.runs], easy: ['Biggest wins', g => g.big >= 40, (a, b) => b.big - a.big], po: ['Playoffs', g => g.po, (a, b) => a.d < b.d ? 1 : -1], final: ['Finals', g => Games.fin().has(g.k), (a, b) => a.d < b.d ? 1 : -1] };
Games.fin = function () { return this.f || (this.f = new Set(Object.values(DB.seasons).map(s => { const m = s.m[s.m.length - 1]; return `${m[0]}_${m[2]}_${m[3]}`; }))); };
Pages.matches = {
  title: 'Find a match', data: ['seasons', 'venues'],
  html() {
    const T = Object.keys(TEAMS), sel = (id, l, any, L, cur) => `<label class="fld">${l}<select id="${id}">${any ? opt('', any, cur) : ''}${L.map(([v, n]) => opt(v, n, cur)).join('')}</select></label>`, teams = T.map(t => [t, teamName(t)]);
    return `<section class="wrap head"><h1>Find a match</h1><p class="lead">All ${num(Games.all().length)} IPL matches, with thrillers, Super Overs and run-fests one click away.</p></section><section class="wrap matchbar five">${sel('f-k', 'Show', '', Object.entries(FKINDS).map(([k, x]) => [k, x[0]]), Fm.k)}${sel('f-t', 'Team', 'Any team', teams, Fm.t)}${sel('f-o', 'Against', 'Anyone', teams, Fm.o)}${sel('f-y', 'Season', 'All seasons', Object.keys(DB.seasons).reverse().map(y => [y, y]), Fm.y)}${sel('f-v', 'Ground', 'All grounds', Object.keys(DB.venues).sort().map(v => [v, v]), Fm.v)}</section><section class="wrap" id="f-out" aria-live="polite"></section>`;
  },
  init(root) { this.n = 40; root.addEventListener('change', () => { for (const k of ['k', 't', 'o', 'y', 'v']) Fm[k] = $('#f-' + k).value; this.n = 40; this.show(); }); root.addEventListener('click', e => { if (e.target.closest('[data-more]')) { this.n += 100; this.show(); } if (e.target.closest('[data-luck]')) { const L = this.list(); location.hash = 'card-' + L[Math.floor(Math.random() * L.length)].k; } }); this.show(); },
  list() { const [, f, s] = FKINDS[Fm.k], has = (g, t) => !t || g.a === t || g.b === t; return Games.all().filter(g => f(g) && has(g, Fm.t) && has(g, Fm.o) && (!Fm.y || g.y === +Fm.y) && (!Fm.v || g.v === Fm.v)).sort(s); },
  show() { const L = this.list(); $('#f-out').innerHTML = L.length ? `<p class="chips mid"><b>${num(L.length)} ${L.length === 1 ? 'match' : 'matches'}</b><button data-luck>Open one at random</button></p>${Games.table(L.slice(0, this.n))}${L.length > this.n ? '<button class="gap" data-more>Show more</button>' : ''}<p class="hint">${Fm.k === 'close' ? 'Ties first, then the smallest margins, counting a ball left as worth about a run and a half. ' : Fm.k === 'easy' ? 'By runs, or by balls left when chasing. ' : ''}${['close', 'easy'].includes(Fm.k) ? 'Matches decided by the DLS method are left out. ' : ''}Bold rows are playoff matches.</p>` : `<p>${Fm.t && Fm.t === Fm.o ? 'Pick two different teams.' : 'No match fits all of that. Clear one of the filters.'}</p>`; }
};

/* ---------- team history ---------- */
Pages.club = {
  title: t => `${teamName(t)} history`, data: ['seasons', 'careers'],
  html(t) {
    if (!TEAMS[t]) return '<section class="wrap head"><h1>Team not found</h1></section>'; const T = TEAMS[t], G = Games.all().filter(g => g.a === t || g.b === t), W = G.filter(g => g.w === t).length, D = G.filter(g => g.w && g.w !== t).length, S = Object.entries(DB.seasons).filter(([, s]) => s.tb.some(x => x[0] === t)), won = S.filter(([, s]) => s.champ === t).map(([y]) => y);
    const P = Object.keys(DB.careers.p).map(i => { const r = Book.rows(i).filter(r => r.t === t); return r.length ? { i, ...Book.sum(r) } : null; }).filter(Boolean), link = i => `<a href="#career-${i}">${esc(Book.name(i))}</a>`;
    const top = (h, L, f) => L.length ? `<div><h3>${h}</h3><ol class="tops">${L.slice(0, 8).map(o => `<li><span>${link(o.i)}<small>${o.m} matches, ${span(o.ys)}</small></span><b>${f(o)}</b></li>`).join('')}</ol></div>` : '', by = (k, min = 1) => P.filter(o => o[k] >= min).sort((a, b) => b[k] - a[k]);
    const inn = G.flatMap(g => [[g.bf, g.i1], [g.sec, g.i2]].filter(([x, i]) => x === t && i).map(([, i]) => [i, g])), full = inn.filter(([i, g]) => i[1] >= 10 || i[2] >= 120), tot = (h, L) => `<div><h3>${h}</h3><ol class="tops">${L.slice(0, 5).map(([i, g]) => `<li><span>${cardLink(g.k)}</span><b>${i[0]}/${i[1]}</b></li>`).join('')}</ol></div>`;
    const fin = (y, s) => s.champ === t ? '<b class="best">Champions</b>' : s.ru === t ? 'Runners-up' : s.po.some(p => p.includes(t)) ? 'Playoffs' : 'League stage', V = {}; G.forEach(g => { const o = g.a === t ? g.b : g.a, q = V[o] = V[o] || [0, 0, 0]; q[0]++; if (g.w) q[g.w === t ? 1 : 2]++; });
    return `<section class="thead" style="--c:${T.c};--k:${T.k}"><div class="wrap"><h1>${T.n}</h1><p class="lead">${T.was ? T.was + '. ' : ''}${S.length} ${S.length === 1 ? 'season' : 'seasons'}, ${span(S.map(([y]) => +y))}.</p><dl class="facts"><div><dt>Titles</dt><dd>${won.length}${won.length ? `<small>${won.join(', ')}</small>` : ''}</dd></div><div><dt>Matches</dt><dd>${G.length}</dd></div><div><dt>Won</dt><dd>${W}</dd></div><div><dt>Lost</dt><dd>${D}</dd></div><div><dt>Win rate</dt><dd>${pc(W / (W + D))}</dd></div><div><dt>Players used</dt><dd>${P.length}</dd></div></dl></div></section>
    <section class="wrap"><p class="pager">${NOW.includes(t) ? `<a href="#team-${t.toLowerCase()}">2027 team and forecast</a>` : ''}<a href="#matches" data-mine>All ${G.length} matches</a></p><h2>Leaders</h2><div class="lead3">${top('Most runs', by('r'), o => num(o.r))}${top('Most wickets', by('w'), o => o.w)}${top('Most matches', by('m'), o => o.m)}${top('Highest score', by('hs').sort((a, b) => b.hs - a.hs || b.hsn - a.hsn), hs)}${top('Best bowling', P.filter(o => o.bi).sort((a, b) => b.bw - a.bw || a.bwr - b.bwr), bbi)}${top('Most sixes', by('s'), o => o.s)}</div></section>
    <section class="wrap"><h2>Team totals</h2><div class="two">${tot('Highest', inn.slice().sort((a, b) => b[0][0] - a[0][0]))}${tot('Lowest', full.sort((a, b) => a[0][0] - b[0][0]))}</div></section>
    <section class="wrap two"><div><h2>Season by season</h2><table class="mini"><thead><tr><th class="name">Season</th><th>League</th><th>W</th><th>L</th><th class="l">Finish</th></tr></thead><tbody>${S.slice().reverse().map(([y, s]) => { const i = s.tb.findIndex(x => x[0] === t); return `<tr><th class="name"><a href="#season-${y}">${y}</a></th><td>${ord(i + 1)}</td><td>${s.tb[i][2]}</td><td>${s.tb[i][3]}</td><td class="l">${fin(y, s)}</td></tr>`; }).join('')}</tbody></table></div><div><h2>Against each team</h2><table class="mini"><thead><tr><th class="name">Opponent</th><th>Played</th><th>Won</th><th>Lost</th></tr></thead><tbody>${Object.entries(V).sort((a, b) => b[1][0] - a[1][0]).map(([o, q]) => `<tr><th class="name">${chip(o)}<a href="#versus-${t}-${o}">${teamName(o)}</a></th><td>${q[0]}</td><td><b>${q[1]}</b></td><td>${q[2]}</td></tr>`).join('')}</tbody></table></div></section>`;
  },
  init(root, t) { root.addEventListener('click', e => { if (e.target.closest('[data-mine]')) Object.assign(Fm, { t, o: '', y: '', v: '', k: 'new' }); }); }
};
