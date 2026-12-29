/* A scenario is a small plain object. apply() turns it into squads and options for the engine.
   {out:{id:1}, form:{id:+1|-1}, fit:{id:1}, move:{id:'MI'}, xi:{MI:[12 ids]}, adj:{MI:0.2},
    miss:{id:matches}, cond:{pitch,dew,swing,spin}, vcond:{ground:{pitch,...}}, at:'ground or group for every match',
    home:{MI:'ground'}, finalAt:'ground for the playoffs', noImpact, format, neutral, chase, fixed:{matchIndex:'MI'|'NR'}} */
(function (root) {
  'use strict';
  const overs = p => p.pr[0] + p.pr[1] + p.pr[2] + p.pr[3];
  const role = p => p.wk ? 'keeper' : overs(p) > 2.4 && p.pos >= 7.4 ? 'bowler' : overs(p) > 1.1 ? 'all-rounder' : p.pos >= 8.5 && p.s ? 'bowler' : 'batter';
  const osCount = l => l.reduce((s, p) => s + p.os, 0);
  /* Fill a squad's first twelve back up after a move: best remaining player that fits the
     overseas limit, bowlers first when the side is short of overs. */
  function fill(squad) {
    let xi = squad.filter(p => p.xi);
    while (xi.length > 12) { const w = xi.slice().sort((a, b) => a.val - b.val)[0]; w.xi = 0; xi = squad.filter(p => p.xi); }
    let guard = 0;
    while (xi.length < Math.min(12, squad.length) && guard++ < 30) {
      const need = xi.reduce((s, p) => s + Math.min(4, overs(p)), 0) < 19, keeper = !xi.some(p => p.wk);
      const c = squad.filter(p => !p.xi && !(p.os && osCount(xi) >= 4) && !p.gone).sort((a, b) => sc(b) - sc(a))[0];
      function sc(p) { return p.val + (need ? Math.min(4, overs(p)) * 4 : overs(p) > 2.4 ? -6 : 0) + (keeper && p.wk ? 40 : 0); }
      if (!c) break; c.xi = 90 + guard; xi = squad.filter(p => p.xi);
    }
    // batting order: keep the order we were given, slot newcomers in by where they usually bat
    xi.sort((a, b) => key(a) - key(b)).forEach((p, i) => { p.xi = i + 1; p.ord = i + 1; });
    function key(p) { return p.xi < 90 ? p.xi : p.pos + 0.5; }
    return squad;
  }
  function squads(D, sc) {
    sc = sc || {}; const T = {}; for (const t in D.teams) T[t] = D.teams[t].map(p => Object.assign({}, p));
    const touched = new Set();
    for (const id in sc.move || {}) {
      const to = sc.move[id]; let from = null, p = null;
      for (const t in T) { const i = T[t].findIndex(q => q.id === id); if (i >= 0) { from = t; p = T[t][i]; if (t !== to) T[t].splice(i, 1); break; } }
      if (!p || from === to) continue;
      if (p.xi) { // a first-choice player takes the place of the weakest like-for-like player
        const old = T[to].filter(q => q.xi && !(sc.move || {})[q.id]), exact = old.filter(q => role(q) === role(p));
        const same = exact.length > (role(p) === 'keeper' ? 1 : 0) ? exact : old.filter(q => role(q) !== 'keeper' && (overs(p) > 1.5) === (overs(q) > 1.5));
        const pool = p.os && osCount(T[to].filter(q => q.xi)) >= 4 ? T[to].filter(q => q.xi && q.os) : same.length ? same : T[to].filter(q => q.xi);
        const o = pool.sort((a, b) => a.val - b.val)[0]; if (o) o.xi = 0; p.xi = 90;
      }
      T[to].push(p); touched.add(from); touched.add(to);
    }
    for (const t in sc.xi || {}) if (T[t]) {
      T[t].forEach(p => { p.xi = 0; delete p.ord; });
      sc.xi[t].forEach((id, i) => { const p = T[t].find(q => q.id === id); if (p) { p.xi = i + 1; p.ord = i + 1; } });
    }
    for (const t in T) {
      T[t].forEach(p => {
        if (sc.out && sc.out[p.id]) { p.out = 1; p.gone = 1; }
        if (sc.fit && sc.fit[p.id]) { p.out = 0.03; p.miss = 0.05; }
        if (sc.miss && sc.miss[p.id]) p.miss = Math.min(1, sc.miss[p.id] / 14);
        if (sc.form && sc.form[p.id]) p.hot = 0.5 * sc.form[p.id];
      });
      if (touched.has(t) || (sc.xi && sc.xi[t])) fill(T[t]);
    }
    return T;
  }
  const GROUPS = { UAE: ['Dubai', 'Abu Dhabi', 'Sharjah'], 'South Africa': ['Centurion', 'Kingsmead, Durban', 'Wanderers, Johannesburg', 'Newlands, Cape Town'] };
  const grounds = v => GROUPS[v] || [v];
  /* The match list with any change of ground */
  function fixtures(D, sc) {
    if (!sc || !(sc.at || sc.home)) return D.fixtures; const n = {};
    return D.fixtures.map(([h, a, v], i) => { if (sc.at) { const g = grounds(sc.at); return [h, a, g[i % g.length]]; } const to = (sc.home || {})[h]; if (!to) return [h, a, v]; const g = grounds(to); n[h] = (n[h] || 0) + 1; return [h, a, g[(n[h] - 1) % g.length]]; });
  }
  function apply(D, sc) {
    sc = sc || {}; const S = squads(D, sc), teams = {};
    for (const t in S) teams[t] = { squad: S[t], adj: (sc.adj && sc.adj[t]) || 0 };
    const o = { cond: Object.assign({}, sc.cond), noImpact: !!sc.noImpact, neutral: !!(sc.neutral || sc.at), venCond: sc.vcond || null, format: sc.format || 'page', fixed: sc.fixed || {} };
    if (o.neutral) o.edge = 0; const fin = sc.finalAt || sc.at; if (fin) { const g = grounds(fin); o.playoffVenues = [0, 1, 2, 3].map(i => g[(3 - i) % g.length]); } if (sc.format === 'six') o.playoffs = 6; if (sc.format === 'top2') o.playoffs = 2; if (sc.format === 'league') o.playoffs = 1;
    if (sc.toss != null) o.fieldP = sc.toss;
    return { teams, o };
  }
  const API = { squads, apply, fill, role, overs, fixtures, GROUPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Scenario = API;
})(typeof self !== 'undefined' ? self : this);
