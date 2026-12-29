/* Ball-by-ball T20 engine. Runs in the browser, in a worker and in Node.
   Every ball has six outcomes: dot, 1, 2 (or 3), 4, 6, wicket. The odds are a product of
   factors fitted by model/fit.c: over, wickets down, balls faced, batter, bowler,
   bowling style against hand, venue by pace/spin, second-innings effect and chase pressure. */
(function (root) {
  'use strict';
  const K = 5;
  // One "unit" of batting-friendly conditions, on the log-odds scale (about 13 runs per innings).
  const DIR = [0.03, 0, 0.13, 0.20, -0.08];
  const RUNS = [1, 2.05, 4, 6, 0];
  const STY = { RF: 0, RM: 1, LF: 2, OS: 3, LS: 4, SLA: 5, LWS: 6, '': 7 };
  const HAND = { R: 0, L: 1, U: 2 };
  const PHLEN = [3, 3, 9, 5];
  const EX = { bye: 0.055, nb: 0.0042, run: 0.05 };
  const CFG = { pitchSd: 0.85, formSd: 0.35, teamSd: 0.0, shrink: 0.4, logitPerUnit: 1.33, home: 0.11, };
  // how many balls each batting position usually faces, for the team strength index
  const EB = [17, 16.5, 16, 15, 13, 11, 9, 7, 5, 4, 3, 2];
  const isSpin = s => s === 'OS' || s === 'LS' || s === 'SLA' || s === 'LWS';

  // small fast seeded generator, so a scenario gives the same answer twice
  function rng(seed) {
    let a = seed >>> 0 || 1;
    const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let sp = null;
    u.n = () => { if (sp !== null) { const x = sp; sp = null; return x; } const r = Math.sqrt(-2 * Math.log(u() + 1e-300)), th = 6.283185307 * u(); sp = r * Math.sin(th); return r * Math.cos(th); };
    return u;
  }
  const expRow = (a, f = 1) => { const o = new Float64Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.exp(a[i] / 1000 * f); return o; };
  const flat = a => a.reduce((x, y) => x.concat(y), []);

  function prepare(P) { // exponentiate shared tables once
    if (P._x) return P._x;
    return P._x = {
      base: [expRow(flat(P.base[0])), expRow(flat(P.base[1]))], wk: expRow(flat(P.wk)), bf: expRow(flat(P.bf)),
      rrr: expRow(flat(P.rrr)), sh: expRow(flat(P.sh)), sp: expRow(flat(P.sp)), ven: Object.fromEntries(Object.entries(P.ven).map(([k, v]) => [k, expRow(flat(v))]))
    };
  }
  function runSd(sd) { // rating uncertainty of a player in units of DIR
    const p = [0.37, 0.07, 0.125, 0.075, 0.05], g = [-0.45, 0.6, 2.6, 4.5, -7]; let v = 0, u = 0;
    for (let k = 0; k < K; k++) { v += (p[k] * g[k] * sd[k] / 1000) ** 2; u += p[k] * g[k] * DIR[k]; }
    return Math.sqrt(v) / u;
  }
  // players are plain records {n,h,s,b[6][5],w[3][5],pos,pr[4],wd,sb,sw}
  function ready(p) {
    if (!p._b) {
      p._b = expRow(flat(p.b)); p._w = expRow(flat(p.w)); p._sp = isSpin(p.s) ? 1 : 0; p._st = STY[p.s || '']; p._h = HAND[p.h || 'R'];
      p._us = runSd(p.sb); p._uw = runSd(p.sw);
    }
    return p;
  }
  const planCache = new Map();
  function plan(bowl) {
    let key = 0, h = 0; for (const p of bowl) { const u = p._uid || (p._uid = ++uid); key = (key * 31 + u) % 9007199254740881; h = (Math.imul(h, 131) + u) | 0; }
    const id = key + '_' + h, c = planCache.get(id); if (c) return c;
    if (planCache.size > 20000) planCache.clear();
    const e = planRaw(bowl); planCache.set(id, e); return e;
  }
  let uid = 0;
  function planRaw(bowl) { // expected overs per bowler per phase; every bowler capped at four
    const e = bowl.map(p => PHLEN.map((_, f) => (p.s && p.pr[0] + p.pr[1] + p.pr[2] + p.pr[3] > 0.25 ? Math.max(p.pr[f], 0.01) : p.s ? 0.0004 : 0.00001)));
    for (let it = 0; it < 14; it++) {
      for (let f = 0; f < 4; f++) { let s = 0; for (const r of e) s += r[f]; const m = PHLEN[f] / s; for (const r of e) r[f] *= m; }
      for (const r of e) { const s = r[0] + r[1] + r[2] + r[3]; if (s > 4) for (let f = 0; f < 4; f++) r[f] *= 4 / s; }
    }
    return e;
  }
  // value of a player in runs per ball against average IPL opposition (a wicket costs 5.5 runs)
  function value(P, p) {
    const c = p._val; if (c && c.P === P) return c;
    const b = rate(P, p, 'bat'), w = rate(P, p, 'bow'), wt = [0.18, 0.12, 0.2, 0.25, 0.2, 0.05];
    return p._val = { P, b: b.reduce((s, x, j) => s + wt[j] * (x.rpb - 5.5 * x.out), 0), w: [0, 1, 2].map(h => (w[h * 2].rpb + w[h * 2 + 1].rpb) / 2 - 5.5 * (w[h * 2].out + w[h * 2 + 1].out) / 2) };
  }
  /* Batting and bowling strength of a side, as win log-odds. A linear index over runs and wickets
     per ball by phase, weighted by the balls each batting slot faces in each phase and by the
     bowling plan. Fitted to 2,200 simulated match-ups between past and present sides. */
  const SLOT = [[13.26, 6.96, 1.14], [12.43, 7.74, 1.23], [6.9, 10.99, 2.27], [2.59, 11.7, 4.3], [0.78, 8.49, 4.89], [0.15, 4.86, 5.21], [0.02, 2.13, 4.18], [0, 0.83, 2.88], [0, 0.32, 1.76], [0, 0.13, 0.97], [0, 0.03, 0.51], [0, 0, 0]];
  const CO = [0.0257, -0.29174, 0.02944, -0.22892, 0.03696, 0.15325, -0.03139, 0.5512, -0.01636, 0.34901, -0.02097, 0.20563, -0.02363];
  function parts(P, p) {
    if (p._pt && p._pt.P === P) return p._pt;
    const b = rate(P, p, 'bat'), w = rate(P, p, 'bow'), m = [0, 1, 2];
    return p._pt = { P, r: m.map(h => 0.68 * b[h * 2].rpb + 0.32 * b[h * 2 + 1].rpb), o: m.map(h => 0.68 * b[h * 2].out + 0.32 * b[h * 2 + 1].out), w: m.map(h => 3 * (CO[6 + h * 2] * (w[h * 2].rpb + w[h * 2 + 1].rpb) + CO[7 + h * 2] * (w[h * 2].out + w[h * 2 + 1].out)) + 6 * CO[12] * p.wd) };
  }
  function strength(P, pl) {
    let b = 0, w = 0; const pn = plan(pl);
    for (let i = 0; i < pl.length; i++) {
      const v = parts(P, pl[i]), g = i < 3 ? 0 : i < 7 ? 2 : 4;
      if (i < 11) for (let h = 0; h < 3; h++) b += SLOT[i][h] * (CO[g] * v.r[h] + CO[g + 1] * v.o[h]);
      w += (pn[i][0] + pn[i][1]) * v.w[0] + pn[i][2] * v.w[1] + pn[i][3] * v.w[2];
    }
    return { b, w, plan: pn };
  }
  /* The index misses some of what a line-up does, so each first-choice side is also played against
     fixed reference sides. calib() returns what has to be added to the index to match. */
  const calKey = pl => pl.map(p => (p.id || p.n) + (p.b[0][0] + p.b[3][3] + p.w[1][2])).join();
  const calCache = new Map();
  function calib(P, pl, n) {
    const refs = P.refs || (P.refs = refSides(P)); if (!refs.length) return 0;
    const key = calKey(pl), c = (P.cal && P.cal[key]); if (c != null && !n) return c;
    const k2 = (P.tag || '') + key; if (!n && calCache.has(k2)) return calCache.get(k2);
    if (calCache.size > 3000) calCache.clear();
    const me = strength(P, pl); let s = 0, q = 0, seed = 1; const per = Math.ceil((n || 8000) / refs.length);
    for (const R of refs) { const g = strength(P, R); q += g.b + g.w; const m = match(P, pl, R, REFV, { n: per, seed: seed++, raw: 1, pitchSd: 0.85, formSd: 0, unc: 0 }); s += Math.log((m.a + 0.5) / (m.b + 0.5)); }
    const v = s / refs.length - (me.b + me.w - q / refs.length); calCache.set(k2, v); return v;
  }
  const REFV = 'Eden Gardens, Kolkata';
  const refSides = P => P.teams ? ['CSK', 'KKR', 'LSG', 'MI', 'RR'].map(t => order(P.teams[t].filter(p => p.xi).map(p => Object.assign({}, p))).map(ready)) : [];
  /* Player ratings are reliable, but the gap between whole teams has shown up in results at well
     under its paper size since 2010, so the gap is shrunk before every match. */
  const gapEdge = (a, b) => -(1 - CFG.shrink) * (a.b + a.w - b.b - b.w) / CFG.logitPerUnit;
  /* side: {pl:[records], z:[form shift, batting], zw:[form shift, bowling]}. cond: pitch, dew, swing, spin, home */
  function innings(P, bat, bowl, inn, venue, cond, pn) {
    const X = prepare(P), nb = Math.min(bat.pl.length, 12), nw = bowl.pl.length, vx = X.ven[venue] || null;
    pn = pn || plan(bowl.pl);
    const T = new Float64Array(nb * nw * 4 * K), shift = (cond.pitch || 0) + (inn ? (cond.dew || 0) : 0);
    const sw = cond.swing || 0, spn = (cond.spin || 0) - (inn ? (cond.dew || 0) * 0.5 : 0);
    const seg = [0, 1, 1, 1];
    // everything that does not depend on the batter goes into C once per bowler and phase
    const C = new Float64Array(5), D = new Float64Array(nb * K), edge = cond.edge || 0;
    for (let b = 0; b < nb; b++) { const z = shift + edge + (bat.z ? bat.z[b] : 0); for (let k = 0; k < K; k++) D[b * K + k] = Math.exp(z * DIR[k]); }
    for (let w = 0; w < nw; w++) {
      const W = bowl.pl[w], pw = pn[w]; if (pw[0] + pw[1] + pw[2] + pw[3] < 0.004) continue; // never bowls
      for (let f = 0; f < 4; f++) {
        const ph = f < 2 ? 0 : f - 1, sg = (1 + (W._sp ? 2 : seg[f])) * K, z = -(bowl.zw ? bowl.zw[w] : 0) - (W._sp ? spn : f === 0 ? sw : f === 1 ? sw * 0.6 : 0);
        for (let k = 0; k < K; k++) { let m = W._w[ph * K + k] * X.sp[(W._st * 4 + f) * K + k] * Math.exp(z * DIR[k]); if (vx) { m *= vx[k] * vx[sg + k]; if (inn) m *= vx[4 * K + k]; } C[k] = m; }
        const pb = (ph * 2 + W._sp) * K, st = W._st * 3;
        for (let b = 0; b < nb; b++) { const B = bat.pl[b]._b, h = (st + bat.pl[b]._h) * K, o = (b * nw * 4 + w * 4 + f) * K, d = b * K; for (let k = 0; k < K; k++) T[o + k] = C[k] * B[pb + k] * X.sh[h + k] * D[d + k]; }
      }
    }
    return { T, nb, nw, plan: pn, wd: bowl.pl.map(p => p.wd), X, inn };
  }
  /* play one innings. st lets a match start mid-way (live mode). rec collects player numbers. */
  function play(I, target, r, st, rec) {
    const { T, nb, nw, X, inn } = I, base = X.base[inn], cap = Math.min(nb, 11);
    let runs = st ? st.runs : 0, wk = st ? st.wk : 0, lb = st ? st.lb : 0, balls = (st && st.balls) || 120;
    let s = st && st.s != null ? st.s : 0, n = st && st.n != null ? st.n : 1, next = st ? st.next : 2;
    const w8 = new Float64Array(nw), bf = new Int16Array(nb), used = new Int16Array(nw), usedPh = new Float64Array(nw * 4);
    if (st) { const od = st.order; if (st.sb) bf[od ? od[s] : s] = st.sb; if (st.nb) bf[od ? od[n] : n] = st.nb; if (st.used) st.used.forEach((x, i) => used[i] = x); }
    let last = st && st.last != null ? st.last : -1;
    const order = st && st.order, lim = order ? order.length : cap; const id = i => order ? order[i] : i;
    while (lb < balls && wk < 10) {
      const ov = (lb / 6) | 0, f = ov < 3 ? 0 : ov < 6 ? 1 : ov < 15 ? 2 : 3, ph = f < 2 ? 0 : f - 1;
      // choose the bowler from the plan
      let tot = 0;
      for (let w = 0; w < nw; w++) { let q = 0; if (w !== last && used[w] < 4 && I.plan[w][0] + I.plan[w][1] + I.plan[w][2] + I.plan[w][3] >= 0.004) { q = Math.max(I.plan[w][f] - usedPh[w * 4 + f], 0.02 * I.plan[w][f] + 1e-7); } w8[w] = q; tot += q; }
      if (!(tot > 0)) { for (let w = 0; w < nw; w++) { w8[w] = w === last ? 0 : I.plan[w][0] + I.plan[w][1] + I.plan[w][2] + I.plan[w][3]; if (w8[w] < 0.004) w8[w] = 0; tot += w8[w]; } } // nobody has overs left
      let u = r() * tot, w = 0; for (; w < nw - 1; w++) { u -= w8[w]; if (u < 0) break; }
      const end = Math.min(balls, (ov + 1) * 6); let wruns = 0;
      while (lb < end) {
        if (r() < I.wd[w]) { const e = r() < 0.045 ? 5 : r() < 0.03 ? 2 : 1; runs += e; wruns += e; if (target && runs >= target) break; continue; }
        const b = id(s), o = (b * nw * 4 + w * 4 + f) * K, wb = (ph * 8 + (wk > 7 ? 7 : wk)) * K, F = bf[b];
        const fb = (ph * 6 + (F < 1 ? 0 : F < 4 ? 1 : F < 9 ? 2 : F < 16 ? 3 : F < 31 ? 4 : 5)) * K, bo = ov * K;
        let rb = 0;
        if (target) { const q = (target - runs) / (balls - lb) * 6; rb = (ph * 10 + (q < 4 ? 0 : q < 6 ? 1 : q < 7.5 ? 2 : q < 9 ? 3 : q < 10.5 ? 4 : q < 12 ? 5 : q < 14 ? 6 : q < 17 ? 7 : q < 22 ? 8 : 9)) * K; }
        let m0 = base[bo] * X.wk[wb] * X.bf[fb] * T[o], m1 = base[bo + 1] * X.wk[wb + 1] * X.bf[fb + 1] * T[o + 1], m2 = base[bo + 2] * X.wk[wb + 2] * X.bf[fb + 2] * T[o + 2], m3 = base[bo + 3] * X.wk[wb + 3] * X.bf[fb + 3] * T[o + 3], m4 = base[bo + 4] * X.wk[wb + 4] * X.bf[fb + 4] * T[o + 4];
        if (target) { m0 *= X.rrr[rb]; m1 *= X.rrr[rb + 1]; m2 *= X.rrr[rb + 2]; m3 *= X.rrr[rb + 3]; m4 *= X.rrr[rb + 4]; }
        let x = r() * (1 + m0 + m1 + m2 + m3 + m4); bf[b]++;
        const nbl = r() < EX.nb; if (nbl) { runs++; wruns++; }
        if ((x -= 1) < 0) { if (r() < EX.bye) { runs++; const t = s; s = n; n = t; } }
        else if ((x -= m0) < 0) { runs++; wruns++; if (rec) rec.r[b]++; const t = s; s = n; n = t; }
        else if ((x -= m1) < 0) { const e = r() < 0.05 ? 3 : 2; runs += e; wruns += e; if (rec) rec.r[b] += e; if (e === 3) { const t = s; s = n; n = t; } }
        else if ((x -= m2) < 0) { runs += 4; wruns += 4; if (rec) { rec.r[b] += 4; rec.f[b]++; } }
        else if ((x -= m3) < 0) { runs += 6; wruns += 6; if (rec) { rec.r[b] += 6; rec.x[b]++; } }
        else if (!nbl) { wk++; if (rec) { if (r() > EX.run) rec.w[w]++; rec.o[b] = 1; } s = next++; if (wk < 10 && s >= lim) { wk = 10; } }
        if (!nbl) lb++;
        if (rec) { rec.b[b]++; if (!nbl) rec.wb[w]++; }
        if (wk >= 10 || (target && runs >= target)) break;
      }
      if (rec) rec.wr[w] += wruns;
      used[w]++; usedPh[w * 4 + f]++; last = w;
      const t = s; s = n; n = t;
      if (rec && rec.ov) { rec.ov[ov] = runs; rec.ow[ov] = wk; }
      if (target && runs >= target) break;
    }
    return { runs, wk, lb };
  }
  const newRec = (nb, nw) => ({ r: new Int16Array(nb), b: new Int16Array(nb), f: new Int16Array(nb), x: new Int16Array(nb), o: new Int8Array(nb), w: new Int16Array(nw), wb: new Int16Array(nw), wr: new Int16Array(nw) });

  const order = pl => pl.map((p, i) => [p, i]).sort((a, b) => (a[0].ord || a[0].pos) - (b[0].ord || b[0].pos) || a[1] - b[1]).map(x => x[0]);

  /* Simulate one fixture n times. A and B are arrays of 11 or 12 player records. */
  function match(P, A, B, venue, o) {
    o = o || {}; const n = o.n || 2000, r = rng(o.seed || 7); A = order(A).map(ready); B = order(B).map(ready);
    const c = o.cond || {}, first = o.first; // 'A','B' or undefined for a random toss
    const fieldP = o.fieldP == null ? 0.8 : o.fieldP, sdP = o.pitchSd == null ? CFG.pitchSd : o.pitchSd, sdF = o.formSd == null ? CFG.formSd : o.formSd;
    const gA = side0(P, A, o), gB = side0(P, B, o), edgeA = (o.edge || 0) + (o.raw ? 0 : gapEdge(gA, gB)); // home bonus plus shrinkage
    const out = { n, a: 0, b: 0, tie: 0, s1: [], s2: [], sa: [], sb: [], fA: 0, fAw: 0, fB: 0, fBw: 0, ov: [new Float64Array(20), new Float64Array(20)], recA: null, recB: null };
    const pa = agg(A), pb = agg(B); out.recA = pa; out.recB = pb;
    const batches = Math.max(1, Math.round(n / 8)); let done = 0;
    for (let q = 0; q < batches; q++) { // fresh pitch and form draw every few plays
      const af = first ? first === 'A' : (r() < 0.5) === (r() >= fieldP); const pit = (c.pitch || 0) + r.n() * sdP;
      const side = (S) => ({ pl: S, z: S.map(p => r.n() * Math.hypot(sdF, p._us * (o.unc == null ? 1 : o.unc)) + (p.hot || 0)), zw: S.map(p => r.n() * Math.hypot(sdF, p._uw * (o.unc == null ? 1 : o.unc)) + (p.hot || 0)) });
      const SA = side(A), SB = side(B), F = af ? SA : SB, S = af ? SB : SA, pf = af ? pa : pb, psd = af ? pb : pa;
      const e = af ? edgeA : -edgeA;
      const I1 = innings(P, F, S, 0, venue, { ...c, pitch: pit, edge: e }, (af ? gB : gA).plan), I2 = innings(P, S, F, 1, venue, { ...c, pitch: pit, edge: -e }, (af ? gA : gB).plan);
      for (let j = 0; j < 8 && done < n; j++, done++) {
        const r1 = newRec(I1.nb, I1.nw), r2 = newRec(I2.nb, I2.nw);
        const x = play(I1, 0, r, null, r1), y = play(I2, x.runs + 1, r, null, r2);
        addRec(pf, r1, 0); addRec(psd, r1, 1); addRec(psd, r2, 0); addRec(pf, r2, 1);
        let w = y.runs > x.runs ? 2 : y.runs === x.runs ? (r() < 0.5 ? 1 : 2) : 1; if (y.runs === x.runs) out.tie++;
        const aw = (w === 1) === af; if (aw) out.a++; else out.b++;
        if (af) { out.fA++; if (aw) out.fAw++; out.sa.push(x.runs); out.sb.push(y.runs); } else { out.fB++; if (aw) out.fBw++; out.sa.push(y.runs); out.sb.push(x.runs); }
        out.s1.push(x.runs); out.s2.push(y.runs);
      }
    }
    out.p = out.a / n; out.A = A; out.B = B; return out;
  }
  function side0(P, pl, o) { const g = strength(P, pl); return o && o.raw ? g : { b: g.b + calib(P, pl), w: g.w, plan: g.plan }; }
  const agg = pl => ({ pl, m: 0, r: new Float64Array(pl.length), b: new Float64Array(pl.length), f: new Float64Array(pl.length), x: new Float64Array(pl.length), o: new Float64Array(pl.length), w: new Float64Array(pl.length), wb: new Float64Array(pl.length), wr: new Float64Array(pl.length), h50: new Float64Array(pl.length), h100: new Float64Array(pl.length), w3: new Float64Array(pl.length) });
  function addRec(a, r, bowl) {
    if (bowl) { for (let i = 0; i < r.w.length; i++) { a.w[i] += r.w[i]; a.wb[i] += r.wb[i]; a.wr[i] += r.wr[i]; if (r.w[i] >= 3) a.w3[i]++; } }
    else { a.m++; for (let i = 0; i < r.r.length; i++) { a.r[i] += r.r[i]; a.b[i] += r.b[i]; a.f[i] += r.f[i]; a.x[i] += r.x[i]; a.o[i] += r.o[i]; if (r.r[i] >= 50) a.h50[i]++; if (r.r[i] >= 100) a.h100[i]++; } }
  }

  /* Win odds from a live position. L: {inn, runs, wk, lb, target, balls, s, n (indexes into batting XI), sb, nb, out:[...], used, last} */
  function live(P, Bat, Bowl, venue, L, o) {
    o = o || {}; const n = o.n || 3000, r = rng(o.seed || 11); Bat = Bat.map(ready); Bowl = Bowl.map(ready);
    let win = 0; const fin = [];
    const seq = [L.s, L.n]; const gone = new Set((L.out || []).concat(seq));
    for (let i = 0; i < Bat.length; i++) if (!gone.has(i)) seq.push(i);
    const gE = o.raw ? 0 : gapEdge(side0(P, Bat), side0(P, Bowl)), wkSt = L.wk; // engine counts wickets, order gives who is next
    for (let q = 0; q < n / 8; q++) {
      const pit = ((o.cond && o.cond.pitch) || 0) + r.n() * CFG.pitchSd * (o.pitchW == null ? 1 : o.pitchW);
      const mk = S => ({ pl: S, z: S.map(p => r.n() * Math.hypot(CFG.formSd, p._us)), zw: S.map(p => r.n() * Math.hypot(CFG.formSd, p._uw)) });
      const X = mk(Bat), Y = mk(Bowl), c = Object.assign({}, o.cond, { pitch: pit }), e = (o.edge || 0) + gE;
      const I = innings(P, X, Y, L.inn - 1, venue, { ...c, edge: e }), I2 = L.inn === 1 ? innings(P, Y, X, 1, venue, { ...c, edge: -e }) : null;
      for (let j = 0; j < 8; j++) {
        const st = { runs: L.runs, wk: wkSt, lb: L.lb, balls: L.balls || 120, s: 0, n: 1, next: 2, sb: L.sb || 0, nb: L.nb || 0, used: L.used, last: L.last, order: seq };
        const x = play(I, L.inn === 2 ? L.target : 0, r, st, null); fin.push(x.runs);
        if (L.inn === 2) { win += x.runs >= L.target ? 1 : x.runs === L.target - 1 ? 0.5 : 0; }
        else { const y = play(I2, x.runs + 1, r, { runs: 0, wk: 0, lb: 0, balls: L.balls || 120, s: 0, n: 1, next: 2 }, null); win += y.runs > x.runs ? 0 : y.runs === x.runs ? 0.5 : 1; }
      }
    }
    return { p: win / fin.length, fin };
  }

  /* conditions at one ground, on top of those set for every ground */
  const addCond = (a, b) => { const c = Object.assign({}, a); for (const k in b) c[k] = (c[k] || 0) + b[k]; return c; };
  /* Round-robin season. teams: {code:{xi:[rec], bench:[rec]}}; fixtures: [home, away, venue] */
  function season(P, teams, fixtures, o) {
    o = o || {}; const N = o.n || 500, r = rng(o.seed || 2027), codes = Object.keys(teams), nt = codes.length, ix = {}; codes.forEach((c, i) => ix[c] = i);
    const res = { n: N, codes, pos: codes.map(() => new Float64Array(nt)), pts: codes.map(() => []), wins: codes.map(() => 0), title: new Float64Array(nt), final: new Float64Array(nt), top4: new Float64Array(nt), top2: new Float64Array(nt), last: new Float64Array(nt), cut: [], pl: {}, h2h: codes.map(() => new Float64Array(nt)), h2n: codes.map(() => new Float64Array(nt)), scores: [], fx: fixtures.map(() => 0) };
    const squads = codes.map(c => teams[c].squad.map(ready)); const edge = o.edge == null ? CFG.home : o.edge, tsd = o.teamSd == null ? CFG.teamSd : o.teamSd, cond = o.cond || {};
    squads.forEach((S, t) => S.forEach(p => { res.pl[p.id] = { t, m: 0, r: 0, b: 0, w: 0, wb: 0, wr: 0, o: 0, x: 0, R: [], W: [], cap: 0, pcap: 0 }; }));
    // A side that has lost a first-choice player is rated with the replacements who would really play.
    const usual = (S, t) => S.some(p => p.xi && p.gone) ? pick(S, S.map(p => ({ lost: !!p.gone })), () => 1, teams[codes[t]], o).map(i => S[i]) : S.filter(p => p.xi && !p.gone);
    const cal = squads.map((S, t) => calib(P, order(usual(S, t)))), nQ = o.playoffs || 4;
    for (let q = 0; q < N; q++) {
      const ts = codes.map((c) => r.n() * tsd + (teams[c].adj || 0));
      const form = squads.map(S => S.map(p => { const lost = r() < (p.out == null ? 0 : p.out); return { z: r.n() * Math.hypot(CFG.formSd, p._us) + (p.hot || 0), zw: r.n() * Math.hypot(CFG.formSd, p._uw) + (p.hot || 0), lost, r: 0, b: 0, w: 0, wb: 0, wr: 0, m: 0, o: 0, x: 0 }; }));
      const T = codes.map(() => ({ p: 0, w: 0, rf: 0, bf: 0, ra: 0, ba: 0 }));
      const game = (h, a, ven, neutral) => {
        const L = [h, a].map(t => pick(squads[t], form[t], r, teams[codes[t]], o));
        const mk = (t, l) => ({ pl: l.map(i => squads[t][i]), z: l.map(i => form[t][i].z), zw: l.map(i => form[t][i].zw) });
        const S = [mk(h, L[0]), mk(a, L[1])], tm = [h, a], G = [strength(P, S[0].pl), strength(P, S[1].pl)]; G[0].b += cal[h]; G[1].b += cal[a];
        const vc = o.venCond && o.venCond[ven], here = vc ? addCond(cond, vc) : cond;
        const f = (r() < 0.5) === (r() < (o.fieldP == null ? 0.8 : o.fieldP)) ? 1 : 0, g = 1 - f, pit = (here.pitch || 0) + r.n() * CFG.pitchSd;
        const e = (neutral ? 0 : f === 0 ? edge : -edge) + ts[tm[f]] - ts[tm[g]] + gapEdge(G[f], G[g]);
        const I1 = innings(P, S[f], S[g], 0, ven, { ...here, pitch: pit, edge: e }, G[g].plan), I2 = innings(P, S[g], S[f], 1, ven, { ...here, pitch: pit, edge: -e }, G[f].plan);
        const r1 = newRec(I1.nb, I1.nw), r2 = newRec(I2.nb, I2.nw), x = play(I1, 0, r, null, r1), y = play(I2, x.runs + 1, r, null, r2);
        log(form[tm[f]], L[f], r1, 0); log(form[tm[g]], L[g], r1, 1); log(form[tm[g]], L[g], r2, 0); log(form[tm[f]], L[f], r2, 1);
        L[0].forEach(i => form[h][i].m++); L[1].forEach(i => form[a][i].m++);
        const w = y.runs > x.runs || (y.runs === x.runs && r() < 0.5) ? g : f;
        return { w: tm[w], l: tm[1 - w], f: tm[f], g: tm[g], x, y };
      };
      for (let k = 0; k < fixtures.length; k++) {
        const [h, a, v] = fixtures[k], H = ix[h], A = ix[a];
        if (o.fixed && o.fixed[k]) { if (o.fixed[k] === 'NR') { T[H].p++; T[A].p++; res.fx[k] += 0.5; continue; } const W = ix[o.fixed[k]], Lz = W === H ? A : H; T[W].p += 2; T[W].w++; for (const [t, a, b] of [[W, 182, 168], [Lz, 168, 182]]) { T[t].rf += a; T[t].bf += 120; T[t].ra += b; T[t].ba += 120; } if (W === H) res.fx[k]++; continue; }
        const nr = r() < (o.noResult == null ? 0.015 : o.noResult); if (nr) { T[H].p++; T[A].p++; res.fx[k] += 0.5; continue; }
        const m = game(H, A, v, o.neutral); T[m.w].p += 2; T[m.w].w++; res.h2h[m.w][m.l]++; res.h2n[m.w][m.l]++; res.h2n[m.l][m.w]++; if (m.w === H) res.fx[k]++;
        const b1 = m.x.wk >= 10 ? 120 : m.x.lb, b2 = m.y.wk >= 10 ? 120 : m.y.lb;
        T[m.f].rf += m.x.runs; T[m.f].bf += b1; T[m.g].ra += m.x.runs; T[m.g].ba += b1; T[m.g].rf += m.y.runs; T[m.g].bf += b2; T[m.f].ra += m.y.runs; T[m.f].ba += b2;
        if (res.scores.length < 20000) res.scores.push(m.x.runs);
      }
      form.forEach(S => S.forEach(f => { f.lm = f.m; })); // league matches only; playoffs come after this
      const nrr = t => (t.bf ? t.rf / t.bf : 0) - (t.ba ? t.ra / t.ba : 0);
      const tab = codes.map((_, i) => i).sort((a, b) => T[b].p - T[a].p || (o.winsFirst ? T[b].w - T[a].w : 0) || nrr(T[b]) - nrr(T[a]));
      tab.forEach((t, i) => { res.pos[t][i]++; res.pts[t].push(T[t].p); res.wins[t] += T[t].w; if (i < nQ) res.top4[t]++; if (i < 2) res.top2[t]++; }); res.last[tab[nt - 1]]++;
      res.cut.push(T[tab[nQ - 1]].p);
      const pv = o.playoffVenues || ['Narendra Modi, Ahmedabad', 'Narendra Modi, Ahmedabad', 'Narendra Modi, Ahmedabad', 'Narendra Modi, Ahmedabad']; let F1, F2;
      if (o.format === 'semis') { F1 = game(tab[0], tab[3], pv[0], true).w; F2 = game(tab[1], tab[2], pv[1], true).w; }
      else if (o.format === 'top2') { F1 = tab[0]; F2 = tab[1]; }
      else if (o.format === 'six') { const a = game(tab[2], tab[5], pv[0], true).w, b = game(tab[3], tab[4], pv[0], true).w; const q1 = game(tab[0], tab[1], pv[0], true), e = game(a, b, pv[1], true).w; F1 = q1.w; F2 = game(q1.l, e, pv[2], true).w; }
      else { const q1 = game(tab[0], tab[1], pv[0], true), el = game(tab[2], tab[3], pv[1], true); F1 = q1.w; F2 = game(q1.l, el.w, pv[2], true).w; }
      res.final[F1]++; res.final[F2]++; if (o.format === 'league') { res.title[tab[0]]++; } else res.title[game(F1, F2, pv[3], true).w]++;
      let or = -1, oi = null, pw = -1, pe = 0, pi = null;
      squads.forEach((S, t) => S.forEach((p, i) => { const f = form[t][i], a = res.pl[p.id]; a.m += f.lm; a.r += f.r; a.b += f.b; a.w += f.w; a.wb += f.wb; a.wr += f.wr; a.o += f.o; a.x += f.x; a.R.push(f.r); a.W.push(f.w); if (f.r > or) { or = f.r; oi = p.id; } const ec = f.wb ? f.wr / f.wb : 9; if (f.w > pw || (f.w === pw && ec < pe)) { pw = f.w; pe = ec; pi = p.id; } }));
      res.pl[oi].cap++; res.pl[pi].pcap++;
      if (o.progress && (q & 31) === 31) o.progress(q / N);
    }
    return res;
  }
  function log(F, L, r, bowl) { for (let i = 0; i < L.length; i++) { const f = F[L[i]]; if (bowl) { f.w += r.w[i]; f.wb += r.wb[i]; f.wr += r.wr[i]; } else if (i < r.r.length) { f.r += r.r[i]; f.b += r.b[i]; f.o += r.o[i]; f.x += r.x[i]; } } }
  /* Choose a playing twelve: first-choice players who are fit, then the best like-for-like cover. */
  function pick(S, F, r, team, o) {
    const size = o.noImpact ? 11 : 12, want = [], osMax = 4; let os = 0;
    const miss = o.miss == null ? 0 : o.miss; // regulars play every match unless a player has his own chance of missing out
    const fit = S.map((p, i) => !F[i].lost && r() > (p.miss == null ? miss : p.miss));
    const role = p => p.wk ? 0 : (p.pos >= 7.6 && sum(p.pr) > 1.6) ? 2 : sum(p.pr) > 1.2 ? 3 : 1;
    const ranked = team._rank || (team._rank = S.map((p, i) => i).sort((a, b) => (S[a].xi || 99) - (S[b].xi || 99) || S[b].val - S[a].val));
    const gaps = [], n12 = team._n || (team._n = ranked.filter(i => S[i].xi).length);
    let first = ranked.slice(0, n12); if (size === 11 && first.length === 12) { let j = team._sub; if (j == null) { j = team._sub = first.slice().sort((a, b) => S[a].val - S[b].val)[0]; } first = first.filter(i => i !== j); }
    for (const i of first) if (fit[i]) { want.push(i); os += S[i].os; } else gaps.push(i);
    for (const g of gaps) {
      const rg = role(S[g]); let best = -1, bs = -1e9;
      for (let i = 0; i < S.length; i++) { if (!fit[i] || first.includes(i) || want.includes(i) || (S[i].os && os >= osMax)) continue; const ri = role(S[i]); const sc = S[i].val - (ri === rg ? 0 : (rg === 2 || ri === 2) ? 9 : 3); if (sc > bs) { bs = sc; best = i; } }
      if (best >= 0) { want.push(best); os += S[best].os; }
    }
    return want.sort((a, b) => (S[a].ord || S[a].pos) - (S[b].ord || S[b].pos));
  }
  const sum = a => a[0] + a[1] + a[2] + a[3];

  /* Analytic player ratings against an average IPL opponent: runs per ball, dismissal rate, by phase */
  function rate(P, p, kind) {
    const X = prepare(P); ready(p); const out = []; const A = P.avg || { bat: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], bow: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]] };
    for (let ph = 0; ph < 3; ph++) for (let sp = 0; sp < 2; sp++) {
      const ov = [3, 10, 17][ph], wk = [0, 2, 4][ph], f = [1, 2, 3][ph], m = [];
      const st = kind === 'bat' ? (sp ? 4 : 0) : p._st, h = kind === 'bat' ? p._h : sp;
      for (let k = 0; k < K; k++) m.push(X.base[0][ov * K + k] * X.wk[(ph * 8 + wk) * K + k] * X.bf[(ph * 6 + 3) * K + k] * X.sh[(st * 3 + h) * K + k] * X.sp[(st * 4 + f) * K + k] * (kind === 'bat' ? p._b[(ph * 2 + sp) * K + k] * Math.exp(A.bow[ph][k]) : p._w[ph * K + k] * Math.exp(A.bat[ph][k])));
      const Z = 1 + m.reduce((a, b) => a + b, 0); out.push({ ph, sp, rpb: m.reduce((a, b, k) => a + b * RUNS[k], 0) / Z, out: m[4] / Z, six: m[3] / Z, four: m[2] / Z, dot: 1 / Z });
    }
    return out;
  }
  /* One batter against one bowler in a phase (0 powerplay, 1 middle, 2 death) at a ground */
  function duel(P, b, w, ph, venue) {
    const X = prepare(P); ready(b); ready(w); const ov = [2, 10, 17][ph], wk = [0, 2, 4][ph], f = [0, 2, 3][ph], v = X.ven[venue], m = []; const sg = w._sp ? 2 : f === 0 ? 0 : 1;
    for (let k = 0; k < K; k++) m.push(X.base[0][ov * K + k] * X.wk[(ph * 8 + wk) * K + k] * X.bf[(ph * 6 + 3) * K + k] * X.sh[(w._st * 3 + b._h) * K + k] * X.sp[(w._st * 4 + f) * K + k] * b._b[(ph * 2 + w._sp) * K + k] * w._w[ph * K + k] * (v ? v[k] * v[(1 + sg) * K + k] : 1));
    const Z = 1 + m.reduce((a, c) => a + c, 0), rpb = m.reduce((a, c, k) => a + c * RUNS[k], 0) / Z; return { sr: rpb * 100, out: m[4] / Z, val: rpb - 6.5 * m[4] / Z };
  }
  /* Merge several season() results into the compact form the pages read. */
  function summarise(R) {
    const n = R.reduce((s, r) => s + r.n, 0), o = { n, teams: {}, pl: {} }, Q = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))], f = (x, d) => +x.toFixed(d), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    const codes = R[0].codes, num = (x, y) => x - y;
    codes.forEach((c, i) => {
      const pts = [].concat(...R.map(r => r.pts[i])).sort(num), S = k => f(R.reduce((s, r) => s + r[k][i], 0) / n, 4);
      o.teams[c] = { pts: f(avg(pts), 2), lo: Q(pts, 0.1), hi: Q(pts, 0.9), pos: codes.map((_, k) => f(R.reduce((s, r) => s + r.pos[i][k], 0) / n, 4)), title: S('title'), final: S('final'), top4: S('top4'), top2: S('top2'), last: S('last'), h2h: Object.fromEntries(codes.map((d, j) => { const m = R.reduce((s, r) => s + r.h2n[i][j], 0); return [d, m ? f(R.reduce((s, r) => s + r.h2h[i][j], 0) / m, 3) : 0.5]; })) };
    });
    o.cut = {}; R.forEach(r => r.cut.forEach(x => { o.cut[x] = (o.cut[x] || 0) + 1 / n; })); for (const k in o.cut) o.cut[k] = f(o.cut[k], 4);
    const sc = [].concat(...R.map(r => r.scores)).sort(num); o.score = sc.length ? { m: f(avg(sc), 1), lo: Q(sc, 0.1), hi: Q(sc, 0.9), t200: f(sc.filter(x => x >= 200).length / sc.length, 3) } : null;
    o.fx = R[0].fx.map((_, k) => f(R.reduce((s, r) => s + r.fx[k], 0) / n, 3));
    for (const id in R[0].pl) {
      const a = R.map(r => r.pl[id]), s = k => a.reduce((x, y) => x + y[k], 0), rr = [].concat(...a.map(x => x.R)).sort(num), ww = [].concat(...a.map(x => x.W)).sort(num);
      o.pl[id] = [f(s('m') / n, 1), Math.round(s('r') / n), Q(rr, 0.1), Q(rr, 0.9), f(s('b') ? s('r') / s('b') * 100 : 0, 1), f(s('o') ? s('r') / s('o') : 0, 1), f(s('x') / n, 1), f(s('w') / n, 1), Q(ww, 0.1), Q(ww, 0.9), f(s('wb') ? s('wr') / s('wb') * 6 : 0, 2), f(s('cap') / n, 4), f(s('pcap') / n, 4)];
    }
    return o;
  }
  const API = { calib, calKey, duel, summarise, rng, value, strength, match, live, season, innings, play, plan, ready, rate, order, DIR, CFG, EX, isSpin, prepare };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Engine = API;
})(typeof self !== 'undefined' ? self : this);
