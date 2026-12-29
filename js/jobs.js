/* The jobs a worker can run. Shared with the page, which runs them itself where workers are blocked. */
(function (root) {
  'use strict';
  const E = root.Engine, S = root.Scenario; let D = null;
  const byId = {}; const find = id => byId[id];
  const Jobs = {
    init(d) { D = d; for (const t in D.teams) for (const p of D.teams[t]) byId[p.id] = p; return true; },
    season({ sc, n, seed }) { const a = S.apply(D, sc); return E.season(D, a.teams, S.fixtures(D, sc), Object.assign(a.o, { n, seed })); },
    match({ A, B, venue, o }) { // A and B: lists of player records, or ids from the 2027 squads
      const r = E.match(D, A.map(rec), B.map(rec), venue, o), k = x => ({ m: x.m, ids: x.pl.map(p => p.id), r: x.r, b: x.b, o: x.o, x: x.x, w: x.w, wb: x.wb, wr: x.wr, h50: x.h50, w3: x.w3 });
      return { n: r.n, a: r.a, sa: r.sa, sb: r.sb, fA: r.fA, fAw: r.fAw, fB: r.fB, fBw: r.fBw, s1: r.s1, s2: r.s2, tie: r.tie, A: k(r.recA), B: k(r.recB) };
    },
    live({ bat, bowl, venue, L, o }) { return E.live(D, bat.map(rec), bowl.map(rec), venue, L, o); }
  };
  const rec = x => typeof x === 'string' ? find(x) : x;
  root.Jobs = Jobs;
})(typeof self !== 'undefined' ? self : this);
