/* The record book: search, careers, scorecards, records and head-to-heads */
const num = n => n.toLocaleString('en-IN'), longDate = d => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const cardTitle = k => { const [d, a, b] = k.split('_'); return `${a} v ${b}, ${longDate(d)}`; };
const cardLink = (k, t) => `<a href="#card-${k}">${t || cardTitle(k)}</a>`;
const chips = ts => ts.map(t => `<span class="chip" style="--c:${TEAMS[t].c};--k:${TEAMS[t].k}">${t}</span>`).join('');

/* Career rows are arrays; turn them into objects once and add up any selection of them. */
const Book = {
  rows(id) { const D = DB.careers, c = this.c || (this.c = {}); return c[id] || (c[id] = (D.p[id] || ['', []])[1].map(r => Object.fromEntries(D.k.map((k, i) => [k, r[i]])))); },
  name: id => (DB.careers.p[id] || [id])[0],
  sum(L) {
    const o = { ts: [], ys: [] }; DB.careers.k.slice(2).forEach(k => { o[k] = 0; }); let first = true;
    L.forEach(r => {
      for (const k in r) if (!['y', 't', 'hs', 'hsn', 'bw', 'bwr'].includes(k)) o[k] += r[k];
      if (!o.ts.includes(r.t)) o.ts.push(r.t); if (!o.ys.includes(r.y)) o.ys.push(r.y);
      if (r.hs > o.hs || r.hs === o.hs && r.hsn) { o.hs = r.hs; o.hsn = r.hsn; }
      if (r.bi && (first || r.bw > o.bw || r.bw === o.bw && r.bwr < o.bwr)) { o.bw = r.bw; o.bwr = r.bwr; first = false; }
    });
    const outs = o.inn - o.no; o.avg = outs ? o.r / outs : null; o.sr = o.b ? o.r / o.b * 100 : null; o.ec = o.bb ? o.br / o.bb * 6 : null; o.bavg = o.w ? o.br / o.w : null; o.bsr = o.w ? o.bb / o.w : null; return o;
  }
};
const fx = (v, d = 1) => v == null ? '\u2013' : v.toFixed(d), hs = o => o.inn ? o.hs + (o.hsn ? '*' : '') : '\u2013', bbi = o => o.bi ? `${o.bw}/${o.bwr}` : '\u2013', span = ys => { const a = Math.min(...ys), b = Math.max(...ys); return a === b ? a : `${a}\u2013${b}`; };
const now27 = id => { indexPlayers(); return P27[id] ? P27[id][1] : null; };

/* "Chris Gayle" should find "CH Gayle": every word must match, or its first letter must match an initial. */
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.']/g, '');
function nameScore(name, q) {
  const n = plain(name); q = plain(q).trim(); if (!q) return 0; if (n === q) return 5; if (n.startsWith(q)) return 4; if (n.includes(' ' + q)) return 3; if (n.includes(q)) return 2;
  const Q = q.split(/\s+/), W = n.split(/\s+/); if (Q.length < 2) return 0; const last = Q[Q.length - 1];
  return W.slice(1).some(w => w.startsWith(last)) && Q.slice(0, -1).every(x => W[0][0] === x[0] && W[0].length <= 3 || W.some(w => w.startsWith(x))) ? 1 : 0;
}

/* ---------- search ---------- */
const PLACES = [['race', 'Season replay', 'points table day by day timeline'], ['milestones', 'Milestones in 2027', 'landmarks 10000 runs next'], ['phases', 'Phase specialists', 'powerplay middle death overs finisher'], ['matches', 'Find a match', 'closest thriller super over finals biggest win'], ['myxi', 'Build your own side', 'my team dream eleven xi fantasy'], ['compare', 'Compare players', 'versus side by side'], ['quiz', 'Guess the player', 'game daily quiz'], ['simulate', 'Season simulator', 'what if scenario 2027 forecast'], ['match', 'Match predictor', 'who will win prediction'], ['live', 'Live win chance', 'score probability'], ['fixtures', '2027 match by match', 'fixtures schedule'], ['players', '2027 player projections', 'orange cap purple cap forecast'], ['careers', 'Every IPL player', 'stats runs wickets leaderboard'], ['records', 'Records', 'highest score best bowling fastest fifty hundred partnership'], ['versus', 'Head to head', 'batter bowler matchup rivalry team'], ['seasons', 'Every season', 'winners champions history points table'], ['venues', 'Grounds', 'stadium pitch'], ['trends', 'What has changed', 'trends scoring sixes'], ['alltime', 'All-time match-ups', 'great sides'], ['accuracy', 'How accurate is it?', ''], ['glossary', 'Glossary', 'meaning']];
const Se = { q: '' };
function find(q) {
  const P = Object.entries(DB.careers.p).map(([id, v]) => [nameScore(v[0], q), id, v[0], v[1].reduce((s, r) => s + r[2], 0)]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || b[3] - a[3]), has = new Set(P.map(x => x[1])); indexPlayers();
  const fresh = Object.keys(P27).filter(i => !DB.careers.p[i] && !has.has(i)).map(i => [nameScore(P27[i][0].n, q), i, P27[i][0].n]).filter(x => x[0]), s = plain(q).trim(), yr = (s.match(/\b20\d\d\b/) || [])[0], words = s.replace(/\b20\d\d\b/, '').replace(/\bipl\b/, '').split(/\s+v(?:s|ersus)?\s+|\s+/).filter(Boolean);
  const T = Object.keys(TEAMS).filter(t => words.length && (words.includes(t.toLowerCase()) || words.join(' ').length > 2 && plain(TEAMS[t].n + ' ' + (TEAMS[t].was || '')).includes(words.join(' '))));
  return { P, fresh, T, Y: Object.keys(DB.seasons).filter(y => y === yr), V: words.length ? Object.keys(DB.venues).filter(v => plain(v).includes(words.join(' '))) : [], X: words.length ? PLACES.filter(p => plain(p[1] + ' ' + p[2]).includes(words.join(' '))) : [], yr };
}
Pages.search = {
  title: 'Search', data: ['model', 'careers', 'seasons', 'venues'],
  html: () => `<section class="wrap head"><h1>Search the IPL</h1><label class="fld bigfind">Player, team, season or ground<input type="search" id="s-q" value="${esc(Se.q)}" placeholder="Dhoni, MI v CSK, 2016, Wankhede" autocomplete="off"></label></section><section class="wrap" id="s-out" aria-live="polite"></section>`,
  init() { const go = () => { Se.q = $('#s-q').value; this.show(); }; $('#s-q').addEventListener('input', go); $('#s-q').focus({ preventScroll: true }); this.show(); },
  show() {
    const o = $('#s-out'); if (!Se.q.trim()) { o.innerHTML = `<div class="look">${PLACES.slice(0, 16).map(([h, n]) => `<a href="#${h}"><b>${n}</b></a>`).join('')}</div>`; return; }
    const R = find(Se.q), out = [], sec = (h, L) => { if (L.length) out.push(`<h2>${h}</h2><ul class="hits">${L.join('')}</ul>`); };
    sec('Players', [...R.P.slice(0, 15).map(([, id, n]) => { const a = Book.sum(Book.rows(id)); return `<li><a href="#career-${id}">${esc(n)}</a><span>${chips(a.ts)}</span><small>${span(a.ys)}, ${a.m} matches, ${num(a.r)} runs, ${a.w} wickets</small></li>`; }), ...R.fresh.map(([, id, n]) => `<li><a href="#player-${id}">${esc(n)}</a><span>${chips([P27[id][1]])}</span><small>In a 2027 squad, no IPL matches yet</small></li>`)]);
    const rival = R.T.length === 2 ? [`<li><a href="#versus-${R.T.join('-')}">${teamName(R.T[0])} v ${teamName(R.T[1])}</a><small>Every meeting</small></li>`] : [];
    sec('Teams', [...rival, ...R.T.map(t => `<li>${NOW.includes(t) ? `<a href="#team-${t.toLowerCase()}">${teamName(t)}</a>` : `<a href="#club-${t}">${teamName(t)}</a>`}<span>${chips([t])}</span><small>${Object.values(DB.seasons).filter(s => s.champ === t).length} titles</small></li>`)]);
    sec('Seasons', R.Y.map(y => `<li><a href="#season-${y}">IPL ${y}</a><small>Won by ${teamName(DB.seasons[y].champ)}</small></li>`));
    if (R.yr && R.T.length && DB.seasons[R.yr]) sec(`${R.T.join(' v ')} matches in ${R.yr}`, DB.seasons[R.yr].m.filter(m => m[4] && (R.T.length === 1 ? m.slice(2, 4).includes(R.T[0]) : R.T.includes(m[2]) && R.T.includes(m[3]))).map(m => `<li>${cardLink(`${m[0]}_${m[2]}_${m[3]}`)}<small>${m[7] ? m[7] + ' won' : 'No result'}</small></li>`));
    sec('Grounds', R.V.map(v => `<li><a href="#ground-${slug(v)}">${esc(v)}</a><small>${DB.venues[v].all ? DB.venues[v].all.n + ' matches' : ''}</small></li>`)); sec('Pages', R.X.map(([h, n]) => `<li><a href="#${h}">${n}</a></li>`));
    o.innerHTML = out.join('') || '<p>Nothing matches that. Try a surname, a team short name such as MI, or a year.</p>';
  }
};

/* ---------- every player ---------- */
const BATC = [['m', 'M'], ['inn', 'Inns'], ['r', 'Runs', o => num(o.r)], ['avg', 'Avg', o => fx(o.avg)], ['sr', 'SR', o => fx(o.sr)], ['hs', 'Best', hs], ['c', '100s'], ['l', '50s'], ['f', '4s'], ['s', '6s']];
const BOWC = [['m', 'M'], ['bi', 'Inns'], ['w', 'Wkts'], ['bavg', 'Avg', o => fx(o.bavg)], ['ec', 'Econ', o => fx(o.ec, 2)], ['bsr', 'SR', o => fx(o.bsr)], ['bw', 'Best', bbi], ['w4', '4w'], ['w5', '5w'], ['md', 'Mdns']];
const FLDC = [['m', 'M'], ['ct', 'Catches'], ['st', 'Stumpings'], ['pom', 'Match awards'], ['dk', 'Ducks']];
const KINDS = { bat: ['Batting', BATC, 'r'], bowl: ['Bowling', BOWC, 'w'], field: ['Fielding and awards', FLDC, 'ct'] }, LOW = ['ec', 'bavg', 'bsr'];
const Cf = { q: '', k: 'bat', y: '', t: '', s: 'r' };
Pages.careers = {
  title: 'Every IPL player', data: ['careers', 'model'],
  html: () => `<section class="wrap head"><h1>Every IPL player</h1><p class="lead">All ${Object.keys(DB.careers.p).length} players who have appeared since 2008. Choose a season or team for its own leaderboard.</p><p><a href="#players">2027 projections</a></p></section><section class="wrap matchbar five"><label class="fld">Find a player<input type="search" id="c-q" value="${esc(Cf.q)}" placeholder="Name"></label><label class="fld">Show<select id="c-k">${Object.entries(KINDS).map(([k, v]) => opt(k, v[0], Cf.k)).join('')}</select></label><label class="fld">Season<select id="c-y">${opt('', 'All seasons', Cf.y)}${Array.from({ length: 19 }, (_, i) => String(2026 - i)).map(y => opt(y, y, Cf.y)).join('')}</select></label><label class="fld">Team<select id="c-t">${opt('', 'All teams', Cf.t)}${Object.keys(TEAMS).map(t => opt(t, teamName(t), Cf.t)).join('')}</select></label><label class="fld">Sort by<select id="c-s"></select></label></section><section class="wrap" id="c-out"></section>`,
  init(root) {
    this.n = 50; const sorts = () => { $('#c-s').innerHTML = KINDS[Cf.k][1].map(([k, l]) => opt(k, { M: 'Matches', Inns: 'Innings', Avg: 'Average', SR: 'Strike rate', Econ: 'Economy', Best: Cf.k === 'bat' ? 'Highest score' : 'Best bowling', Wkts: 'Wickets', '4w': 'Four-wicket hauls', '5w': 'Five-wicket hauls', '100s': 'Hundreds', '50s': 'Fifties', '4s': 'Fours', '6s': 'Sixes', Mdns: 'Maidens' }[l] || l, Cf.s)).join(''); }; sorts();
    root.addEventListener('input', e => { const k0 = Cf.k; Cf.q = $('#c-q').value; Cf.k = $('#c-k').value; Cf.y = $('#c-y').value; Cf.t = $('#c-t').value; if (Cf.k !== k0) { Cf.s = KINDS[Cf.k][2]; sorts(); } else Cf.s = $('#c-s').value; this.n = 50; this.list(); });
    root.addEventListener('click', e => { if (e.target.closest('[data-more]')) { this.n += 100; this.list(); } }); this.list();
  },
  list() {
    const cols = KINDS[Cf.k][1], k = Cf.s, rate = ['avg', 'sr', ...LOW].includes(k), min = Cf.y || Cf.t ? (Cf.k === 'bat' ? 100 : 60) : (Cf.k === 'bat' ? 500 : 600);
    const L = Object.keys(DB.careers.p).filter(i => !Cf.q.trim() || nameScore(Book.name(i), Cf.q)).map(i => { const r = Book.rows(i).filter(r => (!Cf.y || r.y === +Cf.y) && (!Cf.t || r.t === Cf.t)); return r.length ? { i, ...Book.sum(r) } : null; }).filter(o => o && (Cf.k !== 'bowl' || o.bi) && (Cf.k !== 'bat' || o.inn) && (!rate || o[k] != null && (Cf.k === 'bat' ? o.b : o.bb) >= min))
      .sort((a, b) => (LOW.includes(k) ? a[k] - b[k] : b[k] - a[k]) || (k === 'bw' ? a.bwr - b.bwr : k === 'hs' ? b.hsn - a.hsn : 0) || b.m - a.m);
    $('#c-out').innerHTML = L.length ? `<div class="scroll"><table class="mini big"><thead><tr><th></th><th class="name">Player</th>${cols.map(([c, l]) => `<th${c === k ? ` aria-sort="${LOW.includes(c) ? 'ascending' : 'descending'}"` : ''}>${l}</th>`).join('')}</tr></thead><tbody>${L.slice(0, this.n).map((o, i) => `<tr><td class="rk">${i + 1}</td><th class="name"><a href="#career-${o.i}">${esc(Book.name(o.i))}</a><br><small>${o.ts.join(', ')}, ${span(o.ys)}</small></th>${cols.map(([c, , f]) => { const v = f ? f(o) : o[c]; return `<td>${c === k ? `<b>${v}</b>` : v}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>${L.length > this.n ? '<button class="gap" data-more>Show more</button>' : ''}${rate ? `<p class="hint">Only players with at least ${min} balls ${Cf.k === 'bat' ? 'faced' : 'bowled'}.</p>` : ''}` : '<p>No player matches that. Try a shorter name or clear the filters.</p>';
  }
};
Pages.career = {
  title: id => Book.name(id), data: ['careers', 'model', 'matchups'],
  html(id) {
    if (!DB.careers.p[id]) return '<section class="wrap head"><h1>Player not found</h1><p><a href="#careers">See every player</a></p></section>';
    const L = Book.rows(id), a = Book.sum(L), t27 = now27(id), D = DB.matchups, me = D.p.findIndex(p => p[0] === id), bowls = a.bb >= 60, bats = a.b >= 30;
    const fact = (l, v, s) => `<div><dt>${l}</dt><dd>${v}${s ? `<small>${s}</small>` : ''}</dd></div>`, tab = (cols, keep) => `<div class="scroll"><table class="mini big"><thead><tr><th class="name">Season</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${L.filter(keep).slice().reverse().map(r => { const o = Book.sum([r]); return `<tr><th class="name"><a href="#season-${r.y}">${r.y}</a> ${chips([r.t])}</th>${cols.map(([c, , f]) => `<td>${f ? f(o) : o[c]}</td>`).join('')}</tr>`; }).join('')}<tr class="sum"><th class="name">All</th>${cols.map(([c, , f]) => `<td><b>${f ? f(a) : a[c]}</b></td>`).join('')}</tr></tbody></table></div>`;
    const duel = (side, h) => { const X = D.m.filter(x => x[side] === me).sort((x, y) => y[2] - x[2]).slice(0, 10); return X.length ? `<div><h2>${h}</h2><table class="mini"><thead><tr><th class="name">${side ? 'Batter' : 'Bowler'}</th><th>Balls</th><th>Runs</th><th>Out</th><th>SR</th></tr></thead><tbody>${X.map(x => { const o = D.p[x[1 - side]]; return `<tr><th class="name"><a href="#career-${o[0]}">${esc(o[1])}</a></th><td>${x[2]}</td><td>${x[3]}</td><td><b>${x[4]}</b></td><td>${x[2] ? (x[3] / x[2] * 100).toFixed(0) : ''}</td></tr>`; }).join('')}</tbody></table></div>` : ''; };
    return `<section class="wrap head player"><p>${chips(a.ts)}</p><h1>${esc(Book.name(id))}</h1><p class="lead">${a.m} IPL ${a.m === 1 ? 'match' : 'matches'}, ${span(a.ys)}.${a.pom ? ` Player of the match ${a.pom === 1 ? 'once' : a.pom + ' times'}.` : ''}</p><p class="pager">${t27 ? `<a href="#player-${id}">2027 projection for ${t27}</a>` : ''}<a href="#compare-${id}">Compare with another player</a></p></section>
    <section class="wrap"><dl class="facts big">${a.inn ? fact('Runs', num(a.r), `${a.c} hundreds, ${a.l} fifties`) + fact('Average', fx(a.avg), `strike rate ${fx(a.sr)}`) + fact('Highest score', hs(a), `${a.s} sixes, ${a.f} fours`) : ''}${a.bi ? fact('Wickets', a.w, `best ${bbi(a)}`) + fact('Economy', fx(a.ec, 2), `average ${fx(a.bavg)}`) : ''}${fact('Catches', a.ct, a.st ? `${a.st} stumpings` : '')}</dl></section>
    ${L.length > 2 && (bats || bowls) ? `<section class="wrap two">${a.r >= 200 ? `<div><h2>Runs by season</h2>${bars(L, 'r')}</div>` : ''}${a.w >= 10 ? `<div><h2>Wickets by season</h2>${bars(L, 'w')}</div>` : ''}</section>` : ''}
    ${a.inn ? `<section class="wrap"><h2>Batting</h2>${tab(BATC, r => r.inn)}</section>` : ''}${a.bi ? `<section class="wrap"><h2>Bowling</h2>${tab(BOWC, r => r.bi)}</section>` : ''}
    <section class="wrap two">${bats ? duel(0, 'Bowlers faced most') : ''}${bowls ? duel(1, 'Batters bowled to most') : ''}</section>`;
  }
};
function bars(L, k) {
  const y0 = L[0].y, y1 = L[L.length - 1].y, mx = Math.max(...L.map(r => r[k]), 1);
  return `<div class="cols" role="img" aria-label="${L.map(r => `${r.y}: ${r[k]}`).join(', ')}">${Array.from({ length: y1 - y0 + 1 }, (_, i) => { const r = L.find(r => r.y === y0 + i), v = r ? r[k] : 0; return `<div${tip(r ? `${r.y}, ${r.t}: ${v} ${k === 'r' ? 'runs' : 'wickets'}` : `${y0 + i}: did not play`).replace(' tabindex="0"', '')}><b>${r ? v : ''}</b><i style="height:${v / mx * 130}px"></i><span>${String(y0 + i).slice(2)}</span></div>`; }).join('')}</div>`;
}

/* ---------- scorecards ---------- */
const lineC = t => `light-dark(color-mix(in oklab,${TEAMS[t].c} 80%,#000),color-mix(in oklab,${TEAMS[t].c} 62%,#fff))`; // team colour that shows on both themes
const yearOf = k => k.slice(0, 4);
const resultText = m => {
  if (!m.win) return m.tie ? 'Match tied' : 'No result'; if (m.tie) return `${teamName(m.win)} won in a Super Over`;
  const n = m.by.runs || m.by.wickets; return `${teamName(m.win)} won by ${n} ${m.by.runs ? 'run' : 'wicket'}${n === 1 ? '' : 's'}${m.dl ? ' (DLS method)' : ''}`;
};
Pages.card = {
  title: k => /^\d{4}-\d\d-\d\d_[A-Z]+_[A-Z]+$/.test(k) ? cardTitle(k) : 'Scorecard', data: k => /^20(0[89]|1\d|2[0-6])-/.test(k) ? ['cards/' + yearOf(k)] : [],
  html(k) {
    const F = DB['cards/' + yearOf(k)], m = F && F.m && F.m[k]; if (!m) return '<section class="wrap head"><h1>Scorecard not found</h1><p><a href="#seasons">Browse every season</a></p></section>';
    const [, a, b] = k.split('_'), pl = i => `<a href="#career-${i}">${esc(F.n[i] || i)}</a>`, ov = b => Math.floor(b / 6) + (b % 6 ? '.' + b % 6 : '');
    const inn = i => { const ex = i.x.reduce((s, x) => s + x, 0), lab = ['b', 'lb', 'w', 'nb', 'pen'].map((l, q) => i.x[q] ? `${l} ${i.x[q]}` : '').filter(Boolean).join(', '); return `<section class="wrap"><h2 class="innh">${chip(i.t)}${teamName(i.t)} <b>${i.r}/${i.w}</b> <small>${ov(i.b)} overs${i.tg ? `, target ${i.tg}` : ''}</small></h2><div class="two"><div class="scroll"><table class="mini card-bat"><thead><tr><th class="name">Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead><tbody>${i.bat.map(([p, r, bl, f4, f6, how]) => `<tr><th class="name">${pl(p)}<br><small>${esc(how)}</small></th><td><b>${r}</b></td><td>${bl}</td><td>${f4}</td><td>${f6}</td><td>${bl ? (r / bl * 100).toFixed(0) : ''}</td></tr>`).join('')}<tr><th class="name">Extras<br><small>${lab}</small></th><td><b>${ex}</b></td><td colspan="4"></td></tr></tbody></table></div><div><div class="scroll"><table class="mini"><thead><tr><th class="name">Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th></tr></thead><tbody>${i.bowl.map(([p, bl, md, r, w]) => `<tr><th class="name">${pl(p)}</th><td>${ov(bl)}</td><td>${md}</td><td>${r}</td><td><b>${w}</b></td><td>${bl ? (r / bl * 6).toFixed(1) : ''}</td></tr>`).join('')}</tbody></table></div>${i.fow.length ? `<h3>Fall of wickets</h3><p class="hint">${i.fow.map(([s, w, p, o]) => `${w}\u2013${s} (${esc(F.n[p] || p)}, ${o})`).join(', ')}</p>` : ''}${i.dnb.length ? `<h3>Did not bat</h3><p class="hint">${i.dnb.map(pl).join(', ')}</p>` : ''}</div></div></section>`; };
    return `<section class="wrap head"><p class="pager"><a href="#season-${yearOf(k)}">IPL ${yearOf(k)}</a><a href="#versus-${a}-${b}">Every ${a} v ${b} match</a></p><h1 class="cardh">${teamName(a)} v ${teamName(b)}</h1><p class="lead"><b>${resultText(m)}</b></p><p>${[m.st, longDate(k.slice(0, 10)), `<a href="#ground-${slug(m.v)}">${esc(m.v)}</a>`].filter(Boolean).join(', ')}. ${m.toss[0]} won the toss and chose to ${m.toss[1] === 'bat' ? 'bat' : 'field'}.${m.pom.length ? ` Player of the match: ${m.pom.map(pl).join(', ')}.` : ''}</p>${m.so.length ? `<p>${m.so.length > 2 ? 'Super Overs' : 'Super Over'}: ${m.so.map(([t, r, w]) => `${t} ${r}/${w}`).join(', ')}</p>` : ''}</section>
    ${m.i.length ? `<section class="wrap">${worm(m.i)}</section>` : ''}${m.i.map(inn).join('')}${m.u.length ? `<section class="wrap"><p class="hint">Umpires: ${m.u.map(esc).join(', ')}</p></section>` : ''}`;
  }
};
function worm(I) {
  const w = innerWidth < 700 ? Math.max(320, innerWidth - 32) : 1100, h = 280, mx = Math.max(...I.map(i => i.r), 1), X = o => 40 + o / 20 * (w - 90), Y = r => h - 30 - r / mx * (h - 56), dash = ['', '8 5'], st = mx > 180 ? 50 : mx > 90 ? 40 : 20;
  return `<h2>Over by over</h2><div class="legend">${I.map((i, k) => `<span><svg width="30" height="10" aria-hidden="true"><path d="M0 5H30" style="stroke:${lineC(i.t)}" stroke-width="4" stroke-dasharray="${dash[k] || ''}"/></svg> ${teamName(i.t)}${k ? ' (batting second)' : ''}</span>`).join('')}<span><i class="wk"></i>Wicket fell in the over</span></div><svg viewBox="0 0 ${w} ${h}" class="plot" role="img" aria-label="Runs scored over by over: ${I.map(i => `${i.t} ${i.r} for ${i.w}`).join(', ')}">${Array.from({ length: Math.floor(mx / st) + 1 }, (_, i) => i * st).map(v => `<line x1="40" x2="${w - 50}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="32" y="${Y(v) + 4}" class="ax e">${v}</text>`).join('')}${[0, 5, 10, 15, 20].map(o => `<text x="${X(o)}" y="${h - 8}" class="ax">${o}</text>`).join('')}
    ${I.map((i, k) => `<path d="M${X(0)} ${Y(0)}${i.ov.map(([r], o) => `L${X(o + 1).toFixed(1)} ${Y(r).toFixed(1)}`).join('')}" fill="none" style="stroke:${lineC(i.t)}" stroke-width="3" stroke-linejoin="round" stroke-dasharray="${dash[k] || ''}"/>${i.ov.map(([r, wk], o) => wk > (o ? i.ov[o - 1][1] : 0) ? `<circle cx="${X(o + 1).toFixed(1)}" cy="${Y(r).toFixed(1)}" r="5" style="fill:${lineC(i.t)}" class="wkt"/>` : '').join('')}`).join('')}
    ${Array.from({ length: Math.max(...I.map(i => i.ov.length)) }, (_, o) => `<rect x="${X(o + .5)}" y="0" width="${X(1) - X(0)}" height="${h - 24}" fill="transparent" class="hit"${tip(`After ${o + 1} ${o ? 'overs' : 'over'}: ` + I.filter(i => i.ov[o]).map(i => `${i.t} ${i.ov[o][0]}/${i.ov[o][1]}`).join(', ')).replace(' tabindex="0"', '')}/>`).join('')}</svg>`;
}

/* ---------- one ground ---------- */
const slug = v => v.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const GROUND_IFS = [['Flat pitch', 'About 40 more runs an innings here', v => ({ vcond: { [v]: { pitch: 2 } } })], ['Rank turner', 'Spinners get far more help here', v => ({ vcond: { [v]: { spin: 3, pitch: -0.5 } } })], ['Green top', 'The new ball swings here', v => ({ vcond: { [v]: { swing: 3 } } })], ['Heavy dew', 'Chasing gets easier here', v => ({ vcond: { [v]: { dew: 0.5 } } })], ['Every match here', 'All 70 league games and the playoffs', v => ({ at: v })], ['Playoffs here', 'Only the knockout matches move', v => ({ finalAt: v })]];
Pages.ground = {
  title: a => Object.keys(DB.venues).find(v => slug(v) === a) || 'Ground', data: ['venues', 'grounds', 'seasons', 'model'],
  html(a) {
    const v = Object.keys(DB.venues).find(x => slug(x) === a); if (!v) return '<section class="wrap head"><h1>Ground not found</h1><p><a href="#venues">See every ground</a></p></section>';
    const V = DB.venues[v], G = DB.grounds[v], all = Object.values(DB.seasons).flatMap(s => s.m).filter(m => m[1] === v && m[4]).reverse(), x = V.all, home = NOW.filter(t => DB.model.homes[t].some(h => h[0] === v)), used = new Set(DB.model.fixtures.map(f => f[2])).has(v), inn = m => m[5] && !m[9];
    const ys = [...new Set(all.map(m => +m[0].slice(0, 4)))].sort(), byY = ys.map(y => { const L = all.filter(m => m[0].startsWith(y) && inn(m)); return { y, n: L.length, r: L.length ? Math.round(mean(L.map(m => m[5][0]))) : 0 }; }).filter(q => q.n), T = {};
    all.forEach(m => [m[2], m[3]].forEach(t => { const q = T[t] = T[t] || [0, 0, 0]; q[0]++; if (m[7]) q[m[7] === t ? 1 : 2]++; }));
    const pl = (i, n) => `<a href="#career-${i}">${esc(n)}</a>`, ov = b => Math.floor(b / 6) + (b % 6 ? '.' + b % 6 : ''), list = (h, L) => L.length ? `<div><h3>${h}</h3><ol class="tops">${L.map(([l, val, k]) => `<li><span>${l}<small>${cardLink(k)}</small></span><b>${val}</b></li>`).join('')}</ol></div>` : '', tm = t => chip(t) + teamName(t);
    return `<section class="wrap head"><p class="pager"><a href="#venues">All grounds</a></p><h1 class="cardh">${esc(v)}</h1><p class="lead">${all.length} IPL ${all.length === 1 ? 'match' : 'matches'}, ${span(ys)}.${home.length ? ` Home of ${home.map(teamName).join(' and ')} in 2027.` : ''}</p></section>
    ${x ? `<section class="wrap"><dl class="facts big"><div><dt>Average first innings</dt><dd>${x.avg1}${V.rec ? `<small>${V.rec.avg1} since 2023</small>` : ''}</dd></div><div><dt>Batting first won</dt><dd>${pc(x.bf)}${V.rec ? `<small>${pc(V.rec.bf)} since 2023</small>` : ''}</dd></div><div><dt>Toss winner won</dt><dd>${pc(x.toss)}</dd></div>${x.ep ? `<div><dt>Pace economy</dt><dd>${x.ep}</dd></div>` : ''}${x.es ? `<div><dt>Spin economy</dt><dd>${x.es}</dd></div>` : ''}</dl></section>` : ''}
    <section class="wrap"><h2>What if, in 2027?</h2>${used ? '' : '<p class="hint">No 2027 matches are expected here, so only moving matches to it changes the season.</p>'}<div class="scen wide3">${GROUND_IFS.map(([n, d], i) => used || i > 3 ? `<button data-if="${i}"><b>${n}</b><span>${d}</span></button>` : '').join('')}</div><p class="gap"><button class="btn small" data-play>Simulate one match here</button></p></section>
    ${byY.length > 2 ? `<section class="wrap"><h2>Average first innings by season</h2><div class="cols long" role="img" aria-label="${byY.map(q => q.y + ': ' + q.r).join(', ')}">${byY.map(q => `<div${tip(`${q.y}: ${q.r} from ${q.n} ${q.n === 1 ? 'match' : 'matches'}`).replace(' tabindex="0"', '')}><b>${q.r}</b><i style="height:${q.r / Math.max(...byY.map(z => z.r)) * 130}px"></i><span>${String(q.y).slice(2)}</span></div>`).join('')}</div></section>` : ''}
    <section class="wrap two"><div><h2>Most runs here</h2><table class="mini"><thead><tr><th class="name">Batter</th><th>Inns</th><th>Runs</th><th>Avg</th><th>SR</th><th>Best</th></tr></thead><tbody>${G.bat.map(([i, n, c, r, b, hi, o]) => `<tr><th class="name">${pl(i, n)}</th><td>${c}</td><td><b>${num(r)}</b></td><td>${o ? (r / o).toFixed(1) : '\u2013'}</td><td>${b ? (r / b * 100).toFixed(0) : ''}</td><td>${hi}</td></tr>`).join('')}</tbody></table></div><div><h2>Most wickets here</h2><table class="mini"><thead><tr><th class="name">Bowler</th><th>Inns</th><th>Wkts</th><th>Avg</th><th>Econ</th></tr></thead><tbody>${G.bowl.map(([i, n, c, w, r, b]) => `<tr><th class="name">${pl(i, n)}</th><td>${c}</td><td><b>${w}</b></td><td>${w ? (r / w).toFixed(1) : '\u2013'}</td><td>${b ? (r / b * 6).toFixed(1) : ''}</td></tr>`).join('')}</tbody></table></div></section>
    <section class="wrap"><h2>Ground records</h2><div class="lead3">${list('Highest scores', G.score.map(q => [pl(q[5], q[9]), q[0] + (q[4] ? '*' : ''), q[8]]))}${list('Best bowling', G.fig.map(q => [pl(q[3], q[7]), `${q[0]}/${q[1]}`, q[6]]))}${list('Highest totals', G.high.map(q => [tm(q[3]), `${q[0]}/${q[1]}`, q[5]]))}${list('Lowest totals', G.low.map(q => [tm(q[3]), `${q[0]}/${q[1]}`, q[5]]))}${list('Highest chases', G.chase.map(q => [tm(q[3]), `${q[0]}/${q[1]}`, q[5]]))}</div></section>
    <section class="wrap"><h2>How teams do here</h2><table class="mini slimt"><thead><tr><th class="name">Team</th><th>Played</th><th>Won</th><th>Lost</th><th>Win rate</th></tr></thead><tbody>${Object.entries(T).sort((p, q) => q[1][0] - p[1][0]).map(([t, [n, w, l]]) => `<tr><th class="name">${chip(t)}${teamName(t)}</th><td>${n}</td><td><b>${w}</b></td><td>${l}</td><td>${w + l ? pc(w / (w + l)) : ''}</td></tr>`).join('')}</tbody></table></section>
    <section class="wrap"><details class="box"><summary>All ${all.length} matches</summary><div class="scroll"><table class="mini"><tbody>${all.map(m => { const s = m[4] === m[2] ? m[3] : m[2], q = i => i ? `${i[0]}/${i[1]}` : ''; return `<tr${m[10] ? ' class="po"' : ''}><td class="l">${cardLink(`${m[0]}_${m[2]}_${m[3]}`, longDate(m[0]))}</td><td class="l">${chip(m[4])}${q(m[5])}</td><td class="l">${chip(s)}${q(m[6])}</td><td class="l">${m[7] ? m[7] + ' won' : 'No result'}</td></tr>`; }).join('')}</tbody></table></div></details></section>`;
  },
  init(root, a) { const v = Object.keys(DB.venues).find(x => slug(x) === a); root.addEventListener('click', e => { const b = e.target.closest('[data-if]'); if (b) { Sim.sc = GROUND_IFS[+b.dataset.if][2](v); Sim.text = ''; Sim.note = null; Sim.tab = 'quick'; location.hash = 'simulate'; } if (e.target.closest('[data-play]')) { const h = homeOf(v); Mt.v = v; if (h && h !== Mt.a) { if (Mt.b === h) Mt.b = Mt.a; Mt.a = h; } location.hash = 'match'; } }); }
};

/* ---------- records ---------- */
const Rc = { k: 'score' };
const RECS = {
  score: ['Highest scores', ['Batter', 'Runs', 'Balls', '4s', '6s'], x => [who(x[5], x[6]), `<b>${x[0]}${x[4] ? '*' : ''}</b>`, x[1], x[2], x[3]], x => x[8]],
  fig: ['Best bowling', ['Bowler', 'Figures', 'Overs'], x => [who(x[3], x[4]), `<b>${x[0]}/${x[1]}</b>`, Math.floor(x[2] / 6) + (x[2] % 6 ? '.' + x[2] % 6 : '')], x => x[6]],
  fast50: ['Fastest fifties', ['Batter', 'Balls to 50', 'Final score'], x => [who(x[1], x[2]), `<b>${x[0]}</b>`, x[5] + (x[6] ? '*' : '')], x => x[4]],
  fast100: ['Fastest hundreds', ['Batter', 'Balls to 100', 'Final score'], x => [who(x[1], x[2]), `<b>${x[0]}</b>`, x[5] + (x[6] ? '*' : '')], x => x[4]],
  stand: ['Biggest partnerships', ['Pair', 'Runs', 'Balls', 'Wicket'], x => [x[5].map(i => `<a href="#career-${i}">${esc(Book.name(i))}</a>`).join(' and ') + ` ${chips([x[2]])}`, `<b>${x[0]}${x[7] ? '' : '*'}</b>`, x[1], ord(x[6])], x => x[4]],
  high: ['Highest totals', ['Team', 'Total', 'Overs'], x => [chip(x[3]) + teamName(x[3]), `<b>${x[0]}/${x[1]}</b>`, Math.floor(x[2] / 6) + (x[2] % 6 ? '.' + x[2] % 6 : '')], x => x[5]],
  low: ['Lowest totals', ['Team', 'Total', 'Overs'], x => [chip(x[3]) + teamName(x[3]), `<b>${x[0]}/${x[1]}</b>`, Math.floor(x[2] / 6) + (x[2] % 6 ? '.' + x[2] % 6 : '')], x => x[5]],
  chase: ['Highest successful chases', ['Team', 'Total', 'Balls left'], x => [chip(x[3]) + teamName(x[3]), `<b>${x[0]}/${x[1]}</b>`, 120 - x[2]], x => x[5]],
  winr: ['Biggest wins by runs', ['Winner', 'Margin'], x => [chip(x[1]) + teamName(x[1]), `<b>${x[0]} runs</b>`], x => x[3]]
};
const who = (i, t) => `<a href="#career-${i}">${esc(Book.name(i))}</a> ${chips([t])}`;
Pages.records = {
  title: 'Records', data: ['records', 'careers'],
  html: () => `<section class="wrap head"><h1>Records</h1><p class="lead">The best and worst of every IPL match from 2008 to 2026. Pick a match to open its scorecard.</p><p class="pager"><a href="#milestones">Milestones in 2027</a><a href="#phases">Phase specialists</a></p></section><section class="wrap"><h2>Career leaders</h2><div class="lead3">${[['r', 'Runs', 'bat'], ['w', 'Wickets', 'bowl'], ['s', 'Sixes', 'bat'], ['c', 'Hundreds', 'bat'], ['ct', 'Catches', 'field'], ['pom', 'Match awards', 'field']].map(([k, l, g]) => { const L = Object.keys(DB.careers.p).map(i => [i, Book.rows(i).reduce((s, r) => s + r[k], 0)]).sort((a, b) => b[1] - a[1]).slice(0, 5); return `<div><h3>${l}</h3><ol>${L.map(([i, v]) => `<li><a href="#career-${i}">${esc(Book.name(i))}</a><b>${num(v)}</b></li>`).join('')}</ol><button class="lnk" data-full="${g},${k}">Full list</button></div>`; }).join('')}</div></section><section class="wrap"><h2>Match records</h2><div class="chips" id="r-tabs">${Object.entries(RECS).map(([k, v]) => `<button data-k="${k}" aria-pressed="${k === Rc.k}">${v[0]}</button>`).join('')}</div><div id="r-out" class="gap"></div></section>`,
  init(root) { root.addEventListener('click', e => { const b = e.target.closest('[data-k]'), f = e.target.closest('[data-full]'); if (b) { Rc.k = b.dataset.k; $$('#r-tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); this.show(); } if (f) { [Cf.k, Cf.s] = f.dataset.full.split(','); Cf.q = Cf.y = Cf.t = ''; location.hash = 'careers'; } }); this.show(); },
  show() { const [t, cols, f, key] = RECS[Rc.k]; $('#r-out').innerHTML = `<h3>${t}</h3><div class="scroll"><table class="mini big"><thead><tr><th></th>${cols.map((c, i) => `<th${i ? '' : ' class="name"'}>${c}</th>`).join('')}<th class="l">Match</th></tr></thead><tbody>${DB.records[Rc.k].map((x, i) => `<tr><td class="rk">${i + 1}</td>${f(x).map((c, q) => q ? `<td>${c}</td>` : `<th class="name">${c}</th>`).join('')}<td class="l">${cardLink(key(x))}</td></tr>`).join('')}</tbody></table></div>${Rc.k === 'low' ? '<p class="hint">Only sides bowled out or who batted 20 overs.</p>' : ['winr', 'chase'].includes(Rc.k) ? '<p class="hint">Leaves out matches decided by the DLS method or a Super Over.</p>' : Rc.k === 'stand' ? '<p class="hint">* unbroken.</p>' : ''}`; }
};

/* ---------- head to head ---------- */
const Vs = { a: 'MI', b: 'CSK', bat: 'Virat Kohli', bowl: 'Jasprit Bumrah' };
Pages.versus = {
  title: 'Head to head', data: ['seasons', 'matchups'],
  html(arg) {
    if (arg) { const [a, b] = arg.split('-'); if (TEAMS[a] && TEAMS[b] && a !== b) { Vs.a = a; Vs.b = b; } } const T = Object.keys(TEAMS), D = DB.matchups, S = side => [...new Set(D.m.map(x => x[side]))].map(i => D.p[i][1]).sort((a, b) => a.localeCompare(b));
    return `<section class="wrap head"><h1>Head to head</h1><p class="lead">Any two teams, or any batter against any bowler, across every IPL match.</p></section><section class="wrap"><h2>Team against team</h2><div class="grid2 slim"><label class="fld">Team<select id="v-a">${T.map(t => opt(t, teamName(t), Vs.a)).join('')}</select></label><label class="fld">Against<select id="v-b">${T.map(t => opt(t, teamName(t), Vs.b)).join('')}</select></label></div><div id="v-t" aria-live="polite"></div></section>
    <section class="wrap"><h2>Batter against bowler</h2><div class="grid2 slim"><label class="fld">Batter<input type="search" id="v-bat" list="v-l0" value="${esc(Vs.bat)}" autocomplete="off"></label><label class="fld">Bowler<input type="search" id="v-bowl" list="v-l1" value="${esc(Vs.bowl)}" autocomplete="off"></label></div><datalist id="v-l0">${S(0).map(n => `<option value="${esc(n)}">`).join('')}</datalist><datalist id="v-l1">${S(1).map(n => `<option value="${esc(n)}">`).join('')}</datalist><div id="v-p" aria-live="polite"></div></section>`;
  },
  init() { ['v-a', 'v-b'].forEach(i => $('#' + i).addEventListener('change', () => { Vs.a = $('#v-a').value; Vs.b = $('#v-b').value; this.teams(); })); ['v-bat', 'v-bowl'].forEach(i => $('#' + i).addEventListener('input', () => { Vs.bat = $('#v-bat').value; Vs.bowl = $('#v-bowl').value; this.pair(); })); this.teams(); this.pair(); },
  teams() {
    const { a, b } = Vs, o = $('#v-t'); if (a === b) { o.innerHTML = '<p>Pick two different teams.</p>'; return; }
    const L = Object.values(DB.seasons).flatMap(s => s.m).filter(m => m[4] && [m[2], m[3]].includes(a) && [m[2], m[3]].includes(b)).sort((x, y) => x[0] < y[0] ? 1 : -1); if (!L.length) { o.innerHTML = '<p>These two never met.</p>'; return; }
    const w = t => L.filter(m => m[7] === t).length, wa = w(a), wb = w(b), nr = L.length - wa - wb, ko = L.filter(m => m[10]), hi = t => Math.max(...L.map(m => (m[4] === t ? m[5] : m[6]) || [0]).map(x => x[0]));
    o.innerHTML = `<div class="duel">${[[a, wa], [b, wb]].map(([t, n]) => `<div style="flex:${Math.max(n, 1)};background:${TEAMS[t].c};color:${TEAMS[t].k}"><b>${n}</b><span>${teamName(t)}</span></div>`).join('')}</div><p class="gap">${L.length} ${L.length === 1 ? 'match' : 'matches'}${nr ? `, ${nr} without a result` : ''}${ko.length ? `, ${ko.length} in the playoffs` : ''}. Highest totals: ${a} ${hi(a)}, ${b} ${hi(b)}.</p><div class="scroll"><table class="mini"><thead><tr><th class="l">Date</th><th class="l">Batted first</th><th class="l">Batted second</th><th class="l">Result</th><th class="l opt">Ground</th></tr></thead><tbody>${L.map(m => { const s = m[4] === m[2] ? m[3] : m[2]; return `<tr${m[10] ? ' class="po"' : ''}><td class="l">${cardLink(`${m[0]}_${m[2]}_${m[3]}`, new Date(m[0] + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))}</td><td class="l">${chip(m[4])}${m[5] ? m[5][0] + '/' + m[5][1] : ''}</td><td class="l">${chip(s)}${m[6] ? m[6][0] + '/' + m[6][1] : ''}</td><td class="l">${m[7] ? `${m[7]} won${m[8] ? ' in a Super Over' : ''}${m[9] ? ' (DLS)' : ''}` : 'No result'}</td><td class="l opt">${esc(m[1])}</td></tr>`; }).join('')}</tbody></table></div><p class="hint">Bold rows are playoff matches.</p>`;
  },
  pair() {
    const D = DB.matchups, best = (q, side) => { const n = {}; D.m.forEach(x => { n[x[side]] = (n[x[side]] || 0) + x[2]; }); return Object.keys(n).map(i => [nameScore(D.p[i][1], q), n[i], +i]).filter(x => x[0]).sort((x, y) => y[0] - x[0] || y[1] - x[1])[0]; }, a = best(Vs.bat, 0), b = best(Vs.bowl, 1), o = $('#v-p');
    if (!a || !b) { o.innerHTML = `<p>No ${a ? 'bowler' : 'batter'} by that name. Try a surname.</p>`; return; }
    const A = D.p[a[2]], B = D.p[b[2]], x = D.m.find(m => m[0] === a[2] && m[1] === b[2]), L = `<a href="#career-${A[0]}">${esc(A[1])}</a> against <a href="#career-${B[0]}">${esc(B[1])}</a>`; if (!x) { o.innerHTML = `<h3>${L}</h3><p>They have never faced each other in the IPL.</p>`; return; }
    o.innerHTML = `<h3>${L}</h3><dl class="facts big">${[['Balls', x[2]], ['Runs', x[3]], ['Dismissals', x[4]], ['Strike rate', x[2] ? (x[3] / x[2] * 100).toFixed(0) : '\u2013'], ['Average', x[4] ? (x[3] / x[4]).toFixed(1) : '\u2013'], ['Fours and sixes', `${x[5]} and ${x[6]}`]].map(([l, v]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>${x[2] < 30 ? '<p class="hint">Fewer than 30 balls, so do not read much into it.</p>' : ''}`;
  }
};
