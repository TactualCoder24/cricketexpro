/* Season replay, 2027 milestones and phase specialists */

/* ---------- a season day by day ---------- */
const Rp = { y: '2026', at: null };
const Replay = {
  /* the league table after every match day; a side bowled out counts as using all its overs */
  days(y) {
    const c = this.c || (this.c = {}); if (c[y]) return c[y]; const s = DB.seasons[y], T = Object.fromEntries(s.tb.map(x => [x[0], { t: x[0], p: 0, w: 0, l: 0, n: 0, pts: 0, rf: 0, bf: 0, ra: 0, ba: 0 }])), out = [], L = s.m.filter(m => !m[10]), end = s.tb.map(x => x[0]);
    L.forEach((m, i) => {
      const [d, , a, b, bf, i1, i2, w, , dl] = m; T[a].p++; T[b].p++;
      if (!w) [a, b].forEach(t => { T[t].n++; T[t].pts++; }); else { const l = w === a ? b : a; T[w].w++; T[w].pts += 2; T[l].l++; if (!dl && i1 && i2) { const x = T[bf], z = T[bf === a ? b : a], b1 = 120, b2 = i2[1] >= 10 || i2[0] <= i1[0] ? 120 : i2[2]; x.rf += i1[0]; x.bf += b1; z.ra += i1[0]; z.ba += b1; z.rf += i2[0]; z.bf += b2; x.ra += i2[0]; x.ba += b2; } }
      if (i === L.length - 1 || L[i + 1][0] !== d) { const last = i === L.length - 1, nr = q => (q.bf ? q.rf / q.bf : 0) - (q.ba ? q.ra / q.ba : 0), R = Object.values(T).map(q => ({ ...q, r: nr(q) })).sort(last ? (p, q) => end.indexOf(p.t) - end.indexOf(q.t) : (p, q) => q.pts - p.pts || q.r - p.r); out.push({ d, R, m: L.filter(x => x[0] === d) }); }
    }); return c[y] = out;
  }
};
Pages.race = {
  title: y => `IPL ${y || Rp.y} day by day`, data: ['seasons'],
  html(y) { if (y && DB.seasons[y] && y !== Rp.y) { Rp.y = y; Rp.at = null; } return `<section class="wrap head"><h1>Season replay</h1><p class="lead">Move through any season and watch the table change, one match day at a time.</p></section><section class="wrap"><label class="fld slimmer">Season<select id="r-y">${Object.keys(DB.seasons).reverse().map(x => opt(x, 'IPL ' + x, Rp.y)).join('')}</select></label><div class="rbar"><button class="btn small" id="r-play">Play</button><input type="range" id="r-at" min="0" step="1" aria-label="Match day"></div><div id="r-tab"></div></section><section class="wrap" id="r-line"></section>`; },
  init() {
    const setY = () => { const D = Replay.days(Rp.y), r = $('#r-at'); r.max = D.length - 1; if (Rp.at == null || Rp.at >= D.length) Rp.at = D.length - 1; r.value = Rp.at; this.show(); this.lines(); };
    $('#r-y').addEventListener('change', e => { this.stop(); Rp.y = e.target.value; Rp.at = null; setY(); }); $('#r-at').addEventListener('input', e => { this.stop(); Rp.at = +e.target.value; this.show(); });
    $('#r-play').addEventListener('click', () => { if (this.tm) { this.stop(); return; } const n = Replay.days(Rp.y).length; if (Rp.at >= n - 1) Rp.at = -1; $('#r-play').textContent = 'Pause'; const step = () => { Rp.at++; $('#r-at').value = Rp.at; this.show(); if (Rp.at >= n - 1) this.stop(); }; step(); this.tm = setInterval(step, 650); }); setY();
  },
  stop() { clearInterval(this.tm); this.tm = null; const b = $('#r-play'); if (b) b.textContent = 'Play'; }, leave() { clearInterval(this.tm); this.tm = null; },
  show() {
    const D = Replay.days(Rp.y), x = D[Rp.at], was = Rp.at ? D[Rp.at - 1].R.map(q => q.t) : null;
    $('#r-tab').innerHTML = `<h2>${longDate(x.d)}</h2><p class="hint">Match day ${Rp.at + 1} of ${D.length}. ${x.m.map(m => m[7] ? `${m[7]} beat ${m[7] === m[2] ? m[3] : m[2]}` : `${m[2]} v ${m[3]}, no result`).join('; ')}.</p><table class="mini slimt"><thead><tr><th></th><th class="name">Team</th><th>P</th><th>W</th><th>L</th><th>NR</th><th>Pts</th><th>Move</th></tr></thead><tbody>${x.R.map((q, i) => { const mv = was ? was.indexOf(q.t) - i : 0; return `<tr class="${i === 3 ? 'cut' : ''}"><td class="rk">${i + 1}</td><th class="name">${chip(q.t)}<span class="opt">${teamName(q.t)}</span></th><td>${q.p}</td><td>${q.w}</td><td>${q.l}</td><td>${q.n}</td><td><b>${q.pts}</b></td><td>${mv ? `<span class="${mv > 0 ? 'up' : 'dn'}">${mv > 0 ? '\u25b2' : '\u25bc'} ${Math.abs(mv)}</span>` : ''}</td></tr>`; }).join('')}</tbody></table>${Rp.at === D.length - 1 ? `<p class="gap"><b>${teamName(DB.seasons[Rp.y].champ)}</b> went on to win the title. <a href="#season-${Rp.y}">Full season</a></p>` : ''}`;
  },
  lines() { const D = Replay.days(Rp.y), T = DB.seasons[Rp.y].tb.map(x => x[0]), n = T.length; $('#r-line').innerHTML = `<h2>Position through the season</h2>${Charts.line(T.map(t => ({ n: t, c: lineC(t), v: D.map(x => -(x.R.findIndex(q => q.t === t) + 1)) })), D.map((_, i) => i + 1), { w: innerWidth < 700 ? Math.max(320, innerWidth - 32) : 1100, h: 380, lo: -n - .5, hi: -.5, rank: Array.from({ length: n }, (_, i) => -i - 1), f: x => Math.round(Math.abs(x)) || 1, every: 10, label: 'League position of every team by match day' })}<p class="hint">By match day. Teams level on points are split by net run rate. Before the last day that leaves out rain-shortened matches, so close calls may differ from the table shown at the time.</p>`; }
};

/* ---------- milestones within reach in 2027 ---------- */
const STONES = { r: ['runs', 1000, 1, 2, 3], w: ['wickets', 50, 7, 8, 9], s: ['sixes', 50, 6], m: ['matches', 50, 0], ct: ['catches', 50] };
const Miles = {
  list() {
    if (this.c) return this.c; indexPlayers(); const out = []; for (const i in P27) {
      if (!DB.careers.p[i]) continue; const o = Book.sum(Book.rows(i)), f = DB.forecast.pl[i]; if (!f) continue;
      for (const k of ['r', 'w', 's', 'm']) { const [l, step, ix, , hi] = STONES[k], next = (Math.floor(o[k] / step) + 1) * step, need = next - o[k], mid = f[ix], top = hi ? f[hi] : k === 'm' ? mid : mid * 1.5; if (k === 'm' && next < 100 || k === 's' && next < 100 || need > top || mid < 1) continue; out.push({ i, k, l, next, need, mid, now: o[k], ok: need <= mid }); }
    } return this.c = out.sort((a, b) => b.next / STONES[b.k][1] - a.next / STONES[a.k][1] || a.need / a.mid - b.need / b.mid);
  },
  after(k) { indexPlayers(); const ix = STONES[k][2], A = Object.keys(DB.careers.p).map(i => { const now = Book.rows(i).reduce((s, r) => s + r[k], 0), f = P27[i] && DB.forecast.pl[i]; return { i, now, add: f ? Math.round(f[ix]) : 0 }; }), rank = A.slice().sort((a, b) => b.now - a.now).map(x => x.i); return A.sort((a, b) => b.now + b.add - a.now - a.add).slice(0, 12).map(x => ({ ...x, was: rank.indexOf(x.i) + 1 })); }
};
Pages.milestones = {
  title: 'Milestones in 2027', data: ['careers', 'model', 'forecast'],
  html() {
    const L = Miles.list(), pl = x => `<span class="pn">${chip(P27[x.i][1])}<a href="#career-${x.i}">${esc(Book.name(x.i))}</a></span>`, tab = (h, k) => { const Q = L.filter(x => x.k === k); return Q.length ? `<section class="wrap"><h2>${h}</h2><div class="scroll"><table class="mini big"><thead><tr><th class="name">Player</th><th>Now</th><th>Next</th><th>Needs</th><th>Forecast for 2027</th><th class="l">Chance</th></tr></thead><tbody>${Q.slice(0, 14).map(x => `<tr><th class="name">${pl(x)}</th><td>${num(x.now)}</td><td><b>${num(x.next)}</b></td><td>${num(x.need)}</td><td>${x.mid.toFixed(0)}</td><td class="l">${x.ok ? '<span class="up"><b>On course</b></span>' : 'Needs a big year'}</td></tr>`).join('')}</tbody></table></div></section>` : ''; };
    const order = (h, k) => `<div><h3>${h}</h3><table class="mini"><thead><tr><th></th><th class="name">Player</th><th>Now</th><th>After 2027</th><th>Move</th></tr></thead><tbody>${Miles.after(k).map((x, i) => `<tr><td class="rk">${i + 1}</td><th class="name"><a href="#career-${x.i}">${esc(Book.name(x.i))}</a></th><td>${num(x.now)}</td><td><b>${num(x.now + x.add)}</b></td><td>${x.was !== i + 1 ? `<span class="${x.was > i + 1 ? 'up' : 'dn'}">${x.was > i + 1 ? '\u25b2' : '\u25bc'} ${Math.abs(x.was - i - 1)}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>`, big = L.filter(x => x.k === 'r').sort((a, b) => b.next - a.next)[0];
    return `<section class="wrap head"><h1>Milestones in 2027</h1><p class="lead">Career landmarks within reach next season, set against what the forecast expects.${big ? ` The biggest: ${esc(Book.name(big.i))} needs ${num(big.need)} for ${num(big.next)} runs.` : ''}</p></section>${tab('Runs', 'r')}${tab('Wickets', 'w')}${tab('Sixes', 's')}${tab('Matches', 'm')}<section class="wrap"><p class="hint">Every team plays 14 league matches. The forecast shows about 13 for a regular because it averages in injuries, rest and washouts, plus the chance of playoff games.</p></section><section class="wrap"><h2>How the all-time lists could look</h2><p class="hint">Today\u2019s totals plus the average forecast for 2027.</p><div class="two">${order('Runs', 'r')}${order('Wickets', 'w')}</div></section><section class="wrap"><p class="hint">On course means the average forecast is enough. Needs a big year means it would take one of the better simulated seasons. The forecast allows for injury and not being picked.</p></section>`;
  }
};

/* ---------- phase specialists ---------- */
const Ps = { k: 'bat', ph: 2, e: 'new', s: 'sr' }, PHN = ['Powerplay, overs 1 to 6', 'Middle, overs 7 to 15', 'Death, overs 16 to 20'];
Pages.phases = {
  title: 'Phase specialists', data: ['phases'],
  html: () => `<section class="wrap head"><h1>Phase specialists</h1><p class="lead">Who scores fastest at the death, and who is hardest to hit in the powerplay.</p></section><section class="wrap matchbar"><label class="fld">Show<select id="p-k">${opt('bat', 'Batting', Ps.k)}${opt('bowl', 'Bowling', Ps.k)}</select></label><label class="fld">Phase<select id="p-ph">${PHN.map((n, i) => opt(String(i), n, String(Ps.ph))).join('')}</select></label><label class="fld">Seasons<select id="p-e">${opt('new', 'Since 2023', Ps.e)}${opt('all', 'Since 2008', Ps.e)}</select></label><label class="fld">Sort by<select id="p-s"></select></label></section><section class="wrap" id="p-out" aria-live="polite"></section>`,
  init(root) { this.n = 25; const sorts = () => { $('#p-s').innerHTML = (Ps.k === 'bat' ? [['sr', 'Strike rate'], ['r', 'Runs'], ['six', 'Sixes'], ['bp', 'Balls per dismissal']] : [['ec', 'Economy'], ['w', 'Wickets'], ['dot', 'Dot balls'], ['bw', 'Balls per wicket']]).map(([k, l]) => opt(k, l, Ps.s)).join(''); }; sorts(); root.addEventListener('change', () => { const k0 = Ps.k; Ps.k = $('#p-k').value; Ps.ph = +$('#p-ph').value; Ps.e = $('#p-e').value; if (k0 !== Ps.k) { Ps.s = Ps.k === 'bat' ? 'sr' : 'ec'; sorts(); } else Ps.s = $('#p-s').value; this.n = 25; this.show(); }); root.addEventListener('click', e => { if (e.target.closest('[data-more]')) { this.n += 50; this.show(); } }); this.show(); },
  show() {
    const bat = Ps.k === 'bat', min = Ps.e === 'all' ? 240 : 120, L = Object.entries(DB.phases).map(([i, x]) => { const q = x[Ps.e] && x[Ps.e][bat ? 0 : 1][Ps.ph]; if (!q || q[0] < min) return null; const [b, r, w, a, c] = q; return bat ? { i, n: x.n, b, r, w, four: a, six: c, sr: r / b * 100, bp: w ? b / w : b } : { i, n: x.n, b, r, w, dot: a / b * 100, ec: r / b * 6, bw: w ? b / w : b + 999 }; }).filter(Boolean), low = ['ec', 'bw'].includes(Ps.s); L.sort((a, b) => low ? a[Ps.s] - b[Ps.s] : b[Ps.s] - a[Ps.s]);
    const C = bat ? [['sr', 'SR', o => o.sr.toFixed(1)], ['r', 'Runs', o => num(o.r)], ['b', 'Balls', o => num(o.b)], ['six', '6s', o => o.six], ['four', '4s', o => o.four], ['bp', 'Balls per out', o => o.w ? o.bp.toFixed(1) : 'not out']] : [['ec', 'Econ', o => o.ec.toFixed(2)], ['w', 'Wkts', o => o.w], ['bw', 'Balls per wkt', o => o.w ? o.bw.toFixed(1) : '\u2013'], ['dot', 'Dot balls', o => o.dot.toFixed(0) + '%'], ['b', 'Balls', o => num(o.b)]];
    $('#p-out').innerHTML = `<div class="scroll"><table class="mini big"><thead><tr><th></th><th class="name">Player</th>${C.map(([k, l]) => `<th${k === Ps.s ? ` aria-sort="${low ? 'ascending' : 'descending'}"` : ''}>${l}</th>`).join('')}</tr></thead><tbody>${L.slice(0, this.n).map((o, q) => `<tr><td class="rk">${q + 1}</td><th class="name"><a href="#career-${o.i}">${esc(o.n)}</a></th>${C.map(([k, , f]) => `<td>${k === Ps.s ? `<b>${f(o)}</b>` : f(o)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${L.length > this.n ? '<button class="gap" data-more>Show more</button>' : ''}<p class="hint">${L.length} players with at least ${min} balls ${bat ? 'faced' : 'bowled'} in this phase.${Ps.e === 'all' ? ' Scoring has risen a lot since 2008, so recent batters and early bowlers have an advantage here.' : ''}</p>`;
  }
};
